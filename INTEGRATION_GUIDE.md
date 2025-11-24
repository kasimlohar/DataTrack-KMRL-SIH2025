# Frontend Integration Guide - DataTrack Backend

**Generated**: November 24, 2025
**For**: Smart India Hackathon 2025 - Team DataTrack
**Backend Health**: 6.5/10 (NOT demo-ready without fixes)

---

## 🎯 Quick Start (5 Minutes)

### 1. Install Dependencies
```bash
cd client
npm install
# Or if using bun
bun install
```

### 2. Configure Environment Variables
Create `client/.env.local`:
```env
# Backend API
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000

# Supabase (for direct client access if needed)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### 3. Start Backend Server
```bash
cd server
npm run dev
# Server starts on http://localhost:8000
```

### 4. Start Frontend
```bash
cd client
npm run dev
# Frontend starts on http://localhost:3000
```

### 5. Test Integration
Visit http://localhost:3000 and try logging in with test credentials (once auth is working).

---

## 📁 File Structure Overview

```
client/
├── types/api.ts                 # ✅ Complete TypeScript definitions
├── services/api-client.ts       # ✅ API client service
├── hooks/useAPI.ts              # ✅ React hooks for API calls
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx       # Login page
│   │   └── register/page.tsx    # Registration page
│   ├── (dashboard)/
│   │   ├── layout.tsx           # Dashboard layout with sidebar
│   │   ├── page.tsx             # Dashboard home (executive summary)
│   │   ├── documents/
│   │   │   ├── page.tsx         # Document list
│   │   │   ├── upload/page.tsx  # Upload page
│   │   │   └── [id]/page.tsx    # Document detail
│   │   ├── analytics/
│   │   │   └── page.tsx         # Analytics dashboard
│   │   └── notifications/
│   │       └── page.tsx         # Notifications center
│   └── api/                     # ⚠️ Optional: Next.js API routes (proxy)
├── components/
│   ├── ui/                      # Shadcn/UI components
│   ├── documents/
│   │   ├── document-upload.tsx
│   │   ├── document-list.tsx
│   │   ├── document-card.tsx
│   │   └── document-viewer.tsx
│   ├── analytics/
│   │   ├── executive-dashboard.tsx
│   │   ├── performance-charts.tsx
│   │   └── compliance-tracker.tsx
│   └── notifications/
│       ├── notification-bell.tsx
│       └── notification-list.tsx
└── lib/
    └── utils.ts                 # Utility functions
