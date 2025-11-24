/**
 * Analytics Types for DataTrack Dashboard API
 * Matches frontend dashboard requirements for Executive, Analytics, and Compliance views
 */

// ============================================================================
// Executive Dashboard Types
// ============================================================================

export interface ExecutiveDashboardMetrics {
  totalDocuments: {
    count: number;
    growth: number; // percentage
    monthlyChange: number; // absolute number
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
}

export interface DocumentUploadTrend {
  month: string;
  value: number;
  year: number;
}

export interface ComplianceStatusDistribution {
  compliant: number;
  pending: number;
  overdue: number;
}

export interface RecentActivity {
  id: string;
  userId: string;
  userName: string;
  action: 'uploaded' | 'reviewed' | 'approved' | 'shared' | 'deleted';
  documentId: string;
  documentTitle: string;
  timestamp: Date;
}

export interface ComplianceDeadline {
  id: string;
  title: string;
  dueDate: Date;
  daysRemaining: number;
  status: 'warning' | 'success';
  priority: 'high' | 'medium' | 'low';
  department: string;
}

export interface SystemAlert {
  id: string;
  type: 'warning' | 'success' | 'info' | 'error';
  message: string;
  timestamp: Date;
  relativeTime: string;
}

export interface ExecutiveDashboardResponse {
  metrics: ExecutiveDashboardMetrics;
  uploadTrends: DocumentUploadTrend[];
  complianceStatus: ComplianceStatusDistribution;
  recentActivity: RecentActivity[];
  upcomingDeadlines: ComplianceDeadline[];
  recentAlerts: SystemAlert[];
}

// ============================================================================
// Analytics Dashboard Types
// ============================================================================

export interface PerformanceMetrics {
  avgProcessingTime: {
    value: number; // in seconds
    unit: 's' | 'ms' | 'min';
    change: number; // percentage
    trend: 'up' | 'down';
  };
  accuracyRate: {
    percentage: number;
    change: number;
    trend: 'up' | 'down';
  };
  costSavings: {
    amount: number;
    currency: string;
    change: number;
    trend: 'up' | 'down';
  };
  documentsPerHour: {
    count: number;
    change: number;
    trend: 'up' | 'down';
  };
}

export interface ProcessingTrendData {
  month: string;
  processed: number;
  accuracy: number;
  year: number;
}

export interface CategoryDistribution {
  name: string;
  value: number;
  percentage: number;
  color?: string;
}

export interface DepartmentPerformance {
  name: string;
  documents: number;
  accuracy: number;
  efficiency: number;
  avgProcessingTime: number;
}

export interface UserActivityHeatmap {
  hour: string;
  Mon: number;
  Tue: number;
  Wed: number;
  Thu: number;
  Fri: number;
  Sat: number;
  Sun: number;
}

export interface VolumePrediction {
  month: string;
  predicted: number;
  confidence: number;
  maintenance: 'Low' | 'Medium' | 'High';
  year: number;
}

export interface AnalyticsDashboardResponse {
  performance: PerformanceMetrics;
  processingTrends: ProcessingTrendData[];
  categoryDistribution: CategoryDistribution[];
  departmentPerformance: DepartmentPerformance[];
  userActivityHeatmap: UserActivityHeatmap[];
  predictions: VolumePrediction[];
}

// ============================================================================
// Compliance Dashboard Types
// ============================================================================

export interface ComplianceMetrics {
  overallCompliance: {
    percentage: number;
    change: number;
    trend: 'up' | 'down';
    status: 'excellent' | 'good' | 'warning' | 'critical';
  };
  documentsReviewed: {
    count: number;
    change: number;
    trend: 'up' | 'down';
  };
  pendingReviews: {
    count: number;
    change: number;
    trend: 'up' | 'down';
  };
  criticalIssues: {
    count: number;
    change: number;
    trend: 'up' | 'down';
  };
}

export interface ComplianceTrendData {
  month: string;
  compliant: number;
  nonCompliant: number;
  year: number;
}

export interface DepartmentCompliance {
  department: string;
  compliance: number;
  total: number;
  compliant: number;
  nonCompliant: number;
}

export interface RiskDistribution {
  name: 'Low Risk' | 'Medium Risk' | 'High Risk';
  value: number;
  color: string;
  count: number;
}

export interface ComplianceAlert {
  id: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  department: string;
  timestamp: Date;
  relativeTime: string;
  action: string;
  documentId?: string;
}

export interface ComplianceDashboardResponse {
  metrics: ComplianceMetrics;
  trends: ComplianceTrendData[];
  departmentCompliance: DepartmentCompliance[];
  riskDistribution: RiskDistribution[];
  recentAlerts: ComplianceAlert[];
}

// ============================================================================
// Department Breakdown Types
// ============================================================================

export interface DepartmentMetrics {
  department: string;
  totalDocuments: number;
  processingSpeed: number; // docs per hour
  accuracy: number;
  efficiency: number;
  compliance: number;
  activeUsers: number;
  avgDocumentSize: number; // in MB
  storageUsed: number; // in GB
}

export interface DepartmentTrend {
  department: string;
  month: string;
  documents: number;
  accuracy: number;
  compliance: number;
}

export interface DepartmentBreakdownResponse {
  departments: DepartmentMetrics[];
  trends: DepartmentTrend[];
  topPerformers: {
    byVolume: DepartmentMetrics[];
    byAccuracy: DepartmentMetrics[];
    byCompliance: DepartmentMetrics[];
  };
}

// ============================================================================
// Query Parameters
// ============================================================================

export interface AnalyticsQueryParams {
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string
  department?: string;
  category?: string;
  timeRange?: '7-days' | '30-days' | '3-months' | '1-year' | 'custom';
  granularity?: 'hour' | 'day' | 'week' | 'month' | 'year';
}

// ============================================================================
// Database Query Result Types (Internal)
// ============================================================================

export interface DocumentAggregateResult {
  total_count: number;
  previous_count: number;
  avg_processing_time: number;
  accuracy_rate: number;
  compliance_rate: number;
}

export interface MonthlyTrendResult {
  month: string;
  year: number;
  document_count: number;
  avg_accuracy: number;
  avg_processing_time: number;
  compliance_count: number;
  total_count: number;
}

export interface DepartmentStatsResult {
  department: string;
  document_count: number;
  avg_accuracy: number;
  avg_processing_time: number;
  compliance_count: number;
  total_count: number;
  active_users: number;
  total_size_mb: number;
}

export interface HourlyActivityResult {
  hour_of_day: number;
  day_of_week: number;
  document_count: number;
}

export interface CategoryStatsResult {
  category: string;
  document_count: number;
  percentage: number;
}

export interface ComplianceStatsResult {
  status: 'COMPLIANT' | 'PENDING' | 'OVERDUE';
  count: number;
}

export interface RiskStatsResult {
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  count: number;
}

// ============================================================================
// Cache Key Types
// ============================================================================

export type CacheKeyPrefix =
  | 'analytics:executive'
  | 'analytics:performance'
  | 'analytics:compliance'
  | 'analytics:department';

export interface CacheOptions {
  ttl: number; // in seconds
  key: string;
}
