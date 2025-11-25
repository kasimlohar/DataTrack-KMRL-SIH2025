"""
Document Summarization Service.
Generates executive summaries, key points, and action items.
"""

import logging
from typing import Optional, List

from ..models.gemini_client import get_gemini_client
from ..config.prompts import get_prompt
from ..schemas.responses import SummaryResult, ActionItem, ImportantDate

logger = logging.getLogger(__name__)


class SummarizerService:
    """
    Document summarization service using Gemini AI.

    Generates:
    - Executive summary
    - Key points
    - Action items
    - Important dates
    """

    def __init__(self):
        self.gemini = get_gemini_client()

    async def summarize(
        self,
        text: str,
        category: Optional[str] = None,
        priority: Optional[int] = None,
        max_length: int = 500,
        include_action_items: bool = True
    ) -> SummaryResult:
        """
        Generate document summary.

        Args:
            text: Document text
            category: Document category
            priority: Priority score (1-10)
            max_length: Maximum summary length
            include_action_items: Whether to extract action items

        Returns:
            SummaryResult with summary, key points, and action items
        """
        # Truncate for context limits
        max_input = 10000
        truncated_text = text[:max_input] if len(text) > max_input else text

        # Build prompt
        prompt = get_prompt(
            "summarization",
            document_text=truncated_text,
            category=category or "UNKNOWN",
            priority=priority or "Not scored"
        )

        # Get AI summary
        response = await self.gemini.generate_text(
            prompt=prompt,
            temperature=0.3,  # Slightly higher for creative summarization
            json_mode=True
        )

        # Parse action items
        action_items = []
        if include_action_items:
            for item in response.get("action_items", []):
                action_items.append(ActionItem(
                    action=item.get("action", ""),
                    assignee=item.get("assignee"),
                    deadline=item.get("deadline"),
                    priority=item.get("priority")
                ))

        # Parse important dates
        important_dates = [
            ImportantDate(
                date=date.get("date", ""),
                description=date.get("description", "")
            )
            for date in response.get("important_dates", [])
        ]

        # Truncate summary if needed
        executive_summary = response.get("executive_summary", "")
        if len(executive_summary) > max_length:
            executive_summary = executive_summary[:max_length - 3] + "..."

        result = SummaryResult(
            executive_summary=executive_summary,
            key_points=response.get("key_points", [])[:7],  # Max 7 key points
            action_items=action_items,
            important_dates=important_dates,
            document_language=response.get("document_language", "en")
        )

        logger.info(f"Generated summary with {len(result.key_points)} key points, {len(action_items)} actions")

        return result

    async def quick_summary(
        self,
        text: str,
        sentences: int = 2
    ) -> str:
        """
        Generate a quick one-line summary.

        Args:
            text: Document text
            sentences: Number of sentences

        Returns:
            Short summary string
        """
        result = await self.summarize(
            text=text,
            max_length=200,
            include_action_items=False
        )
        return result.executive_summary

    async def extract_action_items_only(
        self,
        text: str
    ) -> List[ActionItem]:
        """
        Extract only action items from document.

        Args:
            text: Document text

        Returns:
            List of ActionItems
        """
        result = await self.summarize(
            text=text,
            include_action_items=True
        )
        return result.action_items