```

---

## 🔌 Integration Methods

### Method 1: Direct API Calls (Recommended for Hackathon)
**Pros**: Simple, fast to implement
**Cons**: CORS issues if not configured

```typescript
// Example: Login page
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/services/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await apiClient.auth.login({ email, password });
      toast.success('Login successful!');
      router.push('/dashboard');
    } catch (error) {
      toast.error(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin}>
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

### Method 2: Using React Hooks (Best for Complex Pages)
**Pros**: Automatic loading/error states, caching
**Cons**: Slightly more code

```typescript
// Example: Documents page with hooks
'use client';

import { useDocuments } from '@/hooks/useAPI';
import { DocumentCard } from '@/components/documents/document-card';
import { Skeleton } from '@/components/ui/skeleton';

export default function DocumentsPage() {
  const { documents, loading, error, refetch } = useDocuments({
    limit: 20,
    sortBy: 'created_at',
    sortOrder: 'desc'
  });

  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">{error.message}</p>
        <Button onClick={refetch}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4">
      {documents.map(doc => (
        <DocumentCard key={doc.id} document={doc} />
      ))}
    </div>
  );
}
```

---

## 🚀 Common Integration Patterns

### Pattern 1: Document Upload with Progress
```typescript
'use client';

import { useState } from 'react';
import { useDocumentUpload } from '@/hooks/useAPI';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

export function DocumentUploadForm() {
  const { upload, loading, progress, error } = useDocumentUpload();
  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!file) return;

    try {
      const document = await upload(file, {
        title: file.name,
        category: 'ENGINEERING',
        department: 'Engineering'
      });

      toast.success('Document uploaded successfully!');
      // Navigate to document page
      router.push(`/documents/${document.id}`);
    } catch (err) {
      toast.error('Upload failed');
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        accept=".pdf,.doc,.docx,.jpg,.png"
      />

      {loading && (
        <div className="mt-4">
          <Progress value={progress} />
          <p className="text-sm text-muted-foreground mt-2">
            Uploading... {progress}%
          </p>
        </div>
      )}

      <Button
        onClick={handleUpload}
        disabled={!file || loading}
      >
        Upload Document
      </Button>
    </div>
  );
}
```

### Pattern 2: Real-time Notifications
```typescript
'use client';

import { useNotifications, useWebSocket } from '@/hooks/useAPI';
import { Bell } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useEffect } from 'react';

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, refetch } = useNotifications({
    unreadOnly: true,
    limit: 10
  });

  const { subscribe } = useWebSocket();

  useEffect(() => {
    // Listen for new notifications via WebSocket
    const unsubscribe = subscribe('notification', (data) => {
      refetch(); // Refresh notifications
      toast.info(data.title);
    });

    return unsubscribe;
  }, [subscribe, refetch]);

  return (
    <div className="relative">
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <Badge className="absolute -top-2 -right-2">
          {unreadCount}
        </Badge>
      )}
    </div>
  );
}
```

### Pattern 3: Protected Routes
```typescript
// app/(dashboard)/layout.tsx
'use client';

import { useAuth } from '@/hooks/useAPI';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-screen">
      <Sidebar user={user} />
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
```

### Pattern 4: Search with Debounce
```typescript
'use client';

import { useState } from 'react';
import { useSearch, useDebounce } from '@/hooks/useAPI';
import { Input } from '@/components/ui/input';

export function DocumentSearch() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 500);
  const { search, results, loading } = useSearch();

  useEffect(() => {
    if (debouncedQuery) {
      search({ query: debouncedQuery });
    }
  }, [debouncedQuery]);

  return (
    <div>
      <Input
        type="search"
        placeholder="Search documents..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {loading && <p>Searching...</p>}

      <div className="mt-4">
        {results.map(doc => (
          <DocumentCard key={doc.id} document={doc} />
        ))}
      </div>
    </div>
  );
}
```

### Pattern 5: Analytics Dashboard
```typescript
'use client';

import { useExecutiveDashboard, useQuickSummary } from '@/hooks/useAPI';
import { Card } from '@/components/ui/card';
import { BarChart, FileText, AlertTriangle, CheckCircle } from 'lucide-react';

export default function AnalyticsPage() {
  const { dashboard, loading } = useExecutiveDashboard({
    startDate: '2025-01-01',
    endDate: '2025-12-31'
  });

  const { summary } = useQuickSummary();

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Total Documents"
          value={summary?.totalDocuments || 0}
          icon={<FileText />}
        />
        <StatCard
          title="Pending Review"
          value={summary?.pendingReview || 0}
          icon={<AlertTriangle />}
        />
        <StatCard
          title="Compliance Rate"
          value={`${dashboard?.complianceRate || 0}%`}
          icon={<CheckCircle />}
        />
        <StatCard
          title="Processing Time"
          value={`${dashboard?.avgProcessingTime || 0}s`}
          icon={<BarChart />}
        />
      </div>

      {/* Charts */}
      <Card>
        <h3>Document Volume by Category</h3>
        <CategoryChart data={dashboard?.categoryBreakdown} />
      </Card>
    </div>
  );
}
```

---

## ⚠️ Critical Issues & Workarounds

### Issue 1: Document Upload Endpoint Missing
**Status**: 🔴 P0 - BLOCKS DEMO
**Impact**: Cannot upload documents

**Temporary Workaround** (Frontend-only demo):
```typescript
// Mock upload for demo
const mockUpload = async (file: File) => {
  await new Promise(resolve => setTimeout(resolve, 2000));
  return {
    id: crypto.randomUUID(),
    title: file.name,
    category: 'ENGINEERING',
    status: 'PENDING',
    uploadedBy: currentUser.id,
    createdAt: new Date().toISOString()
  };
};
```

**Permanent Fix** (Backend team):
See `FIXES.md` - Fix #1 (Implement document upload endpoint)

### Issue 2: Search Endpoint Missing
**Status**: 🔴 P0 - BLOCKS DEMO
**Impact**: Cannot search documents

**Temporary Workaround**:
```typescript
// Client-side search on loaded documents
const searchLocal = (documents: Document[], query: string) => {
  return documents.filter(doc =>
    doc.title.toLowerCase().includes(query.toLowerCase()) ||
    doc.content?.toLowerCase().includes(query.toLowerCase())
  );
};
```

**Permanent Fix**: See `FIXES.md` - Fix #6

### Issue 3: CORS Errors
**Status**: 🟡 P1 - IMPACTS JUDGING
**Impact**: API calls fail in browser

**Fix** (Backend - `server/src/index.ts`):
```typescript
app.use(cors({
  origin: ['http://localhost:3000', 'https://your-vercel-domain.vercel.app'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### Issue 4: WebSocket Connection Fails
**Status**: 🟡 P1
**Impact**: Real-time notifications don't work

**Temporary Workaround**:
```typescript
// Poll for new notifications every 30 seconds
useEffect(() => {
  const interval = setInterval(() => {
    refetchNotifications();
  }, 30000);
  return () => clearInterval(interval);
}, []);
```

---

## 🎨 UI Component Examples

### Document Card
```typescript
// components/documents/document-card.tsx
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, Calendar, User } from 'lucide-react';
import type { Document } from '@/types/api';

