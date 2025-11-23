# API Patterns & Best Practices

## Project Structure

```
src/
├── app/
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts
│       │   └── register/route.ts
│       ├── documents/
│       │   ├── route.ts              # GET /api/documents, POST /api/documents
│       │   ├── [id]/route.ts         # GET, PATCH, DELETE /api/documents/:id
│       │   └── [id]/process/route.ts # POST /api/documents/:id/process
│       ├── ai/
│       │   ├── classify/route.ts
│       │   ├── extract/route.ts
│       │   └── summarize/route.ts
│       └── analytics/
│           └── dashboard/route.ts
├── lib/
│   ├── api/
│   │   ├── client.ts          # Frontend API client
│   │   └── errors.ts          # Custom error classes
│   ├── services/
│   │   ├── document.service.ts
│   │   ├── ai.service.ts
│   │   └── notification.service.ts
│   └── utils/
│       ├── validation.ts
│       └── response.ts
└── types/
    └── api.types.ts
```

## Response Format Standard

### Success Response
```typescript
// lib/utils/response.ts
export interface ApiResponse<T = any> {
  success: true;
  data: T;
  message?: string;
  metadata?: {
    timestamp: string;
    requestId?: string;
  };
}

export function successResponse<T>(
  data: T,
  message?: string
): Response {
  return Response.json({
    success: true,
    data,
    message,
    metadata: {
      timestamp: new Date().toISOString()
    }
  });
}
```

### Error Response
```typescript
export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    timestamp: string;
    requestId?: string;
  };
}

export function errorResponse(
  message: string,
  code: string = 'INTERNAL_ERROR',
  status: number = 500,
  details?: any
): Response {
  return Response.json(
    {
      success: false,
      error: {
        code,
        message,
        details
      },
      metadata: {
        timestamp: new Date().toISOString()
      }
    },
    { status }
  );
}
```

## Standard API Route Template

### GET Request (List with Pagination)
```typescript
// app/api/documents/route.ts
import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/response';
import { supabase } from '@/lib/supabase/client';
import { validateAuth } from '@/lib/auth/validate';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // 1. Authentication
    const user = await validateAuth(request);
    if (!user) {
      return errorResponse('Unauthorized', 'AUTH_REQUIRED', 401);
    }

    // 2. Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '0');
    const limit = parseInt(searchParams.get('limit') || '20');
    const category = searchParams.get('category');
    const search = searchParams.get('search');

    // 3. Build query
    let query = supabase
      .from('document')
      .select('*', { count: 'exact' })
      .eq('deleted_at', null)
      .order('created_at', { ascending: false });

    // Apply filters
    if (category) {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.ilike('title', `%${search}%`);
    }

    // Apply user access control
    query = query.or(`department.eq.${user.department},created_by.eq.${user.id}`);

    // Pagination
    const from = page * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    // 4. Execute query
    const { data, error, count } = await query;

    if (error) {
      console.error('Database error:', error);
      return errorResponse('Failed to fetch documents', 'DATABASE_ERROR', 500);
    }

    // 5. Return response
    return successResponse({
      documents: data,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
        hasMore: count ? count > to + 1 : false
      }
    });

  } catch (error) {
    console.error('API error:', error);
    return errorResponse(
      'Internal server error',
      'INTERNAL_ERROR',
      500,
      process.env.NODE_ENV === 'development' ? error : undefined
    );
  }
}
```

### POST Request (Create)
```typescript
export async function POST(request: NextRequest) {
  try {
    // 1. Authentication
    const user = await validateAuth(request);
    if (!user) {
      return errorResponse('Unauthorized', 'AUTH_REQUIRED', 401);
    }

    // 2. Parse and validate body
    const body = await request.json();

    const validation = validateDocumentCreate(body);
    if (!validation.success) {
      return errorResponse(
        'Validation failed',
        'VALIDATION_ERROR',
        400,
        validation.errors
      );
    }

    // 3. Business logic
    const documentData = {
      ...validation.data,
      created_by: user.id,
      department: user.department,
      created_at: new Date().toISOString()
    };

    // 4. Database operation
    const { data, error } = await supabase
      .from('document')
      .insert(documentData)
      .select()
      .single();

    if (error) {
      console.error('Insert error:', error);
      return errorResponse('Failed to create document', 'DATABASE_ERROR', 500);
    }

    // 5. Trigger async operations (don't await)
    processDocumentAsync(data.id).catch(console.error);

    // 6. Return response
    return successResponse(data, 'Document created successfully');

  } catch (error) {
    console.error('API error:', error);
    return errorResponse('Internal server error', 'INTERNAL_ERROR', 500);
  }
}
```

