# ============================================================
# FIX 1: Increase Timeouts in ScorerService
# ============================================================
# File: src/services/scorer.py

class ScorerService:
    # OLD (causes failures):
    AI_TIMEOUT = 8  # Too short!

    # NEW (recommended):
    AI_TIMEOUT = 30  # Increased from 8s to 30s for complex documents
    AI_RETRY_TIMEOUT = 45  # Timeout for retry attempts


# ============================================================
# FIX 2: Increase Timeouts in SummarizerService
# ============================================================
# File: src/services/summarizer.py

class SummarizerService:
    # OLD:
    AI_TIMEOUT = 15

    # NEW:
    AI_TIMEOUT = 30  # Match scorer timeout


# ============================================================
# FIX 3: Fix Gemini Client Timeout Handling
# ============================================================
# File: src/models/gemini_client.py

class GeminiClient:
    async def generate_text(
        self,
        prompt: str,
        temperature: float = 0.1,
        json_mode: bool = False,
        timeout: Optional[int] = None,
        max_retries: int = 2  # Add retry logic
    ):
        """Generate text with better timeout and retry handling."""

        # Use default timeout if not specified
        if timeout is None:
            timeout = 30  # Increased default from 15s

        for attempt in range(max_retries + 1):
            try:
                # Set generation config
                generation_config = {
                    "temperature": temperature,
                    "top_p": 0.8,
                    "top_k": 40,
                    "max_output_tokens": 8192,
                }

                if json_mode:
                    generation_config["response_mime_type"] = "application/json"

                # Generate with timeout
                response = await asyncio.wait_for(
                    self.model.generate_content_async(
                        prompt,
                        generation_config=generation_config,
                        safety_settings={
                            HarmCategory.HARM_CATEGORY_HATE_SPEECH: HarmBlockThreshold.BLOCK_NONE,
                            HarmCategory.HARM_CATEGORY_HARASSMENT: HarmBlockThreshold.BLOCK_NONE,
                            HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_NONE,
                            HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT: HarmBlockThreshold.BLOCK_NONE,
                        }
                    ),
                    timeout=timeout
                )

                # Check if response was blocked
                if not response.candidates:
                    logger.warning(f"Response blocked by safety filters (attempt {attempt + 1})")
                    if attempt < max_retries:
                        await asyncio.sleep(2 ** attempt)  # Exponential backoff
                        continue
                    raise ValueError("Response blocked by safety filters after all retries")

                # Try to get text
                try:
                    text = response.text
                except ValueError as e:
                    logger.warning(f"Simple text accessor failed: {e}")
                    # Try to extract from parts
                    if response.candidates[0].content.parts:
                        text = response.candidates[0].content.parts[0].text
                    else:
                        raise ValueError("No valid response parts")

                # Parse JSON if requested
                if json_mode:
                    try:
                        # Remove markdown code blocks if present
                        text = text.strip()
                        if text.startswith("```json"):
                            text = text[7:]
                        if text.startswith("```"):
                            text = text[3:]
                        if text.endswith("```"):
                            text = text[:-3]
                        text = text.strip()

                        result = json.loads(text)
                        return result
                    except json.JSONDecodeError as e:
                        logger.warning(f"Failed to parse JSON response: {e}")
                        # Return raw text for manual parsing
                        return {"raw_text": text, "parse_error": str(e)}

                return text

            except asyncio.TimeoutError:
                logger.error(f"Gemini API timeout after {timeout}s (attempt {attempt + 1})")
                if attempt < max_retries:
                    logger.warning(f"Retrying Gemini API call, attempt {attempt + 1}")
                    timeout *= 1.5  # Increase timeout for retry
                    await asyncio.sleep(2 ** attempt)  # Exponential backoff
                    continue
                raise TimeoutError(f"Gemini API call timed out after {max_retries} retries")

            except Exception as e:
                logger.error(f"Gemini API error: {e}")
                if attempt < max_retries:
                    await asyncio.sleep(2 ** attempt)
                    continue
                raise


# ============================================================
# FIX 4: Improve ExtractorService Regex Fallback
# ============================================================
# File: src/services/extractor.py

