"""
Unified AI Pipeline Service - Single LLM call for all AI processing.
Combines Entity Extraction + Priority Scoring + Summarization into ONE Gemini API call.
Reduces 3 API calls (~30s) to 1 API call (~10s) - 20 second time savings!
"""

import logging
import json
from typing import Dict, Any, Optional

from ..models.gemini_client import get_gemini_client
from ..schemas.responses import ExtractionResult, Entity, KeyInformation, PriorityResult, SummaryResult, ActionItem, UrgencyFactor

logger = logging.getLogger(__name__)


class UnifiedAIPipeline:
    """
    ⚡ OPTIMIZED: Single Gemini call for all AI processing tasks.
    
    Combines:
    - Entity Extraction (persons, orgs, locations, dates, amounts, document IDs)
    - Priority Scoring (1-10 based on urgency, importance, deadlines)
    - Summarization (executive summary, key points, action items)
    
    Into ONE structured JSON response from Gemini.
    """
    
    def __init__(self):
        self.gemini = get_gemini_client()
    
    def _build_unified_prompt(
        self,
        text: str,
        category: str,
        entity_types: Optional[list] = None
    ) -> str:
        """Build comprehensive prompt for all AI tasks in one call."""
        
        entity_types_str = ", ".join(entity_types) if entity_types else "PERSON, ORGANIZATION, LOCATION, DATE, AMOUNT, DOCUMENT_ID"
        
        prompt = f"""You are an intelligent document analysis AI. Analyze the following document and provide a comprehensive structured analysis.

DOCUMENT CATEGORY: {category}

DOCUMENT TEXT:
{text}

YOUR TASK:
Provide a complete analysis in the following JSON structure. Be thorough and accurate.

{{
  "entities": [
    {{
      "type": "PERSON|ORGANIZATION|LOCATION|DATE|AMOUNT|DOCUMENT_ID",
      "value": "extracted entity value",
      "confidence": 0.0-1.0,
      "context": "surrounding context (optional)"
    }}
  ],
  "key_information": {{
    "primary_subject": "main topic/subject of document",
    "action_required": true/false,
    "deadline": "any deadline mentioned (ISO format if possible)",
    "responsible_party": "person/org responsible for action"
  }},
  "priority": {{
    "score": 1-10,
    "level": "LOW|MEDIUM|HIGH|CRITICAL",
    "reasoning": "why this priority level",
    "urgency_factors": [
      {{
        "factor": "factor name/description",
        "weight": 0.0-1.0,
        "evidence": "specific evidence from document"
      }}
    ],
    "deadline_proximity": "IMMEDIATE|URGENT|MODERATE|NOT_URGENT"
  }},
  "summary": {{
    "executive_summary": "2-3 sentence overview",
    "key_points": ["point 1", "point 2", "point 3"],
    "action_items": [
      {{
        "action": "what needs to be done",
        "priority": "HIGH|MEDIUM|LOW",
        "deadline": "deadline if any",
        "assignee": "who should do it"
      }}
    ]
  }}
}}

EXTRACTION GUIDELINES:
1. ENTITIES: Extract all {entity_types_str} with high confidence
   - PERSON: Full names, titles (Mr./Dr./Shri, etc.)
   - ORGANIZATION: Companies, government bodies, departments
   - LOCATION: Cities, addresses, stations, places
   - DATE: Any dates, deadlines, timestamps
   - AMOUNT: Monetary values with currency (Rs./₹)
   - DOCUMENT_ID: Reference numbers, document codes
   
2. PRIORITY SCORING (1-10):
   - 9-10: CRITICAL - Immediate action required, hard deadlines
   - 7-8: HIGH - Important, time-sensitive
   - 5-6: MEDIUM - Standard priority
   - 3-4: LOW - Routine, no urgency
   - 1-2: MINIMAL - Informational only
   
   Consider:
   - Urgency/deadlines mentioned
   - Safety/compliance issues
   - Financial impact
   - Operational impact
   - Stakeholder importance

3. SUMMARIZATION:
   - Executive summary: Concise overview for quick understanding
   - Key points: 3-5 most important facts
   - Action items: Specific tasks with priorities and deadlines

RESPOND ONLY WITH VALID JSON. No markdown, no explanations, just the JSON object.
"""
        return prompt
    
    async def process_all(
        self,
        text: str,
        category: str = "GENERAL",
        entity_types: Optional[list] = None
    ) -> Dict[str, Any]:
        """
        ⚡ Single API call for all AI processing.
        
        Args:
            text: Document text to analyze
            category: Document category (OPERATIONAL, ADMINISTRATIVE, etc.)
            entity_types: Specific entity types to extract (None = all)
            
        Returns:
            Dict with extraction_result, priority_result, summary_result
        """
        
        # Truncate text to avoid token limits
        max_length = 4000
        truncated_text = text[:max_length] if len(text) > max_length else text
        
        logger.info(f"🚀 Starting unified AI pipeline for {category} document ({len(truncated_text)} chars)")
        
        # Build comprehensive prompt
        prompt = self._build_unified_prompt(truncated_text, category, entity_types)
        
        # Single Gemini API call for everything
        try:
            response = await self.gemini.generate_text(
                prompt=prompt,
                temperature=0.2,
                json_mode=True,
                timeout=30  # Slightly longer timeout for comprehensive analysis
            )
            
            logger.info(f"✅ Unified AI pipeline completed, parsing results...")
            
            # Parse and structure results
            return self._parse_unified_response(response)
            
        except Exception as e:
            logger.error(f"❌ Unified AI pipeline failed: {e}")
            raise
    
    def _parse_unified_response(self, response: Dict[str, Any]) -> Dict[str, Any]:
        """Parse the unified response into separate result objects."""
        
        # Extract entities
        raw_entities = response.get("entities", [])
        entities = []
        
        for raw_entity in raw_entities:
            if not isinstance(raw_entity, dict):
                continue
                
            entity_type = raw_entity.get("type", "").upper()
            value = raw_entity.get("value", "")
            
            if not value or not entity_type:
                continue
            
            entity = Entity(
                type=entity_type,
                value=value,
                confidence=float(raw_entity.get("confidence", 0.85)),
                context=raw_entity.get("context"),
                normalized_value=raw_entity.get("normalized_value"),
                position=raw_entity.get("position")
            )
            entities.append(entity)
        
        logger.info(f"   📊 Extracted {len(entities)} entities")
        
        # Extract key information
        key_info_raw = response.get("key_information", {})
        key_info = KeyInformation(
            primary_subject=key_info_raw.get("primary_subject"),
            action_required=bool(key_info_raw.get("action_required", False)),
            deadline=key_info_raw.get("deadline"),
            responsible_party=key_info_raw.get("responsible_party")
        )
        
        # Extract priority with robust error handling
        priority_raw = response.get("priority", {})
        
        try:
            # Parse urgency factors
            urgency_factors = []
            for uf_raw in priority_raw.get("urgency_factors", []):
                if isinstance(uf_raw, dict):
                    try:
                        urgency_factors.append(UrgencyFactor(
                            factor=uf_raw.get("factor", ""),
                            weight=float(uf_raw.get("weight", 0.5)),
                            evidence=uf_raw.get("evidence")
                        ))
                    except Exception as e:
                        logger.warning(f"   ⚠️ Skipping invalid urgency factor: {e}")
                elif isinstance(uf_raw, str):
                    # Handle legacy string format
                    urgency_factors.append(UrgencyFactor(
                        factor=uf_raw,
                        weight=0.5,
                        evidence=None
                    ))
            
            priority_result = PriorityResult(
                priority_score=int(priority_raw.get("score", 5)),
                priority_level=priority_raw.get("level", "MEDIUM"),
                reasoning=priority_raw.get("reasoning", ""),
                urgency_factors=urgency_factors,
                deadline_detected=priority_raw.get("deadline"),
                action_required=bool(priority_raw.get("action_required", False)),
                recommended_routing=priority_raw.get("recommended_routing", []),
                escalation_needed=bool(priority_raw.get("escalation_needed", False))
            )
        except Exception as e:
            logger.error(f"   ❌ Priority parsing failed: {e}")
            raise  # Re-raise to fail fast during testing
        
        logger.info(f"   ⚡ Priority: {priority_result.priority_score}/10 ({priority_result.priority_level})")
        
        # Extract summary with robust error handling
        summary_raw = response.get("summary", {})
        
        try:
            action_items = []
            for action_raw in summary_raw.get("action_items", []):
                if isinstance(action_raw, dict):
                    try:
                        action = ActionItem(
                            action=action_raw.get("action", ""),
                            priority=action_raw.get("priority", "MEDIUM"),
                            deadline=action_raw.get("deadline"),
                            assignee=action_raw.get("assignee")  # Fixed: was assigned_to
                        )
                        action_items.append(action)
                    except Exception as e:
                        logger.warning(f"   ⚠️ Skipping invalid action item: {e}")
            
            summary_result = SummaryResult(
                executive_summary=summary_raw.get("executive_summary", ""),
                key_points=summary_raw.get("key_points", []),
                action_items=action_items,
                important_dates=[]  # Fixed: SummaryResult expects this, not word_count
            )
        except Exception as e:
            logger.error(f"   ❌ Summary parsing failed: {e}")
            raise  # Re-raise to fail fast during testing
        
        logger.info(f"   📝 Summary: {len(summary_result.key_points)} key points, {len(action_items)} actions")
        
        # Build extraction result
        extraction_result = ExtractionResult(
            entities=entities,
            summary=summary_raw.get("executive_summary"),
            key_information=key_info
        )
        
        return {
            "extraction_result": extraction_result,
            "priority_result": priority_result,
            "summary_result": summary_result
        }


# Singleton instance
_unified_pipeline: Optional[UnifiedAIPipeline] = None

def get_unified_pipeline() -> UnifiedAIPipeline:
    """Get unified AI pipeline singleton."""
    global _unified_pipeline
    if not _unified_pipeline:
        _unified_pipeline = UnifiedAIPipeline()
    return _unified_pipeline
