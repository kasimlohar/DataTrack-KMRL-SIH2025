# React Component Patterns with Next.js 14 & Shadcn/UI

## Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Main dashboard
│   │   ├── documents/
│   │   │   ├── page.tsx          # Documents list
│   │   │   └── [id]/page.tsx     # Document detail
│   │   └── analytics/page.tsx
│   ├── layout.tsx                 # Root layout
│   └── globals.css
├── components/
│   ├── ui/                        # Shadcn components (auto-generated)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   ├── documents/
│   │   ├── DocumentCard.tsx
│   │   ├── DocumentUploader.tsx
│   │   ├── DocumentList.tsx
│   │   └── DocumentFilters.tsx
│   ├── dashboard/
│   │   ├── MetricsCard.tsx
│   │   ├── RecentActivity.tsx
│   │   └── QuickActions.tsx
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   └── PageContainer.tsx
│   └── shared/
│       ├── LoadingSpinner.tsx
│       ├── ErrorBoundary.tsx
│       └── EmptyState.tsx
└── hooks/
    ├── useDocuments.ts
    ├── useAuth.ts
    └── useToast.ts
```

## Component Naming Conventions

- **Components**: PascalCase (e.g., `DocumentCard.tsx`)
- **Files**: Match component name
- **Hooks**: camelCase with `use` prefix (e.g., `useDocuments.ts`)
- **Utils**: camelCase (e.g., `formatDate.ts`)

## Server vs Client Components

### Server Components (Default in Next.js 14)
```typescript
// app/(dashboard)/documents/page.tsx
// No 'use client' directive = Server Component

import { DocumentList } from '@/components/documents/DocumentList';
import { supabaseAdmin } from '@/lib/supabase/server';

export default async function DocumentsPage() {
  // Data fetching on server
  const { data: documents } = await supabaseAdmin
    .from('document')
    .select('*')
    .limit(20);

  return (
    <div className="container py-6">
      <h1 className="text-3xl font-bold mb-6">Documents</h1>
      <DocumentList initialDocuments={documents || []} />
    </div>
  );
}
```

### Client Components (Interactive)
```typescript
// components/documents/DocumentList.tsx
'use client';

import { useState } from 'react';
import { Document } from '@/types/database.types';
import { DocumentCard } from './DocumentCard';
import { Button } from '@/components/ui/button';

interface DocumentListProps {
  initialDocuments: Document[];
}

export function DocumentList({ initialDocuments }: DocumentListProps) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [loading, setLoading] = useState(false);

  async function loadMore() {
    setLoading(true);
    // Fetch more documents
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      {documents.map((doc) => (
        <DocumentCard key={doc.id} document={doc} />
      ))}

      <Button onClick={loadMore} disabled={loading}>
        {loading ? 'Loading...' : 'Load More'}
      </Button>
    </div>
  );
}
```

## Standard Component Pattern

### Basic Component Template
```typescript
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

// Props interface
interface ComponentNameProps {
  title: string;
  onAction?: () => void;
  className?: string;
}

// Component with TypeScript
export function ComponentName({
  title,
  onAction,
  className
}: ComponentNameProps) {
  // State
  const [isActive, setIsActive] = useState(false);

  // Event handlers
  const handleClick = () => {
    setIsActive(!isActive);
    onAction?.();
  };

  // Render
  return (
    <Card className={className}>
      <h2>{title}</h2>
      <Button onClick={handleClick}>
        {isActive ? 'Active' : 'Inactive'}
      </Button>
    </Card>
  );
}
```

## Data Fetching Patterns

### Using Custom Hook
```typescript
// hooks/useDocuments.ts
'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api/client';
import { Document } from '@/types/database.types';

export function useDocuments(category?: string) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDocuments();
  }, [category]);

  async function loadDocuments() {
    try {
      setLoading(true);
      setError(null);

      const data = await apiClient.get('/documents', {
        category: category || ''
      });

      setDocuments(data.documents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  async function createDocument(data: Partial<Document>) {
    try {
      const newDoc = await apiClient.post('/documents', data);
      setDocuments((prev) => [newDoc, ...prev]);
      return newDoc;
    } catch (err) {
      throw err;
    }
  }

  return {
    documents,
    loading,
    error,
    refresh: loadDocuments,
    createDocument
  };
}

// Usage in component
export function DocumentListContainer() {
  const { documents, loading, error, createDocument } = useDocuments('ENGINEERING');

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div>
      {documents.map(doc => <DocumentCard key={doc.id} document={doc} />)}
    </div>
  );
}
```

## Form Handling with React Hook Form

```typescript
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Validation schema
const documentSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  category: z.enum([
    'ENGINEERING',
    'MAINTENANCE',
    'SAFETY',
    'FINANCIAL',
    'REGULATORY',
    'HR',
    'LEGAL',
    'OPERATIONAL'
  ]),
  priority_score: z.number().int().min(1).max(10),
});

type DocumentFormValues = z.infer<typeof documentSchema>;

interface DocumentFormProps {
  onSubmit: (data: DocumentFormValues) => Promise<void>;
  defaultValues?: Partial<DocumentFormValues>;
}

export function DocumentForm({ onSubmit, defaultValues }: DocumentFormProps) {
  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentSchema),
    defaultValues: {
      title: '',
      category: 'ENGINEERING',
      priority_score: 5,
      ...defaultValues,
    },
  });

  const handleSubmit = async (data: DocumentFormValues) => {
    try {
      await onSubmit(data);
      form.reset();
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Document Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter document title" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="ENGINEERING">Engineering</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="SAFETY">Safety</SelectItem>
                  <SelectItem value="FINANCIAL">Financial</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="priority_score"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Priority (1-10)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  {...field}
                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Submitting...' : 'Submit'}
        </Button>
      </form>
    </Form>
  );
}
```

## File Upload Component

```typescript
'use client';

import { useState, useRef } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api/client';

export function DocumentUploader({ onUploadComplete }: {
  onUploadComplete?: (documentId: string) => void
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    setProgress(0);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Upload file
        const document = await apiClient.uploadFile('/documents/upload', file);

        // Update progress
        setProgress(((i + 1) / files.length) * 100);

        onUploadComplete?.(document.id);
      }

      toast({
        title: 'Success',
        description: `${files.length} file(s) uploaded successfully`,
      });

      setFiles([]);
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <Card className="p-6">
      {/* Drop Zone */}
      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files) {
            const droppedFiles = Array.from(e.dataTransfer.files);
            setFiles((prev) => [...prev, ...droppedFiles]);
          }
        }}
      >
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <p className="text-sm text-gray-600">
          Click to upload or drag and drop
        </p>
        <p className="text-xs text-gray-500 mt-1">
          PDF, DOC, DOCX, XLS, XLSX, PNG, JPG (max 10MB)
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          {files.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
            >
              <div className="flex items-center space-x-3">
                <FileText className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeFile(index)}
                disabled={uploading}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {uploading && (
            <Progress value={progress} className="mt-2" />
          )}

          <Button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full mt-4"
          >
            {uploading ? 'Uploading...' : `Upload ${files.length} file(s)`}
          </Button>
        </div>
      )}
    </Card>
  );
}
```

## Loading States

### Loading Spinner
```typescript
// components/shared/LoadingSpinner.tsx
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  message?: string;
}

export function LoadingSpinner({ size = 'md', message }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Loader2 className={`${sizeClasses[size]} animate-spin text-primary`} />
      {message && (
        <p className="mt-2 text-sm text-gray-600">{message}</p>
      )}
    </div>
  );
}
```

### Skeleton Loader
```typescript
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';

export function DocumentCardSkeleton() {
  return (
    <Card className="p-4">
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex space-x-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-16" />
        </div>
      </div>
    </Card>
  );
}

// Usage
export function DocumentList() {
  const { documents, loading } = useDocuments();

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <DocumentCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return <div>{/* Render documents */}</div>;
}
```

## Error Handling

### Error Boundary
```typescript
'use client';

import { Component, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
          <p className="text-gray-600 mb-4 text-center max-w-md">
            {this.state.error?.message || 'An unexpected error occurred'}
          </p>
          <Button
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### Error Message Component
```typescript
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ErrorMessageProps {
  message: string;
  title?: string;
  onRetry?: () => void;
}

export function ErrorMessage({ message, title, onRetry }: ErrorMessageProps) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{title || 'Error'}</AlertTitle>
      <AlertDescription className="flex items-center justify-between">
        <span>{message}</span>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
```

## Empty States

```typescript
import { FileText, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="rounded-full bg-gray-100 p-6 mb-4">
        {icon || <FileText className="h-12 w-12 text-gray-400" />}
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-600 text-center max-w-sm mb-6">{description}</p>
      {action && (
        <Button onClick={action.onClick}>
          <Plus className="h-4 w-4 mr-2" />
          {action.label}
        </Button>
      )}
    </div>
  );
}
```

## Modal/Dialog Pattern

```typescript
'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DocumentForm } from './DocumentForm';

export function CreateDocumentDialog() {
  const [open, setOpen] = useState(false);

  const handleSubmit = async (data: any) => {
    try {
      await apiClient.post('/documents', data);
      setOpen(false);
      // Refresh list or show toast
    } catch (error) {
      console.error('Failed to create document:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Create Document</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create New Document</DialogTitle>
          <DialogDescription>
            Fill in the details to create a new document
          </DialogDescription>
        </DialogHeader>
        <DocumentForm onSubmit={handleSubmit} />
      </DialogContent>
    </Dialog>
  );
}
```

## Performance Optimization

### Memoization
```typescript
'use client';

import { memo, useMemo, useCallback } from 'react';
import { DocumentCard } from './DocumentCard';

// Memoize expensive component
export const DocumentCardMemo = memo(DocumentCard, (prev, next) => {
  return prev.document.id === next.document.id &&
         prev.document.updated_at === next.document.updated_at;
});

// Memoize expensive calculations
function DocumentList({ documents }: { documents: Document[] }) {
  const sortedDocuments = useMemo(() => {
    return [...documents].sort((a, b) =>
      b.priority_score - a.priority_score
    );
  }, [documents]);

  const handleDocumentClick = useCallback((id: string) => {
    router.push(`/documents/${id}`);
  }, [router]);

  return (
    <div>
      {sortedDocuments.map(doc => (
        <DocumentCardMemo
          key={doc.id}
          document={doc}
          onClick={handleDocumentClick}
        />
      ))}
    </div>
  );
}
```

---

**Remember:**
- Use 'use client' only when necessary (interactivity, hooks, browser APIs)
- Prefer server components for data fetching
- Always add loading and error states
- Use Shadcn/UI components for consistency
- Implement proper TypeScript types
- Memoize expensive operations
- Handle edge cases (empty states, errors)
- Make components reusable and composable
