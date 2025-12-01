"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  FileText, 
  Calendar,
  User,
  FolderOpen,
  Star,
  Share2,
  AlertCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import RagChat from "../chat/RagChat";
import DocumentDetailDialog from "@/components/DocumentDetailDialog";

interface Document {
  id: string;
  filename: string;
  filetype: string;
  filesize: number;
  target_department?: string;
  uploaded_by_name?: string;
  created_at: string;
  classification?: string;
  classification_confidence?: number;
  chunk_count?: number;
  s3_url?: string;
  download_url?: string;
}

const DocumentSearchPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [selectedFileType, setSelectedFileType] = useState<string | null>(null);
  const [selectedClassification, setSelectedClassification] = useState<string | null>(null);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const router = useRouter();

  // Fetch documents on mount and when filters change
  useEffect(() => {
    fetchDocuments();
  }, [selectedDepartment, selectedFileType, selectedClassification]);

  const fetchDocuments = async () => {
    setLoading(true);
    setError(null);
    setIsSearchMode(false);

    try {
      const params = new URLSearchParams();
      params.append("limit", "20");
      
      if (selectedDepartment) params.append("department", selectedDepartment);
      if (selectedFileType) params.append("filetype", selectedFileType);
      if (selectedClassification) params.append("classification", selectedClassification);

      const response = await fetch(`http://localhost:8001/api/document/list?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }

      const data = await response.json();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      console.error("Error fetching documents:", err);
    } finally {
      setLoading(false);
    }
  };

  const searchDocumentsByFilename = async () => {
    if (!searchQuery.trim()) {
      fetchDocuments();
      return;
    }

    setLoading(true);
    setError(null);
    setIsSearchMode(true);

    try {
      const params = new URLSearchParams();
      params.append("filename", searchQuery);
      params.append("limit", "20");

      const response = await fetch(`http://localhost:8001/api/document/search?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error("Failed to search documents");
      }

      const data = await response.json();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      console.error("Error searching documents:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      searchDocumentsByFilename();
    }
  };

  const handleDocumentClick = (docId: string) => {
    setSelectedDocumentId(docId);
    setIsDialogOpen(true);
  };

  const handleDownload = (doc: Document) => {
    if (doc.download_url) {
      const link = document.createElement('a');
      link.href = doc.download_url;
      link.download = doc.filename;
      link.click();
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleFilterChange = (type: 'department' | 'filetype' | 'classification', value: string | null) => {
    switch (type) {
      case 'department':
        setSelectedDepartment(selectedDepartment === value ? null : value);
        break;
      case 'filetype':
        setSelectedFileType(selectedFileType === value ? null : value);
        break;
      case 'classification':
        setSelectedClassification(selectedClassification === value ? null : value);
        break;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Document Search & Browse</h1>
          <p className="text-muted-foreground">Semantic RAG search + Keyword search by filename</p>
        </div>
      </div>
      
      {/* RAG Chat Component */}
      <RagChat />

      {/* Document Detail Dialog */}
      <DocumentDetailDialog 
        documentId={selectedDocumentId}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Filters Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Filters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Department Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Department</Label>
                <div className="space-y-2">
                  {["Operations", "Finance", "HR", "Engineering", "Safety & Compliance"].map((dept) => (
                    <div key={dept} className="flex items-center space-x-2">
                      <Checkbox 
                        id={dept} 
                        checked={selectedDepartment === dept}
                        onCheckedChange={() => handleFilterChange('department', dept)}
                      />
                      <Label htmlFor={dept} className="text-sm cursor-pointer">{dept}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* File Type Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">File Type</Label>
                <div className="space-y-2">
                  {["pdf", "docx", "xlsx", "pptx", "txt"].map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <Checkbox 
                        id={type}
                        checked={selectedFileType === type}
                        onCheckedChange={() => handleFilterChange('filetype', type)}
                      />
                      <Label htmlFor={type} className="text-sm cursor-pointer">{type.toUpperCase()}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Classification Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Classification</Label>
                <div className="space-y-2">
                  {["Safety Report", "Financial Document", "Engineering Document", "HR Document", "Operational Document"].map((classification) => (
                    <div key={classification} className="flex items-center space-x-2">
                      <Checkbox 
                        id={classification}
                        checked={selectedClassification === classification}
                        onCheckedChange={() => handleFilterChange('classification', classification)}
                      />
                      <Label htmlFor={classification} className="text-sm cursor-pointer">{classification}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Clear Filters Button */}
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full"
                onClick={() => {
                  setSelectedDepartment(null);
                  setSelectedFileType(null);
                  setSelectedClassification(null);
                  setSearchQuery("");
                }}
              >
                Clear All Filters
              </Button>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">
                  {isSearchMode ? "Search Results" : "Showing"}
                </span>
                <span className="text-sm font-medium">{documents.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Max Display</span>
                <span className="text-sm font-medium">20 docs</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Active Filters</span>
                <span className="text-sm font-medium">
                  {[selectedDepartment, selectedFileType, selectedClassification].filter(Boolean).length}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* Search Bar */}
          <Card>
            <CardContent className="p-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search documents by filename (keyword search)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleSearchKeyPress}
                    className="pl-10"
                  />
                </div>
                <Button onClick={searchDocumentsByFilename} disabled={loading}>
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
                {searchQuery && (
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setSearchQuery("");
                      fetchDocuments();
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Loading State */}
          {loading && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="min-h-[280px]">
                  <CardContent className="p-4 space-y-3">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Error State */}
          {error && (
            <Card>
              <CardContent className="p-8 text-center">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Error Loading Documents</h3>
                <p className="text-muted-foreground mb-4">{error}</p>
                <Button onClick={fetchDocuments}>Retry</Button>
              </CardContent>
            </Card>
          )}

          {/* Search Results */}
          {!loading && !error && (
            <Tabs defaultValue="grid" className="space-y-4">
              <div className="flex justify-between items-center">
                <TabsList>
                  <TabsTrigger value="grid">Grid View</TabsTrigger>
                  <TabsTrigger value="list">List View</TabsTrigger>
                </TabsList>
                <p className="text-sm text-muted-foreground">
                  {isSearchMode ? "Search Results: " : "Most Recent 20 Documents"}
                  {documents.length} document{documents.length !== 1 ? 's' : ''}
                </p>
              </div>

              <TabsContent value="grid">
                {documents.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Documents Found</h3>
                      <p className="text-muted-foreground">
                        {isSearchMode 
                          ? "Try a different search term or clear your search" 
                          : "No documents match the selected filters"}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 items-start">
                    {documents.map((document) => (
                      <Card key={document.id} className="cursor-pointer hover:shadow-md transition-shadow min-h-[280px] flex flex-col">
                        <div className="relative p-4 pb-2">
                          {/* Classification Badge - Fixed Position */}
                          {document.classification && (
                            <div className="absolute top-2 right-2">
                              <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                                {document.classification}
                              </Badge>
                            </div>
                          )}
                          
                          {/* File Icon and Type */}
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                              <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {document.filetype.toUpperCase()}
                            </Badge>
                          </div>
                          
                          {/* Document Title */}
                          <CardTitle className="text-sm font-medium line-clamp-2 min-h-[2.5rem] mb-2 pr-16">
                            {document.filename}
                          </CardTitle>
                        </div>

                        <CardContent className="flex-1 flex flex-col space-y-3 p-4 pt-0">
                          {/* Department and Confidence */}
                          <div className="space-y-2 text-xs text-muted-foreground">
                            {document.target_department && (
                              <div className="flex items-center gap-2">
                                <FolderOpen className="h-3 w-3 flex-shrink-0" />
                                <span className="truncate">{document.target_department}</span>
                              </div>
                            )}
                            {document.uploaded_by_name && (
                              <div className="flex items-center gap-2">
                                <User className="h-3 w-3 flex-shrink-0" />
                                <span className="truncate">{document.uploaded_by_name}</span>
                              </div>
                            )}
                          </div>

                          {/* Date and Size */}
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              <span>{formatDate(document.created_at)}</span>
                            </div>
                            <span>{formatFileSize(document.filesize)}</span>
                          </div>

                          {/* Classification Info */}
                          <div className="flex flex-wrap gap-1 min-h-[1.5rem]">
                            {document.classification_confidence && (
                              <Badge variant="secondary" className="text-xs">
                                {(document.classification_confidence * 100).toFixed(0)}% confidence
                              </Badge>
                            )}
                            {document.chunk_count && (
                              <Badge variant="outline" className="text-xs">
                                {document.chunk_count} chunks
                              </Badge>
                            )}
                          </div>

                          {/* Action Buttons - Always at bottom */}
                          <div className="flex gap-1 mt-auto pt-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="flex-1 text-xs"
                              onClick={() => handleDocumentClick(document.id)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="flex-1 text-xs"
                              onClick={() => handleDownload(document)}
                              disabled={!document.download_url}
                            >
                              <Download className="h-3 w-3 mr-1" />
                              Download
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 w-8 p-0"
                              onClick={() => {
                                if (document.s3_url) window.open(document.s3_url, '_blank');
                              }}
                              disabled={!document.s3_url}
                            >
                              <Share2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="list">
                {documents.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Documents Found</h3>
                      <p className="text-muted-foreground">
                        {isSearchMode 
                          ? "Try a different search term or clear your search" 
                          : "No documents match the selected filters"}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <div className="space-y-0">
                      {documents.map((document, index) => (
                        <div key={document.id}>
                          <div className="flex items-center justify-between p-4 hover:bg-muted/50 cursor-pointer">
                            <div className="flex items-center gap-4 flex-1" onClick={() => handleDocumentClick(document.id)}>
                              <FileText className="h-5 w-5 text-primary" />
                              <div className="flex-1 min-w-0">
                                <h3 className="font-medium truncate">{document.filename}</h3>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                                  {document.target_department && <span>{document.target_department}</span>}
                                  {document.target_department && <span>•</span>}
                                  {document.uploaded_by_name && <span>{document.uploaded_by_name}</span>}
                                  {document.uploaded_by_name && <span>•</span>}
                                  <span>{formatDate(document.created_at)}</span>
                                  <span>•</span>
                                  <span>{formatFileSize(document.filesize)}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {document.filetype.toUpperCase()}
                                </Badge>
                                {document.classification && (
                                  <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                                    {document.classification}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-1 ml-4">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleDocumentClick(document.id)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleDownload(document)}
                                disabled={!document.download_url}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  if (document.s3_url) window.open(document.s3_url, '_blank');
                                }}
                                disabled={!document.s3_url}
                              >
                                <Share2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          {index < documents.length - 1 && <Separator />}
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentSearchPage;
