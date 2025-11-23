# Supabase Conventions & Best Practices

## Database Schema Standards

### Table Naming
- Use singular nouns: `document`, `user`, `notification` (not `documents`, `users`)
- Use snake_case: `document_content`, `user_preference`
- Prefix junction tables: `user_document_access`
- Prefix audit tables: `audit_document_changes`

### Column Naming
- Primary keys: Always `id` (UUID)
- Foreign keys: `{table}_id` (e.g., `user_id`, `document_id`)
- Timestamps: `created_at`, `updated_at`, `deleted_at`
- Boolean fields: Use `is_` or `has_` prefix (e.g., `is_processed`, `has_attachment`)
- JSON fields: Use `_data` or `_metadata` suffix (e.g., `extracted_data`, `processing_metadata`)

### Required Columns (All Tables)
```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
```

### Soft Deletes
```sql
deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
```
- Never hard delete data in production
- Add WHERE deleted_at IS NULL to all queries
- Create views for active records if needed

## Row Level Security (RLS)

### Always Enable RLS
```sql
ALTER TABLE document ENABLE ROW LEVEL SECURITY;
```

### Standard RLS Policies Pattern
```sql
-- Read policy: Users can read their department's documents
CREATE POLICY "users_read_own_department"
ON document FOR SELECT
USING (
  department = (SELECT department FROM user WHERE id = auth.uid())
  OR
  auth.uid() IN (SELECT user_id FROM user_document_access WHERE document_id = document.id)
);

-- Insert policy: Authenticated users can create documents
CREATE POLICY "authenticated_insert"
ON document FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Update policy: Users can update documents they created
CREATE POLICY "users_update_own"
ON document FOR UPDATE
USING (created_by = auth.uid());

-- Delete policy: Only admins can delete
CREATE POLICY "admin_delete"
ON document FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM user
    WHERE id = auth.uid()
    AND role = 'ADMIN'
  )
);
```

## TypeScript Types from Supabase

### Generate Types Command
```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.types.ts
```

### Using Generated Types
```typescript
import { Database } from '@/types/database.types';

type Document = Database['public']['Tables']['document']['Row'];
type DocumentInsert = Database['public']['Tables']['document']['Insert'];
type DocumentUpdate = Database['public']['Tables']['document']['Update'];

// For joins and custom selects
type DocumentWithContent = Document & {
  document_content: Database['public']['Tables']['document_content']['Row'];
};
```

## Supabase Client Setup

### Create Singleton Client
```typescript
// lib/supabase/client.ts
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
```

### Server-Side Client (with Service Role)
```typescript
// lib/supabase/server.ts
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const supabaseAdmin = createClient<Database>(
  supabaseUrl,
  supabaseServiceKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);
```

## Query Patterns

### Basic CRUD Operations
```typescript
// CREATE
const { data, error } = await supabase
  .from('document')
  .insert({
    title: 'New Document',
    category: 'ENGINEERING',
    department: 'OPERATIONS'
  })
  .select()
  .single();

// READ with filters
const { data, error } = await supabase
  .from('document')
  .select('*')
  .eq('category', 'ENGINEERING')
  .gte('priority_score', 5)
  .order('created_at', { ascending: false })
  .limit(20);

// READ with joins
const { data, error } = await supabase
  .from('document')
  .select(`
    *,
    document_content (*),
    user:created_by (id, email, name)
  `)
  .eq('id', documentId)
  .single();

// UPDATE
const { data, error } = await supabase
  .from('document')
  .update({
    priority_score: 8,
    updated_at: new Date().toISOString()
  })
  .eq('id', documentId)
  .select()
  .single();

// SOFT DELETE
const { data, error } = await supabase
  .from('document')
  .update({ deleted_at: new Date().toISOString() })
  .eq('id', documentId);
```

### Full-Text Search
```typescript
// Enable full-text search on table
// Run in SQL editor:
ALTER TABLE document ADD COLUMN search_vector tsvector;

CREATE INDEX document_search_idx ON document USING gin(search_vector);

CREATE TRIGGER document_search_update
BEFORE INSERT OR UPDATE ON document
FOR EACH ROW EXECUTE FUNCTION
tsvector_update_trigger(search_vector, 'pg_catalog.english', title, content);

// Use in queries
const { data } = await supabase
  .from('document')
  .select('*')
  .textSearch('search_vector', 'safety maintenance');
```

### Pagination Pattern
```typescript
const PAGE_SIZE = 20;

async function getDocumentsPaginated(page: number = 0) {
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data, error, count } = await supabase
    .from('document')
    .select('*', { count: 'exact' })
    .range(from, to)
    .order('created_at', { ascending: false });

  return {
    documents: data,
    totalCount: count,
    currentPage: page,
    totalPages: Math.ceil((count || 0) / PAGE_SIZE),
    hasMore: (count || 0) > to + 1
  };
}
```

## Real-Time Subscriptions

### Subscribe to Changes
```typescript
const subscription = supabase
  .channel('document-changes')
  .on(
    'postgres_changes',
    {
      event: '*', // or 'INSERT', 'UPDATE', 'DELETE'
      schema: 'public',
      table: 'document',
      filter: 'department=eq.OPERATIONS' // optional filter
    },
    (payload) => {
      console.log('Change received!', payload);
      // Update UI state
    }
  )
  .subscribe();

// Cleanup
return () => {
  supabase.removeChannel(subscription);
};
```

