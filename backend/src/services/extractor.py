"""
extractor.py

Thin wrapper that delegates to extractor_fast.extract_entities_fast to preserve
the original ExtractorService API while using the optimized implementation.
"""

from typing import List, Optional
from .extractor_fast import extract_entities_fast
from ..schemas.responses import ExtractionResult, Entity

class ExtractorService:
    async def extract(self, text: str, category: Optional[str] = None, entity_types: Optional[List[str]] = None, include_summary: bool = True) -> ExtractionResult:
        """
        Extract entities using the optimized extractor.
        """
        return await extract_entities_fast(text=text, category=category, entity_types=entity_types, include_summary=include_summary)

    async def extract_specific(self, text: str, entity_type: str) -> List[Entity]:
        result = await self.extract(text=text, entity_types=[entity_type], include_summary=False)
        return result.entities
