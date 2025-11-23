# Common Pitfalls & How to Avoid Them

## Next.js 14 App Router Pitfalls

### ❌ Using 'use client' Everywhere
```typescript
// ❌ Bad: Unnecessary client component
'use client';

export default function StaticPage() {
  return <div>This doesn't need interactivity!</div>;
}
```

```typescript
// ✅ Good: Server component by default
export default function StaticPage() {
  return <div>No 'use client' needed!</div>;
}

// Only use 'use client' for interactive parts
'use client';

export function InteractiveButton() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

### ❌ Fetching Data in Client Components
```typescript
// ❌ Bad: Client-side data fetching
'use client';

export function Documents() {
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    fetch('/api/documents').then(/* ... */);
  }, []);

  return <div>{/* render */}</div>;
}
```

```typescript
// ✅ Good: Server component for data fetching
import { supabase } from '@/lib/supabase/server';

export default async function Documents() {
  const { data } = await supabase.from('document').select('*');

  return <ClientDocumentList documents={data || []} />;
}
```

### ❌ Not Handling Loading States
```typescript
// ❌ Bad: No loading state
export default async function Page() {
  const data = await fetchData(); // Blocks entire page
  return <div>{data}</div>;
}
```

```typescript
// ✅ Good: Use loading.tsx
// app/documents/loading.tsx
export default function Loading() {
  return <LoadingSpinner />;
}

// app/documents/page.tsx
export default async function Page() {
  const data = await fetchData();
  return <div>{data}</div>;
}
```

## Supabase & Database Pitfalls

### ❌ Forgetting RLS Policies
```sql
-- ❌ Bad: No RLS, anyone can access
CREATE TABLE document (
  id UUID PRIMARY KEY,
  title TEXT
);
```

```sql
-- ✅ Good: RLS enabled with policies
CREATE TABLE document (
  id UUID PRIMARY KEY,
  title TEXT
);

ALTER TABLE document ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_dept"
ON document FOR SELECT
USING (department = (SELECT department FROM user WHERE id = auth.uid()));
```

### ❌ Not Checking for Errors
```typescript
// ❌ Bad: No error handling
const { data } = await supabase.from('document').select('*');
return data; // Could be null!
```

```typescript
// ✅ Good: Always check errors
const { data, error } = await supabase.from('document').select('*');

if (error) {
  console.error('Database error:', error);
  throw new Error('Failed to fetch documents');
}

if (!data) {
  return [];
}

return data;
```

### ❌ N+1 Query Problem
```typescript
// ❌ Bad: Multiple queries in loop
for (const doc of documents) {
  const content = await supabase
    .from('document_content')
    .select('*')
    .eq('document_id', doc.id)
    .single();

  doc.content = content;
}
```

```typescript
// ✅ Good: Use joins
const { data } = await supabase
  .from('document')
  .select(`
    *,
    document_content (*)
  `);
```

### ❌ Forgetting Indexes
```sql
-- ❌ Bad: Slow queries without indexes
SELECT * FROM document WHERE category = 'SAFETY' ORDER BY created_at DESC;
```

```sql
-- ✅ Good: Add indexes for common queries
CREATE INDEX idx_document_category ON document(category);
CREATE INDEX idx_document_created_at ON document(created_at DESC);

-- Composite index for combined filters
CREATE INDEX idx_document_category_created
ON document(category, created_at DESC);
```

## React & State Management Pitfalls

### ❌ Prop Drilling
```typescript
// ❌ Bad: Passing props through many levels
<Parent>
  <Child1 user={user}>
    <Child2 user={user}>
      <Child3 user={user}>
        <ActualUserComponent user={user} />
      </Child3>
    </Child2>
  </Child1>
</Parent>
```

```typescript
// ✅ Good: Use Zustand or Context
// In store
export const useAuthStore = create((set) => ({
  user: null,
  setUser: (user) => set({ user })
}));

// In component (any level)
function ActualUserComponent() {
  const user = useAuthStore(state => state.user);
  return <div>{user?.name}</div>;
}
```

### ❌ Unnecessary Re-renders
```typescript
// ❌ Bad: Entire component re-renders
function ParentComponent() {
  const { documents, loading, error, filters } = useDocumentStore();

  return (
    <div>
      <DocumentList documents={documents} />
      <LoadingIndicator loading={loading} />
    </div>
  );
}
```

```typescript
// ✅ Good: Selective subscriptions
function DocumentList() {
  // Only re-renders when documents change
  const documents = useDocumentStore(state => state.documents);
  return <div>{/* render documents */}</div>;
}

