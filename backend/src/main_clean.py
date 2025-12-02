"""
FastAPI Application for DataTrack AI Service.
Cleaned up version - only essential routes aligned with PRD.md
Based on: FastAPI Performance Optimization.md, Async Processing and Concurrency.md
"""

import asyncio
import logging
import time
from contextlib import asynccontextmanager
from typing import Dict, Any, Optional
import uvicorn

from fastapi import FastAPI, Request, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse, Response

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
from .utils.monitoring import MetricsCollector, get_metrics_collector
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
    """Application lifespan manager - handles startup and shutdown events."""
    # Startup
    logger.info("Starting DataTrack AI Service...")
    settings = get_settings()

    try:
        # Pre-warm Gemini client
        gemini = get_gemini_client()
        logger.info("Gemini client initialized")

        # Initialize global metrics collector
        app.state.metrics = get_metrics_collector()
        logger.info("Metrics collector initialized with Prometheus and Sentry")

        # Update service info
        await app.state.metrics.update_service_health("ai_service", "healthy", 0.0, 0.0)

    except Exception as e:
        logger.error(f"Startup error: {e}")
        raise

    logger.info(f"AI Service started on {settings.HOST}:{settings.PORT}")

    yield

    # Shutdown
    logger.info("Shutting down AI Service...")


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


# CORS middleware
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:8080",
        "http://localhost:8001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:8001",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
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


async def get_embeddings() -> EmbeddingsService:
    return get_embeddings_service()


# ============================================================================
# ESSENTIAL ROUTES - Aligned with PRD.md
# ============================================================================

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
        services["google_natural_language"] = "healthy" if status["service_available"] else "fallback_mode"
    except Exception as e:
        logger.warning(f"Language classifier status check failed: {e}")
        services["google_natural_language"] = "unavailable"

    try:
        if settings.CACHE_ENABLED:
            cache = get_cache()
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
            status="healthy" if all(v in ["healthy", "fallback_mode", "disabled"] or "healthy" in str(v) for v in services.values()) else "degraded",
            version=settings.APP_VERSION,
            uptime_seconds=uptime,
            services=services
        ),
        message="AI Service operational",
        error=None,
        processing_time_ms=processing_time
    )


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
            logger.info("Cache hit for classification")
            await app.state.metrics.record_cache_operation("classification", hit=True)
            processing_time = (time.time() - start_time) * 1000
            return ClassifyResponse(
                success=True,
                data=cached,
                message="Classification result (cached)",
                error=None,
                processing_time_ms=processing_time
            )

        await app.state.metrics.record_cache_operation("classification", hit=False)

        # Classify document using Natural Language API with Gemini fallback
        result = await classifier.classify(
            text=request.text,
            language_hint=request.language_hint,
            include_reasoning=request.include_reasoning,
            use_primary_api=True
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
    This is the main endpoint that orchestrates all AI services.
    """
    start_time = time.time()
    steps_completed = []
    errors = []

    try:
        text = request.text

        # Step 1: OCR if needed
        ocr_result = None
        if request.image_base64 or request.file_url:
            try:
                step_start = time.time()
                ocr_result = await ocr_service.process(
                    image_base64=request.image_base64,
                    image_url=request.file_url,
                    enhance_text=True
                )
                text = ocr_result.text
                steps_completed.append({
                    "step": "ocr",
                    "duration_ms": (time.time() - step_start) * 1000,
                    "status": "success"
                })
                logger.info(f"✅ OCR completed: {ocr_result.word_count} words extracted")
            except Exception as e:
                errors.append({"step": "ocr", "error": str(e)})
                logger.error(f"❌ OCR failed: {e}")
                if not text:
                    raise HTTPException(status_code=400, detail="OCR failed and no text provided")

        # Check if we have text to process
        if not text or not text.strip():
            raise HTTPException(status_code=400, detail="No text content available for processing")

        logger.info(f"📝 Processing {len(text)} chars of text...")

        # Step 2: Classification
        classification_result = None
        step_start = time.time()
        try:
            classification_result = await classifier.classify(text=text, use_primary_api=True)
            steps_completed.append({
                "step": "classification",
                "duration_ms": (time.time() - step_start) * 1000,
                "status": "success"
            })
            logger.info(f"✅ Classification: {classification_result.category} ({classification_result.confidence:.2%})")
        except Exception as e:
            errors.append({"step": "classification", "error": str(e)})
            logger.error(f"❌ Classification failed: {e}")

        # Step 3: Extraction
        extraction_result = None
        try:
            extraction_result = await extractor.extract(
                text=text,
                category=classification_result.category if classification_result else None
            )
            steps_completed.append({"step": "extraction", "status": "success"})
        except Exception as e:
            errors.append({"step": "extraction", "error": str(e)})

        # Step 4: Priority scoring
        priority_result = None
        try:
            priority_result = await scorer.score(
                text=text,
                category=classification_result.category if classification_result else None,
                entities=extraction_result.entities if extraction_result else []
            )
            steps_completed.append({"step": "priority", "status": "success"})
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
            steps_completed.append({"step": "summarization", "status": "success"})
        except Exception as e:
            errors.append({"step": "summarization", "error": str(e)})

        total_time = (time.time() - start_time) * 1000

        # Determine status
        status = ProcessingStatus.SUCCESS
        if errors:
            status = ProcessingStatus.PARTIAL if classification_result else ProcessingStatus.FAILED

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
        logger.error(f"Embedding generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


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
            category_filter=request.category_filter,
            min_score=request.min_score
        )

        from .schemas.responses import SearchResult

        search_result = SearchResult(
            query=request.query,
            results=results,
            total_results=len(results),
            search_time_ms=(time.time() - start_time) * 1000
        )

        processing_time = (time.time() - start_time) * 1000

        return SemanticSearchResponse(
            success=True,
            data=search_result,
            message=f"Found {len(results)} relevant documents",
            error=None,
            processing_time_ms=processing_time
        )

    except Exception as e:
        logger.error(f"Semantic search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/metrics", tags=["Monitoring"])
async def get_prometheus_metrics():
    """Prometheus-style metrics endpoint."""
    metrics_collector = get_metrics_collector()
    metrics_data = metrics_collector.get_prometheus_metrics()
    content_type = metrics_collector.get_prometheus_content_type()

    return Response(content=metrics_data, media_type=content_type)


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
        reload=settings.DEBUG
    )
