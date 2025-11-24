/**
 * API Type Definitions for DataTrack Frontend
 * Complete TypeScript interfaces for all backend endpoints
 *
 * Generated: November 24, 2025
 * For: Smart India Hackathon 2025 - Team DataTrack
 */

// ============================================================================
// BASE TYPES
// ============================================================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: APIError;
  message?: string;
  timestamp?: string;
  requestId?: string;
}

export interface APIError {
  code: string;
  message: string;
  details?: any;
  field?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// ============================================================================
// ENUMS
// ============================================================================

export enum DocumentCategory {
  ENGINEERING = 'ENGINEERING',
  MAINTENANCE = 'MAINTENANCE',
  SAFETY = 'SAFETY',
  FINANCIAL = 'FINANCIAL',
  REGULATORY = 'REGULATORY',
  HR = 'HR',
  LEGAL = 'LEGAL',
  OPERATIONAL = 'OPERATIONAL'
}

export enum DocumentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  DRAFT = 'DRAFT',
  FAILED = 'FAILED'
}

export enum Department {
  OPERATIONS = 'OPERATIONS',
  ENGINEERING = 'ENGINEERING',
  MAINTENANCE = 'MAINTENANCE',
  SAFETY = 'SAFETY',
  FINANCE = 'FINANCE',
  HR = 'HR',
  LEGAL = 'LEGAL',
  IT = 'IT',
  PROCUREMENT = 'PROCUREMENT',
  CUSTOMER_RELATIONS = 'CUSTOMER_RELATIONS'
}

export enum UserRole {
  ADMIN = 'ADMIN',
  MD = 'MD',
  DIRECTOR = 'DIRECTOR',
  MANAGER = 'MANAGER',
  SUPERVISOR = 'SUPERVISOR',
  ENGINEER = 'ENGINEER',
  OFFICER = 'OFFICER',
  STAFF = 'STAFF',
  CONTRACTOR = 'CONTRACTOR',
  VIEWER = 'VIEWER'
}

export enum NotificationType {
  INFO = 'INFO',
  SUCCESS = 'SUCCESS',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  URGENT = 'URGENT',
  DEADLINE_REMINDER = 'DEADLINE_REMINDER'
}

export enum NotificationPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum ComplianceStatus {
  PENDING = 'PENDING',
  COMPLIANT = 'COMPLIANT',
  NON_COMPLIANT = 'NON_COMPLIANT',
  OVERDUE = 'OVERDUE',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}

export type Language = 'en' | 'ml' | 'mixed';

// ============================================================================
// AUTHENTICATION TYPES
// ============================================================================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: Department;
  avatar_url?: string;
  phone?: string;
  employee_id?: string;
  is_active: boolean;
  email_verified: boolean;
  preferences?: Record<string, any>;
  created_at: string;
  updated_at: string;
  last_login_at?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  session?: any; // Supabase session object
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  department: Department;
  role?: UserRole;
}

export interface RegisterResponse {
  user: Omit<User, 'is_active' | 'email_verified' | 'created_at' | 'updated_at'>;
}

export interface MeResponse {
  user: User;
}

// ============================================================================
// DOCUMENT TYPES
// ============================================================================

export interface Document {
  id: string;
  title: string;
  original_filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  file_hash?: string;

  // Classification
  category: DocumentCategory;
  subcategory?: string;
  classification_confidence?: number;

  // Priority & routing
  priority_score: number;
  urgency_level: string;
  department: Department;

  // Processing status
  processing_status: DocumentStatus;
  processing_started_at?: string;
  processing_completed_at?: string;
  processing_metadata?: Record<string, any>;

  // Compliance
  compliance_required: boolean;
  compliance_status: ComplianceStatus;
  retention_period?: string;
  next_review_date?: string;

  // Access control
  visibility: 'public' | 'department' | 'restricted' | 'private';
  is_confidential: boolean;

  // Tags and metadata
  tags: string[];
  source_type: string;
  source_metadata?: Record<string, any>;

