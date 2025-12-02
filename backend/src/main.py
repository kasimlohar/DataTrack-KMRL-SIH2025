"""
FastAPI Application for DataTrack AI Service.
Based on: FastAPI Performance Optimization.md, Async Processing and Concurrency.md
"""

import asyncio
import time
from contextlib import asynccontextmanager
from typing import Dict, Any, Optional, List
import logging

from fastapi import FastAPI, Request, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from .config.settings import get_settings, Settings
from .schemas.requests import (
    ClassifyRequest, ExtractRequest, PriorityRequest,
    OCRRequest, SummarizeRequest, DocumentProcessRequest,
    EmbeddingRequest, SemanticSearchRequest
)
from .schemas.responses import (
    ClassifyResponse, ExtractResponse, PriorityResponse,
    OCRResponse, SummarizeResponse, DocumentProcessResponse,
    EmbeddingResponse, SemanticSearchResponse, HealthResponse,
    HealthStatus, ProcessingStatus
)
from .services.classifier import ClassifierService
from .services.extractor import ExtractorService
from .services.scorer import ScorerService
from .services.summarizer import SummarizerService
from .models.gemini_client import get_gemini_client
from .models.vision_ocr import VisionOCRService
from .utils.cache import get_cache, CacheService
from .utils.monitoring import MetricsCollector, get_metrics_collector, setup_sentry_context
from .models.embeddings import get_embeddings_service, EmbeddingsService
from .middleware.monitoring import MetricsMiddleware, HealthCheckMiddleware, ErrorCaptureMiddleware

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Application start time for uptime tracking
APP_START_TIME = time.time()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Handles startup and shutdown events.
    """
    # Startup
    logger.info("Starting DataTrack AI Service...")
    settings = get_settings()

    # Initialize services
    try:
        # Pre-warm Gemini client
        gemini = get_gemini_client()
        logger.info("Gemini client initialized")

        # Skip cache initialization to prevent startup issues
        # Cache will be initialized on-demand if needed
        logger.info("Cache initialization skipped for demo")

        # Initialize global metrics collector
        app.state.metrics = get_metrics_collector()
        logger.info("Metrics collector initialized with Prometheus and Sentry")

        # Update service info
        await app.state.metrics.update_service_health("ai_service", "healthy", 0.0, 0.0)

        # # Optionally start background worker (for development)
        # if settings.DEBUG and getattr(settings, 'START_WORKER', False):
        #     from .services.processing_worker import DocumentProcessingWorker
        #     app.state.worker = DocumentProcessingWorker("main-worker")
        #     import asyncio
        #     asyncio.create_task(app.state.worker.start())
        #     logger.info("Background document processing worker started")

    except Exception as e:
        logger.error(f"Startup error: {e}")
        raise

    logger.info(f"AI Service started on {settings.HOST}:{settings.PORT}")

    yield

    # Shutdown
    logger.info("Shutting down AI Service...")
    # Cleanup resources if needed


# Create FastAPI application
app = FastAPI(
    title="DataTrack AI Service",
    description="AI-powered document processing for KMRL",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)


# Middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    """Add processing time to response headers."""
    start_time = time.time()
    response = await call_next(request)
    process_time = (time.time() - start_time) * 1000
    response.headers["X-Process-Time-Ms"] = str(round(process_time, 2))
    return response


# CORS middleware - Fix for frontend access
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://localhost:8080",
        "http://localhost:8001",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:3000",
        "null"  # Allow direct file access for testing
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=[
        "Accept",
        "Accept-Language",
        "Content-Language",
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Access-Control-Request-Method",
        "Access-Control-Request-Headers"
    ],
)

# GZip compression for responses
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Add monitoring middleware (order matters - add from innermost to outermost)
app.add_middleware(ErrorCaptureMiddleware)
app.add_middleware(HealthCheckMiddleware)
app.add_middleware(MetricsMiddleware, service_name="datatrack-ai")


# Include routers
from .routers import documents_router
from .routers.realtime import router as realtime_router
from .routers.notifications import router as notifications_router
from .routers.auth import router as auth_router
app.include_router(documents_router)
app.include_router(realtime_router)
app.include_router(notifications_router)
app.include_router(auth_router)


# Dependency injection
async def get_classifier() -> ClassifierService:
    return ClassifierService()


async def get_extractor() -> ExtractorService:
    return ExtractorService()


async def get_scorer() -> ScorerService:
    return ScorerService()


async def get_summarizer() -> SummarizerService:
    return SummarizerService()


async def get_ocr_service() -> VisionOCRService:
    return VisionOCRService()


# Add dependency
async def get_embeddings() -> EmbeddingsService:
    return get_embeddings_service()


# Health check endpoint
@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    """Health check endpoint for load balancers and monitoring."""
    start_time = time.time()
    settings = get_settings()
    uptime = time.time() - APP_START_TIME

    # Check service health
    services = {}

    try:
        gemini = get_gemini_client()
        services["gemini"] = "healthy"
    except Exception:
        services["gemini"] = "unhealthy"

    # Check Google Cloud Natural Language API
    try:
        from .models.language_classifier import get_language_classifier
        language_classifier = get_language_classifier()
        status = language_classifier.get_service_status()
        if status["service_available"]:
            services["google_natural_language"] = "healthy"
        else:
            services["google_natural_language"] = "fallback_mode"
    except Exception as e:
        logger.warning(f"Language classifier status check failed: {e}")
        services["google_natural_language"] = "unavailable"

    try:
        if settings.CACHE_ENABLED:
            cache = await get_cache()
            await cache.ping()
            services["cache"] = "healthy"
        else:
            services["cache"] = "disabled"
    except Exception:
        services["cache"] = "unhealthy"

    # Check Supabase
    try:
        from .clients.supabase_client import check_supabase_health
        supabase_health = check_supabase_health()
        services["supabase"] = supabase_health["status"]
    except Exception:
        services["supabase"] = "unhealthy"

    # Check SSE connections
    try:
        from .services.sse_service import sse_manager
        connection_count = sse_manager.get_connection_count()
        services["sse"] = f"healthy ({connection_count} connections)"
    except Exception:
        services["sse"] = "unhealthy"

    # Update metrics collector with service health
    metrics_collector = get_metrics_collector()
    for service_name, status in services.items():
        await metrics_collector.update_service_health(
            service_name=service_name,
            status=status,
            latency_ms=0.0,
            error_rate=0.0
        )

    processing_time = (time.time() - start_time) * 1000

    return HealthResponse(
        success=True,
        data=HealthStatus(
            status="healthy" if all(v in ["healthy", "fallback_mode", "disabled"] for v in services.values()) else "degraded",
            version=settings.APP_VERSION,
            uptime_seconds=uptime,
            services=services
        ),
        message="AI Service operational" + (" (some services in fallback mode)" if "fallback_mode" in services.values() else ""),
        error=None,
        processing_time_ms=processing_time
    )


# Google Cloud service status endpoint
@app.get("/api/v1/services/google-cloud/status", tags=["Health"])
async def google_cloud_service_status():
    """Detailed status check for Google Cloud services."""
    try:
        from .models.language_classifier import get_language_classifier
        language_classifier = get_language_classifier()
        status = language_classifier.get_service_status()

        return {
            "success": True,
            "data": status,
            "message": "Available" if status["service_available"] else "Running in fallback mode"
        }
    except Exception as e:
        logger.error(f"Google Cloud service status error: {e}")
        return {
            "success": False,
            "data": {
                "service_available": False,
                "client_initialized": False,
                "credentials_path": None,
                "fallback_mode": True,
                "error": str(e)
            },
            "message": "Google Cloud services unavailable"
        }


# Classification endpoint (Google Cloud Natural Language API primary)
@app.post("/api/v1/classify", response_model=ClassifyResponse, tags=["Classification"])
async def classify_document(
    request: ClassifyRequest,
    classifier: ClassifierService = Depends(get_classifier),
    cache: CacheService = Depends(get_cache)
):
    """
    Classify a document into KMRL categories using Google Cloud Natural Language API.
    Falls back to Gemini if Natural Language API fails.

    Returns category, subcategory, confidence score, and sentiment analysis.
    """
    start_time = time.time()

    try:
        # Check cache
        cache_key = f"classify:{hash(request.text[:1000])}"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Classification cache hit")
            await app.state.metrics.record_cache_operation("classification", hit=True)
            return ClassifyResponse(
                success=True,
                data=cached,
                message="Classification retrieved from cache",
                error=None,
                processing_time_ms=0.0
            )

        await app.state.metrics.record_cache_operation("classification", hit=False)

        # Classify document using Natural Language API
        result = await classifier.classify(
            text=request.text,
            language_hint=request.language_hint,
            include_reasoning=request.include_reasoning,
            use_primary_api=True  # Use Google Cloud Natural Language API
        )

        # Cache result
        await cache.set(cache_key, result.model_dump(), ttl=3600)

        processing_time = (time.time() - start_time) * 1000

        return ClassifyResponse(
            success=True,
            data=result,
            message="Document classified successfully",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Classification error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Classification with Gemini fallback endpoint
@app.post("/api/v1/classify/gemini", response_model=ClassifyResponse, tags=["Classification"])
async def classify_with_gemini(
    request: ClassifyRequest,
    classifier: ClassifierService = Depends(get_classifier)
):
    """
    Force classification using Gemini AI (for comparison and fallback testing).
    """
    start_time = time.time()

    try:
        result = await classifier.classify(
            text=request.text,
            language_hint=request.language_hint,
            include_reasoning=request.include_reasoning,
            use_primary_api=False  # Force Gemini
        )

        processing_time = (time.time() - start_time) * 1000

        return ClassifyResponse(
            success=True,
            data=result,
            message="Classification successful with Gemini",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Gemini classification error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# API comparison endpoint
@app.post("/api/v1/classify/compare", tags=["Classification"])
async def compare_classification_apis(
    request: ClassifyRequest,
    classifier: ClassifierService = Depends(get_classifier)
):
    """
    Compare results from both Natural Language API and Gemini.
    Useful for testing and validation.
    """
    start_time = time.time()

    try:
        results = await classifier.compare_apis(request.text)

        processing_time = (time.time() - start_time) * 1000

        return {
            "success": True,
            "data": {
                "comparison": results,
                "recommendation": _recommend_best_result(results)
            },
            "message": "API comparison completed",
            "processing_time_ms": processing_time
        }

    except Exception as e:
        logger.error(f"API comparison error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Batch classification endpoint
@app.post("/api/v1/classify/batch", tags=["Classification"])
async def batch_classify(
    texts: List[str],
    classifier: ClassifierService = Depends(get_classifier),
    use_primary_api: bool = True,
    parallel: bool = True
):
    """
    Batch classification of multiple documents.
    """
    start_time = time.time()

    try:
        results = await classifier.batch_classify(
            texts=texts,
            parallel=parallel,
            use_primary_api=use_primary_api
        )

        # Count successful results
        success_count = sum(1 for r in results if not isinstance(r, Exception))
        processing_time = (time.time() - start_time) * 1000

        return {
            "success": True,
            "data": {
                "results": results,
                "total": len(texts),
                "success_count": success_count,
                "failed_count": len(texts) - success_count
            },
            "message": f"Batch classification completed: {success_count}/{len(texts)} successful",
            "processing_time_ms": processing_time
        }

    except Exception as e:
        logger.error(f"Batch classification error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Entity extraction endpoint
@app.post("/api/v1/extract", response_model=ExtractResponse, tags=["Extraction"])
async def extract_entities(
    request: ExtractRequest,
    extractor: ExtractorService = Depends(get_extractor)
):
    """
    Extract entities from document text.

    Returns persons, organizations, dates, amounts, and other entities.
    """
    start_time = time.time()

    try:
        result = await extractor.extract(
            text=request.text,
            category=request.category,
            entity_types=request.entity_types,
            include_summary=request.include_summary
        )

        processing_time = (time.time() - start_time) * 1000

        return ExtractResponse(
            success=True,
            data=result,
            message=f"Extracted {len(result.entities)} entities",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Extraction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Priority scoring endpoint
@app.post("/api/v1/priority", response_model=PriorityResponse, tags=["Priority"])
async def score_priority(
    request: PriorityRequest,
    scorer: ScorerService = Depends(get_scorer)
):
    """
    Calculate priority score for a document.

    Returns priority score (1-10), urgency factors, and routing recommendations.
    """
    start_time = time.time()

    try:
        result = await scorer.score(
            text=request.text,
            category=request.category,
            entities=request.entities,
            deadline_context=request.deadline_context
        )

        processing_time = (time.time() - start_time) * 1000

        return PriorityResponse(
            success=True,
            data=result,
            message=f"Priority: {result.priority_level} ({result.priority_score}/10)",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Priority scoring error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# OCR endpoint
@app.post("/api/v1/ocr", response_model=OCRResponse, tags=["OCR"])
async def process_ocr(
    request: OCRRequest,
    ocr_service: VisionOCRService = Depends(get_ocr_service)
):
    """
    Extract text from images/PDFs using OCR.

    Supports English and Malayalam with AI-enhanced correction.
    """
    start_time = time.time()

    try:
        result = await ocr_service.process(
            image_base64=request.image_base64,
            image_url=request.image_url,
            file_type=request.file_type,
            enhance_text=request.enhance_text,
            language_hints=request.language_hints
        )

        processing_time = (time.time() - start_time) * 1000

        return OCRResponse(
            success=True,
            data=result,
            message=f"Extracted {result.word_count} words with {result.confidence:.1%} confidence",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"OCR error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Summarization endpoint
@app.post("/api/v1/summarize", response_model=SummarizeResponse, tags=["Summarization"])
async def summarize_document(
    request: SummarizeRequest,
    summarizer: SummarizerService = Depends(get_summarizer)
):
    """
    Generate document summary with key points and action items.
    """
    start_time = time.time()

    try:
        result = await summarizer.summarize(
            text=request.text,
            category=request.category,
            priority=request.priority,
            max_length=request.max_summary_length,
            include_action_items=request.include_action_items
        )

        processing_time = (time.time() - start_time) * 1000

        return SummarizeResponse(
            success=True,
            data=result,
            message="Document summarized successfully",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Summarization error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Full document processing endpoint
@app.post("/api/v1/process", response_model=DocumentProcessResponse, tags=["Processing"])
async def process_document(
    request: DocumentProcessRequest,
    background_tasks: BackgroundTasks,
    classifier: ClassifierService = Depends(get_classifier),
    extractor: ExtractorService = Depends(get_extractor),
    scorer: ScorerService = Depends(get_scorer),
    summarizer: SummarizerService = Depends(get_summarizer),
    ocr_service: VisionOCRService = Depends(get_ocr_service)
):
    """
    Full document processing pipeline.

    Runs OCR (if needed), classification, extraction, priority scoring, and summarization.
    """
    start_time = time.time()
    steps_completed = []
    errors = []

    try:
        text = request.text

        # Step 1: OCR if needed
        ocr_result = None
        if request.image_base64 or request.file_url:
            logger.info(f"🔄 Starting OCR for document: {request.document_id}")
            try:
                ocr_result = await ocr_service.process(
                    image_base64=request.image_base64,
                    image_url=request.file_url,
                    file_type=request.file_type
                )

                # Log OCR result
                logger.info(f"   OCR Result: {ocr_result.word_count} words, {ocr_result.confidence:.1%} confidence")

                # Use OCR text if we got any
                if ocr_result.extracted_text and ocr_result.extracted_text.strip():
                    text = ocr_result.extracted_text
                    steps_completed.append("ocr")
                    logger.info(f"   ✅ OCR successful, extracted {len(text)} chars")
                else:
                    logger.warning(f"   ⚠️ OCR returned empty text")
                    if not text:
                        errors.append({"step": "ocr", "error": "OCR returned empty text"})

            except Exception as e:
                logger.error(f"   ❌ OCR error: {e}")
                errors.append({"step": "ocr", "error": str(e)})

        # Check if we have text to process
        if not text or not text.strip():
            error_msg = "No text provided or extracted"
            if ocr_result:
                error_msg += f" (OCR confidence: {ocr_result.confidence:.1%}, quality issues: {ocr_result.quality_issues})"
            logger.error(f"❌ {error_msg}")
            raise HTTPException(status_code=400, detail=error_msg)

        logger.info(f"📝 Processing {len(text)} chars of text...")

        # Step 2: Classification
        classification_result = None
        step_start = time.time()
        try:
            classification_result = await classifier.classify(text=text)
            step_duration = (time.time() - step_start) * 1000

            await app.state.metrics.record_ai_model_request(
                model_name="gemini_classification",
                operation="classify_document",
                duration_ms=step_duration,
                success=True
            )
            await app.state.metrics.record_document_processing_step("classification", True)
            steps_completed.append("classification")

        except Exception as e:
            step_duration = (time.time() - step_start) * 1000
            await app.state.metrics.record_ai_model_request(
                model_name="gemini_classification",
                operation="classify_document",
                duration_ms=step_duration,
                success=False,
                error=str(e)
            )
            await app.state.metrics.record_document_processing_step("classification", False)
            errors.append({"step": "classification", "error": str(e)})

        # Step 3: Extraction
        extraction_result = None
        try:
            extraction_result = await extractor.extract(
                text=text,
                category=classification_result.category if classification_result else None
            )
            steps_completed.append("extraction")
        except Exception as e:
            errors.append({"step": "extraction", "error": str(e)})

        # Step 4: Priority scoring
        priority_result = None
        try:
            priority_result = await scorer.score(
                text=text,
                category=classification_result.category if classification_result else None,
                entities=extraction_result.model_dump() if extraction_result else None
            )
            steps_completed.append("priority")
        except Exception as e:
            errors.append({"step": "priority", "error": str(e)})

        # Step 5: Summarization
        summary_result = None
        try:
            summary_result = await summarizer.summarize(
                text=text,
                category=classification_result.category if classification_result else None,
                priority=priority_result.priority_score if priority_result else None
            )
            steps_completed.append("summarization")
        except Exception as e:
            errors.append({"step": "summarization", "error": str(e)})

        total_time = (time.time() - start_time) * 1000

        # Determine status
        status = ProcessingStatus.SUCCESS
        if errors:
            status = ProcessingStatus.PARTIAL if steps_completed else ProcessingStatus.FAILED

        from .schemas.responses import FullProcessingResult

        result = FullProcessingResult(
            document_id=request.document_id,
            status=status,
            ocr=ocr_result,
            classification=classification_result,
            extraction=extraction_result,
            priority=priority_result,
            summary=summary_result,
            total_processing_time_ms=total_time,
            steps_completed=steps_completed,
            errors=errors
        )

        # Callback webhook if provided
        if request.callback_url:
            background_tasks.add_task(
                send_webhook, request.callback_url, result.model_dump()
            )

        return DocumentProcessResponse(
            success=status != ProcessingStatus.FAILED,
            data=result,
            message=f"Processed {len(steps_completed)} steps" + (f" with {len(errors)} errors" if errors else ""),
            error=None,
            processing_time_ms=total_time
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document processing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Embedding endpoint (update existing)
@app.post("/api/v1/embed", response_model=EmbeddingResponse, tags=["Embeddings"])
async def generate_embeddings(
    request: EmbeddingRequest,
    embeddings_service: EmbeddingsService = Depends(get_embeddings)
):
    """
    Generate embeddings for text(s).
    Used for semantic search and similarity matching.
    """
    start_time = time.time()

    try:
        embeddings = await embeddings_service.generate_embeddings_batch(
            texts=request.texts,
            task_type=request.task_type
        )

        from .schemas.responses import EmbeddingResult

        result = EmbeddingResult(
            embeddings=embeddings,
            model=request.model,
            dimensions=len(embeddings[0]) if embeddings else 0,
            token_count=sum(len(t) // 4 for t in request.texts)
        )

        processing_time = (time.time() - start_time) * 1000

        return EmbeddingResponse(
            success=True,
            data=result,
            message=f"Generated {len(embeddings)} embeddings",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Embedding error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Semantic search endpoint
@app.post("/api/v1/search", response_model=SemanticSearchResponse, tags=["Search"])
async def semantic_search(
    request: SemanticSearchRequest,
    embeddings_service: EmbeddingsService = Depends(get_embeddings)
):
    """
    Perform semantic search across indexed documents.
    Returns documents ranked by relevance to the query.
    """
    start_time = time.time()

    try:
        results = await embeddings_service.search(
            query=request.query,
            top_k=request.top_k,
            filters=request.filters,
            include_metadata=request.include_metadata
        )

        from .schemas.responses import SemanticSearchResult, SearchResult

        search_results = [
            SearchResult(
                document_id=r["document_id"],
                score=r["score"],
                metadata=r.get("metadata"),
                snippet=r.get("snippet")
            )
            for r in results
        ]

        processing_time = (time.time() - start_time) * 1000

        result = SemanticSearchResult(
            query=request.query,
            results=search_results,
            total_results=len(search_results),
            search_time_ms=processing_time
        )

        return SemanticSearchResponse(
            success=True,
            data=result,
            message=f"Found {len(search_results)} results",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Document indexing endpoint
@app.post("/api/v1/index", tags=["Indexing"])
async def index_document(
    document_id: str,
    text: str,
    metadata: Optional[Dict[str, Any]] = None,
    embeddings_service: EmbeddingsService = Depends(get_embeddings)
):
    """
    Index a document for semantic search.
    Generates embedding and stores in vector database.
    """
    start_time = time.time()

    try:
        success = await embeddings_service.upsert_document(
            document_id=document_id,
            text=text,
            metadata=metadata
        )

        processing_time = (time.time() - start_time) * 1000

        return {
            "success": success,
            "document_id": document_id,
            "message": "Document indexed successfully" if success else "Indexing failed",
            "processing_time_ms": processing_time
        }

    except Exception as e:
        logger.error(f"Indexing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Similar documents endpoint
@app.get("/api/v1/similar/{document_id}", tags=["Search"])
async def find_similar_documents(
    document_id: str,
    top_k: int = 5,
    embeddings_service: EmbeddingsService = Depends(get_embeddings)
):
    """
    Find documents similar to a given document.
    """
    start_time = time.time()

    try:
        results = await embeddings_service.find_similar(
            document_id=document_id,
            top_k=top_k,
            exclude_self=True
        )

        processing_time = (time.time() - start_time) * 1000

        return {
            "success": True,
            "source_document_id": document_id,
            "similar_documents": results,
            "processing_time_ms": processing_time
        }

    except Exception as e:
        logger.error(f"Similarity search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Text similarity endpoint
@app.post("/api/v1/similarity", tags=["Embeddings"])
async def compute_text_similarity(
    text1: str,
    text2: str,
    embeddings_service: EmbeddingsService = Depends(get_embeddings)
):
    """
    Compute semantic similarity between two texts.
    Returns a score between 0 (dissimilar) and 1 (identical).
    """
    start_time = time.time()

    try:
        similarity = await embeddings_service.compute_similarity(text1, text2)
        processing_time = (time.time() - start_time) * 1000

        return {
            "success": True,
            "similarity_score": similarity,
            "interpretation": _interpret_similarity(similarity),
            "processing_time_ms": processing_time
        }

    except Exception as e:
        logger.error(f"Similarity computation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def _interpret_similarity(score: float) -> str:
    """Interpret similarity score."""
    if score >= 0.9:
        return "Nearly identical"
    elif score >= 0.8:
        return "Very similar"
    elif score >= 0.6:
        return "Similar"
    elif score >= 0.4:
        return "Somewhat related"
    else:
        return "Different"


def _recommend_best_result(results: dict) -> dict:
    """Recommend the best classification result."""
    if "natural_language" in results and "gemini" in results:
        nl_result = results["natural_language"]
        gemini_result = results["gemini"]

        # Prefer Natural Language API if confidence is close
        if abs(nl_result.confidence - gemini_result.confidence) < 0.1:
            return {
                "recommended": "natural_language",
                "reason": "Google Cloud Natural Language API preferred for similar confidence"
            }
        elif nl_result.confidence > gemini_result.confidence:
            return {
                "recommended": "natural_language",
                "reason": f"Higher confidence ({nl_result.confidence:.1%} vs {gemini_result.confidence:.1%})"
            }
        else:
            return {
                "recommended": "gemini",
                "reason": f"Higher confidence ({gemini_result.confidence:.1%} vs {nl_result.confidence:.1%})"
            }

    return {"recommended": "natural_language", "reason": "Default recommendation"}


# Prometheus metrics endpoint
@app.get("/metrics", tags=["Monitoring"])
async def get_prometheus_metrics():
    """Prometheus-style metrics endpoint."""
    from fastapi import Response

    metrics_collector = get_metrics_collector()
    metrics_data = metrics_collector.get_prometheus_metrics()
    content_type = metrics_collector.get_prometheus_content_type()

    return Response(content=metrics_data, media_type=content_type)


# Internal metrics summary endpoint
@app.get("/api/v1/metrics/summary", tags=["Monitoring"])
async def get_metrics_summary():
    """Internal metrics summary for dashboard."""
    metrics_collector = get_metrics_collector()
    summary = metrics_collector.get_summary()

    return {
        "success": True,
        "data": summary,
        "message": "Metrics summary retrieved"
    }


async def send_webhook(url: str, data: Dict[str, Any]):
    """Send webhook callback (background task)."""
    import httpx
    async with httpx.AsyncClient() as client:
        try:
            await client.post(url, json=data, timeout=10)
        except Exception as e:
            logger.error(f"Webhook failed: {e}")


# SSE Broadcasting Helpers
async def broadcast_document_update(user_id: str, document_data: Dict[str, Any]):
    """Broadcast document processing updates via SSE."""
    try:
        from .services.sse_service import emit_document_processed
        await emit_document_processed(user_id, document_data)
        logger.info(f"Broadcasted document update to user {user_id}")
    except Exception as e:
        logger.error(f"Failed to broadcast document update: {e}")


async def broadcast_job_progress(user_id: str, job_data: Dict[str, Any]):
    """Broadcast job progress updates via SSE."""
    try:
        from .services.sse_service import emit_job_progress
        await emit_job_progress(user_id, job_data)
        logger.debug(f"Broadcasted job progress to user {user_id}: {job_data.get('progress', 0)}%")
    except Exception as e:
        logger.error(f"Failed to broadcast job progress: {e}")


async def broadcast_notification(user_id: str, notification_data: Dict[str, Any]):
    """Broadcast notifications via SSE."""
    try:
        from .services.sse_service import emit_notification
        await emit_notification(user_id, notification_data)
        logger.info(f"Broadcasted notification to user {user_id}: {notification_data.get('title', 'No title')}")
    except Exception as e:
        logger.error(f"Failed to broadcast notification: {e}")


# Error testing endpoints for monitoring validation
@app.get("/api/v1/test/errors/400", tags=["Testing"])
async def test_400_error():
    """Test endpoint to trigger a 400 Bad Request error."""
    logger.warning("Test 400 error triggered")
    raise HTTPException(status_code=400, detail="Test 400 error - bad request for monitoring validation")


@app.get("/api/v1/test/errors/500", tags=["Testing"])
async def test_500_error():
    """Test endpoint to trigger a 500 Internal Server Error."""
    logger.error("Test 500 error triggered")
    raise HTTPException(status_code=500, detail="Test 500 error - internal server error for monitoring validation")


@app.get("/api/v1/test/errors/exception", tags=["Testing"])
async def test_unhandled_exception():
    """Test endpoint to trigger an unhandled exception."""
    logger.error("Test unhandled exception triggered")
    # This will be caught by Sentry
    raise ValueError("Test unhandled exception for Sentry monitoring validation")


@app.post("/api/v1/test/errors/ai-failure", tags=["Testing"])
async def test_ai_failure():
    """Test endpoint to simulate AI model failure."""
    logger.error("Test AI failure triggered")

    # Record AI failure in metrics
    metrics_collector = get_metrics_collector()
    await metrics_collector.record_ai_model_request(
        model_name="test_model",
        operation="test_operation",
        duration_ms=100.0,
        success=False,
        error="Simulated AI model failure for testing"
    )

    raise HTTPException(status_code=503, detail="Simulated AI service unavailable")


@app.get("/api/v1/test/slow-endpoint", tags=["Testing"])
async def test_slow_endpoint(delay_seconds: int = 2):
    """Test endpoint with artificial delay to test latency monitoring."""
    import asyncio

    logger.info(f"Test slow endpoint triggered with {delay_seconds}s delay")
    await asyncio.sleep(delay_seconds)

    return {
        "success": True,
        "message": f"Delayed response after {delay_seconds} seconds",
        "delay_seconds": delay_seconds
    }


# Root endpoint
@app.get("/", tags=["Root"])
async def root():
    """Root endpoint with API information."""
    settings = get_settings()
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
        "health": "/health",
        "endpoints": {
            "classify": "POST /api/v1/classify",
            "extract": "POST /api/v1/extract",
            "priority": "POST /api/v1/priority",
            "ocr": "POST /api/v1/ocr",
            "summarize": "POST /api/v1/summarize",
            "process": "POST /api/v1/process",
            "embed": "POST /api/v1/embed",
            "search": "POST /api/v1/search"
        }
    }


if __name__ == "__main__":
    settings = get_settings()
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        # workers=settings.WORKERS,
        reload=settings.DEBUG
    )
