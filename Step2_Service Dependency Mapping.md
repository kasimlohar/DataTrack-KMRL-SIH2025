Collecting workspace information# AI Services & Backend Service Mapping Analysis

## Executive Summary

After analyzing both codebases, I found:
- **ai-services**: 12 service files (comprehensive but varying quality)
- **backend**: 4 core AI services + 4 models (sophisticated, production-ready)
- **Merge Strategy**: Port 4 backend services into ai-services, enhance 3 existing ai-services, keep 5 ai-services as-is
- **Critical Finding**: Both have Gemini clients - backend's is more robust

---

## 1. AI-Services Service Inventory

### Location: services

| Service File | Main Functions | Functionality Level | External APIs | Notes |
|-------------|----------------|---------------------|---------------|-------|
| **audio_analysis_service.py** | `analyze_audio()` - Transcribe & analyze audio files | **Medium** | Gemini Audio API | Uses `gemini_client`, supports MP3/WAV/M4A |
| **chunking_service.py** | `chunk_text()` - Split text into semantic chunks | **Basic** | None | Simple sentence-based chunking, no overlap |
| **classification_service.py** | `classify_document()` - Categorize documents into KMRL departments | **Medium** | Gemini | Uses structured prompts, KMRL categories from config |
| **document_processor.py** | `process_document()` - Orchestrate full pipeline | **Advanced** | Multiple (OCR, S3, Supabase, Pinecone) | Coordinates all services, DB storage |
| **embeddings_service.py** | `generate_embeddings()` - Create text embeddings | **Advanced** | Gemini Embeddings API | Text-embedding-004 model, batch support |
| **extraction_service.py** | `extract_entities()` - Extract named entities | **Basic** | Gemini | Simple entity extraction, no structured output |
| **gemini_client.py** | `GeminiClient` class - API wrapper | **Medium** | Google Gemini Pro | Basic client, retry logic, JSON parsing |
| **ocr_service.py** | `process_image_ocr()`, `process_pdf_ocr()` | **Medium** | Gemini Vision, PyMuPDF | Multi-format support (PDF, images, DOCX) |
| **rag_service.py** | `search_documents()`, `generate_answer()` | **Advanced** | Pinecone, Gemini | Hybrid search (vector + metadata), context retrieval |
| **s3_service.py** | `upload_file()`, `download_file()`, `get_presigned_url()` | **Advanced** | AWS S3 | Complete S3 integration with presigned URLs |
| **translation_service.py** | `detect_language()`, `translate_text()` | **Medium** | Gemini | Multi-language support (en, ml, hi, ta, te) |
| **video_analysis_service.py** | `analyze_video()` - Extract frames & analyze | **Medium** | Gemini Vision API | Video → frames → analysis, supports MP4/AVI/MOV |

### Summary Statistics:
- **Total Services**: 12
- **Advanced**: 4 (document_processor, embeddings, rag, s3)
- **Medium**: 6 (audio, classification, gemini_client, ocr, translation, video)
- **Basic**: 2 (chunking, extraction)

---

## 2. Backend Services/Models Inventory

### Location: src

#### A. Core Services (services)

| Service File | Main Functions | Dependencies | External APIs | Prompt Templates |
|-------------|----------------|--------------|---------------|------------------|
| **classifier.py** | `ClassificationService.classify()` - Document classification | `gemini_client.py`, `prompts.py` | Gemini Pro | Uses `CLASSIFICATION_PROMPT` from prompts.py |
| **extractor.py** | `ExtractionService.extract_entities()` - Structured entity extraction | `gemini_client.py`, `prompts.py` | Gemini Pro | Uses `EXTRACTION_PROMPT` with JSON schema |
| **scorer.py** | `ScoringService.calculate_priority()` - Priority/urgency scoring | `gemini_client.py`, `prompts.py` | Gemini Pro | Uses `PRIORITY_SCORING_PROMPT` |
| **summarizer.py** | `SummarizationService.summarize()` - Document summarization | `gemini_client.py`, `prompts.py` | Gemini Pro | Uses `SUMMARIZATION_PROMPT` |