## Storage (File Uploads)

### Upload Files
```typescript
const { data, error } = await supabase.storage
  .from('documents')
  .upload(`${userId}/${Date.now()}-${file.name}`, file, {
    cacheControl: '3600',
    upsert: false
  });

if (error) throw error;

// Get public URL
const { data: { publicUrl } } = supabase.storage
  .from('documents')
  .getPublicUrl(data.path);
```

### Storage Bucket Setup
```sql
-- Create bucket (run in SQL editor or Supabase dashboard)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false);

-- RLS for storage
CREATE POLICY "Users can upload their own files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can read their own files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
```

## Error Handling Pattern

```typescript
async function safeQuery<T>(
  queryFn: () => Promise<{ data: T | null; error: any }>
): Promise<T> {
  const { data, error } = await queryFn();

  if (error) {
    console.error('Supabase error:', error);
    throw new Error(`Database error: ${error.message}`);
  }

  if (!data) {
    throw new Error('No data returned from query');
  }

  return data;
}

// Usage
const document = await safeQuery(() =>
  supabase
    .from('document')
    .select('*')
    .eq('id', documentId)
    .single()
);
```

## Performance Optimization

### Use Indexes
```sql
-- Add indexes for common query patterns
CREATE INDEX idx_document_category ON document(category);
CREATE INDEX idx_document_department ON document(department);
CREATE INDEX idx_document_priority ON document(priority_score DESC);
CREATE INDEX idx_document_created_at ON document(created_at DESC);

-- Composite index for common filters
CREATE INDEX idx_document_category_priority
ON document(category, priority_score DESC, created_at DESC);
```

### Use .select() Wisely
```typescript
// ❌ Don't fetch all columns if not needed
const { data } = await supabase.from('document').select('*');

// ✅ Select only needed columns
const { data } = await supabase
  .from('document')
  .select('id, title, category, created_at');
```

### Batch Operations
```typescript
// ❌ Don't do multiple single inserts
for (const doc of documents) {
  await supabase.from('document').insert(doc);
}

// ✅ Use batch insert
const { data, error } = await supabase
  .from('document')
  .insert(documents);
```

## Database Functions (for complex queries)

### Create RPC Function
```sql
-- Create function in Supabase SQL editor
CREATE OR REPLACE FUNCTION get_user_dashboard_stats(user_id_param UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_documents', COUNT(*),
    'pending_documents', COUNT(*) FILTER (WHERE processing_status = 'PENDING'),
    'critical_documents', COUNT(*) FILTER (WHERE priority_score >= 8),
    'documents_today', COUNT(*) FILTER (WHERE created_at::date = CURRENT_DATE)
  )
  INTO result
  FROM document
  WHERE created_by = user_id_param
  AND deleted_at IS NULL;

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Call RPC from Client
```typescript
const { data, error } = await supabase
  .rpc('get_user_dashboard_stats', { user_id_param: userId });
```

## Migration Strategy

### Development Migrations
```sql
-- migrations/001_initial_schema.sql
CREATE TABLE document (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  category VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Rollback Plan
```sql
-- migrations/001_initial_schema_down.sql
DROP TABLE IF EXISTS document CASCADE;
```

## Testing with Supabase

### Mock Supabase Client
```typescript
// __mocks__/supabase.ts
export const supabase = {
  from: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  insert: jest.fn().mockReturnThis(),
  update: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  single: jest.fn().mockResolvedValue({ data: mockData, error: null })
};
```

## Environment Variables

### Required Variables
```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Never Commit
- ❌ Service role keys to git
- ❌ Production database URLs
- ✅ Use .env.example for templates

## Common Pitfalls

### ❌ Don't: Direct SQL Injection Risk
```typescript
const { data } = await supabase
  .from('document')
  .select('*')
  .eq('title', userInput); // Safe - Supabase handles escaping
```

### ❌ Don't: Forget to check errors
```typescript
const { data } = await supabase.from('document').select('*');
// Missing error check!
```

### ✅ Do: Always check errors
```typescript
const { data, error } = await supabase.from('document').select('*');
if (error) throw error;
```

### ❌ Don't: Use service role in client
```typescript
// Never expose service role key in browser!
const supabase = createClient(url, SERVICE_ROLE_KEY);
```

### ✅ Do: Use anon key with RLS
```typescript
const supabase = createClient(url, ANON_KEY);
// RLS policies enforce security
```

## KMRL-Specific Conventions

### Document Categories Enum
```sql
CREATE TYPE document_category AS ENUM (
  'ENGINEERING',
  'MAINTENANCE',
  'SAFETY',
  'FINANCIAL',
  'REGULATORY',
  'HR',
  'LEGAL',
  'OPERATIONAL'
);
```

### Department Enum
```sql
CREATE TYPE department_type AS ENUM (
  'OPERATIONS',
  'ENGINEERING',
  'FINANCE',
  'HR',
  'SAFETY',
  'LEGAL',
  'IT',
  'PROCUREMENT'
);
```

### Priority Scoring
```sql
ALTER TABLE document ADD CONSTRAINT priority_score_range
CHECK (priority_score >= 1 AND priority_score <= 10);
```

---

**Remember:**
- Always enable RLS on all tables
- Use typed client with generated types
- Handle errors explicitly
- Use indexes for common queries
- Soft delete instead of hard delete
- Test with realistic data volumes
- Keep service role keys secret
- Use RPC functions for complex logic
