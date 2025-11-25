# filepath: d:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\ai-service\src\services\classifier.py
"""
Document Classification Service.
Classifies documents into KMRL categories using Gemini AI.
"""

import logging
from typing import Optional, List, Dict, Any

from ..models.gemini_client import get_gemini_client
from ..config.prompts import get_prompt
from ..config.settings import KMRLConstants
from ..schemas.responses import ClassificationResult

logger = logging.getLogger(__name__)


class ClassifierService:
    """
    Document classifier using Gemini AI.

    Features:
    - Multi-category classification
    - Confidence scoring
    - Language detection (English/Malayalam)
    - Keyword extraction
    """

    def __init__(self):
        self.gemini = get_gemini_client()
        self.valid_categories = set(KMRLConstants.DOCUMENT_CATEGORIES)

    async def classify(
        self,
        text: str,
        language_hint: Optional[str] = None,
        include_reasoning: bool = True
    ) -> ClassificationResult:
        """
        Classify document text into KMRL categories.

        Args:
            text: Document text to classify
            language_hint: Optional language hint (en/ml/mixed)
            include_reasoning: Whether to include classification reasoning

        Returns:
            ClassificationResult with category, confidence, and metadata
        """
        # Truncate very long texts
        max_length = 8000  # Keep within context limits
        truncated_text = text[:max_length] if len(text) > max_length else text

        # Add language context if provided
        context = ""
        if language_hint:
            context = f"\nNote: Document appears to be in {language_hint} language."

        # Build prompt
        prompt = get_prompt(
            "classification",
            document_text=truncated_text + context
        )

        # Get AI classification
        response = await self.gemini.generate_text(
            prompt=prompt,
            temperature=0.1,  # Low temperature for consistent classification
            json_mode=True
        )

        # Validate and normalize response
        category = response.get("category", "OPERATIONAL").upper()
        if category not in self.valid_categories:
            logger.warning(f"Invalid category '{category}', defaulting to OPERATIONAL")
            category = "OPERATIONAL"

        # Build result
        result = ClassificationResult(
            category=category,
            subcategory=response.get("subcategory"),
            confidence=min(1.0, max(0.0, response.get("confidence", 0.8))),
            reasoning=response.get("reasoning") if include_reasoning else None,
            keywords_found=response.get("keywords_found", []),
            language_detected=response.get("language_detected", "en"),
            alternative_categories=self._get_alternative_categories(response)
        )

        logger.info(f"Classified as {category} with {result.confidence:.2%} confidence")

        return result

    def _get_alternative_categories(self, response: Dict[str, Any]) -> Optional[List[Dict[str, Any]]]:
        """Extract alternative category suggestions if present."""
        alternatives = response.get("alternative_categories", [])
        if alternatives:
            return [
                {"category": alt.get("category"), "confidence": alt.get("confidence")}
                for alt in alternatives[:3]  # Top 3 alternatives
            ]
        return None

    async def batch_classify(
        self,
        texts: List[str],
        parallel: bool = True
    ) -> List[ClassificationResult]:
        """
        Classify multiple documents.

        Args:
            texts: List of document texts
            parallel: Whether to process in parallel

        Returns:
            List of ClassificationResults
        """
        import asyncio

        if parallel:
            tasks = [self.classify(text) for text in texts]
            return await asyncio.gather(*tasks, return_exceptions=True)
        else:
            results = []
            for text in texts:
                result = await self.classify(text)
                results.append(result)
            return results
