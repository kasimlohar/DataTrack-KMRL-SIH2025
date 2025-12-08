# RAG Chatbot API Testing Examples

This file contains curl commands for testing the RAG chatbot feature.

## Prerequisites

1. Backend server running: `uvicorn src.main:app --reload --port 8000`
2. Documents uploaded and indexed
3. Valid authentication token

## Authentication

For demo/testing, use the demo token format:
```
Authorization: Bearer demo:{user_id}:{role}
```

Example: `Bearer demo:alice:user`

---

## 1. Upload a Test Document

```bash
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer demo:alice:user" \
  -F "file=@sample_document.pdf"
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "id": "document-uuid",
    "filename": "sample_document.pdf",
    "status": "COMPLETED",
    ...
  }
}
```

Save the `document_id` for indexing.

---

## 2. Index Document for RAG (Python Script)

```python
import asyncio
from src.services.rag_indexing_service import RAGIndexingService

async def index():
    service = RAGIndexingService()
    await service.index_document(
        document_id="your-document-uuid",
        force_reindex=True
    )

asyncio.run(index())
```

Or use the test script:
```bash
python test_rag_integration.py --index-only
```

---

## 3. Send a Chat Message

### Basic Query

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is this document about?",
    "top_k": 3
  }'
```

**Expected Response:**
```json
{
  "response": "Based on the documents, this is about...",
  "sources": [
    {
      "document_id": "uuid-1",
      "filename": "document.pdf",
      "score": 0.8523,
      "snippet": "The document discusses..."
    },
    {
      "document_id": "uuid-2",
      "filename": "report.pdf",
      "score": 0.7891,
      "snippet": "Key points include..."
    },
    {
      "document_id": "uuid-3",
      "filename": "guide.pdf",
      "score": 0.7234,
      "snippet": "Information about..."
    }
  ],
  "conversation_id": "conversation-uuid"
}
```

### With Document Filters

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What are the safety procedures?",
    "document_filters": {
      "category": "SAFETY"
    },
    "top_k": 3
  }'
```

### Continue Existing Conversation

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Can you elaborate on that?",
    "conversation_id": "previous-conversation-uuid",
    "top_k": 3
  }'
```

---

## 4. List Conversations

```bash
curl -X GET "http://localhost:8000/api/chat/conversations?limit=10&offset=0" \
  -H "Authorization: Bearer demo:alice:user"
```

**Expected Response:**
```json
{
  "conversations": [
    {
      "id": "conv-uuid-1",
      "title": "Safety procedures question",
      "created_at": "2025-12-06T10:30:00Z",
      "updated_at": "2025-12-06T10:35:00Z",
      "message_count": 4
    },
    {
      "id": "conv-uuid-2",
      "title": "Document summary request",
      "created_at": "2025-12-06T09:15:00Z",
      "updated_at": "2025-12-06T09:20:00Z",
      "message_count": 2
    }
  ],
  "total": 2
}
```

---

## 5. Get Conversation Details

```bash
curl -X GET http://localhost:8000/api/chat/conversations/{conversation_id} \
  -H "Authorization: Bearer demo:alice:user"
```

**Expected Response:**
```json
{
  "conversation": {
    "id": "conv-uuid",
    "user_id": "alice",
    "title": "Safety procedures question",
    "created_at": "2025-12-06T10:30:00Z",
    "updated_at": "2025-12-06T10:35:00Z"
  },
  "messages": [
    {
      "id": "msg-1",
      "conversation_id": "conv-uuid",
      "role": "user",
      "content": "What are the safety procedures?",
      "retrieved_document_ids": [],
      "created_at": "2025-12-06T10:30:00Z"
    },
    {
      "id": "msg-2",
      "conversation_id": "conv-uuid",
      "role": "assistant",
      "content": "Based on the safety manual...",
      "retrieved_document_ids": ["doc-1", "doc-2", "doc-3"],
      "created_at": "2025-12-06T10:30:05Z"
    }
  ]
}
```

---

## 6. Delete Conversation

```bash
curl -X DELETE http://localhost:8000/api/chat/conversations/{conversation_id} \
  -H "Authorization: Bearer demo:alice:user"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Conversation deleted successfully"
}
```

---

## Testing Scenarios

### Scenario 1: First-time Chat

```bash
# 1. Upload document
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer demo:alice:user" \
  -F "file=@kmrl_safety_manual.pdf"

# 2. Index document (use Python script or test_rag_integration.py)

# 3. Ask question
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What are the emergency evacuation procedures?",
    "top_k": 3
  }'

# 4. Verify response has 3 sources and cites the safety manual
```

### Scenario 2: Multi-turn Conversation

```bash
# 1. First message
CONV_ID=$(curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "What is this document about?", "top_k": 3}' \
  | jq -r '.conversation_id')

# 2. Follow-up message
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d "{
    \"message\": \"Tell me more about the first point\",
    \"conversation_id\": \"$CONV_ID\",
    \"top_k\": 3
  }"
```

### Scenario 3: Filtered Search

```bash
# Search only in SAFETY category documents
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What are the safety requirements?",
    "document_filters": {
      "category": "SAFETY"
    },
    "top_k": 3
  }'
```

### Scenario 4: No Relevant Documents

```bash
# Ask about something not in the knowledge base
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is the weather like today?",
    "top_k": 3
  }'

# Expected: "I don't have that information in the available documents."
```

---

## Validation Checklist

After each chat request, verify:

- [ ] `response` field is present and non-empty
- [ ] `sources` array has ≤ 3 items
- [ ] Each source has: `document_id`, `filename`, `score`, `snippet`
- [ ] `conversation_id` is a valid UUID
- [ ] Response cites document filenames
- [ ] HTTP status is 200

---

## Error Scenarios

### Invalid Token

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer invalid-token" \
  -H "Content-Type: application/json" \
  -d '{"message": "Test", "top_k": 3}'

# Expected: 401 Unauthorized
```

### Empty Message

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "", "top_k": 3}'

# Expected: 422 Validation Error
```

### Invalid top_k

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "Test", "top_k": 100}'

# Expected: 422 Validation Error (max 10)
```

---

## Performance Testing

### Measure Response Time

```bash
time curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "What is this document about?", "top_k": 3}'

# Target: < 3 seconds for typical query
```

### Concurrent Requests

```bash
# Send 5 concurrent requests
for i in {1..5}; do
  curl -X POST http://localhost:8000/api/chat \
    -H "Authorization: Bearer demo:user$i:user" \
    -H "Content-Type: application/json" \
    -d '{"message": "Test query", "top_k": 3}' &
done
wait
```

---

## Troubleshooting

### No Sources Returned

**Possible causes:**
1. Documents not indexed
2. Query doesn't match any documents

**Solution:**
```bash
# Re-index documents
python test_rag_integration.py --index-only

# Try broader query
curl -X POST http://localhost:8000/api/chat \
  -H "Authorization: Bearer demo:alice:user" \
  -H "Content-Type: application/json" \
  -d '{"message": "summarize", "top_k": 3}'
```

### 500 Internal Server Error

**Debug:**
1. Check backend logs
2. Run integration test: `python test_rag_integration.py`
3. Verify environment variables (GEMINI_API_KEY, PINECONE_API_KEY)

---

**Note:** Replace `localhost:8000` with your actual backend URL in production.
