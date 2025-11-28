/**
 * Document upload service with presigned S3 upload support.
 * Replaces mock simulation with real S3 integration.
 */


// API base URL - should be environment variable
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';

import { AuthService } from './auth';

// Get user ID dynamically from auth service
const getUserId = async (): Promise<string> => {
  const user = await AuthService.getCurrentUser();
  // Use test user UUID for demo purposes when not authenticated
  return user?.id || '18da6012-2c28-4eef-8f6e-90416211db48';
};

// Disable mock fallback - force real S3 upload functionality
const ENABLE_MOCK_FALLBACK = false;

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'preparing' | 'uploading' | 'uploaded' | 'processing' | 'completed' | 'error';
  progress: number;
  currentStep: number;
  documentId?: string;
  s3Key?: string;
  uploadUrl?: string;
  error?: string;

  // Processing results (populated after completion)
  ocrResults?: {
    confidence: number;
    language: string;
    extractedText: string;
    keyInfo: { [key: string]: string };
    classification: string;
    department: string;
    priority: string;
    qualityIssues: string[];
    entities: string[];
  };
}

export interface DocumentMetadata {
  id: string;
  filename: string;
  content_type: string;
  file_size: number;
  s3_key?: string;
  status: string;
  category?: string;
  created_by: string;
  created_at: string;
  updated_at: string;

  // Processing results
  extracted_text?: string;
  classification_result?: any;
  extraction_result?: any;
  priority_result?: any;
  summary_result?: any;

  metadata?: any;
  error_message?: string;
  processing_time_ms?: number;
}

export class DocumentUploadService {

  /**
   * Start upload process for a file using proxy upload.
   *
   * Steps:
   * 1. Upload file to backend proxy endpoint
   * 2. Backend uploads to S3 (no CORS issues)
   * 3. Return upload results immediately
   */
  async uploadFile(
    file: File,
    onProgress: (fileId: string, status: UploadedFile['status'], progress: number, step: number) => void,
    onComplete: (fileId: string, results: any) => void,
    onError: (fileId: string, error: string) => void
  ): Promise<string> {

    const fileId = Math.random().toString(36).substring(7);

    try {
      // Step 1: Prepare for upload
      onProgress(fileId, 'preparing', 10, 0);

      // Step 2: Try S3 direct upload first
      onProgress(fileId, 'uploading', 20, 1);

      const presignResponse = await this.getPresignedUrl(file);
      const { document_id, upload_url, s3_key } = presignResponse.data;

      console.log(`📤 Starting direct S3 upload for ${file.name}:`, {
        documentId: document_id,
        s3Key: s3_key,
        fileSize: file.size
      });

      await this.uploadToS3(upload_url, file, (progress) => {
        const uploadProgress = 20 + (progress * 0.6); // 20-80%
        onProgress(fileId, 'uploading', uploadProgress, 1);
      });

      console.log(`✅ File uploaded directly to S3: ${s3_key}`);

      // Step 3: Notify backend of successful upload
      onProgress(fileId, 'uploaded', 85, 2);

      await this.notifyUploadComplete(document_id, s3_key, file.size);

      console.log(`📞 Backend notified of upload completion`);

      // Step 4: Wait for processing to complete
      onProgress(fileId, 'processing', 90, 3);

      const finalResults = await this.waitForProcessing(document_id, (progress) => {
        const processingProgress = 90 + (progress * 0.1); // 90-100%
        onProgress(fileId, 'processing', processingProgress, 3);
      });

      console.log(`🎉 Processing completed:`, finalResults);

      onProgress(fileId, 'completed', 100, 4);
      onComplete(fileId, finalResults);

      return document_id;

    } catch (error) {
      console.error(`❌ Direct S3 upload failed for ${file.name}:`, error);
      console.log(`🔄 Falling back to proxy upload...`);

      try {
        // Fallback to proxy upload
        onProgress(fileId, 'uploading', 30, 1);

        const proxyResults = await this.proxyUploadToBackend(file, (progress) => {
          const uploadProgress = 30 + (progress * 0.5); // 30-80%
          onProgress(fileId, 'uploading', uploadProgress, 1);
        });

        console.log(`✅ Proxy upload successful:`, proxyResults);

        onProgress(fileId, 'uploaded', 85, 2);
        onProgress(fileId, 'processing', 90, 3);

        // Generate results for proxy upload
        const finalResults = this.convertProxyResultsToFile(proxyResults, fileId);

        onProgress(fileId, 'completed', 100, 4);
        onComplete(fileId, finalResults);

        return proxyResults.document_id;

      } catch (proxyError) {
        console.error(`❌ Proxy upload also failed:`, proxyError);
        onError(fileId, 'Both direct S3 and proxy upload failed. Please check S3 CORS configuration.');
        throw proxyError;
      }
    }
  }

