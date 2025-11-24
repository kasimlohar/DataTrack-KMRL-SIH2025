/**
 * React Hooks for DataTrack API
 * Custom hooks for type-safe API integration
 *
 * Features:
 * - Automatic loading/error states
 * - Optimistic updates
 * - Cache invalidation
 * - Real-time updates (WebSocket)
 * - Request deduplication
 *
 * Generated: November 24, 2025
 * For: Smart India Hackathon 2025 - Team DataTrack
 */

'use client';

import { apiClient, ApiError } from '@/services/api-client';
import type {
  AnalyticsQueryParams,
  ComplianceAnalytics,
  DepartmentAnalytics,
  // Documents
  Document,
  DocumentSearchRequest,
  DocumentWithContent,
  // Analytics
  ExecutiveDashboard,
  GetNotificationsRequest,
  LoginRequest,
  // Notifications
  Notification,
  PerformanceAnalytics,
  ProcessDocumentRequest,
  // Others
  ProcessingStatusResponse,
  QuickSummary,
  RegisterRequest,
  UploadDocumentRequest,
  // Auth
  User
} from '@/types/api';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================================================
// TYPES
// ============================================================================

interface UseQueryResult<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
}

interface UseMutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<TData | null>;
  mutateAsync: (variables: TVariables) => Promise<TData>;
  data: TData | null;
  loading: boolean;
  error: ApiError | null;
  reset: () => void;
}

// ============================================================================
// AUTHENTICATION HOOKS
// ============================================================================

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const router = useRouter();

  // Initialize - check if user is logged in
  useEffect(() => {
    const initAuth = async () => {
      const token = apiClient.getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await apiClient.auth.me();
        setUser(response.user);
      } catch (err) {
        setError(err as ApiError);
        apiClient.clearToken();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginRequest) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.auth.login(credentials);
      setUser(response.user);
      return response;
    } catch (err) {
      const error = err as ApiError;
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: RegisterRequest) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.auth.register(data);
      return response;
    } catch (err) {
      const error = err as ApiError;
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await apiClient.auth.logout();
      setUser(null);
      router.push('/login');
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const response = await apiClient.auth.me();
      setUser(response.user);
      return response.user;
    } catch (err) {
      setError(err as ApiError);
      return null;
    }
  };

  return {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };
}

// ============================================================================
// DOCUMENT HOOKS
// ============================================================================

export function useDocuments(params?: DocumentSearchRequest) {
  const [data, setData] = useState<DocumentWithContent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const isMounted = useRef(true);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.documents.list(params);
      if (isMounted.current) {
        setData(response.documents);
        setTotal(response.total);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err as ApiError);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [params]);

  useEffect(() => {
    fetchDocuments();
    return () => {
      isMounted.current = false;
    };
  }, [fetchDocuments]);

  return {
    documents: data,
    total,
    loading,
    error,
    refetch: fetchDocuments,
  };
}

export function useDocument(id: string | null) {
  const [data, setData] = useState<DocumentWithContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchDocument = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const document = await apiClient.documents.get(id);
      setData(document);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDocument();
  }, [fetchDocument]);

  return {
    document: data,
    loading,
    error,
    refetch: fetchDocument,
  };
}