#### B. AI Models (models)

| Model File | Main Classes/Functions | Dependencies | External APIs | Notes |
|------------|------------------------|--------------|---------------|-------|
| **embeddings.py** | `EmbeddingService` class - Generate & store embeddings | Gemini, Supabase | Gemini Embeddings | Similar to ai-services but with caching |
| **gemini_client.py** | `GeminiClient` class - Robust API wrapper | None (standalone) | Google Gemini | **More advanced** than ai-services version |
| **language_classifier.py** | `LanguageClassifier` - Detect document language | `gemini_client.py` | Gemini Pro | Detects en, ml, hi, ta, te + confidence |
| **vision_ocr.py** | `VisionOCR` class - Advanced OCR with Vision API | `gemini_client.py` | Gemini Vision | **Superior** to ai-services OCR |

#### C. Configuration (config)

| File | Content | Purpose |
|------|---------|---------|
| **prompts.py** | Structured prompt templates | All AI services reference this |
| **settings.py** | Environment config, API keys | Central configuration |

### Key Findings:

1. **Better Prompts**: Backend has structured, well-engineered prompts in `prompts.py`
2. **JSON Schema Enforcement**: Extractor uses JSON mode with schema validation
3. **Production-Ready**: All services have proper error handling, retries, logging
4. **Missing in ai-services**: Priority scoring, summarization, language detection

---

## 3. Service Merge Plan

| Service Name | ai-services Status | backend Status | Quality Comparison | **Recommended Action** |
|-------------|-------------------|----------------|-------------------|----------------------|
| **OCR/Vision** | ✅ Medium (`ocr_service.py`) | ✅ Advanced (`vision_ocr.py`) | backend > ai-services | **MERGE** - Replace ai-services OCR with backend's VisionOCR |
| **Classification** | ✅ Medium (`classification_service.py`) | ✅ Advanced (`classifier.py`) | backend > ai-services | **MERGE** - Use backend's prompts, keep ai-services structure |
| **Entity Extraction** | ⚠️ Basic (`extraction_service.py`) | ✅ Advanced (`extractor.py`) | backend >> ai-services | **REPLACE** - Backend's JSON schema extraction far superior |
| **Priority Scoring** | ❌ Missing | ✅ Complete (`scorer.py`) | N/A | **PORT** - Copy backend scorer to ai-services |
| **Summarization** | ❌ Missing | ✅ Complete (`summarizer.py`) | N/A | **PORT** - Copy backend summarizer to ai-services |
| **Language Detection** | ⚠️ Partial (in translation) | ✅ Dedicated (`language_classifier.py`) | backend > ai-services | **MERGE** - Extract to separate service |
| **Translation** | ✅ Medium | ❌ Missing | ai-services wins | **KEEP** - ai-services has full translation |
| **Embeddings** | ✅ Advanced | ✅ Advanced | Similar | **KEEP** ai-services, add caching from backend |
| **RAG/Search** | ✅ Advanced | ❌ Missing | ai-services wins | **KEEP** - ai-services has Pinecone integration |
| **Document Processing** | ✅ Advanced (orchestrator) | ❌ Missing | ai-services wins | **KEEP** - Core pipeline orchestrator |
| **Audio Analysis** | ✅ Medium | ❌ Missing | ai-services wins | **KEEP** - Unique to ai-services |
| **Video Analysis** | ✅ Medium | ❌ Missing | ai-services wins | **KEEP** - Unique to ai-services |
| **S3 Storage** | ✅ Advanced | ❌ Missing | ai-services wins | **KEEP** - Essential for file storage |
| **Chunking** | ⚠️ Basic | ❌ Missing | ai-services (needs improvement) | **ENHANCE** - Add semantic chunking, overlap |
| **Gemini Client** | ⚠️ Medium | ✅ Advanced | backend > ai-services | **REPLACE** - Backend has better error handling |

### Action Summary:
- **MERGE**: 4 services (OCR, Classification, Extraction, Language Detection)
- **PORT**: 2 services (Priority Scoring, Summarization)
- **REPLACE**: 1 service (Gemini Client)
- **KEEP**: 7 services (Translation, Embeddings, RAG, Document Processing, Audio, Video, S3)
- **ENHANCE**: 1 service (Chunking)

