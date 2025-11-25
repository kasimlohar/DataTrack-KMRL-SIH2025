# AWS S3 Integration - Quick Start

## ✅ What Was Implemented

### 1. S3 Service (`server/src/services/s3Service.ts`)
- Upload documents to S3 with structured paths
- Generate 24-hour presigned URLs for secure access
- Delete documents from S3
- Retrieve document metadata
- Health checks

### 2. Storage Service Updated (`server/src/services/storageService.ts`)
- Now uses `s3Service` for S3 operations
- Returns S3 metadata (key, bucket, URL, expiry)
- Supports both S3 and Supabase Storage (configurable)

### 3. Document Controller Updated (`server/src/controllers/documentController.ts`)
- Stores S3 metadata in database:
  - `storage_path` - S3 object key
  - `storage_provider` - "s3"
  - `url_expires_at` - Presigned URL expiration
  - `file_size` - File size in bytes

### 4. Database Migration (`server/migrations/add-s3-fields.sql`)
- Added S3-related fields to `documents` table
- Created `document_entities` table for extracted entities
- Created `processing_logs` table for audit trail
- Added indexes for performance

### 5. Test Scripts
- `test-s3-integration.ts` - Test S3 service functionality
- `apply-s3-migration.ts` - Apply database migration

### 6. Configuration
- `.env` updated: `USE_SUPABASE_STORAGE=false`
- S3 bucket: `datatrack-kmrl-docs`
- Region: `ap-south-1`

## 🚀 How to Use

### Step 1: Apply Database Migration
```bash
cd server
npx tsx scripts/apply-s3-migration.ts
```

### Step 2: Test S3 Connection
```bash
npx tsx scripts/test-s3-integration.ts
```

Expected output:
```
✅ Test 1: S3 Configuration
✅ Test 2: S3 Health Check
✅ Test 3: Upload Test File
✅ Test 4: Verify Document Exists
✅ Test 5: Get Document Metadata
✅ Test 6: Generate Presigned URL
✅ Test 7: Refresh Presigned URL
✅ Test 8: Delete Test Document
✅ Test 9: Verify Deletion
🎉 ALL TESTS PASSED!
```

### Step 3: Start Server
```bash
npm run dev
```

### Step 4: Test Upload via API
```bash
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.pdf" \
  -F "title=Test Document" \
  -F "category=ENGINEERING"
```

## 📁 File Structure

```
documents/2025/11/abc123-report.pdf
         └─┬─┘ └┬┘ └──────┬─────────┘
         year month  documentId-filename
```

## 🔑 Key Features

1. **Structured Storage**: Documents organized by year/month
2. **Secure Access**: 24-hour presigned URLs (no public access)
3. **Encryption**: AES256 server-side encryption
4. **Metadata**: Custom metadata stored with each file
5. **Auto-Refresh**: Expired URLs automatically refreshed
6. **Dual Support**: Can fallback to Supabase Storage if needed

## 📊 API Response Changes

### Before (Supabase)
```json
{
  "file_url": "https://supabase.com/storage/v1/..."
}
```

### After (S3)
```json
{
  "file_url": "https://s3.ap-south-1.amazonaws.com/...",
  "storage_path": "documents/2025/11/abc-123-report.pdf",
  "storage_provider": "s3",
  "url_expires_at": "2025-11-26T12:00:00Z",
  "file_size": 2457600
}
```

## 🐛 Troubleshooting

### "Missing AWS credentials"
Check `.env` has:
```env
AWS_ACCESS_KEY_ID=AKIAVVZPCZNLXO775NQ5
AWS_SECRET_ACCESS_KEY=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
```

### "Failed to upload"
1. Verify bucket exists: `datatrack-kmrl-docs`
2. Check IAM permissions (see S3_INTEGRATION_GUIDE.md)
3. Verify region: `ap-south-1`

### "AccessDenied"
Add these IAM permissions:
- `s3:PutObject`
- `s3:GetObject`
- `s3:DeleteObject`
- `s3:HeadObject`

## 📚 Documentation

Full documentation: `server/S3_INTEGRATION_GUIDE.md`

## ✅ Success Checklist

- [x] S3 service created
- [x] Storage service updated
- [x] Document controller updated
- [x] Database migration created
- [x] Test scripts created
- [x] Environment variables configured
- [x] Documentation written

## 🎯 Next Steps

1. Run database migration
2. Test S3 integration
3. Test upload via frontend
4. Verify documents in S3 Console
5. Monitor logs for any issues

## 💡 Important Notes

- Presigned URLs expire after 24 hours
- URLs are automatically refreshed when accessed after expiry
- Documents are stored with server-side encryption (AES256)
- S3 path includes documentId for easy tracking
- Both single and batch uploads supported

---

**Status**: ✅ Ready to use
**Files Modified**: 3 services, 1 controller, 1 config
**Files Created**: 1 service, 2 scripts, 1 migration, 2 docs
