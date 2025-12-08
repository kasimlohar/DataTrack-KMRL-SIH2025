# RAG Chatbot - Quick Start Guide

Get the RAG chatbot up and running in 5 minutes.

---

## Prerequisites

- ✅ Backend server configured (FastAPI)
- ✅ Database migration run (`002_add_rag_tables.sql`)
- ✅ Environment variables set (`.env`)
- ✅ At least one document uploaded

---

## Step 1: Verify Setup

### Check Backend Health

```bash
curl http://localhost:8000/health
```

Expected: `{"status": "healthy", ...}`

### Check Environment Variables

```bash
# In backend/.env
GEMINI_API_KEY=your-key-here
PINECONE_API_KEY=your-key-here
PINECONE_INDEX_NAME=datatrack-docs
SUPABASE_URL=your-url
SUPABASE_SERVICE_ROLE_KEY=your-key
```

---

## Step 2: Upload a Test Document

```bash
cd backend

curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer demo:testuser:user" \
  -F "file=@path/to/your/document.pdf"
```

**Save the `document_id` from the response!**

---

## Step 3: Index Document for RAG

### Option A: Using Python Script

```bash
# Edit test_rag_integration.py if needed to specify document ID
python test_rag_integration.py --index-only
```

### Option B: Using Python Code

```python
import asyncio
from src.services.rag_indexing_service import RAGIndexingService

async def index_doc():
    service = RAGIndexingService()
    await service.index_document(
        document_id="your-document-uuid-here",
        force_reindex=True
    )

asyncio.run(index_doc())
```

**Expected Output:**
```
Starting RAG indexing for document {doc_id}
Generating embeddings for 5 chunks
Generated 5 embeddings
✅ Indexed document {doc_id}: 5/5 chunks successful
```

---

## Step 4: Test Chat

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:testuser:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is this document about?",
    "top_k": 3
  }'
```

**Expected Response:**
```json
{
  "response": "Based on the document, this is about...",
  "sources": [
    {
      "document_id": "uuid-1",
      "filename": "your_document.pdf",
      "score": 0.8523,
      "snippet": "The document discusses..."
    }
  ],
  "conversation_id": "new-conversation-uuid"
}
```

---

## Step 5: Verify in Swagger UI

1. Navigate to: http://localhost:8000/docs
2. Find `/api/chat` section
3. Click "Try it out"
4. Enter test message
5. Click "Execute"

---

## Quick Troubleshooting

### ❌ Error: "No documents found"

**Solution:** Upload a document first (Step 2)

### ❌ Error: "Document has no text"

**Solution:** Ensure OCR processing completed. Check document status:

```bash
curl http://localhost:8000/api/documents/{doc_id} \
  -H "Authorization: Bearer demo:testuser:user"
```

Status should be `COMPLETED` and `extracted_text` should be present.

### ❌ Error: "Pinecone not configured"

**Solution:** Check `.env` file has:
```
PINECONE_API_KEY=...
PINECONE_INDEX_NAME=datatrack-docs
```

### ❌ Error: "Empty sources array"

**Solution:** Document not indexed. Run Step 3 again.

---

## Complete Integration Test

Run the full workflow test:

```bash
python test_rag_integration.py
```

This will:
1. ✅ Fetch a test document
2. ✅ Index it for RAG
3. ✅ Send a test query
4. ✅ Validate response structure
5. ✅ Check source count (≤ 3)

---

## Next Steps

### Multiple Documents

Index all your documents:

```python
import asyncio
from src.services.document_service import get_document_service
from src.services.rag_indexing_service import RAGIndexingService

async def index_all():
    doc_service = get_document_service()
    indexing_service = RAGIndexingService()

    # Get all documents
    docs, total = await doc_service.list_documents()

    for doc in docs:
        print(f"Indexing: {doc.filename}")
        try:
            await indexing_service.index_document(doc.id, force_reindex=True)
            print(f"  ✓ Success")
        except Exception as e:
            print(f"  ✗ Failed: {e}")

asyncio.run(index_all())
```

### Test Different Queries

```bash
# Specific question
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:testuser:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "What are the safety procedures?", "top_k": 3}'

# Summary request
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:testuser:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "Summarize the main points", "top_k": 3}'

# With filters
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:testuser:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Find safety information",
    "document_filters": {"category": "SAFETY"},
    "top_k": 3
  }'
```

### View Conversation History

```bash
curl -X GET http://localhost:8000/api/chat/conversations \
  -H "Authorization: Bearer demo:testuser:user"
```

---

## Performance Tips

### Faster Indexing

- Index documents in parallel (use async/await)
- Reduce chunk size if documents are very large
- Use batch operations when possible

### Better Retrieval

- Use specific queries (not generic)
- Apply document filters (category, date, etc.)
- Increase `top_k` if not getting enough context

### Optimal Chat

- Ask focused questions
- Reference specific topics
- Use natural language

---

## Success! 🎉

You now have a working RAG chatbot that:
- ✅ Searches your document knowledge base
- ✅ Returns the top 3 most relevant sources
- ✅ Generates accurate, context-aware answers
- ✅ Saves conversation history

---

## Need Help?

- 📖 Full guide: `RAG_IMPLEMENTATION.md`
- 🧪 Testing: `RAG_API_EXAMPLES.md`
- 📊 Changes: `RAG_CHANGES_SUMMARY.md`
- 🐛 Logs: Check console output
- 📝 API docs: http://localhost:8000/docs

**Happy chatting! 🤖**