---

## 4. Shared Dependencies Analysis

### A. Gemini Client Comparison

#### ai-services: gemini_client.py
```python
class GeminiClient:
    def __init__(self):
        genai.configure(api_key=settings.GEMINI_API_KEY)
        self.model = genai.GenerativeModel('gemini-1.5-pro')
    
    def generate(self, prompt: str) -> str:
        response = self.model.generate_content(prompt)
        return response.text
    
    def generate_json(self, prompt: str) -> dict:
        # Basic JSON parsing
        response = self.generate(prompt)
        return json.loads(response)
    
    def analyze_image(self, image_path: str, prompt: str) -> str:
        # Vision API support
        ...
```

**Features:**
- ✅ Basic text generation
- ✅ Vision API support
- ⚠️ Simple JSON parsing (no schema validation)
- ⚠️ Basic error handling
- ❌ No retry logic
- ❌ No rate limiting

#### backend: gemini_client.py
```python
class GeminiClient:
    def __init__(self):
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        self.model = genai.GenerativeModel(
            'gemini-1.5-pro',
            generation_config={
                "temperature": 0.7,
                "top_p": 0.95,
                "top_k": 40,
                "max_output_tokens": 8192,
            }
        )
    
    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=10))
    def generate_content(self, prompt: str, **kwargs) -> str:
        # Retry logic with exponential backoff
        ...
    
    def generate_with_schema(self, prompt: str, schema: dict) -> dict:
        # JSON mode with schema enforcement
        response = self.model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        return self._validate_schema(response.text, schema)
    
    def analyze_vision(self, image_data, prompt: str) -> str:
        # Advanced vision with multiple safety settings
        ...
```

**Features:**
- ✅ Advanced generation config (temperature, top_p, top_k)
- ✅ Retry logic with exponential backoff
- ✅ JSON schema validation
- ✅ Rate limiting awareness
- ✅ Comprehensive error handling
- ✅ Safety settings control

**Winner**: **backend** - More production-ready, better error handling

---

### B. Prompt Templates Comparison

#### ai-services: Inline Prompts
Prompts are scattered across service files:

```python
# In classification_service.py
prompt = f"""
Classify this document into one of these categories:
{categories}

Document text: {text}

Return JSON with category and confidence.
"""
```

**Issues:**
- ❌ No centralized prompt management
- ❌ Hard to version control prompts
- ❌ Difficult to A/B test prompt variations
- ❌ No prompt engineering best practices

#### backend: prompts.py
```python
CLASSIFICATION_PROMPT = """
You are an expert document classifier for Kochi Metro Rail Limited (KMRL).

Context: {context}
Document Categories: {categories}

Document to classify:
---
{document_text}
---

Instructions:
1. Analyze the document content carefully
2. Identify the primary category based on KMRL operations
3. Consider department responsibilities and document types
4. Assign a confidence score (0.0 to 1.0)

Output Format (JSON):
{
  "category": "string",
  "department": "string",
  "confidence": float,
  "reasoning": "string"
}
"""

EXTRACTION_PROMPT = """
Extract the following entities from the document:
- Dates (format: YYYY-MM-DD)
- Amounts (with currency)
- Person names
- Organizations
- Locations
- Reference numbers

Document:
{document_text}

Return structured JSON matching this schema:
{schema}
"""

PRIORITY_SCORING_PROMPT = """
Analyze document urgency and assign a priority score (0-10).

Consider:
- Deadline urgency
- Safety implications
- Regulatory requirements
- Financial impact
- Keywords: urgent, critical, immediate, deadline

Document: {document_text}

Output JSON:
{
  "priority_score": int,
  "urgency_level": "LOW|MEDIUM|HIGH|CRITICAL",
  "reasoning": "string",
  "suggested_routing": ["department1", "department2"]
}
"""

SUMMARIZATION_PROMPT = """
Create a concise executive summary of this document.

Length: 2-3 sentences max
Focus on: Key decisions, action items, deadlines

Document: {document_text}

Output JSON:
{
  "summary": "string",
  "key_points": ["point1", "point2"],
  "action_items": ["item1", "item2"]
}
"""
```

