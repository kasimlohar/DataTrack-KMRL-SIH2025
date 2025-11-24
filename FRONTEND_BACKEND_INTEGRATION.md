# Frontend-Backend Integration Plan
**DataTrack - Smart India Hackathon 2025**
**Created**: November 24, 2025
**Branch**: `feature/frontend-backend-integration`

---

## 🎯 Integration Objectives

Transform the frontend from mock data to fully integrated with production backend APIs.

**Current State**:
- ✅ Backend fully functional (9.5/10 health score)
- ✅ All API endpoints tested and working
- ⚠️ Frontend using placeholder/mock data
- ⚠️ API client exists but not integrated

**Target State**:
- ✅ Frontend connected to real backend APIs
- ✅ Real-time data flow
- ✅ Authentication working end-to-end
- ✅ File uploads functional
- ✅ WebSocket notifications live
- ✅ Demo-ready full-stack application

---

## 📊 Backend API Inventory

### Available Endpoints (All Tested ✅)

#### 1. Authentication (`/api/auth`)
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration  
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

#### 2. Documents (`/api/documents`)
- `POST /api/documents/upload` - Upload single document
- `POST /api/documents/batch-upload` - Upload multiple documents
- `GET /api/documents` - List documents (with filters)
- `GET /api/documents/:id` - Get document by ID
- `PUT /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Delete document
- `GET /api/documents/:id/status` - Processing status
- `POST /api/documents/:id/reprocess` - Trigger reprocessing

#### 3. Search (`/api/search`)
- `GET /api/search` - Text search with filters
- `POST /api/search/semantic` - AI semantic search

#### 4. Analytics (`/api/analytics`)
- `GET /api/analytics/dashboard` - Executive dashboard
- `GET /api/analytics/summary` - Quick summary
- `GET /api/analytics/performance` - Performance metrics
- `GET /api/analytics/compliance` - Compliance analytics
- `GET /api/analytics/departments` - Department analytics

#### 5. Notifications (`/api/notifications`)
- `GET /api/notifications` - Get notifications
- `GET /api/notifications/unread-count` - Unread count
- `POST /api/notifications/:id/read` - Mark as read
- `POST /api/notifications/mark-all-read` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

#### 6. WebSocket (`ws://localhost:8000`)
- Real-time notifications
- Document processing updates
- Live analytics updates

---

## 🔧 Integration Tasks

### Phase 1: Environment Setup (30 min)

#### Task 1.1: Configure Environment Variables
**File**: `client/.env.local`

```env
# Backend API
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000

# WebSocket
NEXT_PUBLIC_WS_URL=ws://localhost:8000

# Supabase (for direct client-side queries if needed)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Feature Flags
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_ENABLE_ANALYTICS=true
```

**Status**: [ ] Complete

---

#### Task 1.2: Initialize API Client
**File**: `client/lib/api.ts`

Create singleton instance:
```typescript
import { apiClient } from '@/services/api-client';

// Configure global error handlers
apiClient.onUnauthorized = () => {
  // Redirect to login
  window.location.href = '/login';
};

apiClient.onError = (error) => {
  // Global error handling
  console.error('API Error:', error);
  // Show toast notification
};

export default apiClient;
```

**Status**: [ ] Complete

---

### Phase 2: Authentication Integration (1 hour)

#### Task 2.1: Create Auth Context
**File**: `client/contexts/auth-context.tsx`

```typescript
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api';
import type { User } from '@/types/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in on mount
    const token = apiClient.getToken();
    if (token) {
      loadUser();
    } else {
      setLoading(false);
    }
  }, []);

  const loadUser = async () => {
    try {
      const response = await apiClient.auth.me();
      setUser(response.user);
    } catch (error) {
      console.error('Failed to load user:', error);
      apiClient.clearToken();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await apiClient.auth.login({ email, password });
    setUser(response.user);
    router.push('/dashboard');
  };

  const logout = async () => {
    await apiClient.auth.logout();
    setUser(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
```

**Status**: [ ] Complete

---

#### Task 2.2: Update Login Page
**File**: `client/app/(auth)/login/page.tsx`