function LoadingIndicator() {
  // Only re-renders when loading changes
  const loading = useDocumentStore(state => state.loading);
  return loading ? <Spinner /> : null;
}
```

### ❌ Not Cleaning Up Side Effects
```typescript
// ❌ Bad: Memory leak - socket never disconnected
useEffect(() => {
  const socket = io('http://localhost:3001');
  socket.on('notification', handleNotification);
}, []);
```

```typescript
// ✅ Good: Cleanup in return function
useEffect(() => {
  const socket = io('http://localhost:3001');
  socket.on('notification', handleNotification);

  return () => {
    socket.disconnect(); // Cleanup!
  };
}, []);
```

## API & Backend Pitfalls

### ❌ No Rate Limiting
```typescript
// ❌ Bad: Vulnerable to abuse
export async function POST(request: NextRequest) {
  // Anyone can spam this endpoint
  const data = await request.json();
  return processData(data);
}
```

```typescript
// ✅ Good: Implement rate limiting
import { rateLimit } from '@/lib/api/rate-limit';

const limiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 500,
});

export async function POST(request: NextRequest) {
  try {
    await limiter.check(10, request.ip || 'anonymous'); // 10 req/min
    const data = await request.json();
    return processData(data);
  } catch {
    return errorResponse('Rate limit exceeded', 'RATE_LIMIT', 429);
  }
}
```

### ❌ Exposing Sensitive Data
```typescript
// ❌ Bad: Returning raw database error to client
catch (error) {
  return Response.json({
    error: error.message, // Might expose DB structure!
    stack: error.stack     // Never expose stack traces!
  });
}
```

```typescript
// ✅ Good: Generic error message to client
catch (error) {
  console.error('Internal error:', error); // Log internally

  return errorResponse(
    'Internal server error',
    'INTERNAL_ERROR',
    500,
    process.env.NODE_ENV === 'development' ? error : undefined // Only in dev
  );
}
```

### ❌ Not Validating Input
```typescript
// ❌ Bad: Trusting user input
export async function POST(request: NextRequest) {
  const body = await request.json();

  // Directly using untrusted input!
  await supabase.from('document').insert(body);
}
```

```typescript
// ✅ Good: Validate with Zod
import { z } from 'zod';

const documentSchema = z.object({
  title: z.string().min(1).max(500),
  category: z.enum(['ENGINEERING', 'SAFETY', /* ... */]),
  priority_score: z.number().int().min(1).max(10).optional()
});

export async function POST(request: NextRequest) {
  const body = await request.json();

  const validation = documentSchema.safeParse(body);

  if (!validation.success) {
    return errorResponse('Validation failed', 'VALIDATION_ERROR', 400, validation.error);
  }

  await supabase.from('document').insert(validation.data);
}
```

## AI/ML Integration Pitfalls

### ❌ Not Handling API Rate Limits
```typescript
// ❌ Bad: No retry logic for rate limits
async function classifyDocument(text: string) {
  const result = await geminiAPI.generateContent(text);
  return result; // Fails if rate limited
}
```

```typescript
// ✅ Good: Exponential backoff retry
async function classifyDocument(text: string, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await geminiAPI.generateContent(text);
      return result;
    } catch (error: any) {
      if (error.status === 429 && i < retries - 1) {
        // Rate limited, wait and retry
        const delay = Math.pow(2, i) * 1000; // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
}
```

### ❌ Sending Too Much Context
```typescript
// ❌ Bad: Sending entire document (might exceed token limit)
const prompt = `Classify this document: ${document.fullText}`;
```

```typescript
// ✅ Good: Truncate or chunk large documents
const MAX_TOKENS = 4000;
const truncatedText = document.fullText.substring(0, MAX_TOKENS * 4); // Rough estimate

const prompt = `Classify this document excerpt: ${truncatedText}`;
```

### ❌ Not Parsing AI Responses Safely
```typescript
// ❌ Bad: Assuming AI returns valid JSON
const aiResponse = await model.generateContent(prompt);
const parsed = JSON.parse(aiResponse.text); // Might crash!
```

```typescript
// ✅ Good: Safe parsing with fallback
const aiResponse = await model.generateContent(prompt);
let parsed;

try {
  const cleanedResponse = aiResponse.text.replace(/```json\n?|\n?```/g, '');
  parsed = JSON.parse(cleanedResponse);
} catch (error) {
  console.error('Failed to parse AI response:', aiResponse.text);

  // Fallback to default values
  parsed = {
    category: 'OPERATIONAL',
    confidence: 0.5,
    reasoning: 'Failed to parse AI response'
  };
}

return parsed;
```

## File Upload Pitfalls

### ❌ No File Size Limit
```typescript
// ❌ Bad: Accepting any file size
const file = formData.get('file') as File;
await uploadToStorage(file);
```

```typescript
// ✅ Good: Enforce size limits
const file = formData.get('file') as File;

const MAX_SIZE = 10 * 1024 * 1024; // 10MB

if (file.size > MAX_SIZE) {
  return errorResponse('File too large (max 10MB)', 'FILE_TOO_LARGE', 400);
}

await uploadToStorage(file);
```

### ❌ Not Validating File Types
```typescript
// ❌ Bad: Accepting any file type
const file = formData.get('file') as File;
await processDocument(file);
```

```typescript
// ✅ Good: Whitelist allowed types
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const file = formData.get('file') as File;

if (!ALLOWED_TYPES.includes(file.type)) {
  return errorResponse('Invalid file type', 'INVALID_FILE_TYPE', 400);
}

await processDocument(file);
```

## Environment Variables Pitfalls

### ❌ Exposing Secrets
```typescript
// ❌ Bad: Using server keys in client components
'use client';

const apiKey = process.env.GOOGLE_API_KEY; // Exposed to browser!
```

```typescript
// ✅ Good: Use NEXT_PUBLIC_ prefix only for public values
'use client';

const publicUrl = process.env.NEXT_PUBLIC_API_URL; // OK - meant to be public

// ✅ Server-side: Never prefix with NEXT_PUBLIC_
// lib/ai/gemini.ts (server-side)
const apiKey = process.env.GEMINI_API_KEY; // Safe - server only
```

### ❌ Not Having Fallbacks
```typescript
// ❌ Bad: Will crash if env var missing
const apiKey = process.env.GEMINI_API_KEY;
const client = new GeminiClient(apiKey); // undefined crashes here
```

```typescript
// ✅ Good: Validate and provide clear errors
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error('GEMINI_API_KEY environment variable is not set');
}

