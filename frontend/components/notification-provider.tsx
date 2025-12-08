"use client";

import { useToast } from "@/hooks/use-toast";
import { useNotificationStore } from "@/stores/notification-store";
import { useEffect } from "react";

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const { fetchNotifications, addNotification } = useNotificationStore();

  // TODO: Get actual user ID from auth context
  // For now using hardcoded admin user
  const userId = "admin-001";

  // Load notifications on mount
  useEffect(() => {
    fetchNotifications(userId);
  }, [fetchNotifications, userId]);

  // Listen to SSE for real-time notifications
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
    const eventSource = new EventSource(`${apiUrl}/api/sse/events?user_id=${userId}`);

    eventSource.addEventListener('notification', (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Add notification to store
        addNotification({
          title: data.title || "New Notification",
          message: data.message || "",
          type: data.type || 'info',
          category: 'document',
          priority: data.priority >= 7 ? 'high' : 'medium',
          isRead: false,
          isArchived: false,
          documentId: data.document_id
        });

        // Show toast for high priority
        if (data.priority >= 7) {
          toast({
            title: data.title,
            description: data.message,
            variant: data.type === 'error' ? 'destructive' : 'default',
          });
        }
      } catch (error) {
        console.error('Failed to parse SSE notification:', error);
      }
    });

    return () => eventSource.close();
  }, [addNotification, toast, userId]);

  return <>{children}</>;
}
