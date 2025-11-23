# Next.js 14 Patterns for DataTrack

## App Router Structure

### Folder Organization
```
app/
├── (auth)/                    # Route group (no URL segment)
│   ├── layout.tsx            # Auth layout
│   ├── login/
│   │   └── page.tsx
│   └── register/
│       └── page.tsx
├── (dashboard)/              # Protected routes group
│   ├── layout.tsx            # Dashboard layout with sidebar
│   ├── page.tsx              # Dashboard home
│   ├── documents/
│   │   ├── page.tsx          # Document list
│   │   ├── [id]/
│   │   │   ├── page.tsx      # Document detail
│   │   │   └── edit/
│   │   │       └── page.tsx  # Document edit
│   │   └── new/
│   │       └── page.tsx      # Create document
│   ├── search/
│   │   └── page.tsx
│   └── analytics/
│       └── page.tsx
├── api/                      # API routes
│   ├── auth/
│   │   └── login/
│   │       └── route.ts
│   ├── documents/
│   │   ├── route.ts          # GET /api/documents, POST /api/documents
│   │   ├── [id]/
│   │   │   └── route.ts      # GET /api/documents/:id
│   │   └── upload/
│   │       └── route.ts
│   └── search/
│       └── route.ts
├── globals.css
├── layout.tsx                # Root layout
└── not-found.tsx
```

## Server vs Client Components

### Server Component (Default)
Use for:
- Data fetching
- Accessing backend resources
- Keeping sensitive information on server
- Reducing client-side JavaScript
```typescript
// ✅ Server Component
// app/documents/page.tsx
import { getDocuments } from '@/lib/api/documents';

export default async function DocumentsPage() {
  // Data fetching happens on server
  const documents = await getDocuments();

  return (
    <div>
      <h1>Documents</h1>
      <DocumentList documents={documents} />
    </div>
  );
}
```

### Client Component
Use for:
- Interactivity (onClick, onChange, etc.)
- useState, useEffect, custom hooks
- Browser APIs (localStorage, window, etc.)
- Event listeners
```typescript
// ✅ Client Component
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function DocumentUpload() {
  const [file, setFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  return (
    <div>
      <input type="file" onChange={handleFileChange} />
      <Button onClick={handleUpload}>Upload</Button>
    </div>
  );
}
```

## Data Fetching Patterns

### Server-Side Fetching
```typescript
// ✅ Async Server Component
async function getData() {
  const res = await fetch('https://api.example.com/data', {
    // Optional: Revalidate every 60 seconds
    next: { revalidate: 60 }
  });

  if (!res.ok) {
    throw new Error('Failed to fetch data');
  }

  return res.json();
}

export default async function Page() {
  const data = await getData();
  return <div>{/* Use data */}</div>;
}
```

### Client-Side Fetching
```typescript
// ✅ Client Component with SWR/React Query
'use client';

import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function DocumentList() {
  const { data, error, isLoading } = useSWR('/api/documents', fetcher);

  if (isLoading) return <LoadingSkeleton />;
  if (error) return <ErrorState />;

  return <div>{/* Render data */}</div>;
}
```

## API Route Patterns

### GET Request
```typescript
// ✅ app/api/documents/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getDocuments } from '@/lib/services/document-service';

export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // Fetch data
    const documents = await getDocuments({ category, page, limit });

    return NextResponse.json({
      success: true,
      data: documents,
      pagination: {
        page,
        limit,
        total: documents.length
      }
    });
  } catch (error) {
    console.error('GET /api/documents error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}
```

### POST Request
```typescript
// ✅ app/api/documents/route.ts
export async function POST(request: NextRequest) {
  try {
    // Parse JSON body
    const body = await request.json();

    // Validate
    if (!body.title || !body.category) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create document
    const document = await createDocument(body);

    return NextResponse.json(
      { success: true, data: document },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/documents error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create document' },
      { status: 500 }
    );
  }
}
```

### Dynamic Route with Parameters
```typescript
// ✅ app/api/documents/[id]/route.ts
interface RouteContext {
  params: {
    id: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const document = await getDocumentById(params.id);

    if (!document) {
      return NextResponse.json(
        { success: false, error: 'Document not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: document
    });
  } catch (error) {
    console.error(`GET /api/documents/${params.id} error:`, error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch document' },
      { status: 500 }
    );
  }
}
```

### File Upload Route
```typescript
// ✅ app/api/documents/upload/route.ts
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'File too large' },
        { status: 400 }
      );
    }

    // Convert to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to S3
    const url = await uploadToS3(buffer, file.name);

    return NextResponse.json({
      success: true,
      data: { url, filename: file.name }
    });
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Upload failed' },
      { status: 500 }
    );
  }
}
```