const client = new GeminiClient(apiKey);
```

## TypeScript Pitfalls

### ❌ Using 'any' Type
```typescript
// ❌ Bad: Defeats purpose of TypeScript
function processData(data: any) {
  return data.someProperty; // No type safety!
}
```

```typescript
// ✅ Good: Proper typing
interface DocumentData {
  id: string;
  title: string;
  category: string;
}

function processData(data: DocumentData) {
  return data.title; // Type-safe!
}
```

### ❌ Not Typing API Responses
```typescript
// ❌ Bad: No type safety for API responses
const response = await fetch('/api/documents');
const data = await response.json(); // Type is 'any'
```

```typescript
// ✅ Good: Type API responses
interface DocumentResponse {
  documents: Document[];
  pagination: {
    page: number;
    totalPages: number;
  };
}

const response = await fetch('/api/documents');
const data: DocumentResponse = await response.json(); // Type-safe!
```

## Performance Pitfalls (Demo-Critical!)

### ❌ Blocking the Main Thread
```typescript
// ❌ Bad: Heavy computation blocks UI
function processLargeFile(file: File) {
  // Synchronous processing blocks everything
  const processed = expensiveComputation(file);
  return processed;
}
```

```typescript
// ✅ Good: Use async or Web Workers
async function processLargeFile(file: File) {
  // Show loading state
  setLoading(true);

  // Process asynchronously
  const processed = await processAsync(file);

  setLoading(false);
  return processed;
}
```

### ❌ Not Implementing Pagination
```typescript
// ❌ Bad: Loading all documents at once
const { data: documents } = await supabase
  .from('document')
  .select('*'); // Could be 10,000+ records!
```

```typescript
// ✅ Good: Paginate results
const PAGE_SIZE = 20;

const { data: documents } = await supabase
  .from('document')
  .select('*')
  .range(0, PAGE_SIZE - 1)
  .order('created_at', { ascending: false });
```

## Demo Day Pitfalls

### ❌ Live API Keys in Code
```typescript
// ❌ Bad: API key hardcoded
const client = new GeminiAPI('sk-proj-123456789...'); // Visible in demo!
```

```typescript
// ✅ Good: Use environment variables
const client = new GeminiAPI(process.env.GEMINI_API_KEY!);

// For demo: Have backup mock responses if API fails
const DEMO_MODE = process.env.DEMO_MODE === 'true';
```

### ❌ Depending on Live External Services
```typescript
// ❌ Bad: Will fail if internet drops
const result = await externalAPI.call();
```

```typescript
// ✅ Good: Have fallback demo data
let result;

if (process.env.DEMO_MODE === 'true') {
  result = MOCK_DEMO_RESPONSE;
} else {
  try {
    result = await externalAPI.call();
  } catch (error) {
    console.error('API failed, using fallback');
    result = FALLBACK_RESPONSE;
  }
}
```

### ❌ No Error Boundaries
```typescript
// ❌ Bad: One error crashes entire app
return <ComplexFeature />; // If this fails, app crashes
```

```typescript
// ✅ Good: Wrap in error boundaries
return (
  <ErrorBoundary fallback={<div>Feature unavailable</div>}>
    <ComplexFeature />
  </ErrorBoundary>
);
```

---

**Before Demo Checklist:**
- [ ] All environment variables properly set
- [ ] Database seeded with realistic data
- [ ] Error boundaries on all major features
- [ ] Loading states everywhere
- [ ] Fallback responses for AI calls
- [ ] Demo mode toggle (if internet fails)
- [ ] No console.logs in production
- [ ] TypeScript errors resolved
- [ ] Mobile responsive tested
- [ ] File upload tested with various types
- [ ] Search tested with English & Malayalam
- [ ] Performance tested with large datasets