Replace mock login with real API:
```typescript
'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await login(email, password);
      toast.success('Login successful!');
    } catch (error) {
      toast.error(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      <Input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      <Button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </Button>
    </form>
  );
}
```

**Status**: [ ] Complete

---

#### Task 2.3: Create Protected Route Wrapper
**File**: `client/components/auth/protected-route.tsx`

```typescript
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Loader2 } from 'lucide-react';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
```

**Status**: [ ] Complete

---

### Phase 3: Document Upload Integration (1.5 hours)

#### Task 3.1: Create Document Upload Hook
**File**: `client/hooks/use-document-upload.ts`

```typescript
'use client';

import { useState } from 'react';
import apiClient, { ApiError } from '@/lib/api';
import { toast } from 'sonner';
import type { UploadDocumentResponse } from '@/types/api';

interface UploadOptions {
  title?: string;
  category?: string;
  department?: string;
  tags?: string[];
  onSuccess?: (document: UploadDocumentResponse) => void;
  onError?: (error: ApiError) => void;
}

export function useDocumentUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadDocument = async (file: File, options: UploadOptions = {}) => {
    setUploading(true);
    setProgress(0);

    try {
      const result = await apiClient.documents.upload(
        file,
        {
          title: options.title || file.name,
          category: options.category || 'GENERAL',
          department: options.department,
          tags: options.tags,
        },
        (uploadProgress) => {
          setProgress(uploadProgress);
        }
      );

      toast.success(`Document "${result.document.title}" uploaded successfully!`);
      options.onSuccess?.(result);
      return result;

    } catch (error) {
      const apiError = error as ApiError;
      toast.error(apiError.message || 'Upload failed');
      options.onError?.(apiError);
      throw error;

    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const uploadMultiple = async (files: File[], options: UploadOptions = {}) => {
    setUploading(true);
    setProgress(0);

    try {
      const result = await apiClient.documents.batchUpload(
        files,
        {
          category: options.category,
          department: options.department,
        },
        (uploadProgress) => {
          setProgress(uploadProgress);
        }
      );

      toast.success(
        `${result.successful} of ${files.length} documents uploaded successfully!`
      );
      
      if (result.failed > 0) {
        toast.error(`${result.failed} uploads failed`);
      }

      return result;

    } catch (error) {
      toast.error('Batch upload failed');
      throw error;

    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return {
    uploadDocument,
    uploadMultiple,
    uploading,
    progress,
  };
}
```

**Status**: [ ] Complete

---

#### Task 3.2: Update Upload Component
**File**: `client/components/documents/document-upload.tsx`

Integrate real upload with progress:
```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDocumentUpload } from '@/hooks/use-document-upload';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, CheckCircle } from 'lucide-react';

export function DocumentUpload() {
  const router = useRouter();
  const { uploadDocument, uploading, progress } = useDocumentUpload();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!selectedFile) return;

    await uploadDocument(selectedFile, {
      onSuccess: (result) => {
        router.push(`/dashboard/documents/${result.document.id}`);
      },
    });
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        accept=".pdf,.doc,.docx,.jpg,.png,.txt"
      />

      {uploading && (
        <div className="space-y-2">
          <Progress value={progress} />
          <p className="text-sm text-muted-foreground">
            Uploading... {progress}%
          </p>
        </div>
      )}

      <Button
        onClick={handleUpload}
        disabled={!selectedFile || uploading}
      >
        {uploading ? (
          <>Uploading...</>
        ) : (
          <>
            <Upload className="mr-2 h-4 w-4" />
            Upload Document
          </>
        )}
      </Button>
    </div>
  );
}
```

**Status**: [ ] Complete

---

### Phase 4: Document List Integration (1 hour)

#### Task 4.1: Create Documents Hook
**File**: `client/hooks/use-documents.ts`

