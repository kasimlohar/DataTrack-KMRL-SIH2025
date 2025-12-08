# RAG Chatbot Feature - Implementation Guide

## Overview

The RAG (Retrieval-Augmented Generation) chatbot enables users to ask questions about their uploaded documents and receive accurate, context-aware answers backed by source citations.

**Key Features:**
- ✅ Semantic search across document knowledge base
- ✅ Returns top 3 most relevant source documents
- ✅ LLM-powered responses grounded in document context
- ✅ Conversation history and management
- ✅ User-scoped access (RLS enforcement)
- ✅ Automatic chunking and indexing of documents

---

## Architecture

### RAG Pipeline Flow

```
1. Document Upload → 2. Indexing → 3. Query → 4. Retrieval → 5. Generation
```

#### 1. **Document Upload & Processing**
- User uploads document via `/api/documents/upload`
- OCR extracts text from document
- Document stored in database with `is_rag_indexed = false`

#### 2. **Document Indexing** (Chunking + Embedding)
- Document text split into overlapping chunks (1000 words, 200-word overlap)
- Each chunk embedded using Gemini `text-embedding-004`
- Embeddings stored in Pinecone with metadata
- Chunk metadata saved to `document_chunks` table
- Document marked as `is_rag_indexed = true`

#### 3. **User Query**
- User sends question via `POST /api/chat`
- Query embedded using same model

#### 4. **Retrieval** (Chunk → Document Aggregation)
- Pinecone returns top matching chunks (semantic search)
- Chunks aggregated by `document_id`
- Documents scored based on sum of top 3 chunk scores
- Top 3 documents selected

#### 5. **Response Generation**
- Context built from top 3 documents (max 3000 tokens)
- LLM (Gemini) generates response using context
- Response includes source citations
- Conversation saved to database

---

## Database Schema

### New Tables

#### `chat_conversations`
Stores conversation metadata.

```sql
CREATE TABLE chat_conversations (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  title text,
  created_at timestamptz,
  updated_at timestamptz,
  metadata jsonb
);
```

#### `chat_messages`
Stores individual messages with RAG context tracking.

```sql
CREATE TABLE chat_messages (
  id uuid PRIMARY KEY,
  conversation_id uuid REFERENCES chat_conversations(id),
  role text CHECK (role IN ('user', 'assistant', 'system')),
  content text,
  retrieved_document_ids uuid[],  -- Documents used for context
  tokens_used integer,
  created_at timestamptz,
  metadata jsonb
);
```

#### `document_chunks`
Stores chunked document text with vector IDs.

```sql
CREATE TABLE document_chunks (
  id uuid PRIMARY KEY,
  document_id uuid REFERENCES documents(id),
  chunk_index integer,
  chunk_text text,
  vector_id text,  -- Pinecone vector ID: "{doc_id}:chunk:{index}"
  metadata jsonb,
  created_at timestamptz,
  UNIQUE(document_id, chunk_index)
);
```

#### `documents` (extended)
Added RAG indexing status fields.

```sql
ALTER TABLE documents
  ADD COLUMN is_rag_indexed boolean DEFAULT false,
  ADD COLUMN chunk_count integer DEFAULT 0;
```

---

## API Endpoints

### Chat Endpoints

#### `POST /api/chat`
Send a chat message and get RAG-powered response.

**Request:**
```json
{
  "message": "What are the safety procedures?",
  "conversation_id": "optional-uuid",
  "document_filters": {"category": "SAFETY"},
  "top_k": 3
}
```

**Response:**
```json
{
  "response": "Based on the safety manual, the procedures are...",
  "sources": [
    {
      "document_id": "uuid-1",
      "filename": "safety_manual.pdf",
      "score": 0.8523,
      "snippet": "Safety procedures include..."
    },
    {
      "document_id": "uuid-2",
      "filename": "emergency_guide.pdf",
      "score": 0.7891,
      "snippet": "In case of emergency..."
    },
    {
      "document_id": "uuid-3",
      "filename": "training_docs.pdf",
      "score": 0.7234,
      "snippet": "Staff training requirements..."
    }
  ],
  "conversation_id": "conversation-uuid"
}
```

#### `GET /api/chat/conversations`
List user's conversation history.

**Response:**
```json
{
  "conversations": [
    {
      "id": "uuid",
      "title": "Safety procedures question",
      "created_at": "2025-12-06T10:30:00Z",
      "updated_at": "2025-12-06T10:35:00Z",
      "message_count": 4
    }
  ],
  "total": 1
}
```

#### `GET /api/chat/conversations/{conversation_id}`
Get specific conversation with all messages.

#### `DELETE /api/chat/conversations/{conversation_id}`
Delete a conversation (RLS enforced).

---

## Code Structure

### Services

#### `chunking_service.py`
- Splits documents into overlapping chunks
- Configurable chunk size (default: 1000 words)
- Overlap strategy (default: 200 words)

#### `rag_indexing_service.py`
- Orchestrates document indexing
- Chunks → Embeddings → Pinecone + DB storage
- Deterministic vector IDs: `{document_id}:chunk:{chunk_index}`

#### `rag_retrieval_service.py`
- Semantic search via Pinecone
- Aggregates chunks into documents
- Scoring: sum of top 3 chunk scores / sqrt(chunk_count)

#### `chat_service.py`
- Main RAG orchestration
- Context building from top 3 documents
- LLM generation with Gemini
- Conversation persistence

### Utilities

#### `context_builder.py`
- `build_rag_context()`: Formats top 3 documents into LLM context
- `extract_source_citations()`: Creates source metadata for response

---

## Setup & Configuration

### 1. Run Database Migration

```bash
cd backend
psql $DATABASE_URL -f migrations/002_add_rag_tables.sql
```

