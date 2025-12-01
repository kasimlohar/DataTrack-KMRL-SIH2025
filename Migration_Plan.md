Collecting workspace information# Step-by-Step Plan for Phase 2: Merge AI Pipeline (Days 2-3)

## Overview
Integrate backend's sophisticated AI processing pipeline into ai-services while ensuring frontend compatibility and minimal breaking changes.

---

## Pre-Phase Analysis (4-6 hours)

### Step 1: Frontend API Contract Analysis
**Objective**: Understand what the current frontend expects from the backend

1. **Review client code** - Examine all API calls in:
   - `client/app/(dashboard)/upload/page.tsx` - Document upload flow
   - `client/app/(dashboard)/search/page.tsx` - Search/RAG queries
   - `client/app/(dashboard)/dashboard/page.tsx` - Dashboard stats
   - `client/app/(dashboard)/analytics/page.tsx` - Analytics data
   - [`client/app/(dashboard)/document/[id]/page.tsx`](client/app/(dashboard)/document/[id]/page.tsx) - Document details

2. **Document current API endpoints** used by frontend:
   - List all `fetch()` calls
   - Note expected request/response formats
   - Identify any hardcoded assumptions (field names, status values, etc.)

3. **Review existing ai-services frontend integration**:
   - Check routers for current endpoint implementations
   - Compare with what frontend actually calls
   - Identify gaps and mismatches

4. **Create API compatibility matrix**:
   ```
   Endpoint | Frontend Expects | Current ai-services | backend/ | Action Needed
   ---------|------------------|---------------------|----------|---------------
   POST /upload | {id, status} | ✅ Exists | Enhanced | Merge enhancements
   GET /documents/{id} | Full doc object | ⚠️ Partial | Complete | Enhance
   POST /chat | RAG response | ✅ Works | N/A | Keep as-is
   GET /analytics | Stats object | ❌ Missing | N/A | Create new
   ```

### Step 2: Service Dependency Mapping
**Objective**: Understand what services exist where and their dependencies

1. **Catalog ai-services existing services**:
   - Map services - what's already implemented?
   - Note: ocr_service.py, embeddings_service.py, rag_service.py, etc.
   - Check their current functionality level

2. **Catalog backend services to merge**:
   - Map services and models
   - Identify: classifier.py, extractor.py, scorer.py, summarizer.py, vision_ocr.py
   - Note their dependencies (Gemini client, prompts, etc.)

3. **Create service merge plan** - For each backend service:
   ```
   Service | Exists in ai-services? | Quality Level | Action
   --------|------------------------|---------------|--------
   OCR | ✅ Basic | Low | Enhance with backend version
   Classification | ⚠️ Partial | Medium | Merge both implementations
   Extraction | ❌ Missing | N/A | Copy from backend
   Priority | ❌ Missing | N/A | Copy from backend
   Summarization | ❌ Missing | N/A | Copy from backend
   Translation | ✅ Exists | Medium | Keep, add enhancements
   ```

4. **Identify shared dependencies**:
   - Gemini client implementations (ai-services vs backend)
   - Prompt templates (backend has structured prompts)
   - Configuration files (KMRL structure, categories)
   - Utility functions (preprocessing, helpers)

---

## Day 1: Foundation & Core Services Migration

### Morning Session (3-4 hours): Shared Infrastructure

#### Step 3: Merge Configuration Files
**Objective**: Create unified config that both systems can use

1. **Compare configuration approaches**:
   - Review settings.py
   - Review settings.py
   - Note differences in environment variables, defaults

2. **Merge KMRL structure definitions**:
   - Copy prompts.py → `ai-services/src/config/prompts.py`
   - Ensure kmrl_structure.py has all department/category definitions
   - Add any missing KMRL-specific constants

3. **Update settings.py**:
   - Add new environment variables needed by backend services
   - Merge any processing parameters (OCR DPI, chunk sizes, etc.)
   - Ensure no conflicts with existing ai-services settings

4. **Create settings migration checklist**:
   - New env vars to add to `.env.example`
   - Updated `.env` for local testing
   - Document any breaking changes for deployment

#### Step 4: Unify Gemini Client
**Objective**: Single, robust Gemini API client for all services

1. **Compare implementations**:
   - Review gemini_client.py
   - Review gemini_client.py
   - Note feature differences (vision support, JSON mode, retry logic)

2. **Choose best features from each**:
   - Vision API support (likely in backend)
   - Error handling & retries (check both)
   - Rate limiting logic
   - Response parsing utilities

3. **Merge into single client**:
   - Keep in gemini_client.py
   - Ensure methods: `generate()`, `generate_with_image()`, `generate_json()`
   - Add comprehensive error handling
   - Include retry decorator for API failures

4. **Test merged client**:
   - Create simple test script
   - Verify text generation works
   - Verify vision/image analysis works
   - Verify JSON response parsing works

