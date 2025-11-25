"use client";

import { AlertCircle, CheckCircle, Loader2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { apiClient } from "../services/api-client";

interface UploadResultMeta {
  id: string;
  title: string;
  storage_provider?: string;
  storage_path?: string;
  file_url?: string;
  url_expires_at?: string;
  file_size?: number;
}

export const DocumentUploadTest: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResultMeta | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      const response = await apiClient.documents.upload(
        file,
        { title: file.name, category: 'ENGINEERING' } as any,
        (p) => setProgress(Math.round(p))
      );

      // Response expected shape: { success, data/document }
      const doc = (response as any).document || (response as any).data || response;

      const meta: UploadResultMeta = {
        id: doc.id,
        title: doc.title,
        storage_provider: doc.storage_provider,
        storage_path: doc.storage_path,
        file_url: doc.file_url,
        url_expires_at: doc.url_expires_at,
        file_size: doc.file_size
      };
      setResult(meta);
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const expired = result?.url_expires_at ? new Date(result.url_expires_at) < new Date() : false;

  return (
    <div className="max-w-xl mx-auto p-6 border rounded-lg bg-white shadow-sm space-y-4">
      <h2 className="text-xl font-semibold">S3 Storage Verification Upload</h2>
      <p className="text-sm text-gray-600">Upload a file to verify backend → S3 → DB flow.</p>

      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          onChange={handleFileSelect}
          className="block w-full text-sm"
        />
        {file && <p className="text-xs text-gray-500">Selected: {file.name} ({Math.round(file.size / 1024)} KB)</p>}
      </div>

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {uploading ? (
          <>
            <Loader2 className="animate-spin h-4 w-4 mr-2" /> Uploading {progress}%
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 mr-2" /> Upload & Verify
          </>
        )}
      </button>

      {error && (
        <div className="flex items-center text-red-600 text-sm"><AlertCircle className="h-4 w-4 mr-1" /> {error}</div>
      )}

      {result && (
        <div className="mt-4 p-4 rounded border bg-gray-50 space-y-2">
          <div className="flex items-center text-green-600 font-medium"><CheckCircle className="h-5 w-5 mr-1" /> Upload Successful</div>
          <div className="grid grid-cols-1 gap-1 text-xs">
            <div><span className="font-semibold">ID:</span> {result.id}</div>
            <div><span className="font-semibold">Title:</span> {result.title}</div>
            <div><span className="font-semibold">Provider:</span> {result.storage_provider}</div>
            <div><span className="font-semibold">S3 Key:</span> {result.storage_path}</div>
            <div><span className="font-semibold">Size:</span> {result.file_size} bytes</div>
            <div><span className="font-semibold">Presigned URL Expires:</span> {result.url_expires_at}</div>
            <div>
              <span className="font-semibold">URL Status:</span> {expired ? <span className="text-red-600">Expired</span> : <span className="text-green-600">Valid</span>}
            </div>
            {result.file_url && (
              <div className="mt-2">
                <a
                  href={result.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline break-all"
                >
                  Open File (Presigned)
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 text-xs text-gray-500 space-y-1">
        <p>Verification Steps:</p>
        <ol className="list-decimal ml-4 space-y-1">
          <li>Upload file (this component) → Backend Express route.</li>
          <li>Backend stores S3 object and returns presigned URL + metadata.</li>
          <li>Supabase DB row updated with storage_provider="s3" & storage_path.</li>
          <li>Open presigned URL to confirm S3 access.</li>
          <li>Run SQL: SELECT id, storage_provider, storage_path, url_expires_at FROM document ORDER BY created_at DESC LIMIT 5;</li>
        </ol>
      </div>
    </div>
  );
};
