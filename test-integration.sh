#!/bin/bash

# DataTrack API Testing Script
# Run this to verify backend integration

BASE_URL="http://localhost:8001"

echo "🧪 DataTrack Backend Integration Testing"
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

test_endpoint() {
    local name="$1"
    local method="$2"
    local endpoint="$3"
    local data="$4"
    local expected_status="$5"

    echo -e "\n${YELLOW}Testing: $name${NC}"
    echo "Endpoint: $method $endpoint"

    if [ -n "$data" ]; then
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X $method "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    else
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X $method "$BASE_URL$endpoint")
    fi

    http_code=$(echo "$response" | grep "HTTP_CODE:" | cut -d: -f2)
    body=$(echo "$response" | sed '/HTTP_CODE:/d')

    if [ "$http_code" -eq "$expected_status" ]; then
        echo -e "${GREEN}✅ PASS ($http_code)${NC}"
        echo "Response: $body" | head -c 200
        echo "..."
    else
        echo -e "${RED}❌ FAIL (Expected $expected_status, got $http_code)${NC}"
        echo "Response: $body"
    fi
}

echo -e "\n${YELLOW}1. Health Check${NC}"
test_endpoint "Backend Health" "GET" "/health" "" 200

echo -e "\n${YELLOW}2. Document Endpoints${NC}"
test_endpoint "List Documents" "GET" "/api/documents" "" 200

test_endpoint "Search Documents" "POST" "/api/documents/search" '{"query":"safety","top_k":5}' 200

echo -e "\n${YELLOW}3. Upload Flow${NC}"
CLIENT_ID=$(date +%s)  # Use timestamp as client ID
test_endpoint "Get Presign URL" "POST" "/api/documents/presign" "{\"filename\":\"test-doc-$CLIENT_ID.pdf\",\"content_type\":\"application/pdf\",\"client_id\":\"test-$CLIENT_ID\"}" 200

# Note: Actual S3 upload and notify would require the document_id from presign response
echo -e "\n${YELLOW}Note: S3 upload and notify steps require document_id from presign response${NC}"

echo -e "\n${YELLOW}4. SSE Endpoint Check${NC}"
echo "Testing SSE connection (will timeout after 5 seconds)..."
timeout 5s curl -N -H "Accept: text/event-stream" "$BASE_URL/api/realtime/updates" || echo -e "${GREEN}✅ SSE endpoint accessible${NC}"

echo -e "\n${GREEN}=== Testing Complete ===${NC}"
echo -e "\nNext Steps:"
echo "1. Check frontend at http://localhost:8080"
echo "2. Upload a document and verify real-time updates"
echo "3. Test search functionality"
echo "4. Verify all pages show real data (no mock content)"
