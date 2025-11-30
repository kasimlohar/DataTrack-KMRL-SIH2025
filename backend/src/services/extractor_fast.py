# backend/src/services/extractor_fast.py
"""
extractor_fast.py - Optimized deterministic-first entity extraction with
post-processing for cleaner NER output.

Features:
- regex + spaCy deterministic extraction
- targeted LLM fallback (Gemini) using ENTITY_EXTRACTION_PROMPT
- caching and parallel chunked deterministic extraction
- post-processing: trimming, amount normalization, phone reclassification,
  noisy token filtering, duration detection, org merging, dedupe by confidence
- lazy initialization to avoid import-time heavy work (safe for uvicorn --reload)
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
import asyncio
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, List, Optional, Set, Tuple

from ..config.prompts import get_prompt
from ..models.gemini_client import get_gemini_client
from ..schemas.responses import ExtractionResult, Entity, KeyInformation
from ..utils.cache import get_cache

import spacy

logger = logging.getLogger(__name__)
logging.getLogger("spacy").setLevel(logging.WARNING)

# ----------------------------
# LLM Prompt (user provided)
# ----------------------------
ENTITY_EXTRACTION_PROMPT = """You are a Named Entity Recognition (NER) system for KMRL (Kochi Metro Rail Limited) documents.
Your task is to extract ALL entities from the text below. Be thorough - extract every person name, date, amount, location, and organization you find.

DOCUMENT TEXT:
{document_text}

DOCUMENT CATEGORY: {category}

ENTITY TYPES (use these exact type names in UPPERCASE):
- PERSON: Any human name (e.g., "R. SHAJI", "JITHIN K", "Anil Kumar")
- ORGANIZATION: Company names, departments, agencies (e.g., "KMRL", "Engineering Dept")
- DATE: Any date in any format (e.g., "14/09/2024", "18-09-2024", "September 2024")
- LOCATION: Places, metro stations, addresses (e.g., "ALUVA", "Kochi", "MG Road Station")
- AMOUNT: Money with or without currency (e.g., "Rs 450", "₹1,50,000", "450")
- DOCUMENT_ID: Reference/report numbers (e.g., "TECH", "RPT-2024-001")
- EQUIPMENT: Technical equipment, assets (e.g., "volt jump 214-248V", "transformer")
- PROJECT: Project names/codes

IMPORTANT RULES:
1. Extract EVERY entity you find, even if uncertain.
2. Use UPPERCASE for the "type" field (PERSON, DATE, AMOUNT, etc.).
3. The "value" field must contain the exact text from the document.
4. Set confidence between 0.7-1.0 based on certainty.
5. If a word could be multiple types, include it multiple times with different types.