  // Audit fields
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface DocumentContent {
  id: string;
  document_id: string;

  // OCR results
  extracted_text?: string;
  ocr_confidence?: number;
  language_detected: Language;
  page_count: number;

  // AI processing results
  extracted_entities?: ExtractedEntities;
  key_value_pairs?: Record<string, any>;

  // Summaries
  summary_executive?: string;
  summary_technical?: string;
  ai_insights?: string;

  // Action items
  action_items?: ActionItem[];
  detected_deadlines?: DetectedDeadline[];

  // Quality metrics
  processing_quality_score?: number;
  quality_issues?: string[];

  created_at: string;
  updated_at: string;
}

export interface DocumentWithContent extends Document {
  content?: DocumentContent;
  created_by_name?: string;
  created_by_email?: string;
}

export interface ExtractedEntities {
  dates: ExtractedDate[];
  amounts: ExtractedAmount[];
  locations: ExtractedLocation[];
  persons: ExtractedPerson[];
  referenceNumbers: ExtractedReference[];
  departments: string[];
  urgencyKeywords: string[];
}

export interface ExtractedDate {
  text: string;
  date: string; // ISO date string
  format: string;
  confidence: number;
  type: 'deadline' | 'created' | 'modified' | 'scheduled' | 'other';
}

export interface ExtractedAmount {
  text: string;
  amount: number;
  currency: string;
  confidence: number;
  type: 'invoice' | 'budget' | 'salary' | 'fine' | 'other';
}

export interface ExtractedLocation {
  text: string;
  location: string;
  type: 'station' | 'depot' | 'office' | 'other';
  confidence: number;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface ExtractedPerson {
  text: string;
  name: string;
  role?: string;
  department?: string;
  confidence: number;
}

export interface ExtractedReference {
  text: string;
  number: string;
  type: 'po' | 'invoice' | 'job_card' | 'ticket' | 'other';
  confidence: number;
}

export interface ActionItem {
  description: string;
  assigned_to?: string;
  deadline?: string;
  priority: number;
  completed: boolean;
}

export interface DetectedDeadline {
  description: string;
  date: string;
  days_remaining: number;
  priority: number;
}

// ============================================================================
// DOCUMENT API REQUEST/RESPONSE TYPES
// ============================================================================

export interface UploadDocumentRequest {
  file: File;
  title?: string;
  category?: DocumentCategory;
  department?: Department;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface UploadDocumentResponse {
  document: Document;
  processing_started: boolean;
}

export interface BatchUploadRequest {
  files: File[];
  default_category?: DocumentCategory;
  default_department?: Department;
}

export interface BatchUploadResponse {
  documents: Document[];
  successful: number;
  failed: number;
  errors?: Array<{ filename: string; error: string }>;
}

export interface ProcessDocumentRequest {
  documentId: string;
  skipStages?: string[];
  priority?: number;
  forceReprocess?: boolean;
}

export interface ProcessDocumentResponse {
  document: Document;
  processing_job_id: string;
  estimated_completion: string;
}

export interface DocumentSearchRequest {
  query?: string;
  category?: DocumentCategory;
  department?: Department;
  status?: DocumentStatus;
  dateFrom?: string;
  dateTo?: string;
  priority?: number;
  language?: Language;
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'priority' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface DocumentSearchResponse {
  documents: DocumentWithContent[];
  total: number;
  hasMore: boolean;
  filters: SearchFilters;
}

export interface SearchFilters {
  categories: Array<{ category: DocumentCategory; count: number }>;
  departments: Array<{ department: Department; count: number }>;
  languages: Array<{ language: Language; count: number }>;
  priorities: Array<{ priority: number; count: number }>;
}

export interface DocumentDownloadResponse {
  url: string;
  expires_at: string;
}

// ============================================================================
// NOTIFICATION TYPES
// ============================================================================

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  document_id?: string;
  related_entity_type?: string;
  related_entity_id?: string;
  is_read: boolean;
  read_at?: string;
  action_url?: string;
  action_label?: string;
  delivery_channels: string[];
  delivery_status?: Record<string, any>;
  scheduled_for?: string;
  expires_at?: string;
  created_by?: string;
  created_at: string;
}

export interface GetNotificationsRequest {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  category?: string;
}

export interface GetNotificationsResponse {
  notifications: Notification[];
  total: number;
  unreadCount: number;
  hasMore: boolean;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface MarkAllReadResponse {
  markedCount: number;
}

export interface SendTestNotificationRequest {
  userId?: string;
  type?: NotificationType;
  title?: string;
  message?: string;
  priority?: NotificationPriority;
}

// ============================================================================
// ANALYTICS TYPES
// ============================================================================

export interface ExecutiveDashboard {
  metrics: {
    totalDocuments: {
      count: number;
      growth: number; // Percentage
      monthlyChange: number;
    };
    processingQueue: {
      count: number;
      status: 'active' | 'idle';
    };
    activeUsers: {
      count: number;
      online: number;
    };
    complianceRate: {
      percentage: number;
      status: 'excellent' | 'good' | 'warning' | 'critical';
    };
  };
  uploadTrends: Array<{
    month: string;
    value: number;
    year: number;
  }>;
  categoryDistribution: Array<{
    category: DocumentCategory;
    count: number;
    percentage: number;
  }>;
  complianceStatus: {
    compliant: number;
    pending: number;
    overdue: number;
  };
  recentActivity: Array<{
    id: string;
    userId: string;
    userName: string;
    action: 'uploaded' | 'reviewed' | 'approved' | 'shared' | 'deleted';
    documentId: string;
    documentTitle: string;
    timestamp: string;
  }>;
  upcomingDeadlines: Array<{
    id: string;
    title: string;
    dueDate: string;
    daysRemaining: number;
    priority: number;
    assignedTo?: string;
  }>;
}

export interface PerformanceAnalytics {
  processingMetrics: {
    avgProcessingTime: number;
    successRate: number;
    totalProcessed: number;
    failedCount: number;
  };
  processingTrends: Array<{
    date: string;
    documentsProcessed: number;
    avgTime: number;
    successRate: number;
  }>;
  categoryPerformance: Array<{
    category: DocumentCategory;
    avgTime: number;
    accuracy: number;
    count: number;
  }>;
  aiAccuracy: {
    classification: number;
    ocr: number;
    entityExtraction: number;
    overall: number;
  };
  charts: {
    dailyUploads: Array<{ date: string; count: number }>;
    categoryDistribution: Array<{ category: string; count: number }>;
    processingTimes: Array<{ stage: string; avgTime: number }>;
  };
}

export interface ComplianceAnalytics {
  overview: {
    compliantCount: number;
    pendingCount: number;
    overdueCount: number;
    complianceRate: number;
  };
  byDepartment: Array<{
    department: Department;
    compliant: number;
    pending: number;
    overdue: number;
    rate: number;
  }>;
  upcomingDeadlines: Array<{
    id: string;
    documentId: string;
    title: string;
    dueDate: string;
    department: Department;
    status: ComplianceStatus;
    daysRemaining: number;
  }>;
  trends: Array<{
    month: string;
    compliant: number;
    nonCompliant: number;
    rate: number;
  }>;
}

export interface DepartmentAnalytics {
  departments: Array<{
    name: Department;
    totalDocuments: number;
    pendingDocuments: number;
    completedDocuments: number;
    avgProcessingTime: number;
    complianceRate: number;
    topCategories: Array<{
      category: DocumentCategory;
      count: number;
    }>;
    activityTrend: Array<{
      date: string;
      count: number;
    }>;
  }>;
}

export interface QuickSummary {
  totalDocuments: number;
  pendingProcessing: number;
  criticalDocuments: number;
  unreadNotifications: number;
  upcomingDeadlines: number;
  complianceRate: number;
}

export interface AnalyticsQueryParams {
  startDate?: string;
  endDate?: string;
  department?: Department;
  category?: DocumentCategory;
  timeRange?: '7-days' | '30-days' | '3-months' | '1-year';
}

export interface ExportAnalyticsRequest extends AnalyticsQueryParams {
  type: 'executive' | 'performance' | 'compliance' | 'departments';
  format: 'json' | 'csv';
}

// ============================================================================
// USER MANAGEMENT TYPES
// ============================================================================

export interface ListUsersRequest {
  page?: number;
  limit?: number;
  role?: UserRole;
  department?: Department;
  search?: string;
  isActive?: boolean;
}

export interface ListUsersResponse {
  users: User[];
  total: number;
  hasMore: boolean;
}

export interface UpdateUserRequest {
  name?: string;
  role?: UserRole;
  department?: Department;
  phone?: string;
  avatar_url?: string;
  preferences?: Record<string, any>;
  is_active?: boolean;
}

export interface UserActivityLog {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  activity_type: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT' | 'SHARE' | 'DOWNLOAD' | 'COMMENT';
  resource_type: string;
  resource_id?: string;
  description: string;
  details?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  session_id?: string;
  created_at: string;
}

export interface UserActivityRequest {
  userId: string;
  limit?: number;
  offset?: number;
  activityType?: string;
  resourceType?: string;
  startDate?: string;
  endDate?: string;
}

export interface UserActivityResponse {
  activities: UserActivityLog[];
  total: number;
  hasMore: boolean;
}

// ============================================================================
// PROCESSING JOB TYPES
// ============================================================================

export interface ProcessingJob {
  id: string;
  job_type: 'ocr' | 'classification' | 'extraction' | 'summary';
  job_status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  document_id?: string;
  user_id?: string;
  input_data?: Record<string, any>;
  output_data?: Record<string, any>;
  error_message?: string;
  progress_percent: number;
  current_step?: string;
  total_steps?: number;
  scheduled_for: string;
  started_at?: string;
  completed_at?: string;
  processing_time_seconds?: number;
  memory_used_mb?: number;
  retry_count: number;
  max_retries: number;
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface ProcessingStatusResponse {
  job: ProcessingJob;
  document?: Document;
  estimated_completion?: string;
}

// ============================================================================
// WEBSOCKET TYPES
// ============================================================================

export interface WebSocketMessage {
  type: 'notification' | 'processing_update' | 'document_update' | 'user_activity';
  payload: any;
  timestamp: string;
}

export interface ProcessingUpdatePayload {
  documentId: string;
  jobId: string;
  status: ProcessingJob['job_status'];
  progress: number;
  currentStep: string;
  message?: string;
}

export interface DocumentUpdatePayload {
  documentId: string;
  action: 'created' | 'updated' | 'deleted' | 'shared';
  document: Partial<Document>;
}

// ============================================================================
// COMPLIANCE TYPES
// ============================================================================

export interface DocumentCompliance {
  id: string;
  document_id: string;
  compliance_type: string;
  regulatory_body?: string;
  regulation_reference?: string;
  deadline_date?: string;
  compliance_status: ComplianceStatus;
  completion_date?: string;
  assigned_to?: string;
  reviewer_id?: string;
  notes?: string;
  compliance_evidence?: Record<string, any>;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateComplianceRequest {
  compliance_type: string;
  regulatory_body?: string;
  regulation_reference?: string;
  deadline_date?: string;
  assigned_to?: string;
  notes?: string;
}

export interface UpdateComplianceRequest {
  compliance_status?: ComplianceStatus;
  completion_date?: string;
  reviewer_id?: string;
  notes?: string;
  compliance_evidence?: Record<string, any>;
}

// ============================================================================
// DOCUMENT SHARING TYPES
// ============================================================================

export interface DocumentAccess {
  id: string;
  document_id: string;
  user_id: string;
  access_type: 'read' | 'write' | 'admin';
  granted_by: string;
  expires_at?: string;
  is_active: boolean;
  created_at: string;
  revoked_at?: string;
  revoked_by?: string;
}

export interface ShareDocumentRequest {
  user_id: string;
  access_type: 'read' | 'write' | 'admin';
  expires_at?: string;
}

export interface ListDocumentAccessResponse {
  access: Array<DocumentAccess & {
    user_name: string;
    user_email: string;
    granted_by_name: string;
  }>;
}

// ============================================================================
// COMMENT TYPES
// ============================================================================

export interface DocumentComment {
  id: string;
  document_id: string;
  comment_text: string;
  comment_type: 'general' | 'review' | 'approval' | 'question';
  parent_comment_id?: string;
  thread_position: number;
  is_resolved: boolean;
  resolved_by?: string;
  resolved_at?: string;
  mentioned_users: string[];
  created_by: string;
  created_by_name?: string;
  created_by_avatar?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface CreateCommentRequest {
  comment_text: string;
  comment_type?: DocumentComment['comment_type'];
  parent_comment_id?: string;
  mentioned_users?: string[];
}

export interface UpdateCommentRequest {
  comment_text?: string;
  is_resolved?: boolean;
}

export interface ListCommentsResponse {
  comments: DocumentComment[];
  total: number;
}

// ============================================================================
// HEALTH CHECK TYPES
// ============================================================================

export interface HealthCheckResponse {
  status: 'OK' | 'DEGRADED' | 'ERROR';
  service: string;
  timestamp: string;
  uptime: number;
  environment?: string;
  version?: string;
  checks?: {
    database: boolean;
    redis: boolean;
    ai_services: boolean;
    storage: boolean;
  };
}

// ============================================================================
// ERROR CODES
// ============================================================================

export enum ErrorCode {
  // Authentication errors
  AUTH_REQUIRED = 'AUTH_REQUIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  USER_NOT_FOUND = 'USER_NOT_FOUND',