interface DocumentCardProps {
  document: Document;
  onClick?: () => void;
}

export function DocumentCard({ document, onClick }: DocumentCardProps) {
  return (
    <Card
      className="p-4 cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold">{document.title}</h3>
        </div>
        <Badge variant={document.status === 'APPROVED' ? 'success' : 'warning'}>
          {document.status}
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
        {document.content?.substring(0, 150)}...
      </p>

      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <User className="w-3 h-3" />
          {document.uploadedBy}
        </div>
        <div className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {new Date(document.createdAt).toLocaleDateString()}
        </div>
      </div>
    </Card>
  );
}
```

### Loading Skeleton
```typescript
// components/ui/document-skeleton.tsx
import { Skeleton } from '@/components/ui/skeleton';

export function DocumentCardSkeleton() {
  return (
    <div className="border rounded-lg p-4 space-y-3">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <div className="flex gap-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}
```

---

## 🧪 Testing Integration

### Test Checklist
```typescript
// __tests__/integration.test.ts
import { apiClient } from '@/services/api-client';

describe('API Integration', () => {
  it('should login successfully', async () => {
    const response = await apiClient.auth.login({
      email: 'test@kmrl.gov.in',
      password: 'TestPassword123!'
    });
    expect(response.token).toBeDefined();
  });

  it('should fetch documents', async () => {
    const response = await apiClient.documents.list({ limit: 10 });
    expect(Array.isArray(response.documents)).toBe(true);
  });

  it('should handle errors gracefully', async () => {
    await expect(
      apiClient.auth.login({ email: 'invalid', password: 'wrong' })
    ).rejects.toThrow();
  });
});
```

### Manual Testing
```bash
# 1. Start backend
cd server && npm run dev

# 2. Test endpoints with curl
curl http://localhost:8000/api/health

# 3. Test authentication
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kmrl.gov.in","password":"Admin@123"}'

# 4. Test with token
curl http://localhost:8000/api/analytics/summary \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🔐 Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant DB as Database

    U->>F: Enter credentials
    F->>A: POST /api/auth/login
    A->>DB: Verify credentials
    DB-->>A: User data
    A-->>F: JWT token + user
    F->>F: Store token in localStorage
    F->>A: GET /api/auth/me (with token)
    A-->>F: User profile
    F-->>U: Redirect to dashboard
```

### Implementation
```typescript
// 1. Login
const { user, login } = useAuth();

await login({ email, password });
// Token automatically stored in localStorage

// 2. All subsequent requests include token
const documents = await apiClient.documents.list();
// Authorization: Bearer {token} added automatically

// 3. Logout
await logout();
// Token removed from localStorage
```

---

## 📊 Data Flow Diagrams

### Document Upload Flow
```
User selects file
    ↓
File uploaded with metadata
    ↓
Backend receives upload (⚠️ NOT IMPLEMENTED)
    ↓
File stored in S3 (⚠️ storageService.ts empty)
    ↓
OCR extracts text (✅ IMPLEMENTED)
    ↓
AI classifies document (✅ IMPLEMENTED)
    ↓
AI extracts entities (✅ IMPLEMENTED)
    ↓
Document saved to database (⚠️ documentService.ts empty)
    ↓
Notification sent (✅ IMPLEMENTED)
    ↓
Frontend receives success response
```

### Search Flow
```
User enters query
    ↓
Debounced search (500ms)
    ↓
API call to /api/search (⚠️ NOT IMPLEMENTED)
    ↓
Semantic search with embeddings (⚠️ NOT IMPLEMENTED)
    ↓
Results returned
    ↓
Results displayed
```

---

## 🎯 Demo-Ready Checklist

### Pre-Demo Setup (2 hours before)
- [ ] Backend running without errors
- [ ] Database seeded with sample data
- [ ] All environment variables set
- [ ] CORS configured for frontend domain
- [ ] WebSocket connection tested
- [ ] At least 3 test user accounts created
- [ ] 20+ sample documents uploaded (use seed script)

### Features to Demonstrate
**✅ Working Now**:
- [ ] User login/logout
- [ ] Analytics dashboard (beautiful charts)
- [ ] Notifications (mark as read/unread)
- [ ] User profile view

**⚠️ Need Fixes** (see FIXES.md):
- [ ] Document upload with progress
- [ ] Document search (semantic + keyword)
- [ ] Document classification
- [ ] Document routing
- [ ] Compliance tracking

### Backup Plan (if API fails)
```typescript
// Use mock data for demo
import { mockDocuments } from '@/data/mock';

const { documents, loading } = useMemo(() => ({
  documents: mockDocuments,
  loading: false
}), []);
```

---

## 🚨 Error Handling

### Global Error Boundary
```typescript
// app/error.tsx
'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h2 className="text-2xl font-bold mb-4">Something went wrong!</h2>
      <p className="text-muted-foreground mb-4">{error.message}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
```

### API Error Toast
```typescript
import { toast } from 'sonner';

try {
  await apiClient.documents.upload(file);
} catch (error) {
  if (error.status === 401) {
    toast.error('Session expired. Please login again.');
    router.push('/login');
  } else if (error.status === 413) {
    toast.error('File too large. Maximum size is 10MB.');
  } else if (error.status === 500) {
    toast.error('Server error. Please try again later.');
  } else {
    toast.error(error.message || 'An error occurred');
  }
}
```

---

## 🎨 Bilingual Support (English + Malayalam)

### Translation Structure
```typescript
// lib/translations.ts
export const translations = {
  en: {
    upload: 'Upload Document',
    search: 'Search documents',
    notifications: 'Notifications',
    dashboard: 'Dashboard',
  },
  ml: {
    upload: 'ഡോക്യുമെന്റ് അപ്‌ലോഡ് ചെയ്യുക',
    search: 'ഡോക്യുമെന്റുകൾ തിരയുക',
    notifications: 'അറിയിപ്പുകൾ',
    dashboard: 'ഡാഷ്ബോർഡ്',
  }
};

// Usage in components
import { useTranslation } from '@/hooks/useTranslation';

export function DocumentUpload() {
  const { t } = useTranslation();

  return <Button>{t('upload')}</Button>;
}
```

---

## 📞 Support & Troubleshooting

### Common Issues

**"Network Error" / "Failed to fetch"**
- ✅ Check backend is running: `curl http://localhost:8000/api/health`
- ✅ Check CORS configuration in `server/src/index.ts`
- ✅ Check `NEXT_PUBLIC_API_URL` in `.env.local`

**"Unauthorized" errors**
- ✅ Check token in localStorage: `localStorage.getItem('token')`
- ✅ Try logging in again
- ✅ Check token expiration in JWT middleware

**"404 Not Found" on API calls**
- ✅ Check endpoint exists in `server/src/routes/`
- ✅ Check route is mounted in `server/src/index.ts`
- ✅ See BACKEND_AUDIT_REPORT.md for implemented endpoints

**Upload fails with "500 Internal Server Error"**
- ⚠️ Upload endpoint NOT IMPLEMENTED (see FIXES.md #1)
- Use workaround: Mock upload for demo

### Debug Mode
```typescript
// Enable API debugging
apiClient.enableDebug(); // Logs all requests/responses

// Check WebSocket connection
const ws = useWebSocket();
console.log('WebSocket connected:', ws.connected);
```

---

## 🏁 Next Steps

### Immediate (Frontend Team)
1. ✅ Copy files: `types/api.ts`, `services/api-client.ts`, `hooks/useAPI.ts`
2. ✅ Configure environment variables
3. ✅ Test authentication flow
4. ✅ Build login/register pages
5. ✅ Build dashboard layout
6. ⚠️ Use mock data for document upload (backend not ready)

### Backend Team (CRITICAL - See FIXES.md)
1. 🔴 Implement document upload endpoint (P0)
2. 🔴 Implement storage service (S3/Supabase) (P0)
3. 🔴 Connect AI services to upload flow (P0)
4. 🔴 Implement search endpoint (P0)
5. 🟡 Fix CORS issues (P1)
6. 🟡 Add error handling middleware (P1)

### Pre-Demo (Both Teams)
1. ✅ Seed database with sample data
2. ✅ Test all user flows
3. ✅ Prepare backup demo data (if API fails)
4. ✅ Video recording of working features
5. ✅ Screenshots for presentation

---

## 📚 Additional Resources

- **Backend Audit**: `BACKEND_AUDIT_REPORT.md`
- **Issue Fixes**: `FIXES.md`
- **Demo Checklist**: `DEMO_CHECKLIST.md`
- **API Routes**: `docs/api-routes.md`
- **Database Schema**: `docs/database-schema.md`
- **Tech Stack**: `docs/tech-stack.md`

---

**Last Updated**: November 24, 2025
**Status**: Frontend integration code READY ✅ | Backend fixes NEEDED 🔴
**Demo Readiness**: 52% (see BACKEND_AUDIT_REPORT.md)

**For Questions**: Refer to backend team or check FIXES.md for implementation guidance.