## Layout Patterns

### Root Layout
```typescript
// ✅ app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'DataTrack - KMRL Document Automation',
  description: 'AI-powered document management for Kochi Metro',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
```

### Dashboard Layout with Sidebar
```typescript
// ✅ app/(dashboard)/layout.tsx
import { Sidebar } from '@/components/sidebar';
import { Header } from '@/components/header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
```

## Loading States

### Loading UI
```typescript
// ✅ app/documents/loading.tsx
export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="h-8 bg-gray-200 rounded animate-pulse w-1/4" />
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="h-40 bg-gray-200 rounded animate-pulse" />
        ))}
      </div>
    </div>
  );
}
```

### Suspense Boundaries
```typescript
// ✅ Streaming with Suspense
import { Suspense } from 'react';

export default function Page() {
  return (
    <div>
      <h1>Dashboard</h1>

      <Suspense fallback={<MetricsSkeleton />}>
        <Metrics />
      </Suspense>

      <Suspense fallback={<DocumentsSkeleton />}>
        <RecentDocuments />
      </Suspense>
    </div>
  );
}
```

## Error Handling

### Error UI
```typescript
// ✅ app/documents/error.tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Page error:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <h2 className="text-2xl font-bold mb-4">Something went wrong!</h2>
      <p className="text-gray-600 mb-4">{error.message}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
```

## Metadata Management

### Dynamic Metadata
```typescript
// ✅ app/documents/[id]/page.tsx
import { Metadata } from 'next';

interface Props {
  params: { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const document = await getDocument(params.id);

  return {
    title: `${document.title} - DataTrack`,
    description: document.summary,
  };
}

export default async function DocumentPage({ params }: Props) {
  const document = await getDocument(params.id);
  return <div>{/* Render document */}</div>;
}
```

## Middleware for Auth
```typescript
// ✅ middleware.ts (root level)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Check authentication
  const token = request.cookies.get('auth-token');

  if (!token && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/dashboard/:path*',
};
```

## Environment Variables
```typescript
// ✅ lib/config.ts
export const config = {
  // Public (accessible in browser)
  publicApiUrl: process.env.NEXT_PUBLIC_API_URL!,

  // Private (server-side only)
  databaseUrl: process.env.DATABASE_URL!,
  geminiApiKey: process.env.GEMINI_API_KEY!,
  awsAccessKey: process.env.AWS_ACCESS_KEY_ID!,

  // With defaults
  fileMaxSize: parseInt(process.env.FILE_MAX_SIZE || '10485760'),
};

// Type-safe access
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL: string;
      GEMINI_API_KEY: string;
      NEXT_PUBLIC_API_URL: string;
    }
  }
}
```

## Image Optimization
```typescript
// ✅ Using Next.js Image component
import Image from 'next/image';

export function DocumentThumbnail({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={200}
      height={150}
      className="rounded-lg object-cover"
      loading="lazy"
      placeholder="blur"
      blurDataURL="data:image/svg+xml;base64,..."
    />
  );
}
```

## Parallel Route Loading
```typescript
// ✅ app/(dashboard)/@analytics/page.tsx
export default async function AnalyticsSlot() {
  const analytics = await getAnalytics();
  return <AnalyticsDashboard data={analytics} />;
}

// ✅ app/(dashboard)/layout.tsx
export default function Layout({
  children,
  analytics,
}: {
  children: React.ReactNode;
  analytics: React.ReactNode;
}) {
  return (
    <div>
      {analytics}
      {children}
    </div>
  );
}
```

## Revalidation Strategies
```typescript
// ✅ Time-based revalidation
export const revalidate = 60; // Revalidate every 60 seconds

// ✅ On-demand revalidation
import { revalidatePath } from 'next/cache';

export async function updateDocument(id: string, data: any) {
  await updateDocumentInDB(id, data);
  revalidatePath(`/documents/${id}`);
  revalidatePath('/documents');
}
```

## Common Pitfalls

### ❌ Don't Do This
```typescript
// Using 'use client' unnecessarily
'use client';

export default function StaticPage() {
  return <div>No interactivity here</div>;
}

// Fetching on client when server would work
'use client';
import { useEffect, useState } from 'react';

export default function Page() {
  const [data, setData] = useState([]);
  useEffect(() => {
    fetch('/api/data').then(/* ... */);
  }, []);
}
```

### ✅ Do This Instead
```typescript
// Server component by default
export default function StaticPage() {
  return <div>No interactivity here</div>;
}

// Fetch on server
export default async function Page() {
  const data = await fetch('/api/data').then(r => r.json());
  return <div>{/* Use data */}</div>;
}
```
