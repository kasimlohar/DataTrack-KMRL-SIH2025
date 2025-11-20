import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  FileTextIcon, 
  DownloadIcon, 
  ExternalLinkIcon, 
  CalendarIcon, 
  UserIcon, 
  FolderIcon,
  FileIcon,
  LayersIcon,
  LanguagesIcon,
  CheckCircleIcon
} from "lucide-react";

interface DocumentDetails {
  id: string;
  filename: string;
  filetype: string;
  filesize: number;
  s3_key: string;
  s3_url?: string;
  download_url?: string;
  extracted_text?: string;
  original_language?: string;
  translated_text?: string;
  classification?: string;
  classification_confidence?: number;
  target_department?: string;
  chunk_count?: number;
  uploaded_by_name?: string;
  uploaded_by_email?: string;
  uploaded_by_department?: string;
  created_at?: string;
}

interface DocumentDetailDialogProps {
  documentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DocumentDetailDialog({ 
  documentId, 
  open, 
  onOpenChange 
}: DocumentDetailDialogProps) {
  const [document, setDocument] = useState<DocumentDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFullText, setShowFullText] = useState(false);

  useEffect(() => {
    if (open && documentId) {
      fetchDocumentDetails();
    }
  }, [open, documentId]);

  const fetchDocumentDetails = async () => {
    if (!documentId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`http://localhost:8001/api/document/${documentId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch document details');
      }
      
      const data = await response.json();
      setDocument(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Error fetching document:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleViewDocument = () => {
    if (document?.s3_url) {
      window.open(document.s3_url, '_blank');
    }
  };

  const handleDownload = () => {
    if (document?.download_url) {
      const link = window.document.createElement('a');
      link.href = document.download_url;
      link.download = document.filename || 'document';
      link.click();
    }
  };

  const getTextToDisplay = () => {
    // Show translated_text if available, otherwise extracted_text
    return document?.translated_text || document?.extracted_text || '';
  };

  const shouldShowTranslation = () => {
    return document?.translated_text && document?.original_language !== 'en';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FileTextIcon className="h-5 w-5 text-primary" />
            Document Details
          </DialogTitle>
          <DialogDescription>
            Complete information about this document
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="space-y-4 py-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {error && (
          <div className="py-8 text-center">
            <p className="text-destructive">Error: {error}</p>
            <Button onClick={fetchDocumentDetails} className="mt-4" variant="outline">
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && document && (
          <div className="space-y-6 py-4">
            {/* File Info Section */}
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold truncate">{document.filename}</h3>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      <FileIcon className="h-3 w-3 mr-1" />
                      {document.filetype.toUpperCase()}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {formatFileSize(document.filesize)}
                    </Badge>
                    {document.chunk_count !== undefined && (
                      <Badge variant="outline" className="text-xs bg-blue-50 dark:bg-blue-950/30">
                        <LayersIcon className="h-3 w-3 mr-1" />
                        {document.chunk_count} chunks
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <Button 
                    onClick={handleViewDocument} 
                    disabled={!document.s3_url}
                    size="sm"
                    variant="outline"
                  >
                    <ExternalLinkIcon className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  <Button 
                    onClick={handleDownload}
                    disabled={!document.download_url}
                    size="sm"
                  >
                    <DownloadIcon className="h-4 w-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>

              {/* Classification Section */}
              {document.classification && (
                <div className="p-4 rounded-lg bg-muted/50 border">
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <FolderIcon className="h-4 w-4 text-primary" />
                    Classification
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge className="text-xs">
                      {document.classification}
                    </Badge>
                    {document.classification_confidence !== undefined && (
                      <Badge variant="outline" className="text-xs">
                        <CheckCircleIcon className="h-3 w-3 mr-1" />
                        {(document.classification_confidence * 100).toFixed(0)}% confidence
                      </Badge>
                    )}
                    {document.target_department && (
                      <Badge variant="secondary" className="text-xs">
                        {document.target_department}
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {/* Language Section */}
              {document.original_language && (
                <div className="p-4 rounded-lg bg-muted/50 border">
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <LanguagesIcon className="h-4 w-4 text-primary" />
                    Language
                  </h4>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">
                      Original: {document.original_language.toUpperCase()}
                    </Badge>
                    {shouldShowTranslation() && (
                      <Badge variant="outline" className="text-xs bg-green-50 dark:bg-green-950/30">
                        Translated to English
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {/* Upload Info Section */}
              <div className="p-4 rounded-lg bg-muted/50 border">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-primary" />
                  Upload Information
                </h4>
                <div className="space-y-2 text-sm">
                  {document.uploaded_by_name && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Uploaded by:</span>
                      <span className="font-medium">{document.uploaded_by_name}</span>
                    </div>
                  )}
                  {document.uploaded_by_email && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Email:</span>
                      <span className="font-medium">{document.uploaded_by_email}</span>
                    </div>
                  )}
                  {document.uploaded_by_department && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Department:</span>
                      <Badge variant="outline" className="text-xs">
                        {document.uploaded_by_department}
                      </Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{formatDate(document.created_at)}</span>
                  </div>
                </div>
              </div>

              {/* Text Content Section */}
              {getTextToDisplay() && (
                <div className="space-y-4">
                  {/* Translated Content (English) */}
                  {shouldShowTranslation() && (
                    <div className="p-4 rounded-lg bg-muted/50 border">
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                        <FileTextIcon className="h-4 w-4 text-primary" />
                        Translated Content (English)
                      </h4>
                      <div className="relative">
                        <div className={`text-sm text-muted-foreground whitespace-pre-wrap ${!showFullText ? 'max-h-48 overflow-hidden' : ''}`}>
                          {showFullText 
                            ? document?.translated_text
                            : (document?.translated_text || '').substring(0, 500) + ((document?.translated_text || '').length > 500 ? '...' : '')
                          }
                        </div>
                        {(document?.translated_text || '').length > 500 && (
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => setShowFullText(!showFullText)}
                            className="mt-2 p-0 h-auto"
                          >
                            {showFullText ? 'Show less' : 'Read more'}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Original Content (Malayalam or English) */}
                  <div className="p-4 rounded-lg bg-muted/50 border">
                    <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <FileTextIcon className="h-4 w-4 text-primary" />
                      {shouldShowTranslation() ? `Original Content (${document?.original_language?.toUpperCase()})` : 'Extracted Content'}
                    </h4>
                    <div className="relative">
                      <div className={`text-sm text-muted-foreground whitespace-pre-wrap ${!showFullText ? 'max-h-48 overflow-hidden' : ''}`}>
                        {showFullText 
                          ? document?.extracted_text
                          : (document?.extracted_text || '').substring(0, 500) + ((document?.extracted_text || '').length > 500 ? '...' : '')
                        }
                      </div>
                      {(document?.extracted_text || '').length > 500 && (
                        <Button
                          variant="link"
                          size="sm"
                          onClick={() => setShowFullText(!showFullText)}
                          className="mt-2 p-0 h-auto"
                        >
                          {showFullText ? 'Show less' : 'Read more'}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
