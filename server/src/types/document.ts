// Document types for DataTrack KMRL system
export interface Document {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  category: DocumentCategory;
  subcategory?: string;
  department: string;
  priority: number;
  status: DocumentStatus;
  language: 'en' | 'ml' | 'mixed';
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  assignedTo?: string;
  tags: string[];
  metadata: DocumentMetadata;
  processingStatus: ProcessingStatus;
  content?: DocumentContent;
  routing?: DocumentRouting;
}

export interface DocumentMetadata {
  ocrConfidence?: number;
  extractedText?: string;
  deadline?: string;
  amount?: number;
  isEmergency?: boolean;
  extractedEntities?: ExtractedEntities;
  qualityAssessment?: QualityAssessment;
  complianceFlags?: ComplianceFlags;
}

export interface DocumentContent {
  rawText: string;
  extractedText: string;
  ocrResult: OCRResult;
  entities: ExtractedEntities;
  classification: ClassificationResult;
  priorityScore: PriorityScore;
}

export interface OCRResult {
  fullText: string;
  confidence: number;
  language: 'en' | 'ml' | 'mixed';
  blocks: TextBlock[];
  quality: 'high' | 'medium' | 'low';
  issues: string[];
  processingTime?: number;
}

export interface TextBlock {
  text: string;
  confidence: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface ClassificationResult {
  category: DocumentCategory;
  subcategory: string;
  confidence: number;
  reasoning: string;
  department: string;
  suggestedActions: string[];
  processingTime?: number;
}

export interface ExtractedEntities {
  entities: ExtractedEntity[];
  dates: ExtractedEntity[];
  amounts: ExtractedEntity[];
  locations: ExtractedEntity[];
  persons: ExtractedEntity[];
  references: ExtractedEntity[];
  keyValuePairs: Record<string, string>;
  processingTime?: number;
}

export interface ExtractedEntity {
  type: string;
  value: string;
  confidence: number;
  context?: string;
  startOffset?: number;
  endOffset?: number;
}

export interface PriorityScore {
  score: number;
  reasoning: string[];
  factors: PriorityFactor[];
  calculatedAt: Date;
}

export interface PriorityFactor {
  name: string;
  impact: number;
  description: string;
}

export interface DocumentRouting {
  primaryAssignee: string;
  secondaryAssignees: string[];
  department: string;
  routingRules: string[];
  escalationPath: string[];
  notificationsSent: NotificationRecord[];
  status: 'pending' | 'routed' | 'acknowledged' | 'completed';
}

export interface NotificationRecord {
  recipient: string;
  type: 'email' | 'sms' | 'push';
  sentAt: Date;
  acknowledged?: Date;
  status: 'sent' | 'delivered' | 'read' | 'failed';
}

export interface QualityAssessment {
  overallScore: number;
  ocrQuality: 'high' | 'medium' | 'low';
  textClarity: number;
  completeness: number;
  issues: string[];
  recommendations: string[];
}

export interface ComplianceFlags {
  isRegulatory: boolean;
  requiresApproval: boolean;
  complianceDeadline?: Date;
  regulatoryBodies: string[];
  mandatoryActions: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface ProcessingStatus {
  stage: ProcessingStage;
  progress: number;
  startedAt: Date;
  completedAt?: Date;
  errors: ProcessingError[];
  retryCount: number;
  estimatedCompletion?: Date;
}

export interface ProcessingError {
  stage: ProcessingStage;
  message: string;
  timestamp: Date;
  severity: 'warning' | 'error' | 'critical';
  retryable: boolean;
}

// Enums and constants
export type DocumentCategory =
  | 'ENGINEERING'
  | 'MAINTENANCE'
  | 'SAFETY'
  | 'FINANCIAL'
  | 'REGULATORY'
  | 'HR'
  | 'LEGAL'
  | 'OPERATIONAL';

export type DocumentStatus =
  | 'uploaded'
  | 'processing'
  | 'classified'
  | 'routed'
  | 'in_review'
  | 'approved'
  | 'rejected'
  | 'archived';

export type ProcessingStage =
  | 'upload'
  | 'ocr'
  | 'classification'
  | 'entity_extraction'
  | 'priority_calculation'
  | 'routing'
  | 'notification'
  | 'completed'
  | 'failed';

export const DOCUMENT_CATEGORIES: Record<DocumentCategory, string> = {
  ENGINEERING: 'Engineering',
  MAINTENANCE: 'Maintenance',
  SAFETY: 'Safety',
  FINANCIAL: 'Financial',
  REGULATORY: 'Regulatory',
  HR: 'Human Resources',
  LEGAL: 'Legal',
  OPERATIONAL: 'Operational'
};

export const DOCUMENT_SUBCATEGORIES: Record<DocumentCategory, string[]> = {
  ENGINEERING: [
    'Technical Drawings',
    'Specifications',
    'Design Documents',
    'Construction Plans',
    'System Designs',
    'Infrastructure Plans'
  ],
  MAINTENANCE: [
    'Job Cards',
    'Repair Logs',
    'Equipment Servicing',
    'Preventive Maintenance',
    'Breakdown Reports',
    'Service Records'
  ],
  SAFETY: [
    'Incident Reports',
    'Safety Protocols',
    'Emergency Procedures',
    'Compliance Audits',
    'Risk Assessments',
    'Training Records'
  ],
  FINANCIAL: [
    'Invoices',
    'Purchase Orders',
    'Budgets',
    'Payment Records',
    'Financial Statements',
    'Expense Reports'
  ],
  REGULATORY: [
    'Government Directives',
    'Compliance Documents',
    'Audit Reports',
    'Permits',
    'Certificates',
    'Legal Requirements'
  ],
  HR: [
    'Employee Policies',
    'Announcements',
    'Training Records',
    'Personnel Documents',
    'Performance Reviews',
    'Leave Records'
  ],
  LEGAL: [
    'Contracts',
    'Agreements',
    'Legal Opinions',
    'Litigation Documents',
    'Terms & Conditions',
    'Legal Notices'
  ],
  OPERATIONAL: [
    'Service Schedules',
    'Passenger Reports',
    'Operational Procedures',
    'Performance Reports',
    'Daily Logs',
    'System Status'
  ]
};

export const KMRL_DEPARTMENTS = [
  'Engineering',
  'Maintenance',
  'Safety & Compliance',
  'Finance',
  'Operations',
  'Human Resources',
  'Legal',
  'IT',
  'Security',
  'Customer Service'
] as const;

export const KMRL_STATIONS = [
  'Aluva',
  'Pulinchodu',
  'Companypady',
  'Ambattukavu',
  'Muttom',
  'Kalamassery',
  'Cochin University',
  'Pathadipalam',
  'Edapally',
  'Changampuzha Park',
  'Palarivattom',
  'JLN Stadium',
  'Kaloor',
  'Town Hall',
  'MG Road',
  'Maharajas',
  'Ernakulam South',
  'Kadavanthra',
  'Elamkulam',
  'Vyttila',
  'Thaikoodam',
  'Petta'
] as const;

export type KMRLStation = typeof KMRL_STATIONS[number];
export type KMRLDepartment = typeof KMRL_DEPARTMENTS[number];

// API Request/Response types
export interface UploadDocumentRequest {
  file: File;
  title?: string;
  category?: DocumentCategory;
  department?: string;
  tags?: string[];
  metadata?: Partial<DocumentMetadata>;
}

export interface ProcessDocumentRequest {
  documentId: string;
  skipStages?: ProcessingStage[];
  priority?: number;
  forceReprocess?: boolean;
}

export interface DocumentSearchRequest {
  query?: string;
  category?: DocumentCategory;
  department?: string;
  status?: DocumentStatus;
  dateFrom?: Date;
  dateTo?: Date;
  priority?: number;
  language?: 'en' | 'ml' | 'mixed';
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'priority' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface DocumentSearchResponse {
  documents: Document[];
  total: number;
  hasMore: boolean;
  filters: SearchFilters;
}

export interface SearchFilters {
  categories: { category: DocumentCategory; count: number }[];
  departments: { department: string; count: number }[];
  languages: { language: 'en' | 'ml' | 'mixed'; count: number }[];
  priorities: { priority: number; count: number }[];
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
  requestId?: string;
}

// Utility types
export type DocumentWithContent = Document & { content: DocumentContent };
export type DocumentPreview = Pick<Document, 'id' | 'title' | 'category' | 'priority' | 'status' | 'createdAt'>;
export type DocumentSummary = DocumentPreview & Pick<Document, 'department' | 'language' | 'fileSize'>;

// Form validation types
export interface DocumentUploadFormData {
  title: string;
  category: DocumentCategory;
  department: string;
  tags: string;
  description?: string;
}

export interface DocumentFilterFormData {
  category?: DocumentCategory;
  department?: string;
  status?: DocumentStatus;
  priority?: string;
  dateRange?: [Date, Date];
  search?: string;
}
