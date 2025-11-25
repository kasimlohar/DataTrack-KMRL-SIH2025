# GitHub Copilot Prompt: End-to-End Upload System Testing & Synchronization

## Context
I need you to **simultaneously test, debug, and synchronize** the complete document upload workflow across Backend → Database → Frontend for the DataTrack KMRL system. This must work perfectly for the demo with **zero errors**.

## Tech Stack (Reference Only - DO NOT CHANGE)
- **Frontend**: Next.js 14 (App Router) at `./client/`
- **Backend**: Express.js + TypeScript at `./server/`
- **Database**: PostgreSQL via Supabase
- **Storage**: AWS S3 or Supabase Storage
- **AI Processing**: Gemini 2.5 Flash + Google Cloud Vision API
- **Real-time**: Socket.io for progress updates

## Your Mission

### Phase 1: Audit Current State (5 minutes)
1. **Map the complete upload flow**:
   - Frontend upload component location and implementation
   - Backend upload endpoint (`/api/documents/upload` or similar)
   - Database schema for `documents` table
   - Storage configuration (S3/Supabase bucket setup)
   - AI processing pipeline integration
   - Real-time progress notification system

2. **Identify all existing issues**:
   - CORS errors between frontend/backend
   - Authentication/authorization problems
   - File upload size limits or multipart handling issues
   - Database foreign key constraints or missing fields
   - Storage bucket permissions or path errors
   - AI service timeout or API key issues
   - Missing error handling or loading states

3. **Document findings** in a structured format:
   ```
   CURRENT STATE AUDIT
   ==================

   ✅ Working: [list what's working]
   ❌ Broken: [list what's broken with specific errors]
   ⚠️ Missing: [list what's not implemented]
   🔧 Needs Fix: [list what needs updates]
   ```

### Phase 2: Fix Backend Upload System (15 minutes)

#### Backend API Route (`server/src/routes/documents.ts` or similar)
Fix and verify:
- [ ] **Multipart file handling** (multer or similar middleware)
- [ ] **File validation**: size (max 10MB), type (PDF, DOCX, images)
- [ ] **Authentication middleware**: JWT token verification
- [ ] **Upload to storage**: S3/Supabase with proper error handling
- [ ] **Database insertion**: Save document metadata with all required fields
- [ ] **AI processing trigger**: Queue or immediate processing
- [ ] **Progress tracking**: Socket.io events emission
- [ ] **Transaction handling**: Rollback on failure
- [ ] **Response format**: Consistent JSON with `{ success, data, error }`

```typescript
// Expected backend endpoint structure
POST /api/documents/upload
Headers: Authorization: Bearer <token>
Body: multipart/form-data
  - file: <File>
  - category?: string
  - department?: string
  - metadata?: string (JSON)

Response Success (200):
{
  "success": true,
  "data": {
    "documentId": "uuid",
    "title": "filename.pdf",
    "status": "processing",
    "url": "storage-url"
  },
  "message": "Document uploaded successfully"
}

Response Error (400/500):
{
  "success": false,
  "error": "Detailed error message",
  "code": "ERROR_CODE"
}
```

#### Database Schema Verification (`scripts/verify-schema.sql` or check directly)
Ensure `documents` table has:
- [ ] `id` (UUID, primary key)
- [ ] `title` (VARCHAR, not null)
- [ ] `file_url` (TEXT, not null)
- [ ] `file_type` (VARCHAR)
- [ ] `file_size` (INTEGER)
- [ ] `category` (ENUM or VARCHAR)
- [ ] `department` (VARCHAR)
- [ ] `status` (ENUM: pending, processing, completed, failed)
- [ ] `created_by` (UUID, foreign key to users)
- [ ] `created_at` (TIMESTAMP)
- [ ] `updated_at` (TIMESTAMP)
- [ ] Proper RLS policies for user access
- [ ] Indexes on frequently queried fields