**Advantages:**
- ✅ Centralized prompt management
- ✅ Consistent formatting
- ✅ Easy to version and test
- ✅ Best practices embedded (few-shot examples, clear instructions)
- ✅ Schema-driven outputs

**Winner**: **backend** - Professional prompt engineering

---

### C. Configuration Files

#### ai-services: config

| File | Purpose | Quality |
|------|---------|---------|
| **settings.py** | Environment variables, API keys | ✅ Good - Uses Pydantic BaseSettings |
| **kmrl_structure.py** | KMRL departments, categories | ✅ Good - Comprehensive KMRL data |
| **models.py** | Pydantic models for requests/responses | ✅ Good - Type safety |

```python
# kmrl_structure.py
KMRL_DEPARTMENTS = [
    "Operations",
    "Safety & Compliance",
    "Engineering",
    "Finance",
    "HR",
    "Legal",
    "Public Relations"
]

DOCUMENT_CATEGORIES = {
    "Safety Reports": ["Operations", "Safety & Compliance"],
    "Financial Statements": ["Finance"],
    "Legal Notices": ["Legal"],
    # ... more mappings
}
```

#### backend: config

| File | Purpose | Quality |
|------|---------|---------|
| **settings.py** | Environment config | ✅ Good - Similar to ai-services |
| **prompts.py** | All AI prompts | ✅ Excellent - Centralized |

**Winner**: **ai-services** for KMRL structure, **backend** for prompts

**Recommendation**: Merge both - keep ai-services' `kmrl_structure.py`, add backend's `prompts.py`

---

### D. Utility Functions

#### ai-services: utils

| File | Functions | Purpose |
|------|-----------|---------|
| **document_detector.py** | `detect_file_type()`, `validate_document()` | File type detection |
| **helpers.py** | `clean_text()`, `format_date()`, `sanitize_filename()` | General utilities |
| **preprocessing.py** | `preprocess_text()`, `remove_stopwords()` | Text preprocessing |
| **postprocessing.py** | `format_response()`, `validate_json()` | Response formatting |

**Features:**
- ✅ File type detection (PDF, DOCX, images)
- ✅ Text cleaning utilities
- ⚠️ Basic preprocessing (could be enhanced)
- ✅ Response validation

#### backend: utils

| File | Functions | Purpose |
|------|-----------|---------|
| **cache.py** | `@cached` decorator, `CacheManager` | Redis/in-memory caching |
| **monitoring.py** | `track_performance()`, `log_metrics()` | Performance monitoring |
| **registry.py** | Service registry pattern | Dependency injection |

**Features:**
- ✅ Caching layer (missing in ai-services)
- ✅ Performance monitoring
- ✅ Service registry for dependency management
- ❌ No file detection utilities

**Winner**: **Combine both** - ai-services has file utilities, backend has caching/monitoring

---

## 5. Detailed Merge Strategy

### Phase 1: Foundation (Day 1 Morning)

#### Step 1: Merge Configuration
**Files to merge:**
```
backend/src/config/prompts.py → ai-services/src/config/prompts.py (NEW)
backend/src/config/settings.py → ai-services/src/config/settings.py (ENHANCE)
```

**Actions:**
1. Copy `prompts.py` to ai-services
2. Merge any missing env vars from backend's `settings.py`
3. Test all prompts work with ai-services Gemini client

#### Step 2: Replace Gemini Client
**Files to replace:**
```
backend/src/models/gemini_client.py → ai-services/src/services/gemini_client.py (REPLACE)
```

**Actions:**
1. Backup current gemini_client.py
2. Copy backend's `gemini_client.py` to ai-services
3. Update all imports in ai-services to use new client
4. Test: `pytest tests/test_gemini_client.py`

**Breaking Changes:**
- Method names may differ (`generate()` vs `generate_content()`)
- Need to update all service files that import GeminiClient

