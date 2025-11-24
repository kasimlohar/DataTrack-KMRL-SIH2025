/**
 * Analytics Hooks - DataTrack
 *
 * Provides analytics data fetching with React Query:
 * - Executive dashboard metrics
 * - Quick summary
 * - Performance metrics
 * - Compliance analytics
 * - Department analytics
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import apiClient from '@/lib/api';
import type { AnalyticsQueryParams } from '@/types/api';
import { useQuery } from '@tanstack/react-query';

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch executive dashboard data
 */
export function useExecutiveDashboard(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'dashboard', params],
    queryFn: async () => {
      return await apiClient.analytics.dashboard(params);
    },
    staleTime: 60000, // 1 minute
  });
}

/**
 * Fetch quick summary
 */
export function useQuickSummary() {
  return useQuery({
    queryKey: ['analytics', 'summary'],
    queryFn: async () => {
      return await apiClient.analytics.summary();
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Fetch performance metrics
 */
export function usePerformanceMetrics(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'performance', params],
    queryFn: async () => {
      return await apiClient.analytics.performance(params);
    },
    staleTime: 60000, // 1 minute
  });
}

/**
 * Fetch compliance analytics
 */
export function useComplianceAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'compliance'],
    queryFn: async () => {
      return await apiClient.analytics.compliance();
    },
    staleTime: 120000, // 2 minutes
  });
}

/**
 * Fetch department analytics
 */
export function useDepartmentAnalytics() {
  return useQuery({
    queryKey: ['analytics', 'departments'],
    queryFn: async () => {
      return await apiClient.analytics.departments();
    },
    staleTime: 120000, // 2 minutes
  });
}

export default useExecutiveDashboard;