Return ONLY valid JSON with keys: entities (list), summary (optional), key_information (optional).
"""
# ----------------------------

class ExtractorFast:
    DEFAULT_MAX_WORKERS = 6
    REGEX_CONFIDENCE = 0.95
    SPACY_CONFIDENCE = 0.80
    LLM_CONFIDENCE = 0.75
    MIN_DETERMINISTIC_ENTITIES_TO_SKIP_LLM = 3
    MAX_ENTITIES_PER_TYPE = 20
    TEXT_CHUNK_SIZE = 2000

    REGEX_PATTERNS = {
        "PERSON": [
            r'\bShri\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b',
            r'\b[A-Z][a-z]+\s+[A-Z][a-z]+\s*,\s*(?:Chief|Director|Manager|Secretary|Officer)\b',
            r'\b(?:Mr|Ms|Mrs|Dr)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b'
        ],
        "ORGANIZATION": [
            r'\b(?:Government of|Ministry of|Department of)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b',
            r'\bKMRL\b|\bKochi Metro Rail Limited?\b',
            r'\b[A-Z][a-z]+\s+(?:Corporation|Company|Ltd|Limited|Inc)\b',
            r'\b(?:DMRC|Indian Railways|Metro Rail)\b'
        ],
        "AMOUNT": [
            r'\bRs\.?\s*[\d,]+(?:\.\d{1,2})?\s*(?:crore|lakh|thousand)?\b',
            r'\b₹\s*[\d,]+(?:\.\d{1,2})?\b',
            r'\b[\d,]+\s*(?:crore|lakh)\b',
            r'\b\d+\.\d{1,2}\s*(?:crore|lakh)\b'
        ],
        "DATE": [
            r'\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b',
            r'\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b',
            r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b',
            r'\b\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\b'
        ],
        "DOCUMENT_ID": [
            r'\bNo\.\s*[A-Z]-?\s*\d+[/-]\d+[/-]\d+[/-][A-Z]+\b',
            r'\b[A-Z]{2,4}[/-]\d+[/-]\d+\b',
            r'\bRef\.?\s*[A-Z0-9/-]+\b'
        ]
    }

    SPACY_TO_TYPE = {
        "PERSON": "PERSON",
        "ORG": "ORGANIZATION",
        "GPE": "LOCATION",
        "LOC": "LOCATION",
        "DATE": "DATE",
        "MONEY": "AMOUNT"
    }

    # -------------------------
    # Post-processing regexes & helpers (class-level)
    # -------------------------
    _TRAILING_RE = re.compile(r'\b(?:will be|will|be|would be|shall be|shall)\b[.,]?\s*$', re.IGNORECASE)
    _AMT_RE = re.compile(r'(?P<prefix>Rs\.?|₹|INR)?\s*(?P<num>[\d,]+(?:\.\d+)?)\s*(?P<unit>crore|lakh|thousand)?', re.IGNORECASE)
    _PHONE_RE = re.compile(r'\b(?:\+91[-\s]?|0)?\d{2,4}[-\s]?\d{6,8}\b')
    _DURATION_RE = re.compile(r'\b\d+\s+years?\b|\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\s+years?\b', re.IGNORECASE)

    # Extend your noisy tokens list here
    _BAD_TOKENS = {"copy", "vehicle", "house", "annexe", "ps", "pps", "ud", "udm", "spv", "equity", "copy also", "programme", "implementation"}

    # Building/place keywords to reclassify as ORGANIZATION
    _BUILDING_KEYWORDS = {"bhavan", "tower", "house", "annexe", "revenue tower", "metro bhavan", "paryavaran", "patel bhavan", "secretariat", "annexe"}

    # Canonical org mapping
    _CANONICAL_ORGS = {
        "kochi metro rail ltd": "KOCHI METRO RAIL LTD",
        "kochi metro rail limited": "KOCHI METRO RAIL LTD",
        "kochi metro rail": "KOCHI METRO RAIL LTD",
        "delhi metro rail corporation": "DELHI METRO RAIL CORPORATION LTD",
        "government of india": "GOVERNMENT OF INDIA",
        "government of kerala": "GOVERNMENT OF KERALA"
    }

    def __init__(self, max_workers: int = DEFAULT_MAX_WORKERS):
        self._executor = ThreadPoolExecutor(max_workers=max_workers)
        self._compiled_patterns = {k: [re.compile(p, re.IGNORECASE) for p in v] for k, v in self.REGEX_PATTERNS.items()}

        self._nlp = None
        try:
            # safe spaCy load - minimal components
            self._nlp = spacy.load("en_core_web_sm", disable=["parser", "lemmatizer"]) if spacy.util.is_package("en_core_web_sm") else spacy.load("en_core_web_sm")
        except Exception as e:
            logger.warning("spaCy model not available or failed to load: %s. spaCy extraction disabled.", e)
            self._nlp = None

        try:
            self._cache = get_cache()
        except Exception as e:
            logger.debug("Cache init failed: %s", e)
            self._cache = None

        try:
            self._gemini = get_gemini_client()
        except Exception as e:
            logger.debug("Gemini client init failed: %s", e)
            self._gemini = None

    # -------------------------
    # Utility helpers
    # -------------------------
    @staticmethod
    def _sha256(text: str) -> str:
        return hashlib.sha256(text.encode("utf-8")).hexdigest()

    async def _get_from_cache(self, text: str) -> Optional[ExtractionResult]:
        if not self._cache:
            return None
        key = "entities:" + self._sha256(text)
        try:
            data = await self._cache.get(key)
            if data:
                if isinstance(data, (str, bytes)):
                    data = json.loads(data)
                return ExtractionResult(**data)
        except Exception as e:
            logger.debug("Cache get error: %s", e)
        return None

    async def _set_cache(self, text: str, result: ExtractionResult) -> None:
        if not self._cache:
            return
        key = "entities:" + self._sha256(text)
        try:
            await self._cache.set(key, result.model_dump(), expire=60 * 60 * 24 * 30)
        except Exception as e:
            logger.debug("Cache set error: %s", e)

    # -------------------------
    # Deterministic extraction
    # -------------------------
    def _regex_extract(self, text: str, types: Optional[Set[str]] = None) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        for etype, patterns in self._compiled_patterns.items():
            if types and etype not in types:
                continue
            found: Set[Tuple[str, str]] = set()
            for pat in patterns:
                for m in pat.finditer(text):
                    val = m.group().strip()
                    key = (etype, val.lower())
                    if val and key not in found:
                        found.add(key)
                        results.append({"type": etype, "value": val, "confidence": self.REGEX_CONFIDENCE, "method": "regex", "start": m.start(), "end": m.end()})
                        if len(found) >= self.MAX_ENTITIES_PER_TYPE:
                            break
        return results

    def _spacy_extract(self, text: str, types: Optional[Set[str]] = None) -> List[Dict[str, Any]]:
        if not self._nlp:
            return []
        doc = self._nlp(text)
        ents: List[Dict[str, Any]] = []
        for e in doc.ents:
            mapped = self.SPACY_TO_TYPE.get(e.label_, e.label_.upper())
            if types and mapped not in types:
                continue
            ents.append({"type": mapped, "value": e.text, "confidence": self.SPACY_CONFIDENCE, "method": "spacy", "start": e.start_char, "end": e.end_char})
        return ents

    def _deterministic_extract(self, text: str, types: Optional[Set[str]] = None) -> List[Dict[str, Any]]:
        results = []
        try:
            results.extend(self._regex_extract(text, types))
        except Exception as e:
            logger.debug("Regex extraction error: %s", e)
        try:
            spacy_res = self._spacy_extract(text, types)
            seen = {(r.get("type"), r.get("value").lower()) for r in results}
            for r in spacy_res:
                key = (r.get("type"), r.get("value").lower())
                if key not in seen:
                    results.append(r)
                    seen.add(key)
        except Exception as e:
            logger.debug("spaCy extraction error: %s", e)
        return results

    def _chunk_text(self, text: str, chunk_size: int = TEXT_CHUNK_SIZE) -> List[str]:
        if not text:
            return []
        chunks = []
        i = 0
        n = len(text)
        while i < n:
            chunk = text[i:i + chunk_size]
            if i + chunk_size < n:
                j = chunk.rfind(" ")
                if j > int(chunk_size * 0.6):
                    end = i + j
                    chunk = text[i:end]
                    i = end + 1
                else:
                    i += chunk_size
            else:
                i += chunk_size
            chunks.append(chunk)
        return chunks

    async def _parallel_deterministic(self, text: str, types: Optional[Set[str]] = None) -> List[Dict[str, Any]]:
        chunks = self._chunk_text(text, self.TEXT_CHUNK_SIZE)
        if not chunks:
            return []
        loop = asyncio.get_event_loop()
        tasks = [loop.run_in_executor(self._executor, self._deterministic_extract, chunk, types) for chunk in chunks]
        results: List[List[Dict[str, Any]]] = await asyncio.gather(*tasks, return_exceptions=False)
        flattened: List[Dict[str, Any]] = []
        for rlist in results:
            flattened.extend(rlist)
        return flattened

    # -------------------------
    # Grounding & confidence
    # -------------------------
    def _ground_entity(self, entity: Dict[str, Any], full_text: str) -> Dict[str, Any]:
        val = str(entity.get("value", "")).strip()
        if not val:
            entity["source_match"] = False
            return entity
        if val.lower() in full_text.lower():
            entity["source_match"] = True
            return entity
        normalized = re.sub(r'(st|nd|rd|th)', '', val, flags=re.IGNORECASE).strip()
        if normalized.lower() in full_text.lower():
            entity["source_match"] = True
            entity["value_normalized"] = normalized
            return entity
        val_digits = re.sub(r'[^\d.]', '', val)
        if val_digits and val_digits in re.sub(r'[^\d.]', '', full_text):
            entity["source_match"] = True
            entity["value_normalized"] = val_digits
            return entity
        entity["source_match"] = False
        return entity

    def _compute_confidence(self, entity: Dict[str, Any]) -> float:
        method = entity.get("method", "").lower()
        base = 0.5
        if method == "regex":
            base = self.REGEX_CONFIDENCE
        elif method == "spacy":
            base = self.SPACY_CONFIDENCE
        elif method == "llm":
            base = self.LLM_CONFIDENCE
        else:
            try:
                base = float(entity.get("confidence", base))
            except Exception:
                base = base
        if entity.get("source_match"):
            base = min(1.0, base + 0.05)
        if base < 0.7:
            base = 0.7
        if base > 1.0:
            base = 1.0
        return round(base, 2)

    # -------------------------
    # LLM fallback
    # -------------------------
    async def _call_llm_for_missing(self, text: str, missing_types: List[str]) -> List[Dict[str, Any]]:
        if not self._gemini:
            logger.debug("No Gemini client available for LLM fallback.")
            return []
        excerpt = text if len(text) <= 2000 else text[:2000]
        prompt = ENTITY_EXTRACTION_PROMPT.format(document_text=excerpt, category="GENERAL")
        if missing_types:
            prompt += "\n\nTARGET_TYPES: " + ", ".join([t.upper() for t in missing_types])
        loop = asyncio.get_event_loop()
        def sync_call():
            try:
                return self._gemini.generate_text(prompt=prompt, temperature=0.0, json_mode=True, timeout=10, max_retries=1)
            except Exception as e:
                logger.debug("Gemini call exception: %s", e)
                return {}
        response = await loop.run_in_executor(self._executor, sync_call)
        raw_entities: List[Dict[str, Any]] = []
        try:
            if isinstance(response, dict):
                if "entities" in response and isinstance(response["entities"], list):
                    raw_entities = response["entities"]
                elif "data" in response and isinstance(response["data"], dict) and "entities" in response["data"]:
                    raw_entities = response["data"]["entities"]
                elif "raw_text" in response:
                    try:
                        parsed = json.loads(response["raw_text"])
                        if "entities" in parsed:
                            raw_entities = parsed["entities"]
                    except Exception:
                        raw_entities = []
            else:
                raw_entities = []
        except Exception as e:
            logger.debug("LLM response parsing error: %s", e)
            raw_entities = []
        normalized = []
        for r in raw_entities:
            try:
                t = r.get("type") or r.get("entity_type") or r.get("label")
                v = r.get("value") or r.get("text") or r.get("name")
                ctx = r.get("context") or r.get("evidence") or None
                conf = r.get("confidence", None)
                if not t or not v:
                    continue
                t_up = str(t).strip().upper()
                try:
                    conf_val = float(conf) if conf is not None else float(self.LLM_CONFIDENCE)
                except Exception:
                    conf_val = float(self.LLM_CONFIDENCE)
                if conf_val < 0.7:
                    conf_val = 0.7
                if conf_val > 1.0:
                    conf_val = 1.0
                normalized.append({"type": t_up, "value": str(v).strip(), "confidence": round(conf_val, 2), "method": "llm", "context": ctx})
            except Exception:
                continue
        return normalized

    # -------------------------
    # Post-processing helpers (new & improved)
    # -------------------------
    def _normalize_whitespace(self, text: str) -> str:
        if not text:
            return text
        t = re.sub(r'[\r\n\t]+', ' ', text)
        t = re.sub(r'\s{2,}', ' ', t)
        return t.strip()

    def _amount_to_crore(self, s: str) -> Optional[float]:
        """Parse numeric portion and convert to crores where possible for dedupe."""
        if not s:
            return None
        s2 = s.replace(',', '').lower()
        m = re.search(r'([\d]+(?:\.\d+)?)', s2)
        if not m:
            return None
        try:
            num = float(m.group(1))
        except Exception:
            return None
        if 'crore' in s2:
            return num
        if 'lakh' in s2:
            return num / 100.0
        if 'thousand' in s2:
            return num / 100000.0
        if num >= 1000:
            # heuristic: treat as rupees -> convert to crore
            return num / 1e5
        return num

    def _reclassify_building_names(self, ent: Entity) -> Entity:
        v = (ent.value or "").lower()
        if any(k in v for k in self._BUILDING_KEYWORDS):
            ent.type = "ORGANIZATION"
        return ent

    def _canonicalize_org_name(self, name: str) -> str:
        if not name:
            return ""
        n = re.sub(r'[\.,]+', '', name.strip().lower())
        n = re.sub(r'\s+', ' ', n)
        for k, v in self._CANONICAL_ORGS.items():
            if k in n:
                return v
        return n.upper()

    def _dedupe_key(self, ent: Entity) -> str:
        val = (ent.normalized_value or ent.value or "").strip().lower()
        val = re.sub(r'\s+', ' ', val)
        return f"{(ent.type or '').upper()}::{val}"

    def _merge_organizations(self, ents: List[Entity]) -> List[Entity]:
        """
        Merge organization entities by canonicalization and by substring heuristics.
        Keep the highest-confidence entity when conflicts exist.
        """
        orgs = [e for e in ents if (e.type or "").upper() == "ORGANIZATION"]
        others = [e for e in ents if (e.type or "").upper() != "ORGANIZATION"]

        # canonicalize names and keep best confidence per canonical key
        by_canonical: Dict[str, Entity] = {}
        for o in orgs:
            key = self._canonicalize_org_name(o.value)
            existing = by_canonical.get(key)
            if not existing or (o.confidence and o.confidence > existing.confidence):
                # store canonical representation
                o.value = key
                by_canonical[key] = o

        # remove shorter substrings when a longer canonical name exists
        final_orgs = list(by_canonical.values())
        final_orgs_sorted = sorted(final_orgs, key=lambda x: len(x.value or ""), reverse=True)
        to_keep = []
        seen = set()
        for a in final_orgs_sorted:
            keya = (a.value or "").strip().lower()
            if any(keya in s for s in seen):
                continue
            seen.add(keya)
            to_keep.append(a)

        return others + to_keep

    # -------------------------
    # Post-processing pipeline (replaced with improved implementation)
    # -------------------------
    def _clean_trailing(self, text: str) -> str:
        t = (text or "").strip()
        t = self._TRAILING_RE.sub('', t).strip()
        return t.strip(' ,;:')

    def _normalize_amount(self, s: str) -> Optional[Dict[str, Any]]:
        if not s:
            return None
        s2 = s.replace(',', '')
        m = self._AMT_RE.search(s2)
        if not m:
            return None
        try:
            num = float(m.group('num'))
        except Exception:
            return None
        unit = (m.group('unit') or '').lower()
        return {"value": num, "unit": unit or None, "original": s.strip()}

    def _is_phone(self, s: str) -> bool:
        return bool(self._PHONE_RE.search(s))

    def _is_noisy_token(self, s: str) -> bool:
        if not s:
            return True
        s2 = s.strip().lower()
        if len(s2) < 3:
            return True
        if s2 in self._BAD_TOKENS:
            return True
        if re.fullmatch(r'[\W_]+', s2):
            return True
        # isolated uppercase abbreviation length <=2
        if s2.isalpha() and len(s2) <= 2:
            return True
        return False

    def _postprocess_entities_raw(self, raw_entities: List[Dict[str, Any]], full_text: str) -> List[Entity]:
        """
        Convert raw dict entities -> cleaned Entity objects with:
        - whitespace normalization
        - noisy token filtering
        - phone/duration reclassifications
        - amount normalization + dedupe
        - organization canonicalization + merge
        - final dedupe by (type,value) keeping highest-confidence
        """
        processed: List[Entity] = []

        # Convert raw dicts -> Entity objects with basic cleaning
        for raw in raw_entities:
            try:
                rtype = str(raw.get("type", "")).upper().strip()
                value = str(raw.get("value", "")).strip()
                if not rtype or not value:
                    continue

                # clean trailing tokens and normalize whitespace
                value = self._clean_trailing(value)
                value = self._normalize_whitespace(value)

                # early noisy token filter
                if self._is_noisy_token(value):
                    continue

                # phone reclassification: sometimes OCR+LLM put phone under DATE
                if self._is_phone(value) and rtype == "DATE":
                    rtype = "PHONE"

                # duration detection: convert date-like "four years" -> DURATION
                if self._DURATION_RE.search(value) and rtype == "DATE":
                    rtype = "DURATION"

                # grounding / source match to nudge confidence if needed
                grounded = self._ground_entity({"value": value}, full_text)
                source_match = grounded.get("source_match", False)

                # confidence heuristics
                conf = raw.get("confidence", None)
                if conf is None:
                    conf = self._compute_confidence({"method": raw.get("method", ""), "source_match": source_match})
                else:
                    try:
                        conf = float(conf)
                        if conf < 0.7:
                            conf = 0.7
                        if conf > 1.0:
                            conf = 1.0
                    except Exception:
                        conf = self._compute_confidence({"method": raw.get("method", ""), "source_match": source_match})

                ent = Entity(
                    type=rtype,
                    value=value,
                    confidence=round(conf, 2),
                    context=raw.get("context"),
                    normalized_value=grounded.get("value_normalized"),
                    position=raw.get("position")
                )

                # reclassify building names to ORGANIZATION
                ent = self._reclassify_building_names(ent)

                processed.append(ent)
            except Exception as e:
                logger.debug("Postprocess conversion error: %s - raw=%s", e, raw)
                continue

        # Normalize & dedupe AMOUNTs by numeric value (crores heuristic)
        amounts = [e for e in processed if (e.type or "").upper() == "AMOUNT"]
        non_amounts = [e for e in processed if (e.type or "").upper() != "AMOUNT"]
        normalized_amounts: Dict[str, Entity] = {}
        for a in amounts:
            try:
                amt_val = self._amount_to_crore(a.value)
                if amt_val is not None:
                    key = f"AMT::{round(amt_val, 6)}"
                    a.normalized_value = str(amt_val)
                else:
                    key = f"AMT::raw::{a.value.strip().lower()}"
                    a.normalized_value = a.value
                existing = normalized_amounts.get(key)
                if not existing or (a.confidence and a.confidence > existing.confidence):
                    normalized_amounts[key] = a
            except Exception:
                # fallback to raw string as key
                key = f"AMT::raw::{a.value.strip().lower()}"
                existing = normalized_amounts.get(key)
                if not existing or (a.confidence and a.confidence > existing.confidence):
                    normalized_amounts[key] = a

        processed = non_amounts + list(normalized_amounts.values())

        # Merge & canonicalize organizations
        processed = self._merge_organizations(processed)

        # Final dedupe by (type, normalized_value|value) keep highest-confidence
        dedup_map: Dict[str, Entity] = {}
        for ent in processed:
            val_for_key = (ent.normalized_value or ent.value or "").strip().lower()
            val_for_key = re.sub(r'\s+', ' ', val_for_key)
            key = f"{(ent.type or '').upper()}::{val_for_key}"
            existing = dedup_map.get(key)
            if not existing:
                dedup_map[key] = ent
            else:
                try:
                    if float(ent.confidence or 0) > float(existing.confidence or 0):
                        dedup_map[key] = ent
                except Exception:
                    dedup_map[key] = ent

        final_entities = list(dedup_map.values())

        # Final normalization: uppercase ORG values, collapse whitespace for values
        for e in final_entities:
            e.value = self._normalize_whitespace(e.value)
            if (e.type or "").upper() == "ORGANIZATION" and e.value:
                # ensure canonical case for organizations
                e.value = e.value.upper()

        # sort by confidence desc then type
        final_entities.sort(key=lambda x: (-float(x.confidence or 0.0), x.type or ""))

        return final_entities

    # -------------------------
    # Public API: async extract
    # -------------------------
    async def extract(self, text: str, category: Optional[str] = None, entity_types: Optional[List[str]] = None, include_summary: bool = True, pages_text: Optional[List[str]] = None) -> ExtractionResult:
        truncated_text = text[:40000] if len(text) > 40000 else text
        types_to_extract: Optional[Set[str]] = None
        if entity_types:
            types_to_extract = {t.strip().upper() for t in entity_types if t}

        cached = await self._get_from_cache(truncated_text)
        if cached:
            logger.info("Extraction cache hit")
            return cached

        # Deterministic extraction
        if pages_text:
            loop = asyncio.get_event_loop()
            tasks = [loop.run_in_executor(self._executor, self._deterministic_extract, ptext, types_to_extract) for ptext in pages_text]
            page_results = await asyncio.gather(*tasks)
            det_entities: List[Dict[str, Any]] = []
            for pr in page_results:
                det_entities.extend(pr)
        else:
            det_entities = await self._parallel_deterministic(truncated_text, types_to_extract)

        logger.info("Deterministic extraction found %d raw entities", len(det_entities))

        # If enough deterministic entities found, skip LLM
        if len(det_entities) >= self.MIN_DETERMINISTIC_ENTITIES_TO_SKIP_LLM:
            raw_entities = det_entities
        else:
            found_types = {e.get("type", "").upper() for e in det_entities}
            if types_to_extract:
                target_types = list(types_to_extract - found_types)
            else:
                candidate = [t for t in ("DATE", "ORGANIZATION", "PERSON", "AMOUNT") if t not in found_types]
                target_types = candidate[:3]
            try:
                llm_entities = await self._call_llm_for_missing(truncated_text, target_types)
            except Exception as e:
                logger.debug("LLM fallback error: %s", e)
                llm_entities = []
            raw_entities = det_entities.copy()
            llm_seen = {(e.get("type","").upper(), e.get("value","").lower()) for e in raw_entities}
            for le in llm_entities:
                key = (le.get("type","").upper(), le.get("value","").lower())
                if key not in llm_seen:
                    raw_entities.append(le)
                    llm_seen.add(key)

        # Post-process raw entities
        final_entities = self._postprocess_entities_raw(raw_entities, truncated_text)

        # Build key information placeholder
        key_info = KeyInformation(primary_subject=None, action_required=False, deadline=None, responsible_party=None)

        summary_text = None
        if include_summary:
            summary_text = (truncated_text[:300] + "...") if len(truncated_text) > 300 else truncated_text

        result = ExtractionResult(entities=final_entities, summary=summary_text, key_information=key_info)

        try:
            await self._set_cache(truncated_text, result)
        except Exception as e:
            logger.debug("Cache set failed: %s", e)

        logger.info("ExtractorFast: returning %d entities after postprocessing", len(final_entities))
        return result

# -------------------------
# Lazy singleton creation (safe for uvicorn reload)
# -------------------------
_extractorf_instance: Optional[ExtractorFast] = None

async def _get_extractor_instance() -> ExtractorFast:
    global _extractorf_instance
    if _extractorf_instance is not None:
        return _extractorf_instance
    loop = asyncio.get_event_loop()
    def _construct():
        return ExtractorFast()
    _extractorf_instance = await loop.run_in_executor(None, _construct)
    return _extractorf_instance

async def extract_entities_fast(text: str, category: Optional[str] = None, entity_types: Optional[List[str]] = None, include_summary: bool = True, pages_text: Optional[List[str]] = None) -> ExtractionResult:
    inst = await _get_extractor_instance()
    return await inst.extract(text=text, category=category, entity_types=entity_types, include_summary=include_summary, pages_text=pages_text)
