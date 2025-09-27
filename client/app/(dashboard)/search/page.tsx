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
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  Brain,
  AlertTriangle,
  Users,
  MessageSquare
} from "lucide-react";
import { useRouter } from "next/navigation";

interface Document {
  id: string;
  title: string;
  type: string;
  department: string;
  uploadedBy: string;
  uploadDate: string;
  size: string;
  tags: string[];
  status: "draft" | "approved" | "archived";
  compliance: boolean;
  expertise?: "high" | "medium" | "low";
  transferStatus?: "transferred" | "at-risk" | "preserved";
  semanticScore?: number;
}

const DocumentSearchPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [semanticMode, setSemanticMode] = useState(false);
  const [searchMode, setSearchMode] = useState<"documents" | "answer">("documents");
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [aiAnswer, setAiAnswer] = useState("");
  const router = useRouter();

  // Enhanced mock documents with semantic metadata and better search terms
  const mockDocuments: Document[] = [
    {
      id: "1",
      title: "Safety Compliance Report Q2 2024",
      type: "PDF",
      department: "Safety & Compliance",
      uploadedBy: "John Kumar",
      uploadDate: "2024-06-15",
      size: "2.4 MB",
      tags: ["safety", "compliance", "quarterly", "incidents", "protocols"],
      status: "approved",
      compliance: true,
      expertise: "high",
      transferStatus: "at-risk",
      semanticScore: 97,
    },
    {
      id: "6",
      title: "Emergency Response Protocols",
      type: "PDF",
      department: "Safety & Compliance",
      uploadedBy: "John Kumar",
      uploadDate: "2024-03-20",
      size: "1.5 MB",
      tags: ["emergency", "protocols", "safety", "evacuation", "response"],
      status: "approved",
      compliance: true,
      expertise: "high",
      transferStatus: "at-risk",
      semanticScore: 95,
    },
    {
      id: "3",
      title: "Financial Statement Q1 2024",
      type: "XLSX",
      department: "Finance",
      uploadedBy: "Mike Johnson",
      uploadDate: "2024-04-30",
      size: "1.8 MB",
      tags: ["finance", "quarterly", "statement", "budget", "revenue"],
      status: "approved",
      compliance: true,
      expertise: "medium",
      transferStatus: "transferred",
      semanticScore: 92,
    },
    {
      id: "2",
      title: "Metro Line Extension Proposal",
      type: "DOCX",
      department: "Engineering",
      uploadedBy: "Sarah Smith",
      uploadDate: "2024-06-10",
      size: "5.1 MB",
      tags: ["engineering", "proposal", "expansion", "construction", "planning"],
      status: "draft",
      compliance: false,
      expertise: "high",
      transferStatus: "preserved",
      semanticScore: 88,
    },
    {
      id: "5",
      title: "Maintenance Schedule June",
      type: "PDF",
      department: "Operations",
      uploadedBy: "David Chen",
      uploadDate: "2024-05-28",
      size: "890 KB",
      tags: ["maintenance", "schedule", "operations", "repairs", "upkeep"],
      status: "draft",
      compliance: false,
      expertise: "high",
      transferStatus: "at-risk",
      semanticScore: 85,
    },
    {
      id: "4",
      title: "Employee Handbook 2024",
      type: "PDF",
      department: "HR",
      uploadedBy: "Lisa Wong",
      uploadDate: "2024-01-15",
      size: "3.2 MB",
      tags: ["hr", "handbook", "policies", "guidelines", "procedures"],
      status: "approved",
      compliance: true,
      expertise: "medium",
      transferStatus: "preserved",
      semanticScore: 78,
    },
  ];

  // Enhanced question detection and AI responses
  const isQuestion = (query: string) => {
    const questionWords = ['what', 'how', 'why', 'when', 'where', 'who', 'which'];
    return questionWords.some(word => query.toLowerCase().includes(word)) || query.includes('?');
  };

  // Enhanced semantic search with better matching
  const performSemanticSearch = (query: string) => {
    const queryLower = query.toLowerCase();
    
    // Enhanced scoring based on multiple factors
    return mockDocuments.map(doc => {
      let score = 0;
      
      // Title matching (highest weight)
      if (doc.title.toLowerCase().includes(queryLower)) score += 40;
      
      // Author matching (high weight for knowledge retention)
      if (doc.uploadedBy.toLowerCase().includes(queryLower)) score += 35;
      
      // Department matching
      if (doc.department.toLowerCase().includes(queryLower)) score += 25;
      
      // Tags matching
      const tagMatches = doc.tags.filter(tag => 
        tag.toLowerCase().includes(queryLower) || queryLower.includes(tag.toLowerCase())
      ).length;
      score += tagMatches * 15;
      
      // Content-based matching (simulated)
      const contentKeywords = {
        'safety': ['safety', 'compliance', 'emergency', 'protocols'],
        'maintenance': ['maintenance', 'schedule', 'operations', 'repairs'],
        'financial': ['finance', 'statement', 'budget', 'quarterly'],
        'engineering': ['engineering', 'proposal', 'construction', 'planning'],
        'emergency': ['emergency', 'response', 'protocols', 'evacuation']
      };
      
      Object.entries(contentKeywords).forEach(([key, keywords]) => {
        if (queryLower.includes(key)) {
          keywords.forEach(keyword => {
            if (doc.tags.includes(keyword) || doc.title.toLowerCase().includes(keyword)) {
              score += 10;
            }
          });
        }
      });
      
      return { ...doc, semanticScore: Math.min(Math.round(score), 99) };
    }).filter(doc => doc.semanticScore > 0);
  };

  // Generate contextual AI responses
  const generateAIResponse = (query: string) => {
    const queryLower = query.toLowerCase();
    
    if (queryLower.includes('emergency') || queryLower.includes('protocol')) {
      return "Based on KMRL safety protocols, emergency procedures involve immediate evacuation announcement, staff coordination through control room, passenger guidance to nearest exits, and coordination with external emergency services. Key protocols are documented in the Emergency Response Protocols by John Kumar (March 2024) and Safety Compliance Report Q2 2024.";
    }
    
    if (queryLower.includes('compliance') || queryLower.includes('requirement')) {
      return "KMRL compliance requirements include quarterly safety reports, regulatory submissions to Commissioner of Metro Rail Safety, financial auditing standards, and environmental clearances. Current compliance rate is 94.2% as per the latest Safety Compliance Report Q2 2024 by John Kumar.";
    }
    
    if (queryLower.includes('maintenance') || queryLower.includes('schedule')) {
      return "Metro maintenance follows a structured schedule covering rolling stock, track infrastructure, station equipment, and power systems. Monthly schedules are prepared by Operations team, with detailed procedures documented by David Chen in the Maintenance Schedule June 2024.";
    }
    
    if (queryLower.includes('john kumar') || queryLower.includes('safety')) {
      return "John Kumar is the Safety Officer who has authored critical safety documents including the Safety Compliance Report Q2 2024 and Emergency Response Protocols. His expertise covers incident management, regulatory compliance, and safety protocol development. Knowledge transfer is recommended given his high-risk departure status.";
    }
    
    if (queryLower.includes('financial') || queryLower.includes('budget') || queryLower.includes('finance')) {
      return "KMRL financial operations include quarterly budget reviews, expense tracking, and revenue analysis. The latest Financial Statement Q1 2024 by Mike Johnson shows operational efficiency improvements and cost optimization measures across all departments.";
    }
    
    if (queryLower.includes('employee') || queryLower.includes('hr') || queryLower.includes('handbook')) {
      return "Employee policies and procedures are outlined in the Employee Handbook 2024 by Lisa Wong. This includes leave policies, performance guidelines, training requirements, and workplace safety protocols for all KMRL staff members.";
    }
    
    if (queryLower.includes('engineering') || queryLower.includes('construction') || queryLower.includes('expansion')) {
      return "KMRL engineering projects focus on system expansion and infrastructure improvements. The Metro Line Extension Proposal by Sarah Smith details planned expansions, technical specifications, and construction timelines for upcoming projects.";
    }
    
    return "I found relevant documents in the KMRL system. The most relevant results include safety protocols, maintenance procedures, and compliance reports. Please check the document results below for detailed information.";
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    
    if (semanticMode && value.length > 0) {
      const detectedMode = isQuestion(value) ? "answer" : "documents";
      setSearchMode(detectedMode);
    }
  };

  // Handle AI response generation when search mode or query changes
  useEffect(() => {
    if (semanticMode && searchMode === "answer" && searchQuery.length > 0) {
      setAiAnswer(""); // Clear previous answer
      const timer = setTimeout(() => {
        setAiAnswer(generateAIResponse(searchQuery));
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [searchMode, searchQuery, semanticMode]);

  // Enhanced filtering with semantic search
  const filteredDocuments = semanticMode && searchQuery.length > 0 
    ? performSemanticSearch(searchQuery)
    : mockDocuments.filter(doc => 
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.uploadedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      ).sort((a, b) => semanticMode ? (b.semanticScore || 0) - (a.semanticScore || 0) : 0);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-success/10 text-success border-success/20 text-xs">Approved</Badge>;
      case "draft":
        return <Badge variant="secondary" className="text-xs">Draft</Badge>;
      case "archived":
        return <Badge variant="outline" className="text-xs">Archived</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs">{status}</Badge>;
    }
  };

  const getTransferStatusBadge = (status?: string) => {
    switch (status) {
      case "at-risk":
        return <Badge className="bg-warning/10 text-warning border-warning/20 text-xs"><AlertTriangle className="h-3 w-3 mr-1" />At Risk</Badge>;
      case "transferred":
        return <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">Transferred</Badge>;
      case "preserved":
        return <Badge className="bg-success/10 text-success border-success/20 text-xs">Preserved</Badge>;
      default:
        return null;
    }
  };

  const getExpertiseBadge = (expertise?: string) => {
    switch (expertise) {
      case "high":
        return <Badge variant="outline" className="text-xs border-warning/30 text-warning">High Expertise</Badge>;
      case "medium":
        return <Badge variant="outline" className="text-xs border-primary/30 text-primary">Medium</Badge>;
      case "low":
        return <Badge variant="outline" className="text-xs border-muted-foreground/30 text-muted-foreground">Basic</Badge>;
      default:
        return null;
    }
  };

  // Demo-focused knowledge suggestions
  const knowledgeSuggestions = [
    "safety protocols by John Kumar",
    "What are emergency procedures?",
    "maintenance procedures",
    "How to handle compliance?"
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Document Search & Browse</h1>
          <p className="text-muted-foreground">Find and manage your documents efficiently</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Results
          </Button>
          <Button>
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filter
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Enhanced Filters Sidebar */}
        <div className="space-y-4">
          {/* Knowledge Discovery Card */}
          {semanticMode && (
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  Knowledge Discovery
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">At Risk Knowledge</span>
                  <span className="font-medium text-warning">
                    {mockDocuments.filter(d => d.transferStatus === "at-risk").length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Preserved</span>
                  <span className="font-medium text-success">
                    {mockDocuments.filter(d => d.transferStatus === "preserved").length}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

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
                      <Checkbox id={dept} />
                      <Label htmlFor={dept} className="text-sm">{dept}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Knowledge Status Filter - Only show in semantic mode */}
              {semanticMode && (
                <>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Knowledge Status</Label>
                    <div className="space-y-2">
                      {[
                        { id: "at-risk", label: "At Risk", color: "text-warning" },
                        { id: "transferred", label: "Transferred", color: "text-primary" },
                        { id: "preserved", label: "Preserved", color: "text-success" }
                      ].map((status) => (
                        <div key={status.id} className="flex items-center space-x-2">
                          <Checkbox id={status.id} />
                          <Label htmlFor={status.id} className={`text-sm ${status.color}`}>
                            {status.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {/* File Type Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">File Type</Label>
                <div className="space-y-2">
                  {["PDF", "DOCX", "XLSX", "PPTX", "TXT"].map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <Checkbox id={type} />
                      <Label htmlFor={type} className="text-sm">{type}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Status Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Status</Label>
                <div className="space-y-2">
                  {["Approved", "Draft", "Archived"].map((status) => (
                    <div key={status} className="flex items-center space-x-2">
                      <Checkbox id={status} />
                      <Label htmlFor={status} className="text-sm">{status}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Date Range */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Upload Date</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="quarter">This Quarter</SelectItem>
                    <SelectItem value="year">This Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Enhanced Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Documents</span>
                <span className="text-sm font-medium">{mockDocuments.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Filtered Results</span>
                <span className="text-sm font-medium">{filteredDocuments.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Compliance Rate</span>
                <span className="text-sm font-medium">
                  {Math.round((mockDocuments.filter(d => d.compliance).length / mockDocuments.length) * 100)}%
                </span>
              </div>
              {semanticMode && (
                <>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">At Risk Knowledge</span>
                    <span className="text-sm font-medium text-warning">
                      {mockDocuments.filter(d => d.transferStatus === "at-risk").length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Preserved Knowledge</span>
                    <span className="text-sm font-medium text-success">
                      {mockDocuments.filter(d => d.transferStatus === "preserved").length}
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* Enhanced Search Bar */}
          <Card>
            <CardContent className="p-4 space-y-4">
              {/* Semantic Search Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Switch
                    id="semantic-mode"
                    checked={semanticMode}
                    onCheckedChange={setSemanticMode}
                  />
                  <Label htmlFor="semantic-mode" className="flex items-center gap-2 text-sm font-medium">
                    <Brain className="h-4 w-4 text-blue-600" />
                    Semantic Search
                  </Label>
                </div>
                {semanticMode && (
                  <div className="flex gap-1">
                    <Button
                      variant={searchMode === "documents" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setSearchMode("documents")}
                    >
                      Documents
                    </Button>
                    <Button
                      variant={searchMode === "answer" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setSearchMode("answer")}
                    >
                      <MessageSquare className="h-3 w-3 mr-1" />
                      AI Answer
                    </Button>
                  </div>
                )}
              </div>

              {/* Search Input */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder={
                      semanticMode 
                        ? "Ask DataTrack... e.g., 'safety protocols by John Kumar' or 'What are emergency procedures?'"
                        : "Search documents by title, department, or tags..."
                    }
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className={`pl-10 ${semanticMode ? 'border-primary/20 bg-primary/5' : ''}`}
                  />
                </div>
                <Select>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="name">Name</SelectItem>
                    <SelectItem value="size">Size</SelectItem>
                    <SelectItem value="department">Department</SelectItem>
                    {semanticMode && <SelectItem value="relevance">Relevance</SelectItem>}
                  </SelectContent>
                </Select>
              </div>

              {/* Knowledge Suggestions */}
              {semanticMode && searchQuery.length === 0 && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Try asking:</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {knowledgeSuggestions.map((suggestion, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        className="text-xs justify-start h-8"
                        onClick={() => setSearchQuery(suggestion)}
                      >
                        {suggestion}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Answer Section */}
          {semanticMode && searchMode === "answer" && searchQuery.length > 0 && (
            <Card className="border-l-4 border-l-primary">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  AI Response
                </CardTitle>
              </CardHeader>
              <CardContent>
                {aiAnswer ? (
                  <div className="space-y-3">
                    <p className="text-sm leading-relaxed">{aiAnswer}</p>
                    <div className="text-xs text-muted-foreground">
                      Sources: {filteredDocuments.slice(0, 2).map(d => d.title).join(", ")}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                    Generating response...
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Search Results */}
          <Tabs defaultValue="grid" className="space-y-4">
            <div className="flex justify-between items-center">
              <TabsList>
                <TabsTrigger value="grid">Grid View</TabsTrigger>
                <TabsTrigger value="list">List View</TabsTrigger>
              </TabsList>
              <p className="text-sm text-muted-foreground">
                Showing {filteredDocuments.length} of {mockDocuments.length} documents
                {semanticMode && " (ranked by relevance)"}
              </p>
            </div>

            <TabsContent value="grid">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredDocuments.map((document) => (
                  <Card key={document.id} className="cursor-pointer hover:shadow-lg transition-all duration-200 flex flex-col h-[320px]">
                    <CardHeader className="pb-3">
                      {/* Status and Semantic Score */}
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                            <FileText className="h-4 w-4 text-primary" />
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {document.type}
                          </Badge>
                        </div>
                        <div className="flex flex-col gap-1 items-end">
                          {getStatusBadge(document.status)}
                          {semanticMode && document.semanticScore && document.semanticScore > 0 && (
                            <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20">
                              {document.semanticScore}% match
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      {/* Document Title */}
                      <CardTitle className="text-sm font-medium line-clamp-2 leading-snug">
                        {document.title}
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="flex-1 flex flex-col justify-between p-4 pt-0">
                      <div className="space-y-3">
                        {/* Department and Uploader */}
                        <div className="space-y-1 text-xs text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <FolderOpen className="h-3 w-3" />
                            <span className="truncate">{document.department}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3" />
                            <span className="truncate">{document.uploadedBy}</span>
                          </div>
                        </div>

                        {/* Knowledge Context - Always show space to maintain consistent height */}
                        <div className="flex flex-wrap gap-1 min-h-[20px]">
                          {semanticMode && (
                            <>
                              {getExpertiseBadge(document.expertise)}
                              {getTransferStatusBadge(document.transferStatus)}
                            </>
                          )}
                        </div>

                        {/* Date and Size */}
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>{document.uploadDate}</span>
                          </div>
                          <span>{document.size}</span>
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1">
                          {document.tags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {document.tags.length > 2 && (
                            <Badge variant="secondary" className="text-xs">
                              +{document.tags.length - 2}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-1 mt-4">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="flex-1 text-xs h-8"
                          onClick={() => router.push(`/document/${document.id}`)}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                        <Button variant="ghost" size="sm" className="flex-1 text-xs h-8">
                          <Download className="h-3 w-3 mr-1" />
                          Download
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <Share2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="list">
              <Card>
                <div className="space-y-0">
                  {filteredDocuments.map((document, index) => (
                    <div key={document.id}>
                      <div className="flex items-center justify-between p-4 hover:bg-muted/50">
                        <div className="flex items-center gap-4 flex-1">
                          <FileText className="h-5 w-5 text-primary" />
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium truncate">{document.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                              <span>{document.department}</span>
                              <span>•</span>
                              <span>{document.uploadedBy}</span>
                              <span>•</span>
                              <span>{document.uploadDate}</span>
                              <span>{document.size}</span>
                              {semanticMode && document.semanticScore && (
                                <>
                                  <span>•</span>
                                  <span className="text-primary">{document.semanticScore}% match</span>
                                </>
                              )}
                            </div>
                            {semanticMode && (
                              <div className="flex items-center gap-2 mt-1">
                                {getExpertiseBadge(document.expertise)}
                                {getTransferStatusBadge(document.transferStatus)}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {document.type}
                            </Badge>
                            {getStatusBadge(document.status)}
                          </div>
                          <div className="flex gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => router.push(`/document/${document.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Share2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      {index < filteredDocuments.length - 1 && <Separator />}
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page 1 of 1
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled>Previous</Button>
              <Button variant="outline" size="sm" disabled>Next</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentSearchPage;