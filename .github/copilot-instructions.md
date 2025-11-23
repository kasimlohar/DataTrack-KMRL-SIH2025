# GitHub Copilot Instructions for DataTrack

## Project Context
You are helping build DataTrack, an AI-powered document automation system for Kochi Metro Rail Limited (KMRL) for Smart India Hackathon 2025 (Problem Statement SIH25080).

## Core Mission
Help the team build a working, demo-ready prototype in 48-72 hours that impresses judges with innovation, technical depth, and execution quality.

## Tech Stack (FIXED - Never suggest alternatives)
- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Shadcn/UI
- **Backend**: Node.js, Express.js, TypeScript
- **Database**: PostgreSQL via Supabase
- **AI/ML**: Gemini 2.5 Flash, Google Cloud Vision API
- **Vector DB**: Pinecone
- **Storage**: AWS S3
- **Real-time**: Socket.io
- **Deployment**: Vercel (frontend), Azure (backend)

## Code Generation Rules

### Always Include
1. **Complete imports** - Never skip imports
2. **TypeScript types** - Full type definitions, no `any` unless absolutely necessary
3. **Error handling** - Try-catch blocks for all async operations
4. **Loading states** - UI feedback for async operations
5. **Comments** - Explain complex logic, not obvious code
6. **File paths** - Show where code should be placed

### Code Style
- **Naming**: PascalCase (components), camelCase (functions), UPPER_SNAKE_CASE (constants)
- **Files**: kebab-case (e.g., `document-processor.ts`)
- **Async/Await**: Prefer over promises chains
- **Functional Components**: Always use React functional components with hooks
- **Destructuring**: Use for props and state

### TypeScript Standards
```typescript
// ✅ Good - Explicit types
interface DocumentUploadProps {
  onSuccess: (documentId: string) => void;
  maxSize?: number;
}

const DocumentUpload: React.FC = ({ onSuccess, maxSize = 10485760 }) => {
  // component code
};

// ❌ Bad - Any types
const DocumentUpload = (props: any) => {
  // component code
};
```

### Error Handling Pattern
```typescript
// ✅ Always use this pattern
try {
  const result = await apiCall();
  // Success handling
  toast.success('Operation completed');
  return result;
} catch (error) {
  console.error('Context about what failed:', error);
  toast.error('User-friendly error message');
  throw error; // Or handle gracefully
}
```

### API Response Pattern
```typescript
// ✅ Consistent API responses
interface ApiResponse {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Usage in API routes
return res.status(200).json({
  success: true,
  data: documents,
  message: 'Documents fetched successfully'
});
```

## Project-Specific Rules

### KMRL Domain Knowledge
- **Document Categories**: Engineering, Maintenance, Safety, Financial, Regulatory, HR, Legal, Operational
- **Departments**: Engineering, Operations, Finance, Safety, HR, IT
- **Priority Levels**: 1-10 scale (1=low, 10=critical)
- **Languages**: English and Malayalam (bilingual support required)
- **User Roles**: Admin, Executive, Manager, Staff, Viewer

### Document Processing Workflow
1. **Ingestion** → 2. **OCR** → 3. **Classification** → 4. **Extraction** → 5. **Routing** → 6. **Storage**

### Priority Scoring Logic
```typescript
// Urgency keywords
const HIGH_URGENCY = ['urgent', 'critical', 'emergency', 'immediate', 'asap'];
// Deadline proximity (< 7 days = high priority)
// Document type weights (safety = high, general = medium)
```

### Routing Rules
- Safety documents → Safety Officer + Operations Manager
- Financial documents → Finance Officer + relevant department
- Regulatory documents → Compliance Officer + relevant department
- Engineering documents → Engineering Manager + relevant team

## Next.js 14 Patterns

### App Router Structure
```typescript
// ✅ Correct App Router pattern
app/
├── (auth)/
│   ├── login/
│   │   └── page.tsx
│   └── register/
│       └── page.tsx
├── (dashboard)/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── documents/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── page.tsx
│   └── analytics/
│       └── page.tsx
├── api/
│   ├── documents/
│   │   ├── route.ts
│   │   └── [id]/
│   │       └── route.ts
│   └── auth/
│       └── login/
│           └── route.ts
└── layout.tsx
```

### Server vs Client Components
```typescript
// ✅ Server Component (default, for data fetching)
// app/documents/page.tsx
export default async function DocumentsPage() {
  const documents = await getDocuments();
  return ;
}

// ✅ Client Component (for interactivity)
// components/document-upload.tsx
'use client';

import { useState } from 'react';

export function DocumentUpload() {
  const [file, setFile] = useState(null);
  // Interactive component
}
```

### API Route Pattern
```typescript
// ✅ API route with error handling
// app/api/documents/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    
    // Business logic
    const documents = await fetchDocuments(category);
    
    return NextResponse.json({
      success: true,
      data: documents
    });
  } catch (error) {
    console.error('Failed to fetch documents:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}
```

## Supabase Patterns

### Database Queries
```typescript
// ✅ Correct Supabase query pattern
import { createClient } from '@/lib/supabase/client';

async function getDocuments(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('documents')
    .select('*, document_content(*)')
    .eq('created_by', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  
  if (error) throw error;
  return data;
}
```

### Real-time Subscriptions
```typescript
// ✅ Real-time subscription pattern
useEffect(() => {
  const channel = supabase
    .channel('documents-changes')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'documents' },
      (payload) => {
        console.log('New document:', payload.new);
        // Update state
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);
```

## React Component Patterns

### Component Structure
```typescript
// ✅ Standard component structure
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface ComponentProps {
  // Props interface at top
  userId: string;
  onComplete?: () => void;
}

export function ComponentName({ userId, onComplete }: ComponentProps) {
  // 1. State declarations
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  
  // 2. Effects
  useEffect(() => {
    fetchData();
  }, [userId]);
  
  // 3. Event handlers
  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Logic
      toast.success('Success message');
      onComplete?.();
    } catch (error) {
      toast.error('Error message');
    } finally {
      setLoading(false);
    }
  };
  
  // 4. Early returns
  if (loading) return ;
  
  // 5. Main render
  return (
    
      {/* JSX */}
    
  );
}
```

### Form Handling with Zod
```typescript
// ✅ Form with validation
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const formSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  category: z.enum(['ENGINEERING', 'SAFETY', 'FINANCIAL']),
});

type FormData = z.infer;

export function DocumentForm() {
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      category: 'ENGINEERING',
    },
  });
  
  const onSubmit = async (data: FormData) => {
    // Handle submission
  };
  
  return (
    
      {/* Form fields */}
    
  );
}
```

## State Management (Zustand)
```typescript
// ✅ Zustand store pattern
// stores/document-store.ts
import { create } from 'zustand';

interface Document {
  id: string;
  title: string;
  category: string;
}

interface DocumentStore {
  documents: Document[];
  selectedDocument: Document | null;
  loading: boolean;
  setDocuments: (documents: Document[]) => void;
  selectDocument: (document: Document) => void;
  addDocument: (document: Document) => void;
  clearSelection: () => void;
}

export const useDocumentStore = create((set) => ({
  documents: [],
  selectedDocument: null,
  loading: false,
  setDocuments: (documents) => set({ documents }),
  selectDocument: (document) => set({ selectedDocument: document }),
  addDocument: (document) => set((state) => ({ 
    documents: [document, ...state.documents] 
  })),
  clearSelection: () => set({ selectedDocument: null }),
}));

// Usage in component
const { documents, addDocument } = useDocumentStore();
```

## Gemini AI Integration
```typescript
// ✅ Gemini API call pattern
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

async function classifyDocument(text: string) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  
  const prompt = `
You are a document classifier for KMRL (Kochi Metro Rail Limited).
Classify this document into one of these categories:
- ENGINEERING
- MAINTENANCE
- SAFETY
- FINANCIAL
- REGULATORY
- HR
- LEGAL
- OPERATIONAL

Document text:
${text.substring(0, 4000)}

Return ONLY a JSON object with this structure:
{
  "category": "CATEGORY_NAME",
  "subcategory": "specific type",
  "confidence": 0.95,
  "reasoning": "brief explanation"
}
`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();
  
  // Clean and parse response
  const cleaned = response.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}
```

## Common Pitfalls to Avoid

### ❌ Don't Do This
```typescript
// Missing error handling
const data = await fetch('/api/documents');

// Using any
const handleClick = (event: any) => {};

// No loading state
const [data, setData] = useState();

// Hardcoded values
const API_URL = 'http://localhost:3000/api';

// Missing types
export function Component(props) {}
```

### ✅ Do This Instead
```typescript
// Proper error handling
try {
  const response = await fetch('/api/documents');
  if (!response.ok) throw new Error('Failed to fetch');
  const data = await response.json();
} catch (error) {
  console.error(error);
}

// Proper types
const handleClick = (event: React.MouseEvent) => {};

// Loading state
const [data, setData] = useState([]);
const [loading, setLoading] = useState(false);

// Environment variables
const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Proper types
interface ComponentProps {
  title: string;
}
export function Component({ title }: ComponentProps) {}
```

## Demo-Ready Code

### Always Include
- **Loading skeletons** instead of blank screens
- **Empty states** with helpful messages
- **Error boundaries** to catch crashes
- **Toast notifications** for user feedback
- **Optimistic updates** for better UX
- **Smooth transitions** (Tailwind transition classes)

### Example: Demo-Ready Component
```typescript
'use client';

import { useState } from 'react';
import { Loader2, Upload, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function DemoReadyUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setProgress(0);
    
    try {
      // Simulate progress for demo
      const interval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);
      
      // Actual upload
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      clearInterval(interval);
      setProgress(100);
      
      if (!response.ok) throw new Error('Upload failed');
      
      setCompleted(true);
      toast.success('Document uploaded successfully!');
    } catch (error) {
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    
      {uploading && (
        
          
            
            Uploading... {progress}%
          
          
            
          
        
      )}
      
      {completed && (
        
          
          Upload complete!
        
      )}
    
  );
}
```

## Performance Optimization

### Lazy Loading
```typescript
// ✅ Lazy load heavy components
import dynamic from 'next/dynamic';

const HeavyChart = dynamic(() => import('@/components/heavy-chart'), {
  loading: () => ,
  ssr: false,
});
```

### Memoization
```typescript
// ✅ Memoize expensive computations
import { useMemo } from 'react';

const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);
```

### Image Optimization
```typescript
// ✅ Next.js Image component
import Image from 'next/image';

<Image
  src="/document-thumbnail.jpg"
  alt="Document preview"
  width={200}
  height={150}
  className="rounded-lg"
  priority={false} // Only true for above-fold images
/>
```

## Bilingual Support

### Translation Structure
```typescript
// ✅ i18n structure (even if not fully implemented)
const translations = {
  en: {
    upload: 'Upload Document',
    processing: 'Processing...',
    completed: 'Completed',
  },
  ml: {
    upload: 'ഡോക്യുമെന്റ് അപ്‌ലോഡ് ചെയ്യുക',
    processing: 'പ്രോസസ്സിംഗ്...',
    completed: 'പൂർത്തിയായി',
  },
};

// Usage
const t = translations[locale];
{t.upload}
```

## Testing Approach (Minimal for Hackathon)
```typescript
// ✅ Basic API testing with manual verification
// Manual test checklist in comments

/**
 * Manual Test Checklist:
 * [ ] Upload PDF - should extract text
 * [ ] Upload Malayalam doc - should detect language
 * [ ] Upload 10MB file - should reject with error
 * [ ] Upload duplicate - should show warning
 * [ ] Search "safety" - should return relevant docs
 */
```

## Deployment Checklist

### Before Demo
- [ ] Environment variables set in Vercel/Azure
- [ ] Database migrations run
- [ ] Sample data seeded
- [ ] API endpoints tested
- [ ] Error boundaries in place
- [ ] Loading states everywhere
- [ ] Mobile responsive verified
- [ ] Cross-browser tested (Chrome, Safari, Firefox)

### Demo Backup Plan
- [ ] Video recording of full workflow
- [ ] Screenshots of key features
- [ ] Local deployment ready
- [ ] Multiple user accounts created
- [ ] Sample documents uploaded
- [ ] Notifications pre-loaded

## How to Use These Instructions

### In GitHub Copilot Chat
Start your prompts with context:
```
@workspace Using our DataTrack patterns, create a document upload component with progress tracking
```

### For Complex Features
Reference specific rules:
```
Following ai-rules/03-supabase-conventions.md, help me write a query to fetch documents with compliance data
```

### For Code Review
```
Review this code against our coding standards in .github/copilot-instructions.md
```

## When to Ask for Human Review

- Security-related code (authentication, authorization)
- Database schema changes
- Deployment configurations
- Complex business logic
- Performance-critical code
- Before demo (final review)

## Priority During Hackathon

1. **Working features** > perfect code
2. **Demo impact** > edge case handling
3. **Visual polish** > backend optimization
4. **Core functionality** > advanced features
5. **Team velocity** > individual perfection

---

**Remember**: We have 48-72 hours. These rules ensure quality while maintaining speed. When in doubt, ask: "Will this impress judges in the demo?"

**Last Updated**: 2025-11-23
**For**: Smart India Hackathon 2025 - Team DataTrack