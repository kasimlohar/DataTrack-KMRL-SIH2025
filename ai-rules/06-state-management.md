# State Management with Zustand

## Why Zustand for DataTrack

- ✅ Minimal boilerplate (perfect for hackathon speed)
- ✅ No providers needed
- ✅ TypeScript-first
- ✅ React DevTools support
- ✅ Easy to test
- ✅ Tiny bundle size (~1KB)

## Store Structure

```
src/stores/
├── authStore.ts         # Authentication state
├── documentStore.ts     # Documents and filters
├── notificationStore.ts # Real-time notifications
└── uiStore.ts          # UI state (sidebar, modals, etc.)
```

## Installation

```bash
npm install zustand
```

## Authentication Store

```typescript
// stores/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiClient } from '@/lib/api/client';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MANAGER' | 'USER';
  department: string;
  avatar_url?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,

      login: async (email, password) => {
        set({ loading: true });
        try {
          const response = await apiClient.post('/auth/login', {
            email,
            password
          });

          const { user, token } = response;

          apiClient.setToken(token);

          set({
            user,
            token,
            isAuthenticated: true,
            loading: false
          });
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      logout: () => {
        apiClient.setToken('');
        set({
          user: null,
          token: null,
          isAuthenticated: false
        });
      },

      setUser: (user) => {
        set({ user, isAuthenticated: true });
      },

      updateProfile: async (data) => {
        const currentUser = get().user;
        if (!currentUser) throw new Error('No user logged in');

        try {
          const updatedUser = await apiClient.patch(
            `/users/${currentUser.id}`,
            data
          );
          set({ user: updatedUser });
        } catch (error) {
          throw error;
        }
      },
    }),
    {
      name: 'auth-storage', // localStorage key
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      }),
    }
  )
);
```

## Document Store

```typescript
// stores/documentStore.ts
import { create } from 'zustand';
import { apiClient } from '@/lib/api/client';
import { Document } from '@/types/database.types';

interface DocumentFilters {
  category?: string;
  department?: string;
  priority_min?: number;
  search?: string;
  date_from?: string;
  date_to?: string;
}

interface DocumentState {
  documents: Document[];
  selectedDocument: Document | null;
  filters: DocumentFilters;
  loading: boolean;
  error: string | null;

  // Pagination
  page: number;
  totalPages: number;
  hasMore: boolean;

  // Actions
  fetchDocuments: (filters?: DocumentFilters) => Promise<void>;
  fetchDocumentById: (id: string) => Promise<void>;
  createDocument: (data: Partial<Document>) => Promise<Document>;
  updateDocument: (id: string, data: Partial<Document>) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  setFilters: (filters: DocumentFilters) => void;
  clearFilters: () => void;
  loadMore: () => Promise<void>;
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  documents: [],
  selectedDocument: null,
  filters: {},
  loading: false,
  error: null,
  page: 0,
  totalPages: 0,
  hasMore: true,

  fetchDocuments: async (filters) => {
    set({ loading: true, error: null });

    try {
      const { filters: currentFilters, page } = get();
      const activeFilters = filters || currentFilters;

      const response = await apiClient.get('/documents', {
        ...activeFilters,
        page: '0', // Reset to first page on new filter
        limit: '20'
      });

      set({
        documents: response.documents,
        totalPages: response.pagination.totalPages,
        hasMore: response.pagination.hasMore,
        filters: activeFilters,
        page: 0,
        loading: false
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch',
        loading: false
      });
    }
  },

  fetchDocumentById: async (id) => {
    set({ loading: true, error: null });

    try {
      const document = await apiClient.get(`/documents/${id}`);
      set({ selectedDocument: document, loading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch',
        loading: false
      });
    }
  },

  createDocument: async (data) => {
    set({ loading: true, error: null });

    try {
      const document = await apiClient.post('/documents', data);

      set((state) => ({
        documents: [document, ...state.documents],
        loading: false
      }));

      return document;
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to create',
        loading: false
      });
      throw error;
    }
  },

  updateDocument: async (id, data) => {
    set({ loading: true, error: null });

    try {
      const updated = await apiClient.patch(`/documents/${id}`, data);

      set((state) => ({
        documents: state.documents.map(doc =>
          doc.id === id ? updated : doc
        ),
        selectedDocument: state.selectedDocument?.id === id
          ? updated
          : state.selectedDocument,
        loading: false
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update',
        loading: false
      });
      throw error;
    }
  },

  deleteDocument: async (id) => {
    set({ loading: true, error: null });

    try {
      await apiClient.delete(`/documents/${id}`);

      set((state) => ({
        documents: state.documents.filter(doc => doc.id !== id),
        loading: false
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to delete',
        loading: false
      });
      throw error;
    }
  },

  setFilters: (filters) => {
    set({ filters });
    get().fetchDocuments(filters);
  },

  clearFilters: () => {
    set({ filters: {} });
    get().fetchDocuments({});
  },

  loadMore: async () => {
    const { page, hasMore, loading, filters } = get();

    if (!hasMore || loading) return;

    set({ loading: true });

    try {
      const response = await apiClient.get('/documents', {
        ...filters,
        page: String(page + 1),
        limit: '20'
      });

      set((state) => ({
        documents: [...state.documents, ...response.documents],
        page: page + 1,
        hasMore: response.pagination.hasMore,
        loading: false
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load more',
        loading: false
      });
    }
  },
}));
```

