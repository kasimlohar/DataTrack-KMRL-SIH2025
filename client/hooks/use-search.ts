/**
 * Search Hooks - DataTrack
 *
 * Provides search functionality:
 * - Text search with filters
 * - Semantic (AI-powered) search
 * - Search with debouncing
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import apiClient from '@/lib/api';
import type { DocumentSearchRequest } from '@/types/api';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Text search with filters
 */
export function useSearch(params: DocumentSearchRequest) {
  return useQuery({
    queryKey: ['search', params],
    queryFn: async () => {
      return await apiClient.search.search(params);
    },
    enabled: !!params.query, // Only search if query is provided
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Semantic (AI-powered) search
 */
export function useSemanticSearch(query: string, limit?: number) {
  return useQuery({
    queryKey: ['search', 'semantic', query, limit],
    queryFn: async () => {
      return await apiClient.search.semantic(query, limit);
    },
    enabled: !!query && query.length >= 3, // Only search if query is at least 3 chars
    staleTime: 60000, // 1 minute
  });
}

/**
 * Debounced search hook
 * Delays search execution until user stops typing
 */
export function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Combined search hook with debouncing
 */
export function useDebouncedSearch(query: string, filters?: Omit<DocumentSearchRequest, 'query'>) {
  const debouncedQuery = useDebounce(query, 500);

  return useSearch({
    ...filters,
    query: debouncedQuery,
  });
}

export default useSearch;
