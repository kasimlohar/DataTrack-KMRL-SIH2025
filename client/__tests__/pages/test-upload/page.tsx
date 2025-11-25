/**
 * Upload Test Page
 * Test the new document upload component with real-time progress
 *
 * @author DataTrack Team
 * @date November 25, 2025
 */

import { DocumentUploadWithProgress } from '@/components/documents/document-upload-with-progress';

export default function UploadTestPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Upload Test</h1>
        <p className="text-muted-foreground mt-2">
          Test the document upload component with real-time progress tracking
        </p>
      </div>

      <DocumentUploadWithProgress />

      {/* Instructions */}
      <div className="mt-8 p-4 border rounded-lg bg-muted/50">
        <h3 className="font-semibold mb-2">Test Instructions:</h3>
        <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
          <li>Ensure backend server is running on port 8000</li>
          <li>Check that WebSocket shows "Real-time Connected"</li>
          <li>Select category and department</li>
          <li>Drag and drop a PDF/DOCX file or click to browse</li>
          <li>Click "Upload" button</li>
          <li>Watch real-time progress through stages: Upload → OCR → Classification → Extraction</li>
          <li>Verify toast notifications appear</li>
          <li>Check console for WebSocket events</li>
        </ol>
      </div>
    </div>
  );
}
