#!/bin/bash
# DataTrack Integration Test Plan
# Tests the complete document upload and processing pipeline

API_BASE="http://localhost:8001"
USER_ID="test-user-123"

echo "=== DataTrack Integration Tests ==="
echo "Testing FastAPI backend at: $API_BASE"
echo ""

# Test 1: Health Check
echo "🔍 Test 1: Health Check"
curl -X GET "$API_BASE/health" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 2: Documents Health Check
echo "🔍 Test 2: Documents Service Health Check"
curl -X GET "$API_BASE/api/documents/health" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 3: Generate Presigned Upload URL
echo "🔍 Test 3: Generate Presigned Upload URL"
PRESIGN_RESPONSE=$(curl -X POST "$API_BASE/api/documents/presign?user_id=$USER_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "test-safety-report.pdf",
    "content_type": "application/pdf",
    "file_size": 102400,
    "category": "SAFETY"
  }' \
  --silent)

echo "$PRESIGN_RESPONSE" | jq '.'
DOCUMENT_ID=$(echo "$PRESIGN_RESPONSE" | jq -r '.data.document_id')
S3_KEY=$(echo "$PRESIGN_RESPONSE" | jq -r '.data.s3_key')
UPLOAD_URL=$(echo "$PRESIGN_RESPONSE" | jq -r '.data.upload_url')

echo "Generated Document ID: $DOCUMENT_ID"
echo "Generated S3 Key: $S3_KEY"
echo ""

# Test 4: Simulate Upload Complete Callback
echo "🔍 Test 4: Document Upload Complete Callback"
curl -X POST "$API_BASE/api/documents/$DOCUMENT_ID/uploaded?user_id=$USER_ID" \
  -H "Content-Type: application/json" \
  -d "{
    \"s3_key\": \"$S3_KEY\",
    \"file_size\": 102400,
    \"etag\": \"test-etag-12345\"
  }" \
  --silent | jq '.'
echo ""

# Test 5: Check Document Status
echo "🔍 Test 5: Check Document Processing Status"
sleep 2  # Allow processing to start
curl -X GET "$API_BASE/api/documents/$DOCUMENT_ID?user_id=$USER_ID" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 6: Check Job Queue Status
echo "🔍 Test 6: Check Job Queue Status"
curl -X GET "$API_BASE/api/documents/queue/status" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 7: Trigger Queue Processing
echo "🔍 Test 7: Trigger Queue Processing (Manual)"
curl -X POST "$API_BASE/api/documents/queue/process" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 8: SSE Connection Test (background process)
echo "🔍 Test 8: Testing SSE Connection (for 10 seconds)"
timeout 10s curl -X GET "$API_BASE/api/realtime/updates?client_id=$USER_ID" \
  -H "Accept: text/event-stream" \
  -H "Cache-Control: no-cache" \
  --no-buffer \
  --silent &

# Test 9: Send Test SSE Events
echo "🔍 Test 9: Send Test SSE Events"
sleep 2

# Test document processed event
curl -X POST "$API_BASE/api/realtime/test/document-processed?user_id=$USER_ID" \
  -H "Content-Type: application/json" \
  --silent | jq '.'

sleep 1

# Test job progress event
curl -X POST "$API_BASE/api/realtime/test/job-progress?user_id=$USER_ID&progress=75&stage=classification" \
  -H "Content-Type: application/json" \
  --silent | jq '.'

sleep 1

# Test notification event
curl -X POST "$API_BASE/api/realtime/test/notification?user_id=$USER_ID&title=Test%20Complete&message=Integration%20test%20completed&type=success" \
  -H "Content-Type: application/json" \
  --silent | jq '.'

sleep 3
echo ""

# Test 10: Check Document Final Status
echo "🔍 Test 10: Check Final Document Status"
curl -X GET "$API_BASE/api/documents/$DOCUMENT_ID?user_id=$USER_ID" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 11: List Documents
echo "🔍 Test 11: List User Documents"
curl -X GET "$API_BASE/api/documents?user_id=$USER_ID&page=1&page_size=5" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

# Test 12: Download URL Generation
echo "🔍 Test 12: Generate Download URL"
curl -X GET "$API_BASE/api/documents/$DOCUMENT_ID/download?user_id=$USER_ID" \
  -H "Content-Type: application/json" \
  --silent | jq '.'
echo ""

echo "=== Integration Tests Complete ==="
echo ""
echo "Expected Results:"
echo "✅ All health checks should return 'healthy' status"
echo "✅ Presigned upload URL should be generated"
echo "✅ Document upload callback should enqueue job"
echo "✅ Job queue should show pending/processing jobs"
echo "✅ SSE events should be received (check console output above)"
echo "✅ Document should eventually show PROCESSED status"
echo "✅ Download URL should be generated"
echo ""
echo "If any tests fail, check:"
echo "• FastAPI server is running on localhost:8001"
echo "• Redis is running and accessible"
echo "• Supabase database is connected"
echo "• MinIO/S3 is configured properly"