Or via Supabase dashboard:
- Go to SQL Editor
- Paste contents of `002_add_rag_tables.sql`
- Run migration

### 2. Environment Variables

Ensure these are set in `.env`:

```env
# Gemini API
GEMINI_API_KEY=your-api-key
GEMINI_MODEL=gemini-1.5-flash
GEMINI_EMBEDDING_MODEL=text-embedding-004

# Pinecone
PINECONE_API_KEY=your-pinecone-key
PINECONE_ENVIRONMENT=your-environment
PINECONE_INDEX_NAME=datatrack-docs

# Supabase
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

### 3. Start Backend Server

```bash
cd backend
python -m uvicorn src.main:app --reload --port 8000
```

---

## Usage Guide

### Step 1: Upload Documents

```bash
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer demo:user123:user" \
  -F "file=@document.pdf"
```

### Step 2: Index Document for RAG

```python
from src.services.rag_indexing_service import RAGIndexingService

indexing_service = RAGIndexingService()
await indexing_service.index_document(
    document_id="your-doc-uuid",
    force_reindex=False
)
```

Or use the test script:

```bash
python test_rag_integration.py --index-only
```

### Step 3: Chat with Documents

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:user123:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is this document about?",
    "top_k": 3
  }'
```

---

## Testing

### Integration Test

Run the full RAG workflow test:

```bash
cd backend
python test_rag_integration.py
```

This will:
1. Fetch a test document
2. Index it for RAG
3. Send a test query
4. Validate response structure
5. Check source citations

### Manual Testing

1. **Upload a document:**
   ```bash
   curl -X POST http://localhost:8000/api/documents/upload \
     -H "Authorization: Bearer demo:alice:user" \
     -F "file=@test.pdf"
   ```

2. **Index the document:**
   ```bash
   python test_rag_integration.py --index-only
   ```

3. **Ask a question:**
   ```bash
   curl -X POST http://localhost:8000/api/chat \
     -H "Authorization: Bearer demo:alice:user" \
     -H "Content-Type: application/json" \
     -d '{
       "message": "Summarize the main points",
       "top_k": 3
     }'
   ```

4. **Verify response:**
   - Check `sources` array has ≤ 3 documents
   - Check `response` text references source documents
   - Check `conversation_id` is returned

---

## Configuration Options

### Chunking Parameters

Edit `chunking_service.py`:

```python
ChunkingService(
    chunk_size=1000,  # Words per chunk
    overlap=200       # Overlap between chunks
)
```

### Retrieval Settings

Edit `chat_service.py`:

```python
retrieved_documents = await retrieval_service.retrieve_context(
    query=user_message,
    top_k=3,          # Number of documents to retrieve
    filters={...}     # Metadata filters
)
```

### Context Token Limit

Edit `context_builder.py`:

```python
context = build_rag_context(
    retrieved_documents=top_3_documents,
    max_tokens=3000  # Maximum context size
)
```

### LLM Parameters

Edit `chat_service.py`:

```python
llm_result = await gemini_client.generate_text(
    prompt=user_prompt,
    system_instruction=system_prompt,
    temperature=0.2,    # Lower = more factual
    max_tokens=1000     # Response length
)
```

---

## Troubleshooting

### Issue: "No documents found"

**Solution:**
- Ensure documents are uploaded via `/api/documents/upload`
- Check document has `extracted_text` (run OCR processing)

### Issue: "Document indexing failed"

**Possible causes:**
1. Pinecone not configured
2. Missing `GEMINI_API_KEY`
3. Document has no text

**Debug:**
```bash
python test_rag_integration.py --index-only
```

### Issue: "Empty sources array"

**Possible causes:**
1. No documents indexed
2. Query doesn't match any documents
3. User filter excluding all results

**Solution:**
- Index documents first
- Try broader query
- Check `document_filters` parameter

### Issue: "Chat response not citing sources"

**Solution:**
- The system prompt instructs the LLM to cite sources
- Adjust `system_prompt` in `chat_service.py` to emphasize citations
- Increase `temperature` slightly (0.2 → 0.3) for more natural language

---

## Performance Optimization

### Indexing Performance

- **Batch indexing:** Index multiple documents in parallel
- **Chunk size:** Larger chunks = fewer embeddings, faster indexing
- **Skip re-indexing:** Check `is_rag_indexed` flag

### Retrieval Performance

- **Pinecone caching:** Embeddings service caches query embeddings
- **Reduce top_k:** Fewer chunks to process (default: top_k * 5 = 15)
- **Metadata filters:** Filter before search (e.g., by category)

### Response Generation

- **Context pruning:** Only include top 3 documents (done)
- **Token limits:** Max 3000 tokens for context (configurable)
- **Temperature:** Lower = faster, more deterministic (0.2)

---

## Security Considerations

✅ **Implemented:**
- RLS enforcement via `user_id` filtering
- JWT authentication required
- Conversation ownership validation
- No service keys in frontend

❌ **Not Implemented (Future):**
- Rate limiting on chat endpoint
- Content filtering/moderation
- PII redaction in chat history

---

## Future Enhancements

1. **Hybrid Search:** Combine semantic + keyword search
2. **Re-ranking:** Cross-encoder for better relevance
3. **Multi-turn Conversations:** Context from previous messages
4. **Streaming Responses:** SSE for real-time chat
5. **Analytics:** Track query success rate, source usage
6. **Feedback Loop:** User ratings for response quality

---

## Support

For issues or questions:
1. Check logs: `backend/logs/`
2. Run integration test: `python test_rag_integration.py`
3. Review API docs: http://localhost:8000/docs

---

**Implementation Status:** ✅ **COMPLETE**

All core RAG features implemented and ready for testing.