#### Storage Configuration
Fix and verify:
- [ ] Bucket exists and is accessible
- [ ] Proper IAM permissions (if AWS S3)
- [ ] Proper RLS policies (if Supabase Storage)
- [ ] Public URL generation working
- [ ] File path structure: `documents/{userId}/{timestamp}-{filename}`

### Phase 3: Fix Frontend Upload Component (15 minutes)

#### Component Location
Expected at: `client/app/(dashboard)/documents/components/document-upload.tsx` or similar

Fix and implement:
- [ ] **File input with drag-and-drop** (use `react-dropzone` or native)
- [ ] **File validation on client**: size, type, preview
- [ ] **Upload progress bar**: visual feedback with percentage
- [ ] **API call with FormData**: proper headers and authentication
- [ ] **Error handling**: user-friendly messages with toast notifications
- [ ] **Success handling**: redirect or refresh document list
- [ ] **Loading states**: disable buttons, show spinner
- [ ] **Optimistic UI updates**: show document immediately
- [ ] **Real-time progress**: Socket.io connection for AI processing status

```typescript
// Expected frontend component structure
'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';

interface UploadComponentProps {
  onUploadComplete?: (documentId: string) => void;
}

export function DocumentUpload({ onUploadComplete }: UploadComponentProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<'upload' | 'processing' | 'complete'>('upload');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Validation
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setUploading(true);
    setProgress(0);
    setStage('upload');

    try {
      // 1. Upload file
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const result = await response.json();
      setProgress(50);
      setStage('processing');

      // 2. Listen for AI processing updates via Socket.io
      const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL);
      socket.on(`document-${result.data.documentId}`, (data) => {
        setProgress(50 + (data.progress / 2));
        if (data.status === 'completed') {
          setStage('complete');
          setProgress(100);
          toast.success('Document processed successfully!');
          onUploadComplete?.(result.data.documentId);
          socket.disconnect();
        }
      });

    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  }, [onUploadComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
        } ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {stage === 'upload' && 'Uploading...'}
              {stage === 'processing' && 'Processing with AI...'}
              {stage === 'complete' && 'Complete!'}
            </p>
            <Progress value={progress} className="w-full" />
            <p className="text-xs text-muted-foreground">{progress}%</p>
          </div>
        ) : (
          <div>
            <p className="text-sm">
              {isDragActive
                ? 'Drop the file here...'
                : 'Drag & drop a document here, or click to select'}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              PDF, DOCX, or Images (max 10MB)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
```

### Phase 4: Database & Storage Synchronization (10 minutes)

#### Verify and fix:
1. **Database-Storage consistency**:
   ```typescript
   // If storage upload fails, don't create DB record
   // If DB insert fails, delete uploaded file from storage

   try {
     // 1. Upload to storage
     const fileUrl = await uploadToStorage(file);

     try {
       // 2. Insert to database
       const document = await insertDocument({ fileUrl, ...metadata });
       return document;
     } catch (dbError) {
       // Rollback: delete from storage
       await deleteFromStorage(fileUrl);
       throw dbError;
     }
   } catch (error) {
     throw error;
   }
   ```

2. **Real-time sync with frontend**:
   - Socket.io connection established on component mount
   - Backend emits events: `upload-progress`, `processing-start`, `ocr-complete`, `classification-complete`, `extraction-complete`, `routing-complete`
   - Frontend updates UI in real-time

3. **Error recovery**:
   - Failed uploads can be retried
   - Orphaned files cleaned up with cron job
   - Database records marked as `failed` with error message

### Phase 5: End-to-End Integration Test (15 minutes)

Create a comprehensive test script at `scripts/test-upload-e2e.ts`:

