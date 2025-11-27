"""
Priority Scoring Service.
Calculates document priority based on content, urgency, and context.
"""

import logging
import re
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta

from ..models.gemini_client import get_gemini_client
from ..config.prompts import get_prompt
from ..config.settings import KMRLConstants
from ..schemas.responses import PriorityResult, UrgencyFactor

logger = logging.getLogger(__name__)


class ScorerService:
    """
    Priority scoring service using AI and rule-based analysis.

    Scoring factors:
    - Urgency keywords
    - Deadline proximity
    - Document category weight
    - Safety/compliance implications
    - Sender importance
    """

    # Category base weights (1-10)
    CATEGORY_WEIGHTS = {
        "SAFETY": 8,
        "REGULATORY": 7,
        "LEGAL": 7,
        "FINANCIAL": 6,
        "ENGINEERING": 5,
        "OPERATIONAL": 5,
        "MAINTENANCE": 4,
        "HR": 4,
    }

    def __init__(self):
        self.gemini = get_gemini_client()
        self.high_urgency_keywords = set(KMRLConstants.HIGH_URGENCY_KEYWORDS)
        self.safety_keywords = set(KMRLConstants.SAFETY_KEYWORDS)

    async def score(
        self,
        text: str,
        category: Optional[str] = None,
        entities: Optional[Dict[str, Any]] = None,
        deadline_context: Optional[str] = None
    ) -> PriorityResult:
        """
        Calculate priority score for document.

        Args:
            text: Document text
            category: Document category
            entities: Pre-extracted entities
            deadline_context: Additional deadline information

        Returns:
            PriorityResult with score, level, and factors
        """
        # Step 1: Rule-based pre-scoring
        rule_score, rule_factors = self._rule_based_scoring(
            text=text,
            category=category
        )

        # Step 2: AI-based analysis
        ai_result = await self._ai_scoring(
            text=text,
            category=category,
            entities=entities
        )

        # Step 3: Combine scores (60% AI, 40% rules)
        ai_score = ai_result.get("priority_score", 5)
        final_score = int(round(ai_score * 0.6 + rule_score * 0.4))
        final_score = max(1, min(10, final_score))  # Clamp to 1-10

        # Determine priority level
        priority_level = self._score_to_level(final_score)

        # Combine factors
        all_factors = rule_factors + [
            UrgencyFactor(
                factor=f.get("factor", ""),
                weight=f.get("weight", 0.0),
                evidence=f.get("evidence")
            )
            for f in ai_result.get("urgency_factors", [])
        ]

        # Determine routing
        routing = self._determine_routing(
            category=category,
            priority_level=priority_level,
            entities=entities
        )

        result = PriorityResult(
            priority_score=final_score,
            priority_level=priority_level,
            urgency_factors=all_factors,
            deadline_detected=ai_result.get("deadline_detected"),
            action_required=ai_result.get("action_required", False),
            recommended_routing=routing,
            escalation_needed=final_score >= 9,
            reasoning=ai_result.get("reasoning")
        )

        logger.info(f"Priority score: {final_score}/10 ({priority_level})")

        return result

    def _rule_based_scoring(
        self,
        text: str,
        category: Optional[str]
    ) -> tuple[int, List[UrgencyFactor]]:
        """
        Calculate rule-based priority score.

        Returns:
            Tuple of (score, factors)
        """
        score = 5  # Base score
        factors = []
        text_lower = text.lower()

        # Factor 1: Category weight
        if category:
            category_weight = self.CATEGORY_WEIGHTS.get(category.upper(), 5)
            score = category_weight
            factors.append(UrgencyFactor(
                factor=f"Category: {category}",
                weight=0.3,
                evidence=f"Base weight: {category_weight}"
            ))

        # Factor 2: Urgency keywords
        urgency_count = sum(1 for kw in self.high_urgency_keywords if kw in text_lower)
        if urgency_count > 0:
            urgency_boost = min(3, urgency_count)
            score += urgency_boost
            factors.append(UrgencyFactor(
                factor="Urgency keywords detected",
                weight=0.25,
                evidence=f"Found {urgency_count} urgency keywords"
            ))

        # Factor 3: Safety keywords
        safety_count = sum(1 for kw in self.safety_keywords if kw in text_lower)
        if safety_count > 0:
            safety_boost = min(2, safety_count)
            score += safety_boost
            factors.append(UrgencyFactor(
                factor="Safety-related content",
                weight=0.2,
                evidence=f"Found {safety_count} safety keywords"
            ))

        # Factor 4: Date/deadline detection
        deadline_patterns = [
            r'deadline[:\s]+(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})',
            r'due[:\s]+(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})',
            r'by\s+(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})',
        ]

        for pattern in deadline_patterns:
            if re.search(pattern, text_lower):
                score += 1
                factors.append(UrgencyFactor(
                    factor="Deadline mentioned",
                    weight=0.15,
                    evidence="Date pattern detected in document"
                ))
                break

        # Clamp score
        score = max(1, min(10, score))

        return score, factors

    async def _ai_scoring(
        self,
        text: str,
        category: Optional[str],
        entities: Optional[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Get AI-based priority analysis."""
        # Truncate text
        max_length = 6000
        truncated_text = text[:max_length] if len(text) > max_length else text

        # Build prompt
        prompt = get_prompt(
            "priority",
            document_text=truncated_text,
            category=category or "UNKNOWN",
            entities=str(entities) if entities else "Not extracted"
        )

        try:
            response = await self.gemini.generate_text(
                prompt=prompt,
                temperature=0.1,
                json_mode=True
            )
            return response
        except Exception as e:
            logger.warning(f"AI scoring failed, using fallback: {e}")
            return {
                "priority_score": 5,
                "urgency_factors": [],
                "action_required": False
            }

    def _score_to_level(self, score: int) -> str:
        """Convert numeric score to priority level."""
        if score >= 9:
            return "CRITICAL"
        elif score >= 7:
            return "HIGH"
        elif score >= 4:
            return "MEDIUM"
        elif score >= 2:
            return "LOW"
        else:
            return "ROUTINE"

    def _determine_routing(
        self,
        category: Optional[str],
        priority_level: str,
        entities: Optional[Dict[str, Any]]
    ) -> List[str]:
        """Determine recommended routing based on document characteristics."""
        routing = []

        # Category-based routing
        category_routing = {
            "SAFETY": ["SAFETY_OFFICER", "OPERATIONS_MANAGER"],
            "REGULATORY": ["COMPLIANCE_OFFICER", "LEGAL"],
            "FINANCIAL": ["FINANCE_OFFICER"],
            "ENGINEERING": ["ENGINEERING_MANAGER"],
            "MAINTENANCE": ["MAINTENANCE_SUPERVISOR"],
            "HR": ["HR_MANAGER"],
            "LEGAL": ["LEGAL_OFFICER", "COMPLIANCE_OFFICER"],
            "OPERATIONAL": ["OPERATIONS_MANAGER"],
        }

        if category:
            routing.extend(category_routing.get(category.upper(), ["GENERAL_ADMIN"]))

        # Priority-based escalation
        if priority_level in ["CRITICAL", "HIGH"]:
            if "EXECUTIVE_DIRECTOR" not in routing:
                routing.append("EXECUTIVE_DIRECTOR")

        return routing[:3]  # Max 3 routing targets

    async def batch_score(
        self,
        documents: List[Dict[str, str]]
    ) -> List[PriorityResult]:
        """
        Score multiple documents.

        Args:
            documents: List of dicts with 'text' and optional 'category'

        Returns:
            List of PriorityResults
        """
        import asyncio

        tasks = [
            self.score(
                text=doc.get("text", ""),
                category=doc.get("category")
            )
            for doc in documents
        ]

        return await asyncio.gather(*tasks, return_exceptions=True)