```typescript
'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api';
import type { DocumentSearchRequest, Document } from '@/types/api';
import { toast } from 'sonner';

export function useDocuments(filters?: DocumentSearchRequest) {
  return useQuery({
    queryKey: ['documents', filters],
    queryFn: () => apiClient.documents.list(filters),
    staleTime: 30000, // 30 seconds
  });
}

export function useDocument(id: string) {
  return useQuery({
    queryKey: ['document', id],
    queryFn: () => apiClient.documents.get(id),
    enabled: !!id,
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.documents.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete document');
    },
  });
}

export function useUpdateDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Document> }) =>
      apiClient.documents.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['document', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document updated successfully');
    },
    onError: () => {
      toast.error('Failed to update document');
    },
  });
}
```

**Status**: [ ] Complete

---

#### Task 4.2: Update Documents Page
**File**: `client/app/(dashboard)/documents/page.tsx`

```typescript
'use client';

import { useState } from 'react';
import { useDocuments } from '@/hooks/use-documents';
import { DocumentCard } from '@/components/documents/document-card';
import { Loader2 } from 'lucide-react';

export default function DocumentsPage() {
  const [filters, setFilters] = useState({});
  const { data, isLoading, error } = useDocuments(filters);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600">
        Error loading documents: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Documents</h1>
      
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data?.documents.map((doc) => (
          <DocumentCard key={doc.id} document={doc} />
        ))}
      </div>

      {data?.documents.length === 0 && (
        <p className="text-center text-muted-foreground">
          No documents found
        </p>
      )}
    </div>
  );
}
```

**Status**: [ ] Complete

---

### Phase 5: Analytics Integration (1 hour)

#### Task 5.1: Create Analytics Hook
**File**: `client/hooks/use-analytics.ts`

```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/api';
import type { AnalyticsQueryParams } from '@/types/api';

export function useExecutiveDashboard(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'dashboard', params],
    queryFn: () => apiClient.analytics.dashboard(params),
    staleTime: 60000, // 1 minute
    refetchInterval: 300000, // 5 minutes
  });
}

export function useQuickSummary() {
  return useQuery({
    queryKey: ['analytics', 'summary'],
    queryFn: () => apiClient.analytics.summary(),
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // 1 minute
  });
}

export function usePerformanceAnalytics(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'performance', params],
    queryFn: () => apiClient.analytics.performance(params),
    staleTime: 60000,
  });
}

export function useComplianceAnalytics(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'compliance', params],
    queryFn: () => apiClient.analytics.compliance(params),
    staleTime: 60000,
  });
}
```

**Status**: [ ] Complete

---

#### Task 5.2: Update Dashboard Page
**File**: `client/app/(dashboard)/page.tsx`

```typescript
'use client';

import { useQuickSummary } from '@/hooks/use-analytics';
import { StatsCard } from '@/components/dashboard/stats-card';
import { Loader2, FileText, CheckCircle, Clock, AlertTriangle } from 'lucide-react';

export default function DashboardPage() {
  const { data, isLoading } = useQuickSummary();

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Documents"
          value={data?.totalDocuments || 0}
          icon={FileText}
          trend={data?.documentsTrend}
        />
        <StatsCard
          title="Processed Today"
          value={data?.processedToday || 0}
          icon={CheckCircle}
          className="text-green-600"
        />
        <StatsCard
          title="Pending"
          value={data?.pendingDocuments || 0}
          icon={Clock}
          className="text-yellow-600"
        />
        <StatsCard
          title="Compliance Rate"
          value={`${data?.complianceRate || 0}%`}
          icon={data?.complianceRate > 90 ? CheckCircle : AlertTriangle}
          className={data?.complianceRate > 90 ? 'text-green-600' : 'text-red-600'}
        />
      </div>
    </div>
  );
}
```

**Status**: [ ] Complete

---

### Phase 6: Search Integration (45 min)

#### Task 6.1: Create Search Hook
**File**: `client/hooks/use-search.ts`

```typescript
'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/api';
import type { DocumentSearchRequest } from '@/types/api';

export function useSearch() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<DocumentSearchRequest>({});

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['search', query, filters],
    queryFn: () => apiClient.search.search({ ...filters, search: query }),
    enabled: query.length > 0,
  });

  const semanticSearch = async (searchQuery: string) => {
    const results = await apiClient.search.semantic(searchQuery);
    return results;
  };

  return {
    query,
    setQuery,
    filters,
    setFilters,
    results: data,
    isLoading,
    error,
    refetch,
    semanticSearch,
  };
}
```