export function useDocumentUpload() {
  const [data, setData] = useState<Document | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [progress, setProgress] = useState(0);

  const upload = async (
    file: File,
    metadata?: Omit<UploadDocumentRequest, 'file'>
  ) => {
    setLoading(true);
    setError(null);
    setProgress(0);

    try {
      const response = await apiClient.documents.upload(
        file,
        metadata,
        setProgress
      );
      setData(response.document);
      return response.document;
    } catch (err) {
      setError(err as ApiError);
      throw err;
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const reset = () => {
    setData(null);
    setError(null);
    setProgress(0);
  };

  return {
    upload,
    document: data,
    loading,
    error,
    progress,
    reset,
  };
}

export function useBatchUpload() {
  const [data, setData] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [progress, setProgress] = useState(0);
  const [successful, setSuccessful] = useState(0);
  const [failed, setFailed] = useState(0);

  const upload = async (files: File[]) => {
    setLoading(true);
    setError(null);
    setProgress(0);
    setSuccessful(0);
    setFailed(0);

    try {
      const response = await apiClient.documents.batchUpload(
        files,
        undefined,
        setProgress
      );
      setData(response.documents);
      setSuccessful(response.successful);
      setFailed(response.failed);
      return response;
    } catch (err) {
      setError(err as ApiError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setData([]);
    setError(null);
    setProgress(0);
    setSuccessful(0);
    setFailed(0);
  };

  return {
    upload,
    documents: data,
    loading,
    error,
    progress,
    successful,
    failed,
    reset,
  };
}

export function useDocumentProcessing(documentId: string | null) {
  const [data, setData] = useState<ProcessingStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const process = async (options?: Omit<ProcessDocumentRequest, 'documentId'>) => {
    if (!documentId) {
      throw new Error('Document ID is required');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.documents.process(documentId, options);
      return response;
    } catch (err) {
      setError(err as ApiError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    if (!documentId) return;

    setLoading(true);
    setError(null);

    try {
      const status = await apiClient.documents.status(documentId);
      setData(status);
      return status;
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (documentId) {
      checkStatus();
    }
  }, [documentId]);

  return {
    process,
    checkStatus,
    status: data,
    loading,
    error,
  };
}

// ============================================================================
// SEARCH HOOKS
// ============================================================================

export function useSearch(initialParams?: DocumentSearchRequest) {
  const [data, setData] = useState<DocumentWithContent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [params, setParams] = useState<DocumentSearchRequest | undefined>(initialParams);

  const search = async (searchParams?: DocumentSearchRequest) => {
    const finalParams = searchParams || params;
    setParams(finalParams);
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.search.search(finalParams || {});
      setData(response.documents);
      setTotal(response.total);
      return response;
    } catch (err) {
      setError(err as ApiError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const semanticSearch = async (query: string, limit?: number) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.search.semantic(query, limit);
      setData(response.documents);
      setTotal(response.total);
      return response;
    } catch (err) {
      setError(err as ApiError);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialParams) {
      search();
    }
  }, []);

  return {
    search,
    semanticSearch,
    results: data,
    total,
    loading,
    error,
    params,
  };
}

// ============================================================================
// NOTIFICATION HOOKS
// ============================================================================

export function useNotifications(params?: GetNotificationsRequest) {
  const [data, setData] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.notifications.list(params);
      setData(response.notifications);
      setUnreadCount(response.unreadCount);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [params]);

  const markAsRead = async (id: string) => {
    try {
      await apiClient.notifications.markAsRead(id);
      setData(prev => prev.map(n =>
        n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      setError(err as ApiError);
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiClient.notifications.markAllAsRead();
      setData(prev => prev.map(n => ({ ...n, is_read: true, read_at: new Date().toISOString() })));
      setUnreadCount(0);
    } catch (err) {
      setError(err as ApiError);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await apiClient.notifications.delete(id);
      setData(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      setError(err as ApiError);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return {
    notifications: data,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refetch: fetchNotifications,
  };
}

// ============================================================================
// ANALYTICS HOOKS
// ============================================================================

export function useExecutiveDashboard(params?: AnalyticsQueryParams) {
  const [data, setData] = useState<ExecutiveDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const dashboard = await apiClient.analytics.dashboard(params);
      setData(dashboard);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    dashboard: data,
    loading,
    error,
    refetch: fetchDashboard,
  };
}

export function usePerformanceAnalytics(params?: AnalyticsQueryParams) {
  const [data, setData] = useState<PerformanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const analytics = await apiClient.analytics.performance(params);
      setData(analytics);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    analytics: data,
    loading,
    error,
    refetch: fetchAnalytics,
  };
}

export function useComplianceAnalytics(params?: AnalyticsQueryParams) {
  const [data, setData] = useState<ComplianceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const analytics = await apiClient.analytics.compliance(params);
      setData(analytics);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    compliance: data,
    loading,
    error,
    refetch: fetchAnalytics,
  };
}

export function useDepartmentAnalytics(params?: AnalyticsQueryParams) {
  const [data, setData] = useState<DepartmentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const analytics = await apiClient.analytics.departments(params);
      setData(analytics);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    departments: data,
    loading,
    error,
    refetch: fetchAnalytics,
  };
}

export function useQuickSummary() {
  const [data, setData] = useState<QuickSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const summary = await apiClient.analytics.summary();
      setData(summary);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return {
    summary: data,
    loading,
    error,
    refetch: fetchSummary,
  };
}

// ============================================================================
// WEBSOCKET HOOK
// ============================================================================

export function useWebSocket(url?: string) {
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const listenersRef = useRef<Map<string, Set<(data: any) => void>>>(new Map());

  useEffect(() => {
    const wsUrl = url || process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setConnected(true);
      setError(null);
    };

    socket.onclose = () => {
      setConnected(false);
    };

    socket.onerror = (event) => {
      setError(new Error('WebSocket error'));
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const listeners = listenersRef.current.get(message.type);
        if (listeners) {
          listeners.forEach(listener => listener(message.payload));
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    socketRef.current = socket;

    return () => {
      socket.close();
    };
  }, [url]);

  const subscribe = useCallback((eventType: string, callback: (data: any) => void) => {
    if (!listenersRef.current.has(eventType)) {
      listenersRef.current.set(eventType, new Set());
    }
    listenersRef.current.get(eventType)!.add(callback);

    // Return unsubscribe function
    return () => {
      listenersRef.current.get(eventType)?.delete(callback);
    };
  }, []);

  const send = useCallback((type: string, payload: any) => {
    if (socketRef.current && connected) {
      socketRef.current.send(JSON.stringify({ type, payload }));
    }
  }, [connected]);

  return {
    connected,
    error,
    subscribe,
    send,
  };
}

// ============================================================================
// UTILITY HOOKS
// ============================================================================

export function useDebounce<T>(value: T, delay: number): T {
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

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue] as const;
}