## Notification Store

```typescript
// stores/notificationStore.ts
import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
  read: boolean;
  document_id?: string;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  socket: Socket | null;

  // Actions
  connect: (userId: string) => void;
  disconnect: () => void;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  socket: null,

  connect: (userId) => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001', {
      auth: { userId }
    });

    socket.on('notification', (notification: Notification) => {
      get().addNotification(notification);
    });

    socket.on('connect', () => {
      console.log('WebSocket connected');
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null });
    }
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1
    }));
  },

  markAsRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map(n =>
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1)
    }));
  },

  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map(n => ({ ...n, read: true })),
      unreadCount: 0
    }));
  },

  clearNotifications: () => {
    set({ notifications: [], unreadCount: 0 });
  },
}));
```

## UI Store

```typescript
// stores/uiStore.ts
import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  activeModal: string | null;

  // Actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  theme: 'light',
  activeModal: null,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  setTheme: (theme) => {
    set({ theme });
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  openModal: (modalId) => set({ activeModal: modalId }),

  closeModal: () => set({ activeModal: null }),
}));
```

## Usage in Components

### Basic Usage
```typescript
'use client';

import { useDocumentStore } from '@/stores/documentStore';
import { useEffect } from 'react';

export function DocumentList() {
  const {
    documents,
    loading,
    error,
    fetchDocuments
  } = useDocumentStore();

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {documents.map(doc => (
        <div key={doc.id}>{doc.title}</div>
      ))}
    </div>
  );
}
```

### Selective Subscription (Performance)
```typescript
// Only re-render when specific fields change
export function DocumentCount() {
  const documentCount = useDocumentStore(state => state.documents.length);

  return <div>Total: {documentCount} documents</div>;
}

export function FilterControls() {
  const setFilters = useDocumentStore(state => state.setFilters);

  return (
    <button onClick={() => setFilters({ category: 'ENGINEERING' })}>
      Filter Engineering
    </button>
  );
}
```

### Using Multiple Stores
```typescript
export function Dashboard() {
  const user = useAuthStore(state => state.user);
  const documents = useDocumentStore(state => state.documents);
  const unreadCount = useNotificationStore(state => state.unreadCount);

  return (
    <div>
      <h1>Welcome, {user?.name}</h1>
      <p>{documents.length} documents</p>
      <p>{unreadCount} unread notifications</p>
    </div>
  );
}
```

