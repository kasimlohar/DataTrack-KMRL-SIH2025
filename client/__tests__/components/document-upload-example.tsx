/**
 * Example Usage of useDocumentUpload Hook
 *
 * This component demonstrates how to use the useDocumentUpload hook
 * for both single and batch document uploads.
 *
 * @example Component Usage
 * ```tsx
 * import { DocumentUploadExample } from '@/components/examples/document-upload-example';
 *
 * export default function Page() {
 *   return <DocumentUploadExample />;
 * }
 * ```
 *
 * @author DataTrack Team
 * @date November 25, 2025
 */

'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDocumentUpload } from '@/hooks/use-document-upload';
import { Department, DocumentCategory } from '@/types/api';
import { FileText, Loader2, Upload } from 'lucide-react';
import { useState } from 'react';

export function DocumentUploadExample() {
  // Hook usage
  const { uploadDocument, uploadMultiple, uploading, progress, error, reset } = useDocumentUpload();

  // Form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>(DocumentCategory.ENGINEERING);
  const [department, setDepartment] = useState<Department>(Department.ENGINEERING);

  // Single file upload handler
  const handleSingleUpload = async () => {
    if (!selectedFile) return;

    await uploadDocument(selectedFile, {
      title: title || undefined,
      category,
      department,
      tags: ['example', 'test'],
      metadata: { source: 'example-component' },

      // Success callback
      onSuccess: (response) => {
        console.log('Upload successful:', response);
        // Reset form
        setSelectedFile(null);
        setTitle('');
      },

      // Error callback
      onError: (error) => {
        console.error('Upload failed:', error);
      },

      // Progress callback
      onProgress: (progress) => {
        console.log('Upload progress:', progress);
      },
    });
  };

  // Batch upload handler
  const handleBatchUpload = async () => {
    if (selectedFiles.length === 0) return;

    await uploadMultiple(selectedFiles, {
      default_category: category,
      default_department: department,

      // Success callback
      onSuccess: (response) => {
        console.log('Batch upload successful:', response);
        console.log(`Uploaded ${response.successful} out of ${selectedFiles.length} files`);

        if (response.errors && response.errors.length > 0) {
          console.log('Errors:', response.errors);
        }

        // Reset form
        setSelectedFiles([]);
      },

      // Error callback
      onError: (error) => {
        console.error('Batch upload failed:', error);
      },

      // Progress callback
      onProgress: (progress) => {
        console.log('Batch upload progress:', progress);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Single Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle>Single Document Upload</CardTitle>
          <CardDescription>
            Upload a single document with metadata
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Input */}
          <div className="space-y-2">
            <Label htmlFor="single-file">Document File</Label>
            <Input
              id="single-file"
              type="file"
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              disabled={uploading}
            />
            {selectedFile && (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <FileText className="h-4 w-4" />
                {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title (Optional)</Label>
            <Input
              id="title"
              placeholder="Enter document title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={uploading}
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={category}
              onValueChange={(value) => setCategory(value as DocumentCategory)}
              disabled={uploading}
            >
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(DocumentCategory).map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Department */}
          <div className="space-y-2">
            <Label htmlFor="department">Department</Label>
            <Select
              value={department}
              onValueChange={(value) => setDepartment(value as Department)}
              disabled={uploading}
            >
              <SelectTrigger id="department">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(Department).map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Uploading...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}

          {/* Upload Button */}
          <Button
            onClick={handleSingleUpload}
            disabled={!selectedFile || uploading}
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload Document
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Batch Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle>Batch Upload</CardTitle>
          <CardDescription>
            Upload multiple documents at once
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Input */}
          <div className="space-y-2">
            <Label htmlFor="batch-files">Select Multiple Files</Label>
            <Input
              id="batch-files"
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              disabled={uploading}
            />
            {selectedFiles.length > 0 && (
              <div className="text-sm text-muted-foreground">
                <p className="font-medium">{selectedFiles.length} files selected:</p>
                <ul className="mt-2 space-y-1">
                  {selectedFiles.slice(0, 3).map((file, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {file.name} ({(file.size / 1024).toFixed(2)} KB)
                    </li>
                  ))}
                  {selectedFiles.length > 3 && (
                    <li className="text-muted-foreground italic">
                      ... and {selectedFiles.length - 3} more
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Default Category */}
          <div className="space-y-2">
            <Label htmlFor="batch-category">Default Category</Label>
            <Select
              value={category}
              onValueChange={(value) => setCategory(value as DocumentCategory)}
              disabled={uploading}
            >
              <SelectTrigger id="batch-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(DocumentCategory).map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Uploading batch...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}

          {/* Upload Button */}
          <Button
            onClick={handleBatchUpload}
            disabled={selectedFiles.length === 0 || uploading}
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading {selectedFiles.length} files...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload {selectedFiles.length} Documents
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Reset Button */}
      {error && (
        <Button onClick={reset} variant="outline" className="w-full">
          Reset Upload State
        </Button>
      )}
    </div>
  );
}

export default DocumentUploadExample;