### PATCH Request (Update by ID)
```typescript
// app/api/documents/[id]/route.ts
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateAuth(request);
    if (!user) {
      return errorResponse('Unauthorized', 'AUTH_REQUIRED', 401);
    }

    const { id } = params;

    // Check ownership or permissions
    const { data: existing, error: fetchError } = await supabase
      .from('document')
      .select('created_by, department')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return errorResponse('Document not found', 'NOT_FOUND', 404);
    }

    const canEdit =
      existing.created_by === user.id ||
      existing.department === user.department ||
      user.role === 'ADMIN';

    if (!canEdit) {
      return errorResponse('Forbidden', 'FORBIDDEN', 403);
    }

    // Update
    const body = await request.json();
    const validation = validateDocumentUpdate(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 'VALIDATION_ERROR', 400, validation.errors);
    }

    const { data, error } = await supabase
      .from('document')
      .update({
        ...validation.data,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return errorResponse('Update failed', 'DATABASE_ERROR', 500);
    }

    return successResponse(data, 'Document updated successfully');

  } catch (error) {
    console.error('API error:', error);
    return errorResponse('Internal server error', 'INTERNAL_ERROR', 500);
  }
}
```

### DELETE Request (Soft Delete)
```typescript
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateAuth(request);
    if (!user) {
      return errorResponse('Unauthorized', 'AUTH_REQUIRED', 401);
    }

    // Permission check (only ADMIN or owner)
    const { data: existing, error: fetchError } = await supabase
      .from('document')
      .select('created_by')
      .eq('id', params.id)
      .single();

    if (fetchError || !existing) {
      return errorResponse('Document not found', 'NOT_FOUND', 404);
    }

    if (existing.created_by !== user.id && user.role !== 'ADMIN') {
      return errorResponse('Forbidden', 'FORBIDDEN', 403);
    }

    // Soft delete
    const { error } = await supabase
      .from('document')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', params.id);

    if (error) {
      return errorResponse('Delete failed', 'DATABASE_ERROR', 500);
    }

    return successResponse(null, 'Document deleted successfully');

  } catch (error) {
    console.error('API error:', error);
    return errorResponse('Internal server error', 'INTERNAL_ERROR', 500);
  }
}
```

## File Upload Pattern

### Multipart Form Data
```typescript
// app/api/documents/upload/route.ts
import { writeFile } from 'fs/promises';
import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const user = await validateAuth(request);
    if (!user) {
      return errorResponse('Unauthorized', 'AUTH_REQUIRED', 401);
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return errorResponse('No file provided', 'VALIDATION_ERROR', 400);
    }

    // Validate file
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return errorResponse('File too large', 'FILE_TOO_LARGE', 400);
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedTypes.includes(file.type)) {
      return errorResponse('Invalid file type', 'INVALID_FILE_TYPE', 400);
    }

    // Upload to Supabase Storage
    const fileName = `${user.id}/${Date.now()}-${file.name}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(fileName, buffer, {
        contentType: file.type,
        cacheControl: '3600'
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return errorResponse('Upload failed', 'UPLOAD_ERROR', 500);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(fileName);

    // Create database record
    const { data: document, error: dbError } = await supabase
      .from('document')
      .insert({
        title: file.name,
        file_path: fileName,
        file_url: publicUrl,
        file_size: file.size,
        mime_type: file.type,
        created_by: user.id,
        department: user.department,
        processing_status: 'PENDING'
      })
      .select()
      .single();

    if (dbError) {
      // Cleanup uploaded file
      await supabase.storage.from('documents').remove([fileName]);
      return errorResponse('Database error', 'DATABASE_ERROR', 500);
    }

    // Trigger async processing
    processDocumentAsync(document.id).catch(console.error);

    return successResponse(document, 'File uploaded successfully');

  } catch (error) {
    console.error('Upload error:', error);
    return errorResponse('Internal server error', 'INTERNAL_ERROR', 500);
  }
}
```

## Authentication Middleware

```typescript
// lib/auth/validate.ts
import { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { supabase } from '@/lib/supabase/client';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  department: string;
}

export async function validateAuth(
  request: NextRequest
): Promise<AuthUser | null> {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);

    // Verify JWT
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);

    // Get user details from database
    const { data: user, error } = await supabase
      .from('user')
      .select('id, email, role, department')
      .eq('id', payload.sub)
      .single();

    if (error || !user) {
      return null;
    }

    return user as AuthUser;

  } catch (error) {
    console.error('Auth validation error:', error);
    return null;
  }
}

// Role-based authorization
export function requireRole(allowedRoles: string[]) {
  return async (request: NextRequest): Promise<Response | null> => {
    const user = await validateAuth(request);

    if (!user) {
      return errorResponse('Unauthorized', 'AUTH_REQUIRED', 401);
    }

    if (!allowedRoles.includes(user.role)) {
      return errorResponse('Forbidden', 'FORBIDDEN', 403);
    }

    return null; // No error, proceed
  };
}
```

## Rate Limiting

```typescript
// lib/api/rate-limit.ts
import { LRUCache } from 'lru-cache';

