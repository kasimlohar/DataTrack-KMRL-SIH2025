/**
 * Documents Hook - DataTrack
 *
 * Provides document management functionality using React Query:
 * - Fetch documents with filters
 * - Get single document details
 * - Delete documents
 * - Reprocess documents
 * - Automatic caching and refetching
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import apiClient from '@/lib/api';
import type { Document, DocumentSearchRequest } from '@/types/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// ============================================================================
// QUERY KEYS
// ============================================================================

const QUERY_KEYS = {
  documents: ['documents'] as const,
  document: (id: string) => ['documents', id] as const,
  list: (filters?: DocumentSearchRequest) => ['documents', 'list', filters] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch list of documents with optional filters
 */
export function useDocuments(filters?: DocumentSearchRequest) {
  return useQuery({
    queryKey: QUERY_KEYS.list(filters),
    queryFn: async () => {
      const response = await apiClient.documents.list(filters);
      return response.documents;
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Fetch single document by ID
 */
export function useDocument(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.document(id),
    queryFn: async () => {
      return await apiClient.documents.get(id);
    },
    enabled: !!id, // Only fetch if ID is provided
  });
}

/**
 * Delete document mutation
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.documents.delete(id);
      return id;
    },
    onSuccess: (id) => {
      // Invalidate and refetch documents list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      toast.success('Document deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete document');
    },
  });
}

/**
 * Update document mutation
 */
export function useUpdateDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Document> }) => {
      return await apiClient.documents.update(id, data);
    },
    onSuccess: (document) => {
      // Update cache for this specific document
      queryClient.setQueryData(QUERY_KEYS.document(document.id), document);

      // Invalidate documents list
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.documents });

      toast.success('Document updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update document');
    },
  });
}

/**
 * Get document processing status
 */
export function useDocumentStatus(id: string) {
  return useQuery({
    queryKey: ['documents', id, 'status'],
    queryFn: async () => {
      return await apiClient.documents.status(id);
    },
    enabled: !!id,
    refetchInterval: (query) => {
      // Poll every 2 seconds if processing
      const data = query.state.data;
      if (data?.job?.job_status === 'RUNNING' || data?.job?.job_status === 'PENDING') {
        return 2000;
      }
      return false; // Stop polling if not processing
    },
  });
}

export default useDocuments;
