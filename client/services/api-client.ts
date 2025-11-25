/**
 * API Client Service for DataTrack
 * Type-safe HTTP client for all backend endpoints
 *
 * Features:
 * - Type-safe request/response
 * - Automatic token management
 * - Error handling with custom error class
 * - Request/response interceptors
 * - Retry logic for failed requests
 * - File upload support with progress tracking
 *
 * Generated: November 24, 2025
 * For: Smart India Hackathon 2025 - Team DataTrack
 */

import type {
  AnalyticsQueryParams,
  APIResponse,
  BatchUploadRequest,
  BatchUploadResponse,
  ComplianceAnalytics,
  CreateCommentRequest,
  CreateComplianceRequest,
  DepartmentAnalytics,
  // Documents
  Document,
  // Sharing
  DocumentAccess,
  // Comments
  DocumentComment,
  // Compliance
  DocumentCompliance,
  DocumentDownloadResponse,
  DocumentSearchRequest,
  DocumentSearchResponse,
  DocumentWithContent,
  // Analytics
  ExecutiveDashboard,
  ExportAnalyticsRequest,
  GetNotificationsRequest,
  GetNotificationsResponse,
  // Health
  HealthCheckResponse,
  ListCommentsResponse,
  ListDocumentAccessResponse,
  ListUsersRequest,
  ListUsersResponse,
  // Authentication
  LoginRequest,
  LoginResponse,
  MarkAllReadResponse,
  MeResponse,
  // Notifications
  Notification,
  PerformanceAnalytics,
  ProcessDocumentRequest,
  ProcessDocumentResponse,
  // Processing
  ProcessingStatusResponse,
  QuickSummary,
  RegisterRequest,
  RegisterResponse,
  SendTestNotificationRequest,
  ShareDocumentRequest,
  UnreadCountResponse,
  UpdateCommentRequest,
  UpdateComplianceRequest,
  UpdateUserRequest,
  UploadDocumentRequest,
  UploadDocumentResponse,
  // Users
  User,
  UserActivityRequest,
  UserActivityResponse
} from '@/types/api';

// Import ErrorCode as a value (not type) since we use it in runtime comparisons
import { ErrorCode } from '@/types/api';

// ============================================================================
// API CLIENT CONFIGURATION
// ============================================================================

export interface APIClientConfig {
  baseURL: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  onUnauthorized?: () => void;
  onError?: (error: ApiError) => void;
}

const DEFAULT_CONFIG: Required<Omit<APIClientConfig, 'onUnauthorized' | 'onError'>> = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',
  timeout: 30000, // 30 seconds
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
};

// ============================================================================
// CUSTOM ERROR CLASS
// ============================================================================

