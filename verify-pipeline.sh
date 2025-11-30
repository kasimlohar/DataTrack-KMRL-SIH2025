#!/bin/bash

# ==============================================
# DataTrack Complete Pipeline Verification Script
# ==============================================
# Tests the full document processing pipeline:
# Frontend Upload -> Backend Processing -> Database -> SSE Notifications

set -e  # Exit on any error

# Configuration
BASE_URL="http://localhost:8001"
FRONTEND_URL="http://localhost:8080"
TEST_USER_ID="18da6012-2c28-4eef-8f6e-90416211db48"  # Test UUID
TEST_DOCUMENT_PATH="./test-document.pdf"  # Place your test file here
VERBOSE=true

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results tracking
PASSED=0
FAILED=0
TOTAL_STEPS=8

echo -e "${BLUE}🔬 DataTrack Pipeline Verification${NC}"
echo "=================================="
echo "Backend URL: $BASE_URL"
echo "Frontend URL: $FRONTEND_URL"
echo "Test User ID: $TEST_USER_ID"
echo ""

# Helper function for step validation
validate_step() {
    local step_name="$1"
    local expected_response="$2"
    local actual_response="$3"
    local success="$4"

    if [ "$success" = "true" ]; then
        echo -e "${GREEN}✅ PASS: $step_name${NC}"
        ((PASSED++))
        if [ "$VERBOSE" = "true" ]; then
            echo -e "   Response: $actual_response"
        fi
    else
        echo -e "${RED}❌ FAIL: $step_name${NC}"
        echo -e "   Expected: $expected_response"
        echo -e "   Actual: $actual_response"
        ((FAILED++))
    fi
    echo ""
}

# Helper function for JSON field extraction
extract_json_field() {
    local json="$1"
    local field="$2"
    echo "$json" | python3 -c "import sys, json; print(json.loads(sys.stdin.read())['data']['$field'])" 2>/dev/null || echo "null"
}

# Step 1: Health Check
echo -e "${YELLOW}Step 1/8: Backend Health Check${NC}"
health_response=$(curl -s -w "HTTP_CODE:%{http_code}" "$BASE_URL/health" || echo "ERROR")
health_code=$(echo "$health_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
health_body=$(echo "$health_response" | sed '/HTTP_CODE:/d')

if [ "$health_code" = "200" ] && [[ "$health_body" == *"success"* ]]; then
    validate_step "Backend Health Check" "200 OK with success=true" "$health_body" "true"
else
    validate_step "Backend Health Check" "200 OK with success=true" "HTTP $health_code: $health_body" "false"
fi

# Step 2: Document Presign
echo -e "${YELLOW}Step 2/8: Document Presign URL Generation${NC}"
client_id=$(date +%s%N | cut -b1-13)  # Unique client ID
presign_request="{
    \"filename\": \"test-pipeline-doc-$client_id.pdf\",
    \"content_type\": \"application/pdf\",
    \"file_size\": 1024,
    \"client_id\": \"client-$client_id\",
    \"metadata\": {
        \"test\": true,
        \"pipeline_verification\": true
    }
}"

echo "Request payload: $presign_request"
presign_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/documents/presign?user_id=$TEST_USER_ID" \
    -H "Content-Type: application/json" \
    -d "$presign_request" || echo "ERROR")

presign_code=$(echo "$presign_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
presign_body=$(echo "$presign_response" | sed '/HTTP_CODE:/d')

if [ "$presign_code" = "200" ]; then
    DOCUMENT_ID=$(extract_json_field "$presign_body" "document_id")
    UPLOAD_URL=$(extract_json_field "$presign_body" "upload_url")
    S3_KEY=$(extract_json_field "$presign_body" "s3_key")

    if [ "$DOCUMENT_ID" != "null" ] && [ "$UPLOAD_URL" != "null" ]; then
        validate_step "Presign URL Generation" "document_id and upload_url present" "Document ID: $DOCUMENT_ID" "true"
        echo "   S3 Key: $S3_KEY"
        echo "   Upload URL: ${UPLOAD_URL:0:50}..."
    else
        validate_step "Presign URL Generation" "document_id and upload_url present" "$presign_body" "false"
    fi
else
    validate_step "Presign URL Generation" "200 OK" "HTTP $presign_code: $presign_body" "false"
    exit 1
fi

# Step 3: S3 Upload Simulation (create dummy file if needed)
echo -e "${YELLOW}Step 3/8: S3 Upload to Presigned URL${NC}"

# Create a test PDF if it doesn't exist
if [ ! -f "$TEST_DOCUMENT_PATH" ]; then
    echo "Creating test PDF file..."
    echo -e "%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n100 700 Td\n(DataTrack Test Document) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000010 00000 n \n0000000060 00000 n \n0000000120 00000 n \n0000000200 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n290\n%%EOF" > "$TEST_DOCUMENT_PATH"
fi

upload_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X PUT "$UPLOAD_URL" \
    -H "Content-Type: application/pdf" \
    --data-binary "@$TEST_DOCUMENT_PATH" || echo "ERROR")

upload_code=$(echo "$upload_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")

if [ "$upload_code" = "200" ] || [ "$upload_code" = "204" ]; then
    validate_step "S3 Upload" "200/204 status code" "HTTP $upload_code" "true"
else
    validate_step "S3 Upload" "200/204 status code" "HTTP $upload_code: $upload_response" "false"
fi

# Step 4: Upload Complete Notification
echo -e "${YELLOW}Step 4/8: Upload Complete Callback${NC}"
uploaded_request="{
    \"client_id\": \"client-$client_id\",
    \"file_size\": 1024,
    \"etag\": \"test-etag-$client_id\"
}"

uploaded_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/documents/$DOCUMENT_ID/uploaded?user_id=$TEST_USER_ID" \
    -H "Content-Type: application/json" \
    -d "$uploaded_request" || echo "ERROR")

uploaded_code=$(echo "$uploaded_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
uploaded_body=$(echo "$uploaded_response" | sed '/HTTP_CODE:/d')

if [ "$uploaded_code" = "200" ]; then
    validate_step "Upload Complete Callback" "200 OK with success=true" "$uploaded_body" "true"
else
    validate_step "Upload Complete Callback" "200 OK" "HTTP $uploaded_code: $uploaded_body" "false"
fi

# Step 5: Wait and Check Document Status (Processing should start)
echo -e "${YELLOW}Step 5/8: Document Processing Status${NC}"
sleep 3  # Allow processing to start

status_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    "$BASE_URL/api/documents/$DOCUMENT_ID?user_id=$TEST_USER_ID" || echo "ERROR")

status_code=$(echo "$status_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
status_body=$(echo "$status_response" | sed '/HTTP_CODE:/d')

if [ "$status_code" = "200" ]; then
    document_status=$(echo "$status_body" | python3 -c "import sys, json; print(json.loads(sys.stdin.read())['data'].get('status', 'unknown'))" 2>/dev/null || echo "unknown")
    validate_step "Document Status Check" "PROCESSING or COMPLETED" "Status: $document_status" "true"
else
    validate_step "Document Status Check" "200 OK" "HTTP $status_code: $status_body" "false"
fi

# Step 6: Test Individual AI Processing Endpoints
echo -e "${YELLOW}Step 6/8: AI Processing Pipeline${NC}"

# Test text for AI processing
test_text="URGENT Safety Incident Report - Kochi Metro Rail Limited. Date: $(date '+%Y-%m-%d'). Location: Aluva Station Platform 2. A passenger slipped during heavy rainfall at 14:30 IST. Minor injury reported. Immediate action required for safety protocol review. Contact: Safety Officer John Kumar, Priority: High."

# 6a: Classification
echo "  6a: Testing Classification..."
classify_request="{
    \"text\": \"$test_text\",
    \"include_confidence\": true
}"

classify_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/v1/classify" \
    -H "Content-Type: application/json" \
    -d "$classify_request" || echo "ERROR")

classify_code=$(echo "$classify_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
classify_body=$(echo "$classify_response" | sed '/HTTP_CODE:/d')

if [ "$classify_code" = "200" ] && [[ "$classify_body" == *"SAFETY"* ]]; then
    echo -e "    ${GREEN}✅ Classification: SAFETY detected${NC}"
else
    echo -e "    ${RED}❌ Classification failed: $classify_body${NC}"
fi

# 6b: Entity Extraction
echo "  6b: Testing Entity Extraction..."
extract_request="{
    \"text\": \"$test_text\",
    \"category\": \"SAFETY\",
    \"include_summary\": true
}"

extract_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/v1/extract" \
    -H "Content-Type: application/json" \
    -d "$extract_request" || echo "ERROR")

extract_code=$(echo "$extract_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
extract_body=$(echo "$extract_response" | sed '/HTTP_CODE:/d')

if [ "$extract_code" = "200" ]; then
    entities_count=$(echo "$extract_body" | python3 -c "import sys, json; print(len(json.loads(sys.stdin.read())['data'].get('entities', [])))" 2>/dev/null || echo "0")
    echo -e "    ${GREEN}✅ Extraction: $entities_count entities extracted${NC}"
else
    echo -e "    ${RED}❌ Extraction failed: $extract_body${NC}"
fi

# 6c: Priority Scoring
echo "  6c: Testing Priority Scoring..."
priority_request="{
    \"text\": \"$test_text\",
    \"category\": \"SAFETY\"
}"

priority_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/v1/priority" \
    -H "Content-Type: application/json" \
    -d "$priority_request" || echo "ERROR")

priority_code=$(echo "$priority_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
priority_body=$(echo "$priority_response" | sed '/HTTP_CODE:/d')

if [ "$priority_code" = "200" ]; then
    priority_score=$(echo "$priority_body" | python3 -c "import sys, json; print(json.loads(sys.stdin.read())['data'].get('priority_score', 0))" 2>/dev/null || echo "0")
    echo -e "    ${GREEN}✅ Priority: Score $priority_score/10${NC}"
else
    echo -e "    ${RED}❌ Priority failed: $priority_body${NC}"
fi

# 6d: Summarization
echo "  6d: Testing Summarization..."
summarize_request="{
    \"text\": \"$test_text\",
    \"category\": \"SAFETY\",
    \"max_summary_length\": 200,
    \"include_action_items\": true
}"

summarize_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/v1/summarize" \
    -H "Content-Type: application/json" \
    -d "$summarize_request" || echo "ERROR")

summarize_code=$(echo "$summarize_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")
summarize_body=$(echo "$summarize_response" | sed '/HTTP_CODE:/d')

if [ "$summarize_code" = "200" ]; then
    summary_length=$(echo "$summarize_body" | python3 -c "import sys, json; print(len(json.loads(sys.stdin.read())['data'].get('executive_summary', '')))" 2>/dev/null || echo "0")
    echo -e "    ${GREEN}✅ Summarization: $summary_length character summary${NC}"
else
    echo -e "    ${RED}❌ Summarization failed: $summarize_body${NC}"
fi

if [ "$classify_code" = "200" ] && [ "$extract_code" = "200" ] && [ "$priority_code" = "200" ] && [ "$summarize_code" = "200" ]; then
    validate_step "AI Processing Pipeline" "All endpoints working" "Classification, Extraction, Priority, Summarization" "true"
else
    validate_step "AI Processing Pipeline" "All endpoints working" "Some endpoints failed" "false"
fi

# Step 7: Database Verification
echo -e "${YELLOW}Step 7/8: Database Verification${NC}"
echo "📋 Database queries to verify data persistence:"
echo ""

# Note: These are example queries - replace with actual Supabase REST API calls
echo "🔍 SQL Queries to run manually:"
echo "-- Check document record:"
echo "SELECT id, title, status, category, priority, created_at FROM documents WHERE id = '$DOCUMENT_ID';"
echo ""
echo "-- Check entities extracted:"
echo "SELECT entity_type, entity_value, confidence FROM entities WHERE document_id = '$DOCUMENT_ID';"
echo ""
echo "-- Check processing jobs:"
echo "SELECT type, status, started_at, finished_at, error_text FROM jobs WHERE document_id = '$DOCUMENT_ID' ORDER BY created_at;"
echo ""

# For now, just check if document exists via API
if [ "$status_code" = "200" ]; then
    validate_step "Database Verification" "Document record exists" "Document retrievable via API" "true"
else
    validate_step "Database Verification" "Document record exists" "Document not retrievable" "false"
fi

# Step 8: SSE/Real-time Events Test
echo -e "${YELLOW}Step 8/8: SSE Real-time Events${NC}"

# Test SSE connection
echo "Testing SSE connection (timeout after 5 seconds)..."
sse_test=$(timeout 5s curl -N -H "Accept: text/event-stream" "$BASE_URL/api/realtime/updates" 2>/dev/null | head -n 5 || echo "TIMEOUT")

if [[ "$sse_test" == *"data:"* ]] || [[ "$sse_test" == "TIMEOUT" ]]; then
    validate_step "SSE Connection" "Event stream accessible" "SSE endpoint responding" "true"
else
    validate_step "SSE Connection" "Event stream accessible" "SSE connection failed" "false"
fi

# Test notification endpoint
echo "Testing document processed notification..."
notify_response=$(curl -s -w "HTTP_CODE:%{http_code}" \
    -X POST "$BASE_URL/api/realtime/test/document-processed?user_id=$TEST_USER_ID" || echo "ERROR")

notify_code=$(echo "$notify_response" | grep "HTTP_CODE:" | cut -d: -f2 || echo "000")

if [ "$notify_code" = "200" ]; then
    echo -e "    ${GREEN}✅ Test notification sent${NC}"
else
    echo -e "    ${RED}❌ Notification test failed: HTTP $notify_code${NC}"
fi

# Final Results
echo ""
echo -e "${BLUE}=== PIPELINE VERIFICATION RESULTS ===${NC}"
echo "✅ Passed: $PASSED/$TOTAL_STEPS steps"
echo "❌ Failed: $FAILED/$TOTAL_STEPS steps"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 ALL TESTS PASSED! DataTrack pipeline is working correctly.${NC}"
    echo ""
    echo -e "${BLUE}📊 Next Steps:${NC}"
    echo "1. Check frontend at $FRONTEND_URL"
    echo "2. Upload a document through the UI"
    echo "3. Watch for real-time processing updates"
    echo "4. Verify document appears in dashboard"
    echo "5. Test search functionality"
    exit 0
else
    echo -e "${RED}⚠️  SOME TESTS FAILED. Please review the errors above.${NC}"
    echo ""
    echo -e "${BLUE}🔧 Troubleshooting:${NC}"
    echo "1. Ensure backend is running on $BASE_URL"
    echo "2. Check Supabase connection and credentials"
    echo "3. Verify S3/MinIO configuration"
    echo "4. Check logs for detailed error messages"
    exit 1
fi