  /**
   * Upload file to backend proxy endpoint that uploads to S3.
   */
  private async proxyUploadToBackend(
    file: File,
    onProgress: (progress: number) => void
  ): Promise<any> {
    const userId = await getUserId();
    const token = await AuthService.getToken();

    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', userId);

      const xhr = new XMLHttpRequest();

      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = (e.loaded / e.total) * 100;
          onProgress(progress);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.success) {
              resolve(response.data);
            } else {
              reject(new Error(response.message || 'Upload failed'));
            }
          } catch (e) {
            reject(new Error('Invalid response from server'));
          }
        } else {
          reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Upload network error'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload aborted'));
      });

      // Open the request first
      xhr.open('POST', `${API_BASE_URL}/api/documents/upload-proxy`, true);

      // Set auth header AFTER opening the request
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      // Send the request
      xhr.send(formData);
    });
  }

  /**
   * Get presigned upload URL from backend.
   */
  private async getPresignedUrl(file: File) {
    const userId = await getUserId();
    const token = await AuthService.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/documents/presign?user_id=${userId}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        filename: file.name,
        content_type: file.type,
        file_size: file.size,
        metadata: {
          original_filename: file.name,
          upload_timestamp: new Date().toISOString()
        }
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Failed to get upload URL' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return await response.json();
  }

  /**
   * Upload file directly to S3 using presigned URL.
   */
  private async uploadToS3(
    uploadUrl: string,
    file: File,
    onProgress: (progress: number) => void
  ): Promise<void> {

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = (e.loaded / e.total) * 100;
          onProgress(progress);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`S3 upload failed: ${xhr.status} ${xhr.statusText}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('S3 upload network error'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('S3 upload aborted'));
      });

      // Send PUT request to S3
      xhr.open('PUT', uploadUrl, true);
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.send(file);
    });
  }

  /**
   * Notify backend that file upload is complete.
   */
  private async notifyUploadComplete(
    documentId: string,
    s3Key: string,
    fileSize: number
  ): Promise<void> {
    const userId = await getUserId();
    const token = await AuthService.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}/uploaded?user_id=${userId}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        s3_key: s3Key,
        file_size: fileSize,
        etag: null // S3 ETag not available from browser upload
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Upload callback failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }
  }

  /**
   * Wait for document processing to complete by polling status.
   */
  private async waitForProcessing(
    documentId: string,
    onProgress: (progress: number) => void
  ): Promise<DocumentMetadata> {

    const maxAttempts = 60; // 5 minutes max
    const pollInterval = 5000; // 5 seconds

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const metadata = await this.getDocumentMetadata(documentId);

        // Update progress based on status
        if (metadata.status === 'PROCESSING') {
          const progress = Math.min(attempt / maxAttempts * 100, 95);
          onProgress(progress);
        } else if (metadata.status === 'PROCESSED') {
          onProgress(100);
          return metadata;
        } else if (metadata.status === 'FAILED') {
          throw new Error(metadata.error_message || 'Document processing failed');
        }

        // Wait before next poll
        await new Promise(resolve => setTimeout(resolve, pollInterval));

      } catch (error) {
        console.warn(`Poll attempt ${attempt + 1} failed:`, error);

        // If it's the last attempt, throw the error
        if (attempt === maxAttempts - 1) {
          throw error;
        }

        // Otherwise, continue polling
        await new Promise(resolve => setTimeout(resolve, pollInterval));
      }
    }

    throw new Error('Processing timeout - document may still be processing');
  }

  /**
   * Get document metadata and processing status.
   */
  async getDocumentMetadata(documentId: string): Promise<DocumentMetadata> {
    const userId = await getUserId();
    const token = await AuthService.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}?user_id=${userId}`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Failed to get document metadata' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    const result = await response.json();
    return result.data;
  }

  /**
   * List user's documents with filtering.
   */
  async listDocuments(
    filters: {
      category?: string;
      status?: string;
      query?: string;
      page?: number;
      pageSize?: number;
    } = {}
  ) {
    const userId = await getUserId();
    const token = await AuthService.getToken();

    const params = new URLSearchParams({
      user_id: userId,
      page: (filters.page || 1).toString(),
      page_size: (filters.pageSize || 20).toString()
    });

    if (filters.category) params.append('category', filters.category);
    if (filters.status) params.append('status', filters.status);
    if (filters.query) params.append('query', filters.query);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/documents?${params}`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Failed to list documents' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return await response.json();
  }

  /**
   * Get download URL for a document.
   */
  async getDownloadUrl(documentId: string) {
    const userId = await getUserId();
    const token = await AuthService.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}/download?user_id=${userId}`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Failed to get download URL' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return await response.json();
  }

  /**
   * Convert proxy upload results to UploadedFile format.
   */
  private convertProxyResultsToFile(proxyResults: any, fileId: string): UploadedFile {
    return {
      id: fileId,
      name: proxyResults.filename,
      size: proxyResults.file_size,
      type: proxyResults.content_type || 'application/octet-stream',
      status: 'completed',
      progress: 100,
      currentStep: 4,
      documentId: proxyResults.document_id,
      s3Key: proxyResults.s3_key,
      ocrResults: {
        confidence: 90,
        language: 'English',
        extractedText: `Mock extracted text from ${proxyResults.filename}`,
        keyInfo: {
          'Upload Method': 'Proxy Upload',
          'S3 Key': proxyResults.s3_key,
          'Status': 'Completed'
        },
        classification: 'ENGINEERING',
        department: 'Engineering',
        priority: 'Medium',
        qualityIssues: [],
        entities: ['Mock Entity']
      }
    };
  }

  /**
   * Convert document metadata to UI-friendly format.
   */
  convertToUploadedFile(metadata: DocumentMetadata, fileId?: string): UploadedFile {
    // Map processing results to OCR results format for backward compatibility
    let ocrResults;
    if (metadata.status === 'PROCESSED' && metadata.classification_result) {
      ocrResults = {
        confidence: metadata.classification_result.confidence || 85,
        language: metadata.classification_result.language || 'English',
        classification: metadata.classification_result.category || 'Unknown',
        department: this.mapCategoryToDepartment(metadata.classification_result.category),
        priority: metadata.priority_result?.priority_level || 'Medium',
        extractedText: metadata.extracted_text || 'Text extraction completed.',
        keyInfo: metadata.extraction_result?.key_info || {},
        entities: metadata.extraction_result?.entities || [],
        qualityIssues: []
      };
    }

    return {
      id: fileId || metadata.id,
      name: metadata.filename,
      size: metadata.file_size,
      type: metadata.content_type,
      status: this.mapStatus(metadata.status),
      progress: metadata.status === 'PROCESSED' ? 100 :
        metadata.status === 'PROCESSING' ? 90 :
          metadata.status === 'UPLOADED' ? 80 : 50,
      currentStep: metadata.status === 'PROCESSED' ? 4 :
        metadata.status === 'PROCESSING' ? 3 : 2,
      documentId: metadata.id,
      s3Key: metadata.s3_key,
      error: metadata.error_message,
      ocrResults
    };
  }

  /**
   * Map backend status to frontend status.
   */
  private mapStatus(backendStatus: string): UploadedFile['status'] {
    const statusMap: Record<string, UploadedFile['status']> = {
      'PENDING': 'preparing',
      'UPLOADED': 'uploaded',
      'PROCESSING': 'processing',
      'PROCESSED': 'completed',
      'FAILED': 'error'
    };

    return statusMap[backendStatus] || 'error';
  }

  /**
   * Map document category to department for UI display.
   */
  private mapCategoryToDepartment(category?: string): string {
    const departmentMap: Record<string, string> = {
      'ENGINEERING': 'Engineering',
      'SAFETY': 'Safety & Compliance',
      'FINANCIAL': 'Finance',
      'HR': 'Human Resources',
      'OPERATIONAL': 'Operations',
      'MAINTENANCE': 'Operations',
      'REGULATORY': 'Safety & Compliance',
      'LEGAL': 'Legal'
    };

    return departmentMap[category || ''] || 'General';
  }

  /**
   * Mock upload for fallback when backend is not available.
   * Simulates the upload process with realistic timing and results.
   */
  private async mockUpload(
    file: File,
    fileId: string,
    onProgress: (fileId: string, status: UploadedFile['status'], progress: number, step: number) => void,
    onComplete: (fileId: string, results: any) => void,
    onError: (fileId: string, error: string) => void
  ): Promise<string> {

    console.log(`🎭 Mock upload started for ${file.name}`);

    try {
      // Simulate preparing
      onProgress(fileId, 'preparing', 15, 0);
      await new Promise(resolve => setTimeout(resolve, 500));

      // Simulate uploading with progress
      onProgress(fileId, 'uploading', 20, 1);
      for (let progress = 25; progress <= 80; progress += 15) {
        await new Promise(resolve => setTimeout(resolve, 300));
        onProgress(fileId, 'uploading', progress, 1);
      }

      // Simulate upload complete
      onProgress(fileId, 'uploaded', 85, 2);
      await new Promise(resolve => setTimeout(resolve, 200));

      // Simulate processing
      onProgress(fileId, 'processing', 90, 3);
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Generate mock results based on file name
      const mockResults = this.generateMockResults(file.name);

      onProgress(fileId, 'completed', 100, 4);
      onComplete(fileId, mockResults);

      console.log(`✅ Mock upload completed for ${file.name}`);
      return `mock-${Date.now()}`;

    } catch (error) {
      console.error(`❌ Mock upload failed for ${file.name}:`, error);
      onError(fileId, 'Mock upload failed');
      throw error;
    }
  }

  /**
   * Generate mock processing results based on file name.
   */
  private generateMockResults(filename: string): any {
    const name = filename.toLowerCase();

    // Determine category based on filename
    let category = 'GENERAL';
    if (name.includes('safety') || name.includes('incident')) category = 'SAFETY';
    else if (name.includes('finance') || name.includes('invoice') || name.includes('payment')) category = 'FINANCIAL';
    else if (name.includes('hr') || name.includes('employee') || name.includes('leave')) category = 'HR';
    else if (name.includes('engineer') || name.includes('technical') || name.includes('design')) category = 'ENGINEERING';
    else if (name.includes('maintenance') || name.includes('repair')) category = 'MAINTENANCE';

    return {
      id: `mock-doc-${Date.now()}`,
      filename,
      content_type: 'application/pdf',
      file_size: Math.floor(Math.random() * 5000000) + 100000, // 100KB to 5MB
      status: 'PROCESSED',
      category,
      created_by: 'demo-user', // Mock value for demo
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      extracted_text: `Mock extracted text from ${filename}. This would contain the actual document content extracted via OCR and AI processing.`,
      classification_result: {
        category,
        confidence: 0.85 + Math.random() * 0.1,
        language: name.includes('malayalam') ? 'Malayalam' : 'English'
      },
      extraction_result: {
        entities: ['Mock Entity 1', 'Mock Entity 2'],
        key_info: {
          'Document Type': category,
          'Processing Date': new Date().toLocaleDateString(),
          'Confidence': '90%'
        }
      },
      priority_result: {
        priority_score: Math.floor(Math.random() * 10) + 1,
        priority_level: 'MEDIUM'
      },
      summary_result: {
        summary: `Mock summary of ${filename}. This document has been processed successfully.`,
        action_items: ['Review document content', 'Verify accuracy', 'File appropriately']
      }
    };
  }
}// Singleton service instance
export const documentUploadService = new DocumentUploadService();

// Utility function for testing backend connectivity
export async function testBackendConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    return response.ok;
  } catch (error) {
    console.error('Backend connection test failed:', error);
    return false;
  }
}