export class ApiError extends Error {
  constructor(
    message: string,
    public code: ErrorCode | string,
    public status: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  get isAuthError(): boolean {
    return [401, 403].includes(this.status) ||
      ['AUTH_REQUIRED', 'INVALID_TOKEN', 'TOKEN_EXPIRED'].includes(this.code);
  }

  get isValidationError(): boolean {
    return this.status === 400 || this.code === 'VALIDATION_ERROR';
  }

  get isNotFoundError(): boolean {
    return this.status === 404 || this.code === 'NOT_FOUND';
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

// ============================================================================
// API CLIENT CLASS
// ============================================================================

export class APIClient {
  private config: Required<Omit<APIClientConfig, 'onUnauthorized' | 'onError'>>;
  private token: string | null = null;
  private onUnauthorized?: () => void;
  private onError?: (error: ApiError) => void;

  constructor(config?: Partial<APIClientConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.onUnauthorized = config?.onUnauthorized;
    this.onError = config?.onError;

    // Load token from localStorage on initialization
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  // ==========================================================================
  // TOKEN MANAGEMENT
  // ==========================================================================

  setToken(token: string | null): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('auth_token', token);
      } else {
        localStorage.removeItem('auth_token');
      }
    }
  }

  getToken(): string | null {
    return this.token;
  }

  clearToken(): void {
    this.setToken(null);
  }

  // ==========================================================================
  // BASE REQUEST METHOD
  // ==========================================================================

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryCount = 0
  ): Promise<T> {
    const url = `${this.config.baseURL}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Parse response
      const data: APIResponse<T> = await response.json();

      // Handle HTTP errors
      if (!response.ok) {
        const apiError = new ApiError(
          data.error?.message || 'Request failed',
          data.error?.code || 'UNKNOWN_ERROR',
          response.status,
          data.error?.details
        );

        // Handle unauthorized
        if (apiError.isAuthError) {
          this.clearToken();
          this.onUnauthorized?.();
        }

        // Call error callback
        this.onError?.(apiError);

        throw apiError;
      }

      // Handle API-level errors (success: false)
      if (!data.success && data.error) {
        const apiError = new ApiError(
          data.error.message,
          data.error.code,
          response.status,
          data.error.details
        );
        this.onError?.(apiError);
        throw apiError;
      }

      return data.data as T;

    } catch (error) {
      clearTimeout(timeoutId);

      // Handle abort (timeout)
      if (error instanceof Error && error.name === 'AbortError') {
        const timeoutError = new ApiError(
          'Request timeout',
          'TIMEOUT',
          408
        );
        this.onError?.(timeoutError);
        throw timeoutError;
      }

      // Handle network errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
        const networkError = new ApiError(
          'Network error - please check your connection',
          'NETWORK_ERROR',
          0
        );
        this.onError?.(networkError);
        throw networkError;
      }

      // Retry logic
      if (
        retryCount < this.config.retryAttempts &&
        !(error instanceof ApiError && error.isAuthError)
      ) {
        await this.sleep(this.config.retryDelay * (retryCount + 1));
        return this.request<T>(endpoint, options, retryCount + 1);
      }

      // Re-throw if already ApiError
      if (error instanceof ApiError) {
        throw error;
      }

      // Wrap unknown errors
      const unknownError = new ApiError(
        error instanceof Error ? error.message : 'Unknown error occurred',
        'UNKNOWN_ERROR',
        500
      );
      this.onError?.(unknownError);
      throw unknownError;
    }
  }

  // ==========================================================================
  // HTTP METHODS
  // ==========================================================================

  async get<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : '';
    return this.request<T>(`${endpoint}${queryString}`, {
      method: 'GET',
    });
  }

  async post<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async put<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  async patch<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  }

  // ==========================================================================
  // FILE UPLOAD METHOD
  // ==========================================================================

  async uploadFile<T>(
    endpoint: string,
    file: File,
    additionalData?: Record<string, any>,
    onProgress?: (progress: number) => void
  ): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);

    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        // Skip undefined/null values to prevent "undefined" string in FormData
        if (value !== undefined && value !== null) {
          formData.append(key, typeof value === 'string' ? value : JSON.stringify(value));
        }
      });
    }

    const url = `${this.config.baseURL}${endpoint}`;

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Progress tracking
      if (onProgress) {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            onProgress(progress);
          }
        });
      }

      // Response handling
      xhr.addEventListener('load', async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data: APIResponse<T> = JSON.parse(xhr.responseText);
            if (data.success) {
              resolve(data.data as T);
            } else {
              const error = new ApiError(
                data.error?.message || 'Upload failed',
                data.error?.code || ErrorCode.UPLOAD_ERROR,
                xhr.status,
                data.error?.details
              );
              this.onError?.(error);
              reject(error);
            }
          } catch (e) {
            const error = new ApiError(
              'Failed to parse response',
              'PARSE_ERROR',
              xhr.status
            );
            this.onError?.(error);
            reject(error);
          }
        } else {
          const error = new ApiError(
            `Upload failed with status ${xhr.status}`,
            ErrorCode.UPLOAD_ERROR,
            xhr.status
          );
          this.onError?.(error);
          reject(error);
        }
      });

      // Error handling
      xhr.addEventListener('error', () => {
        const error = new ApiError(
          'Network error during upload',
          'NETWORK_ERROR',
          0
        );
        this.onError?.(error);
        reject(error);
      });

      xhr.addEventListener('abort', () => {
        const error = new ApiError(
          'Upload cancelled',
          'UPLOAD_CANCELLED',
          0
        );
        reject(error);
      });

      // Send request
      xhr.open('POST', url);
      if (this.token) {
        xhr.setRequestHeader('Authorization', `Bearer ${this.token}`);
      }
      xhr.send(formData);
    });
  }

  // ==========================================================================
  // AUTHENTICATION ENDPOINTS
  // ==========================================================================

  auth = {
    login: async (credentials: LoginRequest): Promise<LoginResponse> => {
      const response = await this.post<LoginResponse>('/api/auth/login', credentials);
      // Extract token from response.data if present (new API structure)
      const token = response.token || (response as any).data?.token;
      if (token) {
        this.setToken(token);
      }
      return response;
    },

    register: async (data: RegisterRequest): Promise<RegisterResponse> => {
      return this.post<RegisterResponse>('/api/auth/register', data);
    },

    logout: async (): Promise<void> => {
      await this.post('/api/auth/logout');
      this.clearToken();
    },

    me: async (): Promise<MeResponse> => {
      return this.get<MeResponse>('/api/auth/me');
    },

    refreshToken: async (): Promise<{ token: string }> => {
      const response = await this.post<{ token: string }>('/api/auth/refresh');
      if (response.token) {
        this.setToken(response.token);
      }
      return response;
    },
  };

  // ==========================================================================
  // DOCUMENT ENDPOINTS
  // ==========================================================================

  documents = {
    // Upload single document
    upload: async (
      file: File,
      metadata?: Omit<UploadDocumentRequest, 'file'>,
      onProgress?: (progress: number) => void
    ): Promise<UploadDocumentResponse> => {
      return this.uploadFile<UploadDocumentResponse>(
        '/api/documents/upload',
        file,
        metadata,
        onProgress
      );
    },

    // Batch upload
    batchUpload: async (
      files: File[],
      metadata?: Omit<BatchUploadRequest, 'files'>,
      onProgress?: (progress: number) => void
    ): Promise<BatchUploadResponse> => {
      // Upload files sequentially with progress tracking
      const documents: Document[] = [];
      const errors: Array<{ filename: string; error: string }> = [];

      for (let i = 0; i < files.length; i++) {
        try {
          const result = await this.documents.upload(
            files[i],
            {
              category: metadata?.default_category,
              department: metadata?.default_department,
            },
            (fileProgress) => {
              const totalProgress = ((i + fileProgress / 100) / files.length) * 100;
              onProgress?.(totalProgress);
            }
          );
          documents.push(result.document);
        } catch (error) {
          errors.push({
            filename: files[i].name,
            error: error instanceof ApiError ? error.message : 'Upload failed',
          });
        }
      }

      return {
        documents,
        successful: documents.length,
        failed: errors.length,
        errors: errors.length > 0 ? errors : undefined,
      };
    },

    // List documents
    list: async (params?: DocumentSearchRequest): Promise<DocumentSearchResponse> => {
      return this.get<DocumentSearchResponse>('/api/documents', params);
    },

    // Get document by ID
    get: async (id: string): Promise<DocumentWithContent> => {
      return this.get<DocumentWithContent>(`/api/documents/${id}`);
    },

    // Update document
    update: async (id: string, data: Partial<Document>): Promise<Document> => {
      return this.put<Document>(`/api/documents/${id}`, data);
    },

    // Delete document
    delete: async (id: string): Promise<void> => {
      return this.delete(`/api/documents/${id}`);
    },

    // Download document
    download: async (id: string): Promise<DocumentDownloadResponse> => {
      return this.get<DocumentDownloadResponse>(`/api/documents/${id}/download`);
    },

    // Process document
    process: async (id: string, options?: Omit<ProcessDocumentRequest, 'documentId'>): Promise<ProcessDocumentResponse> => {
      return this.post<ProcessDocumentResponse>(`/api/documents/${id}/process`, options);
    },

    // Get processing status
    status: async (id: string): Promise<ProcessingStatusResponse> => {
      return this.get<ProcessingStatusResponse>(`/api/documents/${id}/status`);
    },
  };

  // ==========================================================================
  // SEARCH ENDPOINTS
  // ==========================================================================

  search = {
    // Text search
    search: async (params: DocumentSearchRequest): Promise<DocumentSearchResponse> => {
      return this.get<DocumentSearchResponse>('/api/search', params);
    },

    // Semantic search (vector search)
    semantic: async (query: string, limit?: number): Promise<DocumentSearchResponse> => {
      return this.post<DocumentSearchResponse>('/api/search/semantic', { query, limit });
    },
  };

  // ==========================================================================
  // NOTIFICATION ENDPOINTS
  // ==========================================================================

  notifications = {
    // Get notifications
    list: async (params?: GetNotificationsRequest): Promise<GetNotificationsResponse> => {
      return this.get<GetNotificationsResponse>('/api/notifications', params);
    },

    // Get unread count
    unreadCount: async (): Promise<UnreadCountResponse> => {
      return this.get<UnreadCountResponse>('/api/notifications/unread-count');
    },

    // Mark as read
    markAsRead: async (id: string): Promise<void> => {
      return this.post(`/api/notifications/${id}/read`);
    },

    // Mark all as read
    markAllAsRead: async (): Promise<MarkAllReadResponse> => {
      return this.post<MarkAllReadResponse>('/api/notifications/mark-all-read');
    },

    // Delete notification
    delete: async (id: string): Promise<void> => {
      return this.delete(`/api/notifications/${id}`);
    },

    // Send test notification (dev only)
    sendTest: async (data?: SendTestNotificationRequest): Promise<Notification> => {
      return this.post<Notification>('/api/notifications/test', data);
    },
  };

  // ==========================================================================
  // ANALYTICS ENDPOINTS
  // ==========================================================================

  analytics = {
    // Executive dashboard
    dashboard: async (params?: AnalyticsQueryParams): Promise<ExecutiveDashboard> => {
      return this.get<ExecutiveDashboard>('/api/analytics/dashboard', params);
    },

    // Performance analytics
    performance: async (params?: AnalyticsQueryParams): Promise<PerformanceAnalytics> => {
      return this.get<PerformanceAnalytics>('/api/analytics/performance', params);
    },

    // Compliance analytics
    compliance: async (params?: AnalyticsQueryParams): Promise<ComplianceAnalytics> => {
      return this.get<ComplianceAnalytics>('/api/analytics/compliance', params);
    },

    // Department analytics
    departments: async (params?: AnalyticsQueryParams): Promise<DepartmentAnalytics> => {
      return this.get<DepartmentAnalytics>('/api/analytics/departments', params);
    },

    // Quick summary
    summary: async (): Promise<QuickSummary> => {
      return this.get<QuickSummary>('/api/analytics/summary');
    },

    // Export data
    export: async (params: ExportAnalyticsRequest): Promise<Blob> => {
      const response = await fetch(
        `${this.config.baseURL}/api/analytics/export?${new URLSearchParams(params as any).toString()}`,
        {
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
        }
      );

      if (!response.ok) {
        throw new ApiError(
          'Export failed',
          ErrorCode.INTERNAL_ERROR,
          response.status
        );
      }

      return response.blob();
    },

    // Clear cache (admin only)
    clearCache: async (pattern?: string): Promise<void> => {
      return this.delete(`/api/analytics/cache${pattern ? `?pattern=${pattern}` : ''}`);
    },
  };

  // ==========================================================================
  // USER MANAGEMENT ENDPOINTS
  // ==========================================================================

  users = {
    // List users
    list: async (params?: ListUsersRequest): Promise<ListUsersResponse> => {
      return this.get<ListUsersResponse>('/api/users', params);
    },

    // Get user by ID
    get: async (id: string): Promise<User> => {
      return this.get<User>(`/api/users/${id}`);
    },

    // Update user
    update: async (id: string, data: UpdateUserRequest): Promise<User> => {
      return this.put<User>(`/api/users/${id}`, data);
    },

    // Deactivate user
    deactivate: async (id: string): Promise<void> => {
      return this.delete(`/api/users/${id}`);
    },

    // Get user activity
    activity: async (id: string, params?: Omit<UserActivityRequest, 'userId'>): Promise<UserActivityResponse> => {
      return this.get<UserActivityResponse>(`/api/users/${id}/activity`, params);
    },
  };

  // ==========================================================================
  // COMPLIANCE ENDPOINTS
  // ==========================================================================

  compliance = {
    // Create compliance requirement
    create: async (documentId: string, data: CreateComplianceRequest): Promise<DocumentCompliance> => {
      return this.post<DocumentCompliance>(`/api/documents/${documentId}/compliance`, data);
    },

    // Get compliance requirements
    list: async (documentId: string): Promise<DocumentCompliance[]> => {
      return this.get<DocumentCompliance[]>(`/api/documents/${documentId}/compliance`);
    },

    // Update compliance
    update: async (id: string, data: UpdateComplianceRequest): Promise<DocumentCompliance> => {
      return this.put<DocumentCompliance>(`/api/compliance/${id}`, data);
    },

    // Get overdue compliance items
    overdue: async (): Promise<DocumentCompliance[]> => {
      return this.get<DocumentCompliance[]>('/api/compliance/overdue');
    },
  };

  // ==========================================================================
  // DOCUMENT SHARING ENDPOINTS
  // ==========================================================================

  sharing = {
    // Share document
    share: async (documentId: string, data: ShareDocumentRequest): Promise<DocumentAccess> => {
      return this.post<DocumentAccess>(`/api/documents/${documentId}/share`, data);
    },

    // List access
    listAccess: async (documentId: string): Promise<ListDocumentAccessResponse> => {
      return this.get<ListDocumentAccessResponse>(`/api/documents/${documentId}/access`);
    },

    // Revoke access
    revokeAccess: async (documentId: string, userId: string): Promise<void> => {
      return this.delete(`/api/documents/${documentId}/access/${userId}`);
    },
  };

  // ==========================================================================
  // COMMENT ENDPOINTS
  // ==========================================================================

  comments = {
    // Create comment
    create: async (documentId: string, data: CreateCommentRequest): Promise<DocumentComment> => {
      return this.post<DocumentComment>(`/api/documents/${documentId}/comments`, data);
    },

    // List comments
    list: async (documentId: string): Promise<ListCommentsResponse> => {
      return this.get<ListCommentsResponse>(`/api/documents/${documentId}/comments`);
    },

    // Update comment
    update: async (id: string, data: UpdateCommentRequest): Promise<DocumentComment> => {
      return this.put<DocumentComment>(`/api/comments/${id}`, data);
    },

    // Delete comment
    delete: async (id: string): Promise<void> => {
      return this.delete(`/api/comments/${id}`);
    },
  };

  // ==========================================================================
  // SYSTEM ENDPOINTS
  // ==========================================================================

  system = {
    // Health check
    health: async (): Promise<HealthCheckResponse> => {
      return this.get<HealthCheckResponse>('/health');
    },

    // API info
    info: async (): Promise<any> => {
      return this.get('/api');
    },
  };

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const apiClient = new APIClient({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',
  timeout: 30000,
  retryAttempts: 3,
  retryDelay: 1000,
});

// ============================================================================
// EXPORT
// ============================================================================

export default apiClient;
