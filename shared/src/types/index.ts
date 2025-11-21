export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MANAGER' | 'OFFICER' | 'USER';
  department?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  title: string;
  originalFilename: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  category?: string;
  subcategory?: string;
  priority: number;
  extractedText?: string;
  processingStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  readStatus: boolean;
  userId: string;
  documentId?: string;
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface UploadResponse {
  documentId: string;
  filename: string;
  size: number;
  processingStatus: string;
}

export interface SearchQuery {
  q?: string;
  category?: string;
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}