**Migration:**
```python
# Old (ai-services):
from services.gemini_client import GeminiClient
client = GeminiClient()
response = client.generate(prompt)

# New (backend):
from services.gemini_client import GeminiClient
client = GeminiClient()
response = client.generate_content(prompt)  # ← method name changed
```

---

### Phase 2: Port Missing Services (Day 1 Afternoon)

#### Step 3: Port Priority Scorer
**File to port:**
```
backend/src/services/scorer.py → ai-services/src/services/priority_service.py (NEW)
```

**Dependencies:**
- Requires `prompts.py` (already merged)
- Requires `gemini_client.py` (already replaced)

**Actions:**
1. Create `ai-services/src/services/priority_service.py`
2. Copy `ScoringService` class from backend
3. Update imports to ai-services paths
4. Add to `document_processor.py` pipeline

**Integration Point:**
```python
# In document_processor.py
from services.priority_service import PriorityService

async def process_document(file):
    # ... existing OCR, classification ...
    
    # NEW: Add priority scoring
    priority_service = PriorityService()
    priority_result = await priority_service.calculate_priority(extracted_text)
    
    # Store in database
    await supabase.table('documents').update({
        'priority_score': priority_result['priority_score'],
        'urgency_level': priority_result['urgency_level']
    }).eq('id', doc_id).execute()
```

#### Step 4: Port Summarizer
**File to port:**
```
backend/src/services/summarizer.py → ai-services/src/services/summarization_service.py (NEW)
```

**Actions:**
1. Create `ai-services/src/services/summarization_service.py`
2. Copy `SummarizationService` class
3. Add to document processing pipeline
4. Store summary in database

---

### Phase 3: Merge Enhanced Services (Day 2 Morning)

#### Step 5: Enhance OCR Service
**Files to merge:**
```
backend/src/models/vision_ocr.py + ai-services/src/services/ocr_service.py → Enhanced ocr_service.py
```

**Strategy:**
- Keep ai-services file as base (has multi-format support)
- Add backend's Vision API improvements
- Add language hint support from backend
- Add confidence scoring

**Key Enhancements:**
```python
# From backend vision_ocr.py:
class VisionOCR:
    def extract_text(self, image, language_hints=['en', 'ml']):
        # Advanced vision API with language hints
        ...
    
    def assess_quality(self, text: str) -> float:
        # OCR quality confidence scoring
        ...

# Merge into ai-services ocr_service.py:
async def process_image_ocr(image, language_hints=['en', 'ml', 'hi']):
    # Use backend's vision method
    vision_ocr = VisionOCR()
    text = vision_ocr.extract_text(image, language_hints)
    quality = vision_ocr.assess_quality(text)
    
    return {
        'text': text,
        'confidence': quality,
        'language_hints_used': language_hints
    }
```

#### Step 6: Enhance Classification Service
**Files to merge:**
```
backend/src/services/classifier.py + ai-services/src/services/classification_service.py
```

**Strategy:**
- Keep ai-services structure (uses KMRL config properly)
- Replace prompts with backend's structured prompts
- Add JSON schema validation from backend
- Add confidence thresholding

**Key Changes:**
```python
# Current ai-services:
async def classify_document(text: str):
    prompt = f"Classify: {text}"  # Simple inline prompt
    response = gemini_client.generate(prompt)
    return json.loads(response)

# Enhanced (using backend approach):
from config.prompts import CLASSIFICATION_PROMPT
from config.kmrl_structure import DOCUMENT_CATEGORIES

async def classify_document(text: str):
    prompt = CLASSIFICATION_PROMPT.format(
        context="KMRL document classification",
        categories=json.dumps(DOCUMENT_CATEGORIES),
        document_text=text
    )
    
    schema = {
        "category": "string",
        "department": "string",
        "confidence": "float",
        "reasoning": "string"
    }
    
    response = gemini_client.generate_with_schema(prompt, schema)
    
    # Threshold check
    if response['confidence'] < 0.7:
        response['needs_manual_review'] = True
    
    return response
```

#### Step 7: Replace Entity Extraction
**Files:**
```
backend/src/services/extractor.py → ai-services/src/services/extraction_service.py (REPLACE)
```

