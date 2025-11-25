"""
Vision OCR Service.
Extracts text from images and PDFs using Google Vision API and Gemini.
"""

import base64
import logging
from typing import Optional, List, Dict, Any, Tuple
import io
import asyncio

from ..models.gemini_client import get_gemini_client
from ..config.prompts import get_prompt
from ..config.settings import get_settings
from ..schemas.responses import OCRResult

logger = logging.getLogger(__name__)


class VisionOCRService:
    """
    OCR service combining Google Cloud Vision and Gemini Vision.

    Features:
    - PDF to text extraction
    - Image OCR with multi-language support
    - AI-enhanced text correction
    - Quality assessment
    """

    def __init__(self):
        self.settings = get_settings()
        self.gemini = get_gemini_client()
        self._vision_client = None

    @property
    def vision_client(self):
        """Lazy-load Google Cloud Vision client."""
        if self._vision_client is None and self.settings.VISION_API_ENABLED:
            try:
                # Ensure credentials are set
                creds_path = self.settings.GOOGLE_APPLICATION_CREDENTIALS
                if creds_path:
                    import os
                    os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = creds_path
                    logger.info(f"Using credentials from: {creds_path}")

                from google.cloud import vision
                self._vision_client = vision.ImageAnnotatorClient()
                logger.info("✅ Google Vision client initialized successfully")
            except Exception as e:
                logger.warning(f"Vision API not available: {e}")
                self._vision_client = None
        return self._vision_client

    async def process(
        self,
        image_base64: Optional[str] = None,
        image_url: Optional[str] = None,
        file_type: str = "pdf",
        enhance_text: bool = True,
        language_hints: List[str] = None
    ) -> OCRResult:
        """
        Process image/PDF and extract text.

        Args:
            image_base64: Base64 encoded image data
            image_url: URL to image file
            file_type: File type (pdf, png, jpg, etc.)
            enhance_text: Apply AI enhancement to OCR output
            language_hints: Expected languages

        Returns:
            OCRResult with extracted text and metadata
        """
        language_hints = language_hints or ["en", "ml"]

        # Get image data
        image_data = await self._get_image_data(image_base64, image_url)

        if not image_data:
            raise ValueError("No image data provided")

        logger.info(f"📄 Processing {file_type.upper()} file ({len(image_data)} bytes)")

        # Determine MIME type
        mime_type = self._get_mime_type(file_type)

        extracted_text = ""
        confidence = 0.0
        quality_issues = []
        page_count = 1

        # Handle PDF files specially - convert to images first
        if file_type.lower() == "pdf":
            logger.info("📑 PDF detected - converting to images for OCR")
            try:
                images, page_count = await self._convert_pdf_to_images(image_data)
                logger.info(f"   Converted PDF to {len(images)} page image(s)")

                # Process each page
                all_text = []
                for idx, (page_image, page_mime) in enumerate(images):
                    logger.info(f"   Processing page {idx + 1}/{len(images)}...")
                    try:
                        page_text, page_conf = await self._process_single_image(
                            page_image, page_mime, language_hints, quality_issues
                        )
                        if page_text:
                            all_text.append(f"--- Page {idx + 1} ---\n{page_text}")
                            confidence = max(confidence, page_conf) if confidence else page_conf
                    except Exception as e:
                        logger.warning(f"   Page {idx + 1} OCR failed: {e}")
                        quality_issues.append(f"Page {idx + 1} OCR failed: {str(e)}")

                extracted_text = "\n\n".join(all_text)
                if not extracted_text:
                    # Fallback: try processing PDF directly with Gemini
                    logger.info("   Page-by-page failed, trying direct PDF processing...")
                    extracted_text, confidence = await self._gemini_vision_ocr(
                        image_data=image_data,
                        mime_type="application/pdf",
                        language_hints=language_hints
                    )
            except Exception as e:
                logger.warning(f"PDF conversion failed: {e}, trying direct processing")
                quality_issues.append(f"PDF conversion failed: {str(e)}")
                # Try direct PDF processing with Gemini
                extracted_text, confidence = await self._gemini_vision_ocr(
                    image_data=image_data,
                    mime_type="application/pdf",
                    language_hints=language_hints
                )
        else:
            # Regular image processing
            extracted_text, confidence = await self._process_single_image(
                image_data, mime_type, language_hints, quality_issues
            )

        # Log OCR result structure
        logger.info(f"📊 OCR Result Structure:")
        logger.info(f"   - Text length: {len(extracted_text)} chars")
        logger.info(f"   - Text preview: {extracted_text[:200]}..." if extracted_text else "   - Text: EMPTY")
        logger.info(f"   - Confidence: {confidence:.2%}")
        logger.info(f"   - Page count: {page_count}")

        # Enhance text if requested
        corrections_made = None
        if enhance_text and extracted_text and len(extracted_text) > 50:
            try:
                enhanced_text, corrections = await self._enhance_ocr_text(
                    text=extracted_text,
                    confidence=confidence
                )
                if corrections:
                    corrections_made = corrections
                    extracted_text = enhanced_text
            except Exception as e:
                logger.warning(f"Text enhancement failed: {e}")

        # Calculate word count
        word_count = len(extracted_text.split()) if extracted_text else 0

        # Detect language
        language = self._detect_primary_language(extracted_text, language_hints)

        # Quality assessment
        if confidence < 0.7:
            quality_issues.append("Low confidence OCR result")
        if word_count < 10 and extracted_text:
            quality_issues.append("Very short text extracted")

        result = OCRResult(
            extracted_text=extracted_text,
            confidence=confidence,
            language_detected=language,
            page_count=page_count,
            word_count=word_count,
            quality_issues=quality_issues if quality_issues else [],
            enhanced=enhance_text and corrections_made is not None,
            corrections_made=corrections_made
        )

        logger.info(f"✅ OCR completed: {word_count} words, {confidence:.1%} confidence, {page_count} page(s)")

        return result

    async def _process_single_image(
        self,
        image_data: bytes,
        mime_type: str,
        language_hints: List[str],
        quality_issues: List[str]
    ) -> Tuple[str, float]:
        """Process a single image with Google Vision or Gemini fallback."""
        extracted_text = ""
        confidence = 0.0

        # Try Google Vision API first (if available and it's an image, not PDF)
        if self.vision_client and not mime_type.startswith("application/"):
            try:
                extracted_text, confidence = await self._google_vision_ocr(
                    image_data=image_data,
                    language_hints=language_hints
                )
                logger.info(f"   Google Vision OCR: {len(extracted_text)} chars, {confidence:.2%}")
            except Exception as e:
                logger.warning(f"   Google Vision OCR failed: {e}")
                quality_issues.append(f"Primary OCR failed: {str(e)}")

        # Fallback to Gemini Vision
        if not extracted_text:
            try:
                extracted_text, confidence = await self._gemini_vision_ocr(
                    image_data=image_data,
                    mime_type=mime_type,
                    language_hints=language_hints
                )
                logger.info(f"   Gemini Vision OCR: {len(extracted_text)} chars, {confidence:.2%}")
            except Exception as e:
                logger.error(f"   Gemini Vision OCR failed: {e}")
                raise

        return extracted_text, confidence

    async def _convert_pdf_to_images(self, pdf_data: bytes) -> Tuple[List[Tuple[bytes, str]], int]:
        """
        Convert PDF to list of images for OCR processing.

        Returns:
            Tuple of (list of (image_bytes, mime_type), page_count)
        """
        images = []

        try:
            # Try using pdf2image (requires poppler)
            from pdf2image import convert_from_bytes

            logger.info("   Using pdf2image for PDF conversion")
            pil_images = await asyncio.to_thread(
                convert_from_bytes,
                pdf_data,
                dpi=200,  # Good balance of quality vs size
                fmt='PNG'
            )

            for pil_image in pil_images:
                img_buffer = io.BytesIO()
                pil_image.save(img_buffer, format='PNG')
                images.append((img_buffer.getvalue(), 'image/png'))

            return images, len(pil_images)

        except ImportError:
            logger.warning("   pdf2image not installed, trying PyMuPDF")
        except Exception as e:
            logger.warning(f"   pdf2image failed: {e}, trying PyMuPDF")

        try:
            # Fallback to PyMuPDF (fitz)
            import fitz  # PyMuPDF

            logger.info("   Using PyMuPDF for PDF conversion")
            pdf_document = fitz.open(stream=pdf_data, filetype="pdf")
            page_count = len(pdf_document)

            # Limit pages for large documents
            max_pages = min(page_count, 10)
            if page_count > max_pages:
                logger.warning(f"   PDF has {page_count} pages, processing first {max_pages}")

            for page_num in range(max_pages):
                page = pdf_document.load_page(page_num)
                # Render at 2x resolution for better OCR
                mat = fitz.Matrix(2, 2)
                pix = page.get_pixmap(matrix=mat)
                img_data = pix.tobytes("png")
                images.append((img_data, 'image/png'))

            pdf_document.close()
            return images, page_count

        except ImportError:
            logger.warning("   PyMuPDF not installed")
        except Exception as e:
            logger.warning(f"   PyMuPDF failed: {e}")

        # Last resort: return empty and let caller handle direct PDF processing
        logger.warning("   No PDF converter available, will try direct Gemini processing")
        return [], 1

    async def _get_image_data(
        self,
        image_base64: Optional[str],
        image_url: Optional[str]
    ) -> Optional[bytes]:
        """Get image data from base64 or URL."""
        if image_base64 and image_base64.strip():
            # Remove data URI prefix if present
            if "," in image_base64:
                image_base64 = image_base64.split(",")[1]
            try:
                return base64.b64decode(image_base64)
            except Exception as e:
                logger.error(f"Failed to decode base64 image: {e}")
                raise ValueError(f"Invalid base64 image data: {e}")

        if image_url and image_url.strip():
            image_url = image_url.strip()
            # Validate URL has proper protocol
            if not image_url.startswith(('http://', 'https://')):
                raise ValueError(f"Invalid image URL: must start with 'http://' or 'https://', got: {image_url[:50]}")

            import httpx
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.get(image_url, timeout=30)
                    response.raise_for_status()
                    return response.content
            except httpx.HTTPError as e:
                logger.error(f"Failed to fetch image from URL: {e}")
                raise ValueError(f"Failed to fetch image from URL: {e}")

        return None

    def _get_mime_type(self, file_type: str) -> str:
        """Get MIME type from file extension."""
        mime_types = {
            "pdf": "application/pdf",
            "png": "image/png",
            "jpg": "image/jpeg",
            "jpeg": "image/jpeg",
            "tiff": "image/tiff",
            "gif": "image/gif",
            "webp": "image/webp"
        }
        return mime_types.get(file_type.lower(), "image/png")

    async def _google_vision_ocr(
        self,
        image_data: bytes,
        language_hints: List[str]
    ) -> Tuple[str, float]:
        """Extract text using Google Cloud Vision."""
        from google.cloud import vision
        import asyncio

        image = vision.Image(content=image_data)

        # Configure language hints
        image_context = vision.ImageContext(
            language_hints=language_hints
        )

        # Run OCR
        response = await asyncio.to_thread(
            self.vision_client.document_text_detection,
            image=image,
            image_context=image_context
        )

        if response.error.message:
            raise Exception(response.error.message)

        # Extract text and confidence
        full_text = ""
        total_confidence = 0.0
        word_count = 0

        for page in response.full_text_annotation.pages:
            for block in page.blocks:
                for paragraph in block.paragraphs:
                    for word in paragraph.words:
                        word_text = "".join([s.text for s in word.symbols])
                        full_text += word_text + " "
                        total_confidence += word.confidence
                        word_count += 1

        avg_confidence = total_confidence / max(1, word_count)

        return full_text.strip(), avg_confidence

    async def _gemini_vision_ocr(
        self,
        image_data: bytes,
        mime_type: str,
        language_hints: List[str]
    ) -> Tuple[str, float]:
        """Extract text using Gemini Vision."""
        languages = " and ".join(language_hints)

        prompt = f"""You are an OCR system. Extract ALL text from this document image accurately.

IMPORTANT INSTRUCTIONS:
1. Extract every word, number, and symbol visible in the document
2. The document may contain text in {languages}
3. Preserve the original formatting and structure as much as possible
4. Include headers, footers, dates, reference numbers, and all visible text
5. If this is a multi-page document, extract text from all visible pages
6. Do NOT add any explanations or commentary - ONLY return the extracted text

Return ONLY the extracted text, nothing else."""

        logger.info(f"   Calling Gemini Vision OCR (mime: {mime_type})")

        try:
            response = await self.gemini.generate_with_image(
                prompt=prompt,
                image_data=image_data,
                mime_type=mime_type
            )

            extracted_text = response.get("text", "")

            # Log response structure for debugging
            logger.info(f"   Gemini response keys: {list(response.keys())}")
            logger.info(f"   Extracted text length: {len(extracted_text)} chars")

            if not extracted_text:
                logger.warning("   Gemini returned empty text")
                # Check if there's any other data in response
                for key, value in response.items():
                    if key != "_metadata" and value:
                        logger.info(f"   Response[{key}]: {str(value)[:200]}")

            # Estimate confidence based on text quality
            if len(extracted_text) > 500:
                confidence = 0.90
            elif len(extracted_text) > 100:
                confidence = 0.85
            elif len(extracted_text) > 50:
                confidence = 0.75
            else:
                confidence = 0.65

            return extracted_text, confidence

        except Exception as e:
            logger.error(f"   Gemini Vision OCR error: {type(e).__name__}: {e}")
            raise

    async def _enhance_ocr_text(
        self,
        text: str,
        confidence: float
    ) -> tuple[str, Optional[List[Dict[str, str]]]]:
        """Enhance OCR text using AI correction."""
        if confidence > 0.95 or len(text) < 20:
            return text, None

        prompt = get_prompt(
            "ocr_enhancement",
            ocr_text=text[:5000],  # Limit for prompt
            confidence=confidence
        )

        try:
            response = await self.gemini.generate_text(
                prompt=prompt,
                temperature=0.1,
                json_mode=True
            )

            cleaned_text = response.get("cleaned_text", text)
            corrections = response.get("corrections_made", [])

            # Only return corrections if significant
            if corrections and len(corrections) > 0:
                return cleaned_text, [
                    {"original": c.get("original", ""), "corrected": c.get("corrected", "")}
                    for c in corrections[:10]
                ]

            return cleaned_text, None

        except Exception as e:
            logger.warning(f"OCR enhancement failed: {e}")
            return text, None

    def _detect_primary_language(
        self,
        text: str,
        hints: List[str]
    ) -> str:
        """Detect primary language of text."""
        if not text:
            return "en"

        # Simple Malayalam detection (Unicode range)
        malayalam_chars = sum(1 for c in text if '\u0D00' <= c <= '\u0D7F')
        total_alpha = sum(1 for c in text if c.isalpha())

        if total_alpha == 0:
            return "en"

        malayalam_ratio = malayalam_chars / total_alpha

        if malayalam_ratio > 0.5:
            return "ml"
        elif malayalam_ratio > 0.1:
            return "mixed"
        else:
            return "en"
