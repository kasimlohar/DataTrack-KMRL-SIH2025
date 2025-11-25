# useDocumentUpload Hook Documentation

## Overview

The `useDocumentUpload` hook provides a comprehensive, type-safe solution for uploading documents in DataTrack. It handles both single and batch uploads with real-time progress tracking, toast notifications, and robust error handling following DataTrack patterns.

## Features

✅ **Single & Batch Uploads** - Upload one or multiple documents
✅ **Progress Tracking** - Real-time upload progress (0-100%)
✅ **Toast Notifications** - Automatic success/error messages via Sonner
✅ **Type-Safe** - Full TypeScript support with proper types
✅ **Error Handling** - Comprehensive error handling following DataTrack patterns
✅ **Callbacks** - onSuccess, onError, and onProgress callbacks
✅ **API Integration** - Uses apiClient from `lib/api.ts`
✅ **State Management** - Built-in state for upload status and progress

---

## Installation

The hook is already available in the DataTrack project at:

```
client/hooks/use-document-upload.ts
```

## Basic Usage

### Import

```typescript
import { useDocumentUpload } from '@/hooks/use-document-upload';
import { DocumentCategory, Department } from '@/types/api';
```

### Single Document Upload

```typescript
'use client';

import { useState } from 'react';
import { useDocumentUpload } from '@/hooks/use-document-upload';
import { DocumentCategory } from '@/types/api';

export function SingleUploadExample() {
  const { uploadDocument, uploading, progress } = useDocumentUpload();
  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!file) return;

    const result = await uploadDocument(file, {
      title: 'Safety Inspection Report',
      category: DocumentCategory.SAFETY,
      department: Department.SAFETY,
      tags: ['inspection', 'monthly'],

      onSuccess: (response) => {
        console.log('Upload successful!', response.document.id);
        // Navigate to document or refresh list
      },

      onError: (error) => {
        console.error('Upload failed:', error.message);
      },
    });

    if (result) {
      console.log('Document uploaded:', result.document.id);
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        disabled={uploading}
      />
      <button onClick={handleUpload} disabled={!file || uploading}>
        {uploading ? `Uploading... ${progress}%` : 'Upload'}
      </button>
    </div>
  );
}
```

### Batch Upload

```typescript
'use client';

import { useState } from 'react';
import { useDocumentUpload } from '@/hooks/use-document-upload';
import { DocumentCategory } from '@/types/api';

export function BatchUploadExample() {
  const { uploadMultiple, uploading, progress } = useDocumentUpload();
  const [files, setFiles] = useState<File[]>([]);

  const handleBatchUpload = async () => {
    if (files.length === 0) return;

    const result = await uploadMultiple(files, {
      default_category: DocumentCategory.ENGINEERING,
      default_department: Department.ENGINEERING,

      onSuccess: (response) => {
        console.log(`${response.successful} files uploaded successfully!`);

        if (response.failed > 0) {
          console.log('Failed uploads:', response.errors);
        }
      },
    });

    if (result) {
      console.log('Batch upload complete:', result);
    }
  };

  return (
    <div>
      <input
        type="file"
        multiple
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
        disabled={uploading}
      />
      <button onClick={handleBatchUpload} disabled={files.length === 0 || uploading}>
        {uploading ? `Uploading... ${progress}%` : `Upload ${files.length} files`}
      </button>
    </div>
  );
}
```

---

## API Reference

### Hook Return Value

```typescript
interface UseDocumentUploadReturn {
  // Functions
  uploadDocument: (file: File, options?: UploadDocumentOptions) => Promise<UploadDocumentResponse | null>;
  uploadMultiple: (files: File[], options?: UploadMultipleOptions) => Promise<BatchUploadResponse | null>;
  reset: () => void;

  // State
  uploading: boolean;
  progress: number;
  error: ApiError | null;
  data: UploadDocumentResponse | BatchUploadResponse | null;
}
```

### uploadDocument(file, options)

Uploads a single document with optional metadata.

**Parameters:**

- `file: File` - The file to upload
- `options?: UploadDocumentOptions` - Upload options