**Reason for Full Replacement:**
- Backend's extraction is **significantly better** (JSON schema, structured output)
- ai-services extraction is too basic (just text parsing)

**Actions:**
1. Backup extraction_service.py
2. Copy backend's `extractor.py` as new `extraction_service.py`
3. Update imports
4. Add to document processing pipeline

**New Capabilities:**
```python
# Backend extractor provides:
{
  "dates": [
    {"value": "2024-06-15", "context": "deadline", "confidence": 0.95}
  ],
  "amounts": [
    {"value": 50000, "currency": "INR", "context": "budget", "confidence": 0.92}
  ],
  "persons": [
    {"name": "John Doe", "role": "Manager", "confidence": 0.88}
  ],
  "organizations": [
    {"name": "KMRL", "type": "metro_authority", "confidence": 0.98}
  ],
  "locations": [
    {"name": "Kochi", "type": "city", "confidence": 0.90}
  ]
}
```

---

### Phase 4: Enhance Existing Services (Day 2 Afternoon)

#### Step 8: Add Language Detection Service
**File to create:**
```
backend/src/models/language_classifier.py → ai-services/src/services/language_detection_service.py (NEW)
```

**Purpose:**
- Extract language detection logic from `translation_service.py`
- Use backend's more sophisticated detection
- Integrate before translation step

**Integration:**
```python
# In document_processor.py pipeline:
from services.language_detection_service import LanguageDetector

async def process_document(file):
    # After OCR
    extracted_text = await ocr_service.process(file)
    
    # NEW: Detect language
    lang_detector = LanguageDetector()
    language_info = await lang_detector.detect(extracted_text)
    # Returns: {'language': 'ml', 'confidence': 0.95, 'mixed': False}
    
    # Only translate if not English
    if language_info['language'] != 'en':
        translated = await translation_service.translate(
            extracted_text, 
            target='en'
        )
        text_for_processing = translated
    else:
        text_for_processing = extracted_text
```

#### Step 9: Enhance Chunking Service
**File to enhance:**
```
ai-services/src/services/chunking_service.py (ENHANCE)
```

**Current Issues:**
- Only simple sentence splitting
- No semantic awareness
- No chunk overlap
- No size control

**Enhancements to Add:**
```python
# Add these features:
1. Semantic chunking (group related sentences)
2. Configurable chunk size (tokens, not just sentences)
3. Overlap between chunks (important for RAG)
4. Preserve context (headers, section titles)

# New implementation:
async def chunk_text(
    text: str,
    chunk_size: int = 500,  # tokens
    overlap: int = 50,       # overlap tokens
    method: str = "semantic" # "semantic" or "fixed"
) -> List[dict]:
    if method == "semantic":
        chunks = await _semantic_chunking(text, chunk_size, overlap)
    else:
        chunks = await _fixed_chunking(text, chunk_size, overlap)
    
    return [
        {
            'chunk_id': i,
            'text': chunk,
            'start_pos': start,
            'end_pos': end,
            'tokens': count_tokens(chunk)
        }
        for i, (chunk, start, end) in enumerate(chunks)
    ]
```

---

## 6. Dependency Map

### Critical Dependencies to Unify

```
┌─────────────────────────────────────────────────────────┐
│                  UNIFIED DEPENDENCIES                    │
└─────────────────────────────────────────────────────────┘

1. Gemini Client (REPLACE with backend version)
   ├── Used by: ALL AI services
   ├── Source: backend/src/models/gemini_client.py
   └── Target: ai-services/src/services/gemini_client.py

2. Prompts (MERGE backend's prompts.py)
   ├── Used by: classifier, extractor, scorer, summarizer
   ├── Source: backend/src/config/prompts.py
   └── Target: ai-services/src/config/prompts.py (NEW)

3. KMRL Structure (KEEP ai-services)
   ├── Used by: classification, document_processor
   ├── Source: ai-services/src/config/kmrl_structure.py
   └── Already exists, no change needed

4. Settings (MERGE both)
   ├── ai-services has: S3, Supabase, Pinecone configs
   ├── backend has: Additional Gemini configs
   └── Merge backend's settings into ai-services

5. Utilities (COMBINE both)
   ├── From ai-services: document_detector, helpers, preprocessing
   ├── From backend: cache, monitoring, registry
   └── Keep all, they complement each other
```

