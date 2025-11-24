/**
 * Notifications Hooks - DataTrack
 *
 * Provides notification management:
 * - Fetch notifications with pagination
 * - Unread count
 * - Mark as read
 * - Mark all as read
 * - Delete notifications
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import apiClient from '@/lib/api';
import type { GetNotificationsRequest } from '@/types/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// ============================================================================
// QUERY KEYS
// ============================================================================

const QUERY_KEYS = {
  notifications: ['notifications'] as const,
  list: (params?: GetNotificationsRequest) => ['notifications', 'list', params] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch notifications list
 */
export function useNotifications(params?: GetNotificationsRequest) {
  return useQuery({
    queryKey: QUERY_KEYS.list(params),
    queryFn: async () => {
      return await apiClient.notifications.list(params);
    },
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Fetch unread notifications count
 */
export function useUnreadCount() {
  return useQuery({
    queryKey: QUERY_KEYS.unreadCount,
    queryFn: async () => {
      const response = await apiClient.notifications.unreadCount();
      return response.unreadCount;
    },
    staleTime: 10000, // 10 seconds
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

/**
 * Mark notification as read
 */
export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.notifications.markAsRead(id);
      return id;
    },
    onSuccess: () => {
      // Invalidate notifications queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications });
    },
  });
}

/**
 * Mark all notifications as read
 */
export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiClient.notifications.markAllAsRead();
    },
    onSuccess: () => {
      // Invalidate notifications queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications });
      toast.success('All notifications marked as read');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to mark notifications as read');
    },
  });
}

/**
 * Delete notification
 */
export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.notifications.delete(id);
      return id;
    },
    onSuccess: () => {
      // Invalidate notifications queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications });
      toast.success('Notification deleted');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete notification');
    },
  });
}

export default useNotifications;