type RateLimitOptions = {
  interval: number; // Time window in ms
  uniqueTokenPerInterval: number; // Max unique users tracked
};

export function rateLimit(options: RateLimitOptions) {
  const tokenCache = new LRUCache({
    max: options.uniqueTokenPerInterval || 500,
    ttl: options.interval || 60000,
  });

  return {
    check: (limit: number, token: string) =>
      new Promise<void>((resolve, reject) => {
        const tokenCount = (tokenCache.get(token) as number[]) || [0];
        if (tokenCount[0] === 0) {
          tokenCache.set(token, tokenCount);
        }
        tokenCount[0] += 1;

        const currentUsage = tokenCount[0];
        const isRateLimited = currentUsage >= limit;

        return isRateLimited ? reject() : resolve();
      }),
  };
}

// Usage in API route
const limiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 500,
});

export async function POST(request: NextRequest) {
  try {
    const user = await validateAuth(request);
    const identifier = user?.id || request.ip || 'anonymous';

    await limiter.check(10, identifier); // 10 requests per minute

    // ... rest of handler
  } catch {
    return errorResponse(
      'Rate limit exceeded',
      'RATE_LIMIT_EXCEEDED',
      429
    );
  }
}
```

## Input Validation

```typescript
// lib/utils/validation.ts
import { z } from 'zod';

// Document validation schemas
export const documentCreateSchema = z.object({
  title: z.string().min(1).max(500),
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
  department: z.string().optional(),
  priority_score: z.number().int().min(1).max(10).optional(),
  file_path: z.string().optional(),
});

export const documentUpdateSchema = documentCreateSchema.partial();

export function validateDocumentCreate(data: unknown) {
  return documentCreateSchema.safeParse(data);
}

export function validateDocumentUpdate(data: unknown) {
  return documentUpdateSchema.safeParse(data);
}

// Generic validation wrapper
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: any } {
  const result = schema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.format()
    };
  }

  return {
    success: true,
    data: result.data
  };
}
```

## Frontend API Client

```typescript
// lib/api/client.ts
type FetchOptions = RequestInit & {
  params?: Record<string, string>;
};

export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = '/api') {
    this.baseUrl = baseUrl;
  }

  setToken(token: string) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: FetchOptions = {}
  ): Promise<T> {
    const { params, ...fetchOptions } = options;

    // Build URL with query params
    let url = `${this.baseUrl}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams(params);
      url += `?${searchParams.toString()}`;
    }

    // Add auth header
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...fetchOptions,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error?.message || 'Request failed',
        data.error?.code || 'UNKNOWN_ERROR',
        response.status,
        data.error?.details
      );
    }

    return data.data as T;
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', params });
  }

  async post<T>(endpoint: string, body: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async patch<T>(endpoint: string, body: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async uploadFile<T>(endpoint: string, file: File): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: HeadersInit = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error?.message || 'Upload failed',
        data.error?.code || 'UPLOAD_ERROR',
        response.status
      );
    }

    return data.data as T;
  }
}

// Custom error class
export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
```

## Usage in Components

```typescript
// components/DocumentList.tsx
import { apiClient } from '@/lib/api/client';
import { useEffect, useState } from 'react';

export function DocumentList() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get('/documents', {
        page: '0',
        limit: '20',
        category: 'ENGINEERING'
      });

      setDocuments(response.documents);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load documents');
      }
    } finally {
      setLoading(false);
    }
  }

  // ...render logic
}
```

## Error Codes Reference

```typescript
// Standard error codes
export const ERROR_CODES = {
  // Auth errors (401)
  AUTH_REQUIRED: 'Authentication required',
  INVALID_TOKEN: 'Invalid or expired token',

  // Authorization errors (403)
  FORBIDDEN: 'Insufficient permissions',

  // Validation errors (400)
  VALIDATION_ERROR: 'Request validation failed',
  INVALID_INPUT: 'Invalid input data',
  FILE_TOO_LARGE: 'File size exceeds limit',
  INVALID_FILE_TYPE: 'Unsupported file type',

  // Resource errors (404)
  NOT_FOUND: 'Resource not found',

  // Server errors (500)
  INTERNAL_ERROR: 'Internal server error',
  DATABASE_ERROR: 'Database operation failed',
  UPLOAD_ERROR: 'File upload failed',

  // Rate limiting (429)
  RATE_LIMIT_EXCEEDED: 'Too many requests',
} as const;
```

---

**Remember:**
- Always validate authentication
- Always validate input
- Always handle errors
- Always use standard response format
- Always implement rate limiting for public endpoints
- Prefer soft deletes over hard deletes
- Use appropriate HTTP status codes
- Log errors with context
- Don't expose sensitive information in errors
- Use TypeScript for type safety