### Afternoon Session (3-4 hours): OCR & Translation Services

#### Step 5: Enhance OCR Service
**Objective**: Robust OCR that handles images, PDFs, multilingual content

1. **Review both OCR implementations**:
   - ocr_service.py - current implementation
   - vision_ocr.py - enhanced version

2. **Identify enhancements to port**:
   - Multi-page PDF handling
   - Language hint support (Malayalam, Hindi)
   - OCR quality assessment
   - Text cleaning/normalization
   - Confidence scoring

3. **Merge implementations**:
   - Keep ai-services file as base
   - Add backend's vision API integration
   - Add PDF processing logic
   - Add text cleaning utilities
   - Ensure uses unified Gemini client

4. **Create OCR test cases**:
   - Test with sample safety report (English)
   - Test with Malayalam invoice
   - Test with mixed-language document
   - Verify text extraction quality
   - Note any failures for follow-up

#### Step 6: Enhance Translation Service
**Objective**: Detect and translate non-English content

1. **Review current implementation**:
   - translation_service.py - if exists
   - language_classifier.py - language detection

2. **Add missing capabilities**:
   - Language detection (en, ml, hi, mixed)
   - Translation to English for processing
   - Preserve original text alongside translation
   - Handle mixed-language documents

3. **Integration points**:
   - Should be called after OCR
   - Should return both original & translated text
   - Should store language metadata in database
   - Should handle translation failures gracefully

4. **Test translation flow**:
   - English doc → no translation needed
   - Malayalam doc → should translate
   - Mixed doc → should translate non-English portions
   - Verify database stores both versions

---

## Day 2: Advanced AI Services

### Morning Session (3-4 hours): Classification & Extraction

#### Step 7: Merge Classification Service
**Objective**: Accurate document classification into KMRL categories

1. **Compare implementations**:
   - classification_service.py - basic version
   - classifier.py - sophisticated version

2. **Port backend's classification logic**:
   - KMRL category definitions (from config)
   - Structured prompts for classification
   - Confidence scoring mechanism
   - Department mapping logic
   - JSON response parsing

3. **Enhance with ai-services context**:
   - Use existing Gemini client
   - Integrate with database schema
   - Add caching for common document types
   - Handle edge cases (uncategorized docs)

4. **Test classification accuracy**:
   - Test with 10-15 sample documents (from sample-data/ folder)
   - Verify correct category assignment
   - Check confidence scores are reasonable
   - Note any misclassifications for prompt tuning

#### Step 8: Implement Entity Extraction Service
**Objective**: Extract structured data from documents

1. **Port extractor service**:
   - Copy extractor.py → extraction_service.py
   - Update imports to use ai-services paths
   - Ensure uses unified Gemini client

2. **Adapt to database schema**:
   - Review unified schema's `entities` table
   - Ensure extracted entities match expected format
   - Map entity types correctly (date, amount, person, etc.)

3. **Add entity-specific extractors**:
   - Date/deadline extraction
   - Amount/financial data extraction
   - Person/organization extraction
   - Reference number extraction
   - Custom KMRL fields (station names, line numbers, etc.)

4. **Test with varied documents**:
   - Invoice → extract amounts, dates, vendor
   - Safety report → extract incident date, location, personnel
   - Legal notice → extract case numbers, deadlines
   - Verify entities stored correctly in database

### Afternoon Session (3-4 hours): Priority & Summarization

#### Step 9: Implement Priority Scoring Service
**Objective**: Assign urgency scores to documents

1. **Port priority scorer**:
   - Copy scorer.py → `ai-services/src/services/priority_service.py`
   - Update to use ai-services dependencies

2. **Implement scoring algorithm**:
   - Keyword-based scoring (urgent, deadline, critical, etc.)
   - Document type importance (safety > general)
   - Deadline proximity calculation
   - AI-based assessment via Gemini
   - Combined weighted score (0-100)

3. **Map scores to priority levels**:
   - HIGH: 50-100 (urgent attention)
   - MEDIUM: 30-49 (standard processing)
   - LOW: 0-29 (routine)
   - Store in database priority_score field

4. **Test priority assignment**:
   - Safety incident report → should be HIGH
   - Routine meeting minutes → should be LOW
   - Invoice near deadline → should be MEDIUM-HIGH
   - Verify scores make sense

#### Step 10: Implement Summarization Service
**Objective**: Generate concise summaries for quick review

1. **Port summarizer**:
   - Copy summarizer.py → `ai-services/src/services/summarization_service.py`
   - Adapt to ai-services structure

2. **Implement summarization logic**:
   - Extract key points using Gemini
   - Generate executive summary (2-3 sentences)
   - Identify action items if present
   - Format for display (bullet points, paragraphs)