### Service Dependency Chain

```
Document Upload
    ↓
OCR Service (uses: gemini_client, language_detector)
    ↓
Language Detection (uses: gemini_client)
    ↓
Translation Service (uses: gemini_client, language_detector)
    ↓
Classification Service (uses: gemini_client, prompts, kmrl_structure)
    ↓
Entity Extraction (uses: gemini_client, prompts)
    ↓
Priority Scoring (uses: gemini_client, prompts)
    ↓
Summarization (uses: gemini_client, prompts)
    ↓
Chunking Service (uses: helpers)
    ↓
Embeddings Service (uses: gemini_client, chunking)
    ↓
RAG Service (stores in Pinecone)
    ↓
S3 Storage (final file storage)
```

---

## 7. Version Conflicts & Incompatibilities

### A. Python Package Versions

#### ai-services: `requirements.txt`
```
fastapi==0.104.1
google-generativeai==0.3.1
pinecone-client==2.2.4
supabase==1.0.3
boto3==1.28.85
PyMuPDF==1.23.8
python-docx==1.1.0
Pillow==10.1.0
```

#### backend: `requirements.txt`
```
fastapi==0.104.1        # ✅ MATCH
google-generativeai==0.3.2  # ⚠️ MINOR VERSION DIFF (0.3.1 vs 0.3.2)
pydantic==2.5.0
tenacity==8.2.3         # ❌ MISSING in ai-services
redis==5.0.1            # ❌ MISSING in ai-services (for caching)
```

**Conflicts:**
- `google-generativeai`: Minor version diff (0.3.1 vs 0.3.2)
  - **Resolution**: Upgrade ai-services to 0.3.2
  - **Risk**: Low - patch version, should be compatible

**Missing Packages in ai-services:**
- `tenacity` (for retry logic in Gemini client)
- `redis` (for caching layer)

**Action Required:**
```bash
# Update ai-services requirements.txt
google-generativeai==0.3.2  # upgrade
tenacity==8.2.3             # add for retry logic
redis==5.0.1                # add for caching (optional)
```

### B. API Version Differences

#### Gemini API
Both use Gemini 1.5 Pro, but:

- **ai-services**: Uses basic `generate_content()` method
- **backend**: Uses advanced config (temperature, top_p, JSON mode)

**Resolution**: Backend's approach is better, use it

#### Supabase
- **ai-services**: Uses Supabase Python client v1.0.3
- **backend**: Doesn't use Supabase directly (would need to add)

**Resolution**: Keep ai-services Supabase integration, no conflict

---

## 8. Implementation Priority Matrix

| Priority | Service | Effort | Impact | Dependencies | Deadline |
|----------|---------|--------|--------|--------------|----------|
| **P0** | Replace Gemini Client | 2h | Critical | None | Day 1 AM |
| **P0** | Merge Prompts Config | 1h | Critical | Gemini Client | Day 1 AM |
| **P1** | Port Priority Scorer | 3h | High | Prompts, Gemini | Day 1 PM |
| **P1** | Port Summarizer | 3h | High | Prompts, Gemini | Day 1 PM |
| **P1** | Replace Entity Extractor | 4h | High | Prompts, Gemini | Day 2 AM |
| **P2** | Enhance OCR Service | 4h | High | Gemini Client | Day 2 AM |
| **P2** | Enhance Classification | 3h | Medium | Prompts, KMRL Config | Day 2 AM |
| **P2** | Add Language Detection | 2h | Medium | Gemini Client | Day 2 PM |
| **P3** | Enhance Chunking | 3h | Medium | None | Day 2 PM |
| **P3** | Merge Settings | 1h | Low | None | Day 2 PM |
| **P3** | Add Caching Layer | 4h | Low | Redis (optional) | Day 3 |

**Total Effort**: ~30 hours (~4 days with testing)

---

## 9. Testing Strategy

### Unit Tests Required