```typescript
/**
 * End-to-End Upload Test
 * Tests: Frontend → Backend → Database → Storage → AI Processing
 */

import { test, expect } from '@playwright/test'; // or your test framework

test.describe('Document Upload E2E', () => {
  test('should upload PDF and process successfully', async ({ page }) => {
    // 1. Login
    await page.goto('http://localhost:3000/login');
    await page.fill('input[name="email"]', 'test@kmrl.com');
    await page.fill('input[name="password"]', 'testpassword');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/dashboard/);

    // 2. Navigate to upload
    await page.goto('http://localhost:3000/documents/upload');

    // 3. Upload file
    const fileInput = await page.locator('input[type="file"]');
    await fileInput.setInputFiles('./data/sample-documents/safety-report.pdf');

    // 4. Wait for upload to complete
    await expect(page.locator('text=Uploading...')).toBeVisible();
    await expect(page.locator('text=Processing with AI...')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('text=Complete!')).toBeVisible({ timeout: 60000 });

    // 5. Verify document appears in list
    await page.goto('http://localhost:3000/documents');
    await expect(page.locator('text=safety-report.pdf')).toBeVisible();

    // 6. Verify document details
    await page.click('text=safety-report.pdf');
    await expect(page.locator('text=Category')).toBeVisible();
    await expect(page.locator('text=SAFETY')).toBeVisible();

    // 7. Verify in database (optional - requires direct DB access)
    // const document = await supabase.from('documents').select('*').eq('title', 'safety-report.pdf').single();
    // expect(document.status).toBe('completed');
  });

  test('should handle upload errors gracefully', async ({ page }) => {
    await page.goto('http://localhost:3000/documents/upload');

    // Try to upload file > 10MB
    const fileInput = await page.locator('input[type="file"]');
    await fileInput.setInputFiles('./data/sample-documents/large-file.pdf');

    await expect(page.locator('text=File size must be less than 10MB')).toBeVisible();
  });

  test('should show progress in real-time', async ({ page }) => {
    await page.goto('http://localhost:3000/documents/upload');

    const fileInput = await page.locator('input[type="file"]');
    await fileInput.setInputFiles('./data/sample-documents/test.pdf');

    // Verify progress bar updates
    const progressBar = page.locator('[role="progressbar"]');
    await expect(progressBar).toBeVisible();

    // Wait for progress to reach 100%
    await expect(progressBar).toHaveAttribute('aria-valuenow', '100', { timeout: 60000 });
  });
});
```

**Manual test checklist**:
```
MANUAL TEST CHECKLIST
=====================

Frontend Tests:
[ ] Open http://localhost:3000/documents/upload
[ ] Drag and drop a PDF file
[ ] Verify upload progress bar shows
[ ] Verify "Processing with AI..." message appears
[ ] Verify toast notification on success
[ ] Verify document appears in documents list
[ ] Try uploading file > 10MB (should fail with error)
[ ] Try uploading invalid file type (should fail with error)
[ ] Try uploading without authentication (should redirect to login)

Backend Tests:
[ ] POST /api/documents/upload with valid token (should return 200)
[ ] POST /api/documents/upload without token (should return 401)
[ ] POST /api/documents/upload with invalid file (should return 400)
[ ] Check server logs for any errors
[ ] Verify file appears in S3/Supabase Storage
[ ] Verify database record created with correct data

Database Tests:
[ ] Query documents table - verify new record exists
[ ] Check document.status field progresses: pending → processing → completed
[ ] Verify document_content table has extracted data
[ ] Verify document_routing table has routing information
[ ] Check RLS policies - users can only see their documents

Real-time Tests:
[ ] Open browser console and check Socket.io connection
[ ] Upload document and verify Socket.io events are received
[ ] Verify progress updates in real-time
[ ] Upload from two different browsers - verify isolation

Error Handling Tests:
[ ] Kill backend mid-upload (should show error and allow retry)
[ ] Disconnect internet mid-upload (should show error)
[ ] Upload when storage bucket is full (should show error)
[ ] Upload when AI service is down (should queue for retry)
```

### Phase 6: Fix All Issues Found (20 minutes)

Based on your audit, systematically fix:

1. **CORS Issues** (if backend and frontend on different ports):
   ```typescript
   // server/src/index.ts
   import cors from 'cors';

   app.use(cors({
     origin: process.env.FRONTEND_URL || 'http://localhost:3000',
     credentials: true,
   }));
   ```