**Status**: [ ] Complete

---

### Phase 7: Notifications Integration (1 hour)

#### Task 7.1: Create Notifications Hook
**File**: `client/hooks/use-notifications.ts`

```typescript
'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api';

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiClient.notifications.list(),
    refetchInterval: 30000, // Poll every 30 seconds
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => apiClient.notifications.unreadCount(),
    refetchInterval: 15000, // Poll every 15 seconds
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.notifications.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiClient.notifications.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });
}
```

**Status**: [ ] Complete

---

#### Task 7.2: Create Notification Bell Component
**File**: `client/components/notifications/notification-bell.tsx`

```typescript
'use client';

import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUnreadCount, useNotifications, useMarkAsRead } from '@/hooks/use-notifications';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function NotificationBell() {
  const { data: unreadData } = useUnreadCount();
  const { data: notifications } = useNotifications();
  const { mutate: markAsRead } = useMarkAsRead();

  const unreadCount = unreadData?.count || 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        {notifications?.notifications.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            No notifications
          </div>
        ) : (
          notifications?.notifications.slice(0, 5).map((notification) => (
            <DropdownMenuItem
              key={notification.id}
              onClick={() => markAsRead(notification.id)}
              className={!notification.read ? 'bg-blue-50' : ''}
            >
              <div className="space-y-1">
                <p className="font-medium">{notification.title}</p>
                <p className="text-sm text-muted-foreground">
                  {notification.message}
                </p>
              </div>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

**Status**: [ ] Complete

---

### Phase 8: WebSocket Integration (1 hour)

#### Task 8.1: Create WebSocket Hook
**File**: `client/hooks/use-websocket.ts`

```typescript
'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import io, { Socket } from 'socket.io-client';

export function useWebSocket() {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8000';
    
    const socket = io(wsUrl, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('✅ WebSocket connected');
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setConnected(false);
    });

    // Document events
    socket.on('document:uploaded', (data) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.info(`New document: ${data.title}`);
    });

    socket.on('document:processed', (data) => {
      queryClient.invalidateQueries({ queryKey: ['document', data.id] });
      toast.success(`Document "${data.title}" processed successfully`);
    });

    // Notification events
    socket.on('notification:new', (data) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.info(data.title, { description: data.message });
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [queryClient]);

  return { connected, socket: socketRef.current };
}
```

**Status**: [ ] Complete

---

#### Task 8.2: Add WebSocket Provider
**File**: `client/app/layout.tsx`

Add WebSocket initialization:
```typescript
'use client';

import { useWebSocket } from '@/hooks/use-websocket';

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const { connected } = useWebSocket();

  return (
    <>
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed bottom-4 right-4 z-50">
          <div
            className={`rounded-full px-3 py-1 text-xs ${
              connected ? 'bg-green-600' : 'bg-red-600'
            } text-white`}
          >
            {connected ? '🟢 Live' : '🔴 Offline'}
          </div>
        </div>
      )}
      {children}
    </>
  );
}
```

**Status**: [ ] Complete

---

### Phase 9: Error Handling & Loading States (30 min)

#### Task 9.1: Create Global Error Boundary
**File**: `client/components/error-boundary.tsx`

```typescript
'use client';

