/**
 * WebSocket Hook - DataTrack
 *
 * Provides real-time updates via WebSocket:
 * - Document processing updates
 * - New notifications
 * - Live analytics updates
 * - Automatic reconnection
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import { useAuth } from '@/contexts/auth-context';
import type { WebSocketMessage } from '@/types/api';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

interface UseWebSocketOptions {
  enabled?: boolean;
  autoConnect?: boolean;
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
}

interface UseWebSocketReturn {
  connected: boolean;
  connect: () => void;
  disconnect: () => void;
  send: (event: string, data: any) => void;
  subscribe: (event: string, callback: (data: any) => void) => () => void;
}

// ============================================================================
// HOOK
// ============================================================================

export function useWebSocket(options: UseWebSocketOptions = {}): UseWebSocketReturn {
  const {
    enabled = true,
    autoConnect = true,
    onMessage,
    onConnect,
    onDisconnect,
    onError,
  } = options;

  const { user, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Initialize WebSocket connection
  const connect = useCallback(() => {
    if (!enabled || !isAuthenticated || socketRef.current?.connected) {
      return;
    }

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8000';

    try {
      const socket = io(wsUrl, {
        auth: {
          token: localStorage.getItem('auth_token'),
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      // Connection event
      socket.on('connect', () => {
        console.log('✅ WebSocket connected');
        setConnected(true);
        onConnect?.();
      });

      // Disconnection event
      socket.on('disconnect', (reason) => {
        console.log('❌ WebSocket disconnected:', reason);
        setConnected(false);
        onDisconnect?.();
      });

      // Error event
      socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        onError?.(error);
      });

      // Generic message handler
      socket.on('message', (message: WebSocketMessage) => {
        onMessage?.(message);
      });

      // Notification event
      socket.on('notification', (data: any) => {
        toast.info(data.message || 'New notification');
      });

      // Processing update event
      socket.on('processing_update', (data: any) => {
        console.log('Processing update:', data);
      });

      // Document update event
      socket.on('document_update', (data: any) => {
        console.log('Document update:', data);
      });

      socketRef.current = socket;

    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
      onError?.(error as Error);
    }
  }, [enabled, isAuthenticated, onConnect, onDisconnect, onError, onMessage]);

  // Disconnect WebSocket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setConnected(false);
    }
  }, []);

  // Send message
  const send = useCallback((event: string, data: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn('WebSocket not connected. Cannot send message.');
    }
  }, []);

  // Subscribe to specific event
  const subscribe = useCallback((event: string, callback: (data: any) => void) => {
    if (!socketRef.current) {
      console.warn('WebSocket not initialized');
      return () => { };
    }

    socketRef.current.on(event, callback);

    // Return unsubscribe function
    return () => {
      socketRef.current?.off(event, callback);
    };
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect && enabled && isAuthenticated) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [autoConnect, enabled, isAuthenticated, connect, disconnect]);

  return {
    connected,
    connect,
    disconnect,
    send,
    subscribe,
  };
}

// ============================================================================
// SPECIALIZED HOOKS
// ============================================================================

/**
 * Hook for document processing updates
 */
export function useDocumentProcessing(documentId: string, onUpdate?: (data: any) => void) {
  const { subscribe, connected } = useWebSocket();

  useEffect(() => {
    if (!connected || !documentId) return;

    const unsubscribe = subscribe('processing_update', (data) => {
      if (data.documentId === documentId) {
        onUpdate?.(data);
      }
    });

    return unsubscribe;
  }, [connected, documentId, subscribe, onUpdate]);

  return { connected };
}

/**
 * Hook for new notifications
 */
export function useNotificationUpdates(onNotification?: (data: any) => void) {
  const { subscribe, connected } = useWebSocket();

  useEffect(() => {
    if (!connected) return;

    const unsubscribe = subscribe('notification', (data) => {
      onNotification?.(data);
    });

    return unsubscribe;
  }, [connected, subscribe, onNotification]);

  return { connected };
}

export default useWebSocket;