### Actions in Event Handlers
```typescript
export function DocumentActions({ documentId }: { documentId: string }) {
  const deleteDocument = useDocumentStore(state => state.deleteDocument);
  const { toast } = useToast();

  const handleDelete = async () => {
    try {
      await deleteDocument(documentId);
      toast({ title: 'Document deleted successfully' });
    } catch (error) {
      toast({
        title: 'Failed to delete',
        variant: 'destructive'
      });
    }
  };

  return (
    <Button onClick={handleDelete} variant="destructive">
      Delete
    </Button>
  );
}
```

## Testing Zustand Stores

```typescript
// __tests__/stores/documentStore.test.ts
import { renderHook, act } from '@testing-library/react';
import { useDocumentStore } from '@/stores/documentStore';

describe('Document Store', () => {
  beforeEach(() => {
    // Reset store before each test
    useDocumentStore.setState({
      documents: [],
      loading: false,
      error: null,
    });
  });

  it('should fetch documents', async () => {
    const { result } = renderHook(() => useDocumentStore());

    await act(async () => {
      await result.current.fetchDocuments();
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.documents.length).toBeGreaterThan(0);
  });

  it('should apply filters', async () => {
    const { result } = renderHook(() => useDocumentStore());

    await act(async () => {
      result.current.setFilters({ category: 'ENGINEERING' });
    });

    expect(result.current.filters.category).toBe('ENGINEERING');
  });
});
```

## Middleware: Logging (Development)

```typescript
// stores/middleware/logger.ts
import { StateCreator } from 'zustand';

export const logger = <T extends object>(
  config: StateCreator<T>
): StateCreator<T> => (set, get, api) =>
  config(
    (args) => {
      console.log('  Previous State:', get());
      set(args);
      console.log('  Next State:', get());
    },
    get,
    api
  );

// Usage
export const useDocumentStore = create<DocumentState>(
  logger((set, get) => ({
    // ... store implementation
  }))
);
```

## Persist Selected Fields Only

```typescript
import { persist } from 'zustand/middleware';

export const useDocumentStore = create<DocumentState>()(
  persist(
    (set, get) => ({
      // ... store implementation
    }),
    {
      name: 'document-storage',
      partialize: (state) => ({
        filters: state.filters, // Only persist filters
      }),
    }
  )
);
```

## Best Practices

### ✅ Do:
- Keep stores focused and single-purpose
- Use TypeScript for type safety
- Use selective subscriptions for performance
- Handle async errors properly
- Reset sensitive data on logout
- Test store logic independently

### ❌ Don't:
- Put all state in one giant store
- Access stores outside React components (use hooks)
- Store derived data (compute it in selectors)
- Mutate state directly (always use `set`)
- Forget to cleanup (disconnect sockets, clear intervals)

## Common Patterns for DataTrack

### Real-time Document Updates
```typescript
export function useDocumentRealtime(documentId: string) {
  const updateDocument = useDocumentStore(state => state.updateDocument);
  const socket = useNotificationStore(state => state.socket);

  useEffect(() => {
    if (!socket) return;

    socket.on(`document:${documentId}:updated`, (data) => {
      updateDocument(documentId, data);
    });

    return () => {
      socket.off(`document:${documentId}:updated`);
    };
  }, [socket, documentId, updateDocument]);
}
```

### Optimistic Updates
```typescript
updateDocument: async (id, data) => {
  // Optimistically update UI
  set((state) => ({
    documents: state.documents.map(doc =>
      doc.id === id ? { ...doc, ...data } : doc
    )
  }));

  try {
    const updated = await apiClient.patch(`/documents/${id}`, data);

    // Update with server response
    set((state) => ({
      documents: state.documents.map(doc =>
        doc.id === id ? updated : doc
      )
    }));
  } catch (error) {
    // Revert on error
    set((state) => ({
      documents: state.documents.map(doc =>
        doc.id === id ? originalDoc : doc
      )
    }));
    throw error;
  }
},
```

---

**Remember:**
- Zustand is simple - don't overcomplicate it
- Use selective subscriptions for performance
- Keep stores focused on specific domains
- Handle loading and error states
- Clean up side effects (WebSockets, timers)
- Test store logic independently
- Use TypeScript for safety