3. **Adapt to document types**:
   - Safety reports → highlight incidents, actions
   - Financial docs → emphasize amounts, totals
   - Legal docs → note deadlines, requirements
   - Generic docs → general summary

4. **Test summarization quality**:
   - Long documents → summaries should be concise
   - Technical docs → summaries should preserve key terms
   - Multiple document types → summaries should be relevant
   - Store in database summary field

---

## Day 3: Pipeline Integration & Frontend Alignment

### Morning Session (3-4 hours): Document Pipeline Orchestrator

#### Step 11: Create Pipeline Orchestrator
**Objective**: Single coordinator for all processing stages

1. **Design pipeline flow**:
   - Define stage sequence: Upload → OCR → Translate → Classify → Extract → Priority → Summarize → Embed → Alert
   - Identify which stages are required vs optional
   - Plan error handling at each stage
   - Design status tracking mechanism

2. **Create DocumentPipeline class**:
   - File location: `ai-services/src/services/document_pipeline.py`
   - Main method: `process_document()`
   - Initialize all service dependencies
   - Implement stage-by-stage processing
   - Add comprehensive logging at each stage

3. **Implement stage tracking**:
   - Update document status after each stage
   - Store stage results in database
   - Handle partial failures (continue processing if possible)
   - Track processing time per stage

4. **Add job queue integration** (optional):
   - If using Celery/background tasks
   - Create job records in database
   - Update job status as pipeline progresses
   - Allow job retry on failures

#### Step 12: Database Result Storage
**Objective**: Ensure all processing results are properly saved

1. **Review unified schema**:
   - Confirm all necessary fields exist in `documents` table
   - Check `entities` table structure
   - Verify `embeddings` table readiness
   - Review `file_hashes` for deduplication

2. **Implement result saving**:
   - After each pipeline stage, update relevant DB fields
   - Save extracted entities to `entities` table
   - Store file hash for deduplication
   - Update document metadata JSON field

3. **Add transaction handling**:
   - Use Supabase transactions where needed
   - Rollback on critical failures
   - Ensure data consistency

4. **Test database integration**:
   - Upload a document
   - Verify all fields populated correctly
   - Check foreign key relationships
   - Ensure no orphaned records

### Afternoon Session (3-4 hours): Frontend Integration

#### Step 13: Update Document Router for Frontend
**Objective**: Ensure API responses match frontend expectations

1. **Review frontend API calls again**:
   - Check exact endpoint URLs used
   - Note expected response structure
   - Identify any custom headers/authentication

2. **Update router to match frontend**:
   - Modify document.py
   - Ensure POST /upload returns correct format
   - Ensure GET /documents/{id} includes all frontend-needed fields
   - Add any missing endpoints (e.g., /documents/{id}/status)

3. **Add response models**:
   - Create Pydantic models in `schemas/responses.py`
   - Match frontend's expected field names
   - Include all display data (filename, status, priority, summary, etc.)
   - Add proper typing for TypeScript compatibility

4. **Test with frontend**:
   - Start ai-services backend
   - Start Next.js frontend
   - Upload a document via frontend UI
   - Verify it appears in dashboard
   - Check document details page shows all info
   - Test search/filter functionality

#### Step 14: Frontend Data Flow Verification
**Objective**: Ensure complete user journey works

1. **Test upload flow**:
   - Navigate to `/upload`
   - Upload sample documents (Safety Report, Invoice, Malayalam doc)
   - Verify progress indicators work
   - Check OCR results display correctly
   - Confirm classification shown

2. **Test document viewing**:
   - Navigate to document detail page
   - Verify all extracted data visible (entities, summary, classification)
   - Check tags/metadata display
   - Test download button

3. **Test search & filtering**:
   - Go to `/search`
   - Test keyword search
   - Test RAG query mode
   - Verify results match backend data
   - Check semantic search if enabled

4. **Test dashboard/analytics**:
   - Check `/dashboard` stats
   - Verify document counts
   - Check compliance metrics
   - Test analytics charts if present

#### Step 15: Error Handling & Edge Cases
**Objective**: Graceful handling of failures

1. **Test error scenarios**:
   - Upload invalid file type
   - Upload corrupted file
   - Upload file exceeding size limit
   - Test with very long documents
   - Test with documents in unsupported languages

2. **Verify error messages**:
   - Frontend should show user-friendly errors
   - Backend should log detailed errors
   - Status should update to "FAILED" appropriately
   - User should be able to retry

3. **Test partial failures**:
   - What if OCR fails but file uploaded?
   - What if classification works but extraction fails?
   - Ensure pipeline continues where possible
   - Store partial results

4. **Add monitoring/alerts**:
   - Log all pipeline failures
   - Track processing times
   - Alert on high failure rates
   - Dashboard to show system health

---

## Post-Phase Validation (4-6 hours)

