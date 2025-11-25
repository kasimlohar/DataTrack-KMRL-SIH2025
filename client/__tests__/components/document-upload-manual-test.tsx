/**
 * Manual Test Component for useDocumentUpload Hook
 *
 * This component can be used to manually test the hook in the browser.
 * Import this component into any page to test the upload functionality.
 *
 * Usage:
 * ```tsx
 * import { DocumentUploadManualTest } from '@/components/test/document-upload-manual-test';
 *
 * export default function TestPage() {
 *   return <DocumentUploadManualTest />;
 * }
 * ```
 *
 * @author DataTrack Team
 * @date November 25, 2025
 */

'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useDocumentUpload } from '@/hooks/use-document-upload';
import { Department, DocumentCategory } from '@/types/api';
import { AlertCircle, Check, Loader2, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export function DocumentUploadManualTest() {
  const { uploadDocument, uploadMultiple, uploading, progress, error, data, reset } = useDocumentUpload();

  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [multipleFiles, setMultipleFiles] = useState<File[]>([]);
  const [testLog, setTestLog] = useState<string[]>([]);

  // Log hook initialization
  useEffect(() => {
    console.log('✅ useDocumentUpload Hook loaded successfully');
    console.log('Hook functions:', {
      uploadDocument: typeof uploadDocument,
      uploadMultiple: typeof uploadMultiple,
      reset: typeof reset,
    });
    console.log('Hook state:', { uploading, progress, error, data });

    addLog('Hook initialized successfully');
    addLog(`Functions available: uploadDocument, uploadMultiple, reset`);
  }, []);

  // Add log entry
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setTestLog(prev => [`[${timestamp}] ${message}`, ...prev].slice(0, 20));
    console.log(`[Test Log] ${message}`);
  };

  // Test single upload
  const handleSingleUpload = async () => {
    if (!singleFile) {
      addLog('❌ No file selected for single upload');
      return;
    }

    addLog(`📤 Starting single upload: ${singleFile.name}`);

    const result = await uploadDocument(singleFile, {
      title: `Test Upload - ${singleFile.name}`,
      category: DocumentCategory.ENGINEERING,
      department: Department.ENGINEERING,
      tags: ['test', 'manual'],
      metadata: { testMode: true },

      onSuccess: (response) => {
        addLog(`✅ Upload successful! Document ID: ${response.document.id}`);
        console.log('Upload response:', response);
      },

      onError: (error) => {
        addLog(`❌ Upload failed: ${error.message}`);
        console.error('Upload error:', error);
      },

      onProgress: (p) => {
        addLog(`📊 Progress: ${p}%`);
      },
    });

    if (result) {
      addLog(`✅ Upload completed: ${result.document.id}`);
    } else {
      addLog('❌ Upload returned null (error occurred)');
    }
  };

  // Test batch upload
  const handleBatchUpload = async () => {
    if (multipleFiles.length === 0) {
      addLog('❌ No files selected for batch upload');
      return;
    }

    addLog(`📤 Starting batch upload: ${multipleFiles.length} files`);

    const result = await uploadMultiple(multipleFiles, {
      default_category: DocumentCategory.OPERATIONAL,
      default_department: Department.OPERATIONS,

      onSuccess: (response) => {
        addLog(`✅ Batch upload complete: ${response.successful} successful, ${response.failed} failed`);
        console.log('Batch response:', response);

        if (response.errors && response.errors.length > 0) {
          response.errors.forEach(({ filename, error }) => {
            addLog(`  ❌ ${filename}: ${error}`);
          });
        }
      },

      onError: (error) => {
        addLog(`❌ Batch upload failed: ${error.message}`);
        console.error('Batch error:', error);
      },

      onProgress: (p) => {
        addLog(`📊 Batch progress: ${p}%`);
      },
    });

    if (result) {
      addLog(`✅ Batch completed: ${result.successful}/${multipleFiles.length} uploaded`);
    } else {
      addLog('❌ Batch upload returned null (error occurred)');
    }
  };

  // Test reset
  const handleReset = () => {
    reset();
    addLog('🔄 State reset');
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">useDocumentUpload Manual Test</h1>
          <p className="text-muted-foreground">Test the document upload hook functionality</p>
        </div>
        <Badge variant={uploading ? 'default' : 'secondary'}>
          {uploading ? 'Uploading...' : 'Idle'}
        </Badge>
      </div>

      {/* Hook State Display */}
      <Card>
        <CardHeader>
          <CardTitle>Hook State</CardTitle>
          <CardDescription>Current state of useDocumentUpload hook</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Uploading</p>
              <p className="text-2xl font-bold flex items-center gap-2">
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5 text-green-500" />}
                {uploading ? 'Yes' : 'No'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Progress</p>
              <p className="text-2xl font-bold">{progress}%</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Error</p>
              <p className="text-2xl font-bold flex items-center gap-2">
                {error ? <X className="h-5 w-5 text-red-500" /> : <Check className="h-5 w-5 text-green-500" />}
                {error ? 'Yes' : 'No'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Data</p>
              <p className="text-2xl font-bold">
                {data ? 'Available' : 'None'}
              </p>
            </div>
          </div>

          {uploading && (
            <div className="space-y-2">
              <Progress value={progress} />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                <strong>Code:</strong> {error.code}<br />
                <strong>Message:</strong> {error.message}
              </AlertDescription>
            </Alert>
          )}

          {data && (
            <Alert>
              <Check className="h-4 w-4" />
              <AlertTitle>Last Upload Successful</AlertTitle>
              <AlertDescription>
                {'document' in data && (
                  <>
                    <strong>Document ID:</strong> {data.document.id}<br />
                    <strong>Filename:</strong> {data.document.original_filename}
                  </>
                )}
                {'successful' in data && (
                  <>
                    <strong>Successful:</strong> {data.successful}<br />
                    <strong>Failed:</strong> {data.failed}
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}

          <Button onClick={handleReset} variant="outline" disabled={uploading}>
            Reset State
          </Button>
        </CardContent>
      </Card>

      {/* Single Upload Test */}
      <Card>
        <CardHeader>
          <CardTitle>Test 1: Single Upload</CardTitle>
          <CardDescription>Test uploading a single document</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            type="file"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setSingleFile(file);
              if (file) addLog(`Selected file: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);
            }}
            disabled={uploading}
          />
          {singleFile && (
            <p className="text-sm text-muted-foreground">
              Selected: {singleFile.name} ({(singleFile.size / 1024).toFixed(2)} KB)
            </p>
          )}
          <Button onClick={handleSingleUpload} disabled={!singleFile || uploading}>
            <Upload className="mr-2 h-4 w-4" />
            Upload Single Document
          </Button>
        </CardContent>
      </Card>

      {/* Batch Upload Test */}
      <Card>
        <CardHeader>
          <CardTitle>Test 2: Batch Upload</CardTitle>
          <CardDescription>Test uploading multiple documents at once</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            type="file"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              setMultipleFiles(files);
              if (files.length > 0) {
                addLog(`Selected ${files.length} files for batch upload`);
              }
            }}
            disabled={uploading}
          />
          {multipleFiles.length > 0 && (
            <div className="text-sm text-muted-foreground">
              <p className="font-medium">{multipleFiles.length} files selected</p>
              <ul className="list-disc list-inside mt-1">
                {multipleFiles.slice(0, 5).map((file, index) => (
                  <li key={index}>{file.name}</li>
                ))}
                {multipleFiles.length > 5 && (
                  <li className="italic">... and {multipleFiles.length - 5} more</li>
                )}
              </ul>
            </div>
          )}
          <Button onClick={handleBatchUpload} disabled={multipleFiles.length === 0 || uploading}>
            <Upload className="mr-2 h-4 w-4" />
            Upload {multipleFiles.length} Documents
          </Button>
        </CardContent>
      </Card>

      {/* Test Log */}
      <Card>
        <CardHeader>
          <CardTitle>Test Log</CardTitle>
          <CardDescription>Real-time log of hook activities</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm h-64 overflow-y-auto">
            {testLog.length === 0 ? (
              <p className="text-gray-500">No logs yet...</p>
            ) : (
              testLog.map((log, index) => (
                <div key={index}>{log}</div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Test Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <ol className="list-decimal list-inside space-y-2">
            <li>Check browser console for detailed logs</li>
            <li>Test single upload with a PDF or document file</li>
            <li>Test batch upload with multiple files</li>
            <li>Monitor progress bar during upload</li>
            <li>Check toast notifications</li>
            <li>Test reset functionality after upload</li>
            <li>Test error handling by uploading invalid files (if backend validation exists)</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

export default DocumentUploadManualTest;