**Options:**

```typescript
interface UploadDocumentOptions {
  title?: string;                      // Custom document title
  category?: DocumentCategory;         // Document category
  department?: Department;             // Target department
  tags?: string[];                     // Tags for categorization
  metadata?: Record<string, any>;      // Additional metadata
  onSuccess?: (response: UploadDocumentResponse) => void;
  onError?: (error: ApiError) => void;
  onProgress?: (progress: number) => void;
}
```

**Returns:** `Promise<UploadDocumentResponse | null>`

**Example:**

```typescript
const result = await uploadDocument(file, {
  title: 'Q4 Financial Report',
  category: DocumentCategory.FINANCIAL,
  department: Department.FINANCE,
  tags: ['quarterly', 'report', '2025'],
  metadata: { fiscal_year: '2025', quarter: 'Q4' },

  onSuccess: (response) => {
    console.log('Document ID:', response.document.id);
    console.log('Processing started:', response.processing_started);
  },

  onError: (error) => {
    if (error.code === 'FILE_TOO_LARGE') {
      console.error('File exceeds maximum size');
    }
  },

  onProgress: (progress) => {
    console.log(`Upload progress: ${progress}%`);
  },
});
```

### uploadMultiple(files, options)

Uploads multiple documents in batch.

**Parameters:**

- `files: File[]` - Array of files to upload
- `options?: UploadMultipleOptions` - Batch upload options

**Options:**

```typescript
interface UploadMultipleOptions {
  default_category?: DocumentCategory;
  default_department?: Department;
  onSuccess?: (response: BatchUploadResponse) => void;
  onError?: (error: ApiError) => void;
  onProgress?: (progress: number) => void;
}
```

**Returns:** `Promise<BatchUploadResponse | null>`

**Response Structure:**

```typescript
interface BatchUploadResponse {
  documents: Document[];
  successful: number;
  failed: number;
  errors?: Array<{ filename: string; error: string }>;
}
```

**Example:**

```typescript
const result = await uploadMultiple(files, {
  default_category: DocumentCategory.MAINTENANCE,
  default_department: Department.MAINTENANCE,

  onSuccess: (response) => {
    console.log(`Uploaded ${response.successful} out of ${files.length}`);

    if (response.errors) {
      response.errors.forEach(({ filename, error }) => {
        console.error(`Failed to upload ${filename}: ${error}`);
      });
    }
  },
});
```

### reset()

Resets the upload state to initial values.

**Example:**

```typescript
const { reset, error } = useDocumentUpload();

if (error) {
  reset(); // Clear error and reset state
}
```

---

## State Properties

### uploading: boolean

Indicates whether an upload is currently in progress.

```typescript
const { uploading } = useDocumentUpload();

return (
  <button disabled={uploading}>
    {uploading ? 'Uploading...' : 'Upload'}
  </button>
);
```

### progress: number

Current upload progress from 0 to 100.

```typescript
const { progress, uploading } = useDocumentUpload();

return (
  <>
    {uploading && (
      <div>
        <ProgressBar value={progress} />
        <span>{progress}%</span>
      </div>
    )}
  </>
);
```

### error: ApiError | null

The last error that occurred, if any.

```typescript
const { error } = useDocumentUpload();

return (
  <>
    {error && (
      <Alert variant="destructive">
        <AlertTitle>Upload Failed</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    )}
  </>
);
```

### data: UploadDocumentResponse | BatchUploadResponse | null

The response from the last successful upload.

```typescript
const { data } = useDocumentUpload();

return (
  <>
    {data && 'document' in data && (
      <p>Document uploaded: {data.document.id}</p>
    )}

    {data && 'successful' in data && (
      <p>Batch upload: {data.successful} successful</p>
    )}
  </>
);
```

---

## Advanced Examples

### With Progress Bar (Shadcn UI)