import { Component, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen items-center justify-center">
          <div className="text-center space-y-4">
            <AlertCircle className="mx-auto h-12 w-12 text-red-600" />
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="text-muted-foreground">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <Button onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

**Status**: [ ] Complete

---

#### Task 9.2: Create Loading Skeletons
**File**: `client/components/ui/skeleton.tsx`

Already exists in Shadcn/UI - use throughout app for loading states.

**Status**: [ ] Complete

---

### Phase 10: Testing & Validation (1 hour)

#### Test Checklist

**Authentication**:
- [ ] Can login with valid credentials
- [ ] Login fails with invalid credentials
- [ ] Token persists on page reload
- [ ] Redirects to login when unauthorized
- [ ] Logout clears token and redirects

**Document Upload**:
- [ ] Single file upload works
- [ ] Progress bar displays correctly
- [ ] Success notification appears
- [ ] Uploaded document appears in list
- [ ] Error handling for large files
- [ ] Error handling for invalid file types

**Document List**:
- [ ] Documents load and display
- [ ] Filters work correctly
- [ ] Pagination works
- [ ] Search returns results
- [ ] Can click to view document details

**Analytics**:
- [ ] Dashboard stats load
- [ ] Charts render correctly
- [ ] Data updates in real-time
- [ ] Performance metrics accurate

**Notifications**:
- [ ] Unread count displays
- [ ] Can mark as read
- [ ] Dropdown shows notifications
- [ ] Real-time updates via WebSocket

**Search**:
- [ ] Text search works
- [ ] Semantic search works
- [ ] Filters apply correctly
- [ ] Results display properly

**WebSocket**:
- [ ] Connects on login
- [ ] Receives real-time updates
- [ ] Reconnects on disconnect
- [ ] Shows connection status

---

## 📋 Implementation Checklist

### Setup (30 min)
- [ ] Create `.env.local` file
- [ ] Configure API base URL
- [ ] Install socket.io-client
- [ ] Test backend connectivity

### Authentication (1 hour)
- [ ] Create auth context
- [ ] Update login page
- [ ] Add protected route wrapper
- [ ] Test login/logout flow

### Documents (2 hours)
- [ ] Create upload hook
- [ ] Update upload component
- [ ] Create documents hook
- [ ] Update documents page
- [ ] Add document detail page

### Analytics (1 hour)
- [ ] Create analytics hooks
- [ ] Update dashboard page
- [ ] Add charts/visualizations
- [ ] Test data accuracy

### Search (45 min)
- [ ] Create search hook
- [ ] Update search page
- [ ] Add filters
- [ ] Test search results

### Notifications (1 hour)
- [ ] Create notifications hooks
- [ ] Add notification bell
- [ ] Add notification dropdown
- [ ] Test real-time updates

### WebSocket (1 hour)
- [ ] Create WebSocket hook
- [ ] Add WebSocket provider
- [ ] Test real-time events
- [ ] Add connection indicator

### Polish (30 min)
- [ ] Add loading states everywhere
- [ ] Add error boundaries
- [ ] Add toast notifications
- [ ] Test error handling

---

## 🚀 Deployment Steps

### Pre-Deployment
1. [ ] All features tested locally
2. [ ] Environment variables documented
3. [ ] Build succeeds without errors
4. [ ] Type checking passes

### Vercel Deployment
1. [ ] Set environment variables in Vercel
2. [ ] Deploy to preview environment
3. [ ] Test all features in preview
4. [ ] Deploy to production

### Post-Deployment
1. [ ] Verify all API calls work
2. [ ] Test authentication flow
3. [ ] Verify WebSocket connection
4. [ ] Check error handling

---

## 🎯 Success Criteria

### Must Have (Demo Blockers)
- ✅ Login works
- ✅ Document upload works
- ✅ Document list displays
- ✅ Dashboard shows real data
- ✅ Search returns results

### Should Have (Demo Enhancers)
- ✅ Real-time notifications
- ✅ WebSocket connection
- ✅ Analytics charts
- ✅ Proper error handling
- ✅ Loading states

### Nice to Have (Wow Factors)
- ✅ Semantic search demo
- ✅ Live processing updates
- ✅ Smooth animations
- ✅ Mobile responsive
- ✅ Bilingual support

---

## 📝 Notes

- Backend runs on `http://localhost:8000`
- Frontend runs on `http://localhost:8080`
- All API responses follow `APIResponse<T>` structure
- Use React Query for data fetching
- Use Zustand for global state if needed
- Use Sonner for toast notifications

---

**Last Updated**: November 24, 2025
**Status**: Ready to implement
**Estimated Time**: 8-10 hours
**Priority**: P0 - Critical for demo

---

## 🎬 Demo Script Integration

Once integration is complete, update demo script with:
1. Live login demonstration
2. Real document upload with AI processing
3. Live search with actual results
4. Real-time notification demonstration
5. Live analytics dashboard

**Good luck with integration! 🚀**