```python
# tests/test_gemini_client.py
def test_generate_content():
    client = GeminiClient()
    response = client.generate_content("What is KMRL?")
    assert response is not None
    assert len(response) > 0

def test_generate_with_schema():
    client = GeminiClient()
    schema = {"category": "string", "confidence": "float"}
    response = client.generate_with_schema("Classify this", schema)
    assert "category" in response
    assert "confidence" in response

def test_retry_logic():
    # Test that retries work on API failures
    ...

# tests/test_priority_service.py
def test_priority_scoring():
    service = PriorityService()
    result = service.calculate_priority("URGENT: Safety incident")
    assert result['priority_score'] >= 7
    assert result['urgency_level'] == "HIGH" or "CRITICAL"

# tests/test_extraction_service.py
def test_entity_extraction():
    service = ExtractionService()
    text = "Meeting on 2024-06-15 with budget of ₹50,000"
    result = service.extract_entities(text)
    assert len(result['dates']) > 0
    assert len(result['amounts']) > 0
```

### Integration Tests

```python
# tests/test_document_pipeline.py
@pytest.mark.asyncio
async def test_full_pipeline():
    # Upload → OCR → Classify → Extract → Score → Summarize → Embed
    file = open("test_safety_report.pdf", "rb")
    
    result = await document_processor.process_document(file)
    
    assert result['ocr_text'] is not None
    assert result['classification'] is not None
    assert result['extracted_entities'] is not None
    assert result['priority_score'] is not None
    assert result['summary'] is not None
    assert result['embeddings'] is not None
```

---

## 10. Rollback Plan

### Git Strategy
```bash
# Before starting merge
git checkout -b feature/backend-ai-services-merge
git checkout -b backup/pre-merge-state

# For each service merge
git checkout feature/backend-ai-services-merge
git add ai-services/src/services/<service>.py
git commit -m "Merge: Add <service> from backend"

# If something breaks
git checkout backup/pre-merge-state
git checkout ai-services/src/services/<service>.py  # restore old version
```

### Service-by-Service Rollback
Each service merge should be:
1. **Independent** - Can be reverted without affecting others
2. **Tested** - Unit tests pass before committing
3. **Documented** - Migration notes in commit message

**Critical Services** (have rollback plan ready):
- Gemini Client (affects ALL services)
- Document Processor (orchestrator)
- Classification (used by frontend)

---

## 11. Final Recommendations

### ✅ DO:
1. **Start with Gemini Client** - Foundation for everything else
2. **Test each merge** - Don't merge multiple services at once
3. **Use backend's prompts.py** - Professional prompt engineering
4. **Port priority scorer & summarizer** - Critical missing features
5. **Keep ai-services' RAG/S3/Supabase** - Already working well

### ⚠️ CAREFUL:
1. **Gemini client changes** - Update ALL service imports
2. **Prompt format changes** - Might affect existing classifications
3. **Database schema** - Ensure new fields (priority_score, summary) exist
4. **API response changes** - Frontend might expect old format

### ❌ DON'T:
1. **Don't merge everything at once** - Too risky
2. **Don't skip tests** - Each service needs validation
3. **Don't remove ai-services code** - Keep backups
4. **Don't deploy to production** - Test in staging first

---

## Summary

**Total Services:**
- ai-services: 12 services
- backend: 8 services/models
- **After merge: 15 services** (7 kept, 4 merged, 2 ported, 1 replaced, 1 enhanced)

**Estimated Timeline:**
- Day 1: Foundation (Gemini, Prompts) + Port Services (Priority, Summary)
- Day 2: Merge Services (OCR, Classification, Extraction) + Enhance (Language, Chunking)
- Day 3: Testing, Documentation, Edge Cases
- **Total: 3 days** for core merge + 1 day buffer

**Risk Level:** Medium
- Main risk: Gemini client replacement affects all services
- Mitigation: Thorough testing, rollback plan ready

**Expected Improvement:**
- ✅ Better AI quality (backend's prompts)
- ✅ New features (priority scoring, summarization)
- ✅ More robust error handling (retries, schema validation)
- ✅ Production-ready architecture