2. **Authentication Issues**:
   ```typescript
   // Verify JWT middleware is working
   // Check token is being sent from frontend
   // Verify token is valid and not expired
   ```

3. **File Upload Issues**:
   ```typescript
   // Install and configure multer properly
   import multer from 'multer';

   const upload = multer({
     storage: multer.memoryStorage(),
     limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
     fileFilter: (req, file, cb) => {
       const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg'];
       if (allowedTypes.includes(file.mimetype)) {
         cb(null, true);
       } else {
         cb(new Error('Invalid file type'));
       }
     },
   });

   router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
     // Handle upload
   });
   ```

4. **Storage Issues**:
   ```typescript
   // Verify environment variables
   console.log('Storage config:', {
     bucket: process.env.S3_BUCKET || process.env.SUPABASE_STORAGE_BUCKET,
     region: process.env.AWS_REGION,
     hasCredentials: !!process.env.AWS_ACCESS_KEY_ID,
   });

   // Test storage connection
   const testUpload = await storage.upload('test.txt', Buffer.from('test'));
   console.log('Test upload successful:', testUpload);
   ```

5. **Database Issues**:
   ```typescript
   // Check database connection
   const { data, error } = await supabase.from('documents').select('count');
   if (error) {
     console.error('Database connection error:', error);
   }

   // Verify RLS policies
   // Run: SELECT * FROM pg_policies WHERE tablename = 'documents';
   ```

6. **AI Processing Issues**:
   ```typescript
   // Verify API keys
   if (!process.env.GEMINI_API_KEY) {
     throw new Error('GEMINI_API_KEY not set');
   }

   // Add timeout handling
   const processWithTimeout = async (document) => {
     return Promise.race([
       processDocument(document),
       new Promise((_, reject) =>
         setTimeout(() => reject(new Error('Processing timeout')), 120000)
       ),
     ]);
   };
   ```

### Phase 7: Run Everything Together (10 minutes)

1. **Start all services**:
   ```powershell
   # Terminal 1 - Backend
   cd server
   npm run dev

   # Terminal 2 - Frontend
   cd client
   npm run dev

   # Terminal 3 - AI Services (if separate)
   cd ai-services
   python src/main.py
   ```

2. **Verify all connections**:
   - Frontend accessible at http://localhost:3000
   - Backend API responding at http://localhost:5000/health (or your port)
   - Database connection successful (check logs)
   - Storage accessible (check logs)
   - Socket.io connected (check browser console)

3. **Run the test**:
   - Open frontend in browser
   - Login with test credentials
   - Navigate to upload page
   - Upload a test document
   - Watch logs in all terminals
   - Verify success end-to-end

4. **Document the flow**:
   - Screenshot each step
   - Note any errors
   - Record timing (upload speed, processing time)
   - Verify all data is synced

## Expected Output from You

After completing all phases, provide:

1. **Audit Report** (Phase 1 findings)
2. **Fixed Files** (All code changes made)
3. **Test Results** (Pass/fail for each test)
4. **Error Log** (Any remaining issues with proposed solutions)
5. **Demo Script** (Step-by-step instructions for presenting the upload feature)

## Success Criteria

✅ User can upload a document from frontend without any errors
✅ Document appears in database with correct metadata
✅ File is stored in S3/Supabase Storage and accessible
✅ AI processing completes and extracts data correctly
✅ Real-time progress updates work smoothly
✅ Error handling is graceful with user-friendly messages
✅ Everything works on first try during demo
✅ No console errors in browser or server logs
✅ All tests pass
✅ System is stable and ready for presentation

## Important Notes

- **Use existing code** - don't rewrite from scratch unless necessary
- **Follow DataTrack conventions** - reference `.github/copilot-instructions.md`
- **Test incrementally** - verify each phase before moving to next
- **Document everything** - we need this for the demo
- **Ask if stuck** - but try to solve issues first using logs and debugging

## Time Estimate
Total: ~90 minutes for complete synchronization and testing

---

**Start working on this immediately. Begin with Phase 1 audit and report your findings.**
