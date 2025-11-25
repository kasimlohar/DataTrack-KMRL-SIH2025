/**
 * AI Processing Service Types
 * Comprehensive types for OCR, Classification, Entity Extraction, and Priority Calculation
 */

export interface OCRResult {
  success: boolean;
  fullText: string;
  confidence: number;
  language: 'en' | 'ml' | 'mixed';
  blocks: TextBlock[];
  pages?: OCRPageResult[]; // Page-level results for multi-page documents
  detectedLanguages?: LanguageDetectionDetail[]; // Multiple languages with confidence
  metadata: {
    processingTime: number;
    apiProvider: string;
    textLength: number;
    totalPages?: number; // Total number of pages processed
    preprocessingApplied?: boolean; // Whether preprocessing was applied
    preprocessingDetails?: string[]; // List of preprocessing operations
  };
  error?: string;
}

export interface OCRPageResult {
  pageNumber: number;
  text: string;
  confidence: number;
  language: 'en' | 'ml' | 'mixed';
  blocks: TextBlock[];
  metadata?: {
    processingTime: number;
    textLength: number;
  };
}

export interface LanguageDetectionDetail {
  language: string;
  confidence: number;
  script?: string; // e.g., 'Latin', 'Malayalam'
}

export interface TextBlock {
  text: string;
  confidence: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface ClassificationResult {
  success: boolean;
  category: KMRLDocumentCategory;
  subcategory: string;
  confidence: number;
  reasoning: string;
  alternativeCategories?: Array<{
    category: KMRLDocumentCategory;
    confidence: number;
  }>;
  metadata: {
    processingTime: number;
    textLength: number;
    language: 'en' | 'ml' | 'mixed';
  };
  error?: string;
}

export enum KMRLDocumentCategory {
  ENGINEERING = 'ENGINEERING',
  MAINTENANCE = 'MAINTENANCE',
  SAFETY = 'SAFETY',
  FINANCIAL = 'FINANCIAL',
  REGULATORY = 'REGULATORY',
  HR = 'HR',
  LEGAL = 'LEGAL',
  OPERATIONAL = 'OPERATIONAL'
}

export interface EntityExtractionResult {
  success: boolean;
  entities: ExtractedEntities;
  metadata: {
    processingTime: number;
    textLength: number;
    language: 'en' | 'ml' | 'mixed';
  };
  error?: string;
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
  text: string; // Original text
  date: Date; // Parsed date
  format: string; // Format detected
  confidence: number;
  type: 'deadline' | 'created' | 'modified' | 'scheduled' | 'other';
}

export interface ExtractedAmount {
  text: string; // Original text like "₹10,50,000"
  amount: number; // Numeric value
  currency: string; // INR, USD, etc.
  confidence: number;
  type: 'invoice' | 'budget' | 'salary' | 'fine' | 'other';
}

export interface ExtractedLocation {
  text: string; // Original text
  location: string; // Standardized name
  type: 'station' | 'depot' | 'office' | 'other';
  confidence: number;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface ExtractedPerson {
  text: string; // Original text
  name: string; // Cleaned name
  role?: string; // If detected
  department?: string;
  confidence: number;
}

export interface ExtractedReference {
  text: string; // Original text
  number: string; // Cleaned reference
  type: 'po' | 'invoice' | 'job_card' | 'ticket' | 'other';
  confidence: number;
}

export interface PriorityCalculationResult {
  success: boolean;
  priority: number; // 1-10 scale
  reasoning: string;
  factors: PriorityFactors;
  metadata: {
    processingTime: number;
    baseScore: number;
    adjustments: PriorityAdjustment[];
  };
  error?: string;
}

export interface PriorityFactors {
  urgencyKeywords: string[];
  hasDeadline: boolean;
  daysUntilDeadline?: number;
  documentCategory: KMRLDocumentCategory;
  financialAmount?: number;
  safetyRelated: boolean;
  regulatoryCompliance: boolean;
}

export interface PriorityAdjustment {
  factor: string;
  adjustment: number;
  reasoning: string;
}

export interface ProcessingOptions {
  language?: 'en' | 'ml' | 'mixed';
  priority?: boolean;
  extractEntities?: boolean;
  classify?: boolean;
  retryCount?: number;
  timeout?: number;
}

export interface DocumentProcessingResult {
  ocr: OCRResult;
  classification: ClassificationResult;
  entities: EntityExtractionResult;
  priority: PriorityCalculationResult;
  processingTime: number;
  success: boolean;
  documentId?: string;
}

// Language Detection Types
export interface LanguageDetectionResult {
  language: 'en' | 'ml' | 'mixed';
  confidence: number;
  malayalamRatio: number;
  englishRatio: number;
  totalCharacters: number;
}

// KMRL Station List for Entity Extraction
export const KMRL_STATIONS = [
  'Aluva', 'Pulinchodu', 'Companypady', 'Ambattukavu',
  'Muttom', 'Kalamassery', 'Cochin University', 'Pathadipalam',
  'Edapally', 'Changampuzha Park', 'Palarivattom', 'JLN Stadium',
  'Kaloor', 'Town Hall', 'Maharajas', 'Ernakulam South',
  'Kadavanthra', 'Elamkulam', 'Vyttila', 'Thaikoodam', 'Petta'
] as const;

// Urgency Keywords for Priority Calculation
export const URGENCY_KEYWORDS = [
  'urgent', 'emergency', 'critical', 'immediate', 'asap', 'priority',
  'breakdown', 'failure', 'accident', 'incident', 'safety issue',
  'deadline', 'overdue', 'expired', 'due today', 'final notice'
] as const;

// Malayalam to English Common Terms
export const MALAYALAM_TERMS = {
  'സ്റ്റേഷൻ': 'station',
  'ട്രെയിൻ': 'train',
  'സുരക്ഷ': 'safety',
  'അപകടം': 'accident',
  'അറ്റകുറ്റപ്പണി': 'maintenance',
  'സാമ്പത്തിക': 'financial',
  'എഞ്ചിനീയറിംഗ്': 'engineering',
  'നിയമം': 'legal',
  'ജോലി': 'job',
  'കാർഡ്': 'card',
  'റിപ്പോർട്ട്': 'report',
  'തീയതി': 'date',
  'രൂപ': 'rupees',
  'ലക്ഷം': 'lakh',
  'കോടി': 'crore'
} as const;

export type MalayalamTerm = keyof typeof MALAYALAM_TERMS;