  // Validation errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_FILE_TYPE = 'INVALID_FILE_TYPE',
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',

  // Resource errors
  NOT_FOUND = 'NOT_FOUND',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  FORBIDDEN = 'FORBIDDEN',

  // Processing errors
  PROCESSING_ERROR = 'PROCESSING_ERROR',
  OCR_ERROR = 'OCR_ERROR',
  CLASSIFICATION_ERROR = 'CLASSIFICATION_ERROR',
  EXTRACTION_ERROR = 'EXTRACTION_ERROR',

  // System errors
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  STORAGE_ERROR = 'STORAGE_ERROR',
  UPLOAD_ERROR = 'UPLOAD_ERROR',

  // Rate limiting
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export type DocumentPreview = Pick<Document, 'id' | 'title' | 'category' | 'priority_score' | 'processing_status' | 'created_at'>;

export type DocumentSummary = DocumentPreview & Pick<Document, 'department' | 'file_size' | 'mime_type'>;

export type UserProfile = Pick<User, 'id' | 'name' | 'email' | 'role' | 'department' | 'avatar_url'>;

// ============================================================================
// KMRL-SPECIFIC CONSTANTS
// ============================================================================

export const KMRL_STATIONS = [
  'Aluva', 'Pulinchodu', 'Companypady', 'Ambattukavu',
  'Muttom', 'Kalamassery', 'Cochin University', 'Pathadipalam',
  'Edapally', 'Changampuzha Park', 'Palarivattom', 'JLN Stadium',
  'Kaloor', 'Town Hall', 'Maharajas', 'Ernakulam South',
  'Kadavanthra', 'Elamkulam', 'Vyttila', 'Thaikoodam', 'Petta'
] as const;

export const KMRL_DEPARTMENTS = [
  'Operations', 'Engineering', 'Maintenance', 'Safety',
  'Finance', 'HR', 'Legal', 'IT', 'Procurement', 'Customer Relations'
] as const;

export type KMRLStation = typeof KMRL_STATIONS[number];
export type KMRLDepartment = typeof KMRL_DEPARTMENTS[number];