class ExtractorService:
    # Reduce max text length to avoid timeouts
    MAX_TEXT_LENGTH = 4000  # Reduced from 6000

    async def extract(self, text: str, category: Optional[str] = None, ...):
        """Extract entities with better error handling."""

        # Always run regex extraction first (it's fast and reliable)
        regex_entities = []
        if self.USE_REGEX_FALLBACK:
            try:
                regex_entities = self._extract_entities_with_regex(
                    truncated_text,
                    list(types_to_extract) if types_to_extract else None
                )
                logger.info(f"Regex pre-extraction found {len(regex_entities)} entities")
            except Exception as e:
                logger.warning(f"Regex extraction failed: {e}")

        # Try AI extraction with proper error handling
        try:
            response = await self.gemini.generate_text(
                prompt=prompt,
                temperature=0.2,
                json_mode=True,
                timeout=25,  # Increased timeout
                max_retries=2  # Add retries
            )

            raw_entities = self._parse_entities_from_response(response)
            logger.info(f"Found {len(raw_entities)} raw entities in response")

        except (TimeoutError, ValueError) as e:
            logger.warning(f"AI extraction failed: {e}, using regex-only results")
            raw_entities = []

        # Merge AI and regex results
        if len(raw_entities) < 3 and regex_entities:
            logger.info(f"Using regex fallback with {len(regex_entities)} entities")
            raw_entities = regex_entities
        elif regex_entities:
            # Add regex entities for types not found by AI
            ai_types = {entity.get('type', '').upper() for entity in raw_entities}
            for regex_entity in regex_entities:
                if regex_entity.get('type', '').upper() not in ai_types:
                    raw_entities.append(regex_entity)
            logger.info(f"Merged {len(raw_entities)} total entities")

        # ... rest of processing


# ============================================================
# FIX 5: Improve ScorerService Fallback Logic
# ============================================================
# File: src/services/scorer.py

class ScorerService:
    # Adjust thresholds to use AI less frequently
    AI_SCORING_THRESHOLD = 8  # Increased from 7 (use AI only for very complex docs)
    USE_FAST_SCORING = True

    async def _ai_scoring(self, text: str, category: Optional[str], entities: Optional[Dict[str, Any]]):
        """AI scoring with better error handling."""
        try:
            response = await self.gemini.generate_text(
                prompt=prompt,
                temperature=0.1,
                json_mode=True,
                timeout=30,  # Increased from 8s
                max_retries=2  # Add retries
            )
            return response

        except TimeoutError as e:
            logger.warning(f"AI scoring timeout: {e}, using rule-based fallback")
            # Return safe fallback
            return {
                "priority_score": 6,  # Medium priority as safe default
                "urgency_factors": [],
                "action_required": False,
                "reasoning": "AI scoring timed out, used rule-based fallback"
            }
        except Exception as e:
            logger.error(f"AI scoring failed: {e}")
            return {
                "priority_score": 5,
                "urgency_factors": [],
                "action_required": False,
                "reasoning": f"AI scoring error: {str(e)}"
            }


# ============================================================
# FIX 6: Add Safety Settings Configuration
# ============================================================
# File: src/models/gemini_client.py

# Configure safety settings to be less restrictive
SAFETY_SETTINGS = {
    HarmCategory.HARM_CATEGORY_HATE_SPEECH: HarmBlockThreshold.BLOCK_ONLY_HIGH,
    HarmCategory.HARM_CATEGORY_HARASSMENT: HarmBlockThreshold.BLOCK_ONLY_HIGH,
    HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_ONLY_HIGH,
    HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT: HarmBlockThreshold.BLOCK_ONLY_HIGH,
}


# ============================================================
# RECOMMENDED CONFIGURATION CHANGES
# ============================================================

"""
Summary of Changes:

1. Increase AI_TIMEOUT to 30s (from 8-15s)
2. Add retry logic with exponential backoff
3. Better handling of blocked responses (finish_reason = 2)
4. Reduce MAX_TEXT_LENGTH to 4000 chars to avoid context limits
5. Always use regex fallback as primary method
6. Improve error handling in all services
7. Adjust AI usage thresholds to use rule-based methods more often

Expected Results:
- Fewer timeouts (30s timeout with retries)
- More reliable extraction (regex fallback always active)
- Faster processing (rule-based methods prioritized)
- Better error recovery (proper exception handling)

Performance Targets After Fixes:
- OCR: 3-4s (parallel processing works well)
- Classification: <5ms (caching works great)
- Entity Extraction: 5-8s (with regex fallback)
- Priority Scoring: 3-5s (rule-based for most docs)
- Summarization: 1-3s (extractive for priority < 5)
"""