```typescript
'use client';

import { Progress } from '@/components/ui/progress';
import { useDocumentUpload } from '@/hooks/use-document-upload';

export function UploadWithProgress() {
  const { uploadDocument, uploading, progress } = useDocumentUpload();

  const handleUpload = async (file: File) => {
    await uploadDocument(file, {
      category: DocumentCategory.ENGINEERING,
      onProgress: (p) => console.log(`Progress: ${p}%`),
    });
  };

  return (
    <div>
      {uploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm">Uploading...</span>
            <span className="text-sm font-medium">{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}
    </div>
  );
}
```

### With Form Validation

```typescript
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useDocumentUpload } from '@/hooks/use-document-upload';

const formSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  category: z.nativeEnum(DocumentCategory),
  file: z.instanceof(File).refine((file) => file.size <= 10485760, {
    message: 'File size must be less than 10MB',
  }),
});

export function ValidatedUpload() {
  const { uploadDocument, uploading } = useDocumentUpload();
  const form = useForm({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    await uploadDocument(data.file, {
      title: data.title,
      category: data.category,
      onSuccess: () => {
        form.reset();
      },
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  );
}
```

### With Drag and Drop

```typescript
'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useDocumentUpload } from '@/hooks/use-document-upload';

export function DragDropUpload() {
  const { uploadDocument, uploading } = useDocumentUpload();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      await uploadDocument(file, {
        category: DocumentCategory.ENGINEERING,
      });
    }
  }, [uploadDocument]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: uploading,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc', '.docx'],
    },
  });

  return (
    <div {...getRootProps()} className="border-2 border-dashed p-8 text-center">
      <input {...getInputProps()} />
      {isDragActive ? (
        <p>Drop files here...</p>
      ) : (
        <p>Drag & drop files here, or click to select</p>
      )}
    </div>
  );
}
```

---

## Error Handling

The hook automatically handles errors and displays toast notifications. You can also handle errors manually:

```typescript
const { uploadDocument } = useDocumentUpload();

const handleUpload = async (file: File) => {
  const result = await uploadDocument(file, {
    onError: (error) => {
      // Custom error handling
      if (error.code === 'FILE_TOO_LARGE') {
        alert('File is too large. Maximum size is 10MB.');
      } else if (error.code === 'INVALID_FILE_TYPE') {
        alert('Invalid file type. Please upload PDF or DOCX files.');
      } else {
        alert('Upload failed. Please try again.');
      }
    },
  });

  if (!result) {
    console.error('Upload failed');
  }
};
```

### Common Error Codes

- `VALIDATION_ERROR` - Invalid input or file
- `FILE_TOO_LARGE` - File exceeds maximum size
- `INVALID_FILE_TYPE` - Unsupported file type
- `UPLOAD_ERROR` - General upload error
- `NETWORK_ERROR` - Network connection issue
- `AUTH_REQUIRED` - Authentication required
- `FORBIDDEN` - Insufficient permissions

---

## Testing

### Example Test Setup

```typescript
import { renderHook, act } from '@testing-library/react';
import { useDocumentUpload } from '@/hooks/use-document-upload';

describe('useDocumentUpload', () => {
  it('should upload document successfully', async () => {
    const { result } = renderHook(() => useDocumentUpload());
    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });

    await act(async () => {
      const response = await result.current.uploadDocument(file);
      expect(response).toBeTruthy();
    });

    expect(result.current.uploading).toBe(false);
    expect(result.current.progress).toBe(100);
  });
});
```

---

## Best Practices

1. **Always check the result** - The hook returns `null` on error
2. **Use callbacks for side effects** - Don't rely on state updates for navigation
3. **Reset state when needed** - Call `reset()` to clear errors
4. **Handle batch upload errors** - Check `response.errors` array
5. **Provide user feedback** - Use `progress` and `uploading` for UI updates
6. **Validate files before upload** - Check file size and type

---

## Related Documentation

- [API Client Documentation](../lib/README-api.md)
- [API Types](../types/api.ts)
- [Upload Component Example](../components/examples/document-upload-example.tsx)
- [DataTrack Patterns](.github/copilot-instructions.md)

---

## Support

For issues or questions, contact the DataTrack team or refer to the main project documentation.

**Last Updated:** November 25, 2025
**Version:** 2.0
**Author:** DataTrack Team