### Step 16: End-to-End Testing
**Objective**: Comprehensive system validation

1. **Create test document suite**:
   - Gather 15-20 diverse documents
   - Include: safety reports, invoices, circulars, legal docs
   - Mix of English, Malayalam, mixed-language
   - Various file types (PDF, images, DOCX)

2. **Run through complete pipeline**:
   - Upload all test documents
   - Monitor processing logs
   - Verify all stages complete
   - Check database records

3. **Validate results**:
   - Review OCR accuracy
   - Check classification correctness
   - Verify entity extraction
   - Assess priority scores
   - Read generated summaries

4. **Document issues**:
   - Note any misclassifications
   - Record OCR errors
   - Identify missing features
   - Create improvement backlog

### Step 17: Performance Testing
**Objective**: Ensure system performs at scale

1. **Test upload throughput**:
   - Upload 10 documents simultaneously
   - Monitor backend resource usage
   - Check for bottlenecks
   - Measure processing time per document

2. **Test database queries**:
   - List 100+ documents
   - Filter by various criteria
   - Search across all documents
   - Check query response times

3. **Test RAG queries**:
   - Run multiple semantic searches
   - Measure response times
   - Check relevance of results
   - Verify Pinecone performance

4. **Identify optimizations**:
   - Add database indexes if needed
   - Implement caching where appropriate
   - Optimize Gemini API calls (batch if possible)
   - Consider async processing improvements

### Step 18: Documentation Update
**Objective**: Document the merged system

1. **Update API documentation**:
   - Document all endpoints with examples
   - Include request/response schemas
   - Add authentication requirements
   - Provide sample curl commands

2. **Update architecture docs**:
   - Create/update architecture diagram
   - Document pipeline flow
   - Explain service interactions
   - Note external dependencies (Gemini, Supabase, Pinecone)

3. **Create deployment guide**:
   - Environment setup steps
   - Required API keys
   - Database migration commands
   - Frontend configuration

4. **Write troubleshooting guide**:
   - Common errors and solutions
   - Debugging tips
   - Log locations
   - Support contacts

---

## Success Criteria Checklist

Before marking Phase 2 complete, verify:

### Backend Integration ✓
- [ ] All backend services successfully merged into ai-services
- [ ] Unified Gemini client works for all services
- [ ] OCR handles images, PDFs, multilingual content
- [ ] Classification assigns correct KMRL categories
- [ ] Entity extraction works for key document types
- [ ] Priority scoring produces sensible results
- [ ] Summarization generates useful summaries
- [ ] Pipeline orchestrator coordinates all stages
- [ ] Database stores all processing results

### Frontend Compatibility ✓
- [ ] Upload page works end-to-end
- [ ] Document detail page shows all extracted data
- [ ] Search/filter functionality works
- [ ] Dashboard displays correct stats
- [ ] No console errors in browser
- [ ] Loading states/progress indicators work
- [ ] Error messages are user-friendly

### Data Quality ✓
- [ ] OCR accuracy > 90% for clear documents
- [ ] Classification accuracy > 85% on test set
- [ ] Entity extraction captures key information
- [ ] Priority scores align with document urgency
- [ ] Summaries are accurate and concise

### System Health ✓
- [ ] No memory leaks during extended operation
- [ ] API response times < 3s for document listing
- [ ] Pipeline processing time < 2 min for typical document
- [ ] Error rate < 5% on valid documents
- [ ] All errors logged with adequate detail

### Documentation ✓
- [ ] API endpoints documented
- [ ] Environment variables documented
- [ ] Deployment steps updated
- [ ] Architecture diagram reflects current state
- [ ] Troubleshooting guide created

---

## Risk Mitigation

### Potential Issues & Solutions

1. **Frontend breaks after API changes**
   - **Prevention**: Test frontend continuously during development
   - **Mitigation**: Keep old endpoints temporarily, deprecate gradually
   - **Rollback**: Git branches for each service integration

2. **Processing too slow for frontend UX**
   - **Prevention**: Use background tasks, show progress
   - **Mitigation**: Optimize Gemini API calls, cache results
   - **Workaround**: Split into user-facing fast path and background deep analysis

3. **Database schema conflicts**
   - **Prevention**: Review schema before coding
   - **Mitigation**: Use migrations, test on staging DB first
   - **Rollback**: Keep migration rollback scripts

4. **Gemini API rate limits/costs**
   - **Prevention**: Implement rate limiting, caching
   - **Mitigation**: Batch requests where possible
   - **Workaround**: Queue system to throttle processing

---

## Next Steps After Phase 2

Once this phase is complete:

1. **Phase 3**: Email alerts integration
2. **Phase 4**: Advanced RAG improvements
3. **Phase 5**: Multi-language search enhancement
4. **Phase 6**: Performance optimization & caching
5. **Phase 7**: Production deployment preparation

---