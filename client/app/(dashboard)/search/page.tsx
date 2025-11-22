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
  MessageSquare,
  Grid3x3,
  List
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
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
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
  };

  // Enhanced filtering with regular search
  const filteredDocuments = mockDocuments.filter(doc => 
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.uploadedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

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
    <div className="space-y-6 pb-8">
      {/* Premium Header Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Document Search & Browse
          </h1>
          <p className="text-muted-foreground text-lg">Find and manage your documents efficiently</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-shadow">
            <Download className="h-4 w-4 mr-2" />
            Export Results
          </Button>
          <Button size="lg" className="shadow-lg hover:shadow-xl transition-all">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filter
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-4">
        {/* Premium Filters Sidebar */}
        <div className="space-y-5">
          <Card className="shadow-md border-border/50 hover:shadow-lg transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Department Filter */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">Department</Label>
                <div className="space-y-2.5">
                  {["Operations", "Finance", "HR", "Engineering", "Safety & Compliance"].map((dept) => (
                    <div key={dept} className="flex items-center space-x-3 p-2 rounded-md hover:bg-accent/50 transition-colors">
                      <Checkbox id={dept} className="data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                      <Label htmlFor={dept} className="text-sm cursor-pointer flex-1">{dept}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator className="my-4" />

              {/* File Type Filter */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">File Type</Label>
                <div className="space-y-2.5">
                  {["PDF", "DOCX", "XLSX", "PPTX", "TXT"].map((type) => (
                    <div key={type} className="flex items-center space-x-3 p-2 rounded-md hover:bg-accent/50 transition-colors">
                      <Checkbox id={type} className="data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                      <Label htmlFor={type} className="text-sm cursor-pointer flex-1">{type}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator className="my-4" />

              {/* Status Filter */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">Status</Label>
                <div className="space-y-2.5">
                  {["Approved", "Draft", "Archived"].map((status) => (
                    <div key={status} className="flex items-center space-x-3 p-2 rounded-md hover:bg-accent/50 transition-colors">
                      <Checkbox id={status} className="data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                      <Label htmlFor={status} className="text-sm cursor-pointer flex-1">{status}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator className="my-4" />

              {/* Date Range */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">Upload Date</Label>
                <Select>
                  <SelectTrigger className="shadow-sm hover:shadow-md transition-shadow">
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

          {/* Premium Quick Stats */}
          <Card className="shadow-md border-border/50 hover:shadow-lg transition-all bg-gradient-to-br from-background to-muted/20">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50">
                <span className="text-sm text-muted-foreground font-medium">Total Documents</span>
                <span className="text-base font-bold text-foreground">{mockDocuments.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50">
                <span className="text-sm text-muted-foreground font-medium">Filtered Results</span>
                <span className="text-base font-bold text-primary">{filteredDocuments.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50">
                <span className="text-sm text-muted-foreground font-medium">Compliance Rate</span>
                <span className="text-base font-bold text-success">
                  {Math.round((mockDocuments.filter(d => d.compliance).length / mockDocuments.length) * 100)}%
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Search Bar */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search documents by title, department, or tags..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-12 h-12 text-base shadow-sm focus:shadow-md transition-all"
              />
            </div>
            <Select>
              <SelectTrigger className="w-40 h-12 shadow-sm hover:shadow-md transition-shadow">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="size">Size</SelectItem>
                <SelectItem value="department">Department</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Premium Search Results */}
          <Tabs defaultValue="grid" className="space-y-5">
            <div className="flex justify-between items-center">
              <TabsList className="h-11 p-1 bg-background shadow-sm">
                <TabsTrigger value="grid" className="data-[state=active]:shadow-md">
                  <Grid3x3 className="h-4 w-4 mr-2" />
                  Grid View
                </TabsTrigger>
                <TabsTrigger value="list" className="data-[state=active]:shadow-md">
                  <List className="h-4 w-4 mr-2" />
                  List View
                </TabsTrigger>
              </TabsList>
              <p className="text-sm text-muted-foreground font-medium">
                Showing <span className="text-primary font-bold">{filteredDocuments.length}</span> of <span className="font-bold">{mockDocuments.length}</span> documents
              </p>
            </div>

            <TabsContent value="grid" className="mt-0">
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredDocuments.map((document) => (
                  <Card key={document.id} className="cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col border-border/50 group overflow-hidden">
                    <CardHeader className="pb-3 space-y-3 shrink-0">
                      {/* Status and Semantic Score */}
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow shrink-0">
                            <FileText className="h-5 w-5 text-primary" />
                          </div>
                          <Badge variant="outline" className="text-xs font-medium shadow-sm shrink-0">
                            {document.type}
                          </Badge>
                        </div>
                        <div className="flex flex-col gap-1.5 items-end shrink-0">
                          {getStatusBadge(document.status)}
                        </div>
                      </div>
                      
                      {/* Document Title */}
                      <CardTitle className="text-sm font-semibold line-clamp-2 leading-tight group-hover:text-primary transition-colors min-h-[2.5rem]">
                        {document.title}
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="flex-1 flex flex-col p-4 pt-0 min-h-0">
                      <div className="space-y-3 flex-1">
                        {/* Department and Uploader */}
                        <div className="space-y-2 text-xs">
                          <div className="flex items-center gap-2 p-2 rounded-md bg-muted/30 group-hover:bg-muted/50 transition-colors">
                            <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span className="truncate font-medium">{document.department}</span>
                          </div>
                          <div className="flex items-center gap-2 p-2 rounded-md bg-muted/30 group-hover:bg-muted/50 transition-colors">
                            <User className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span className="truncate font-medium">{document.uploadedBy}</span>
                          </div>
                        </div>

                        {/* Date and Size */}
                        <div className="flex items-center justify-between text-xs text-muted-foreground p-2 rounded-md bg-muted/20">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                            <span className="font-medium">{document.uploadDate}</span>
                          </div>
                          <span className="font-semibold shrink-0">{document.size}</span>
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1.5">
                          {document.tags.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs font-medium shadow-sm">
                              {tag}
                            </Badge>
                          ))}
                          {document.tags.length > 3 && (
                            <Badge variant="secondary" className="text-xs font-medium shadow-sm">
                              +{document.tags.length - 3}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 mt-4 pt-3 border-t border-border/50 shrink-0">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="flex-1 text-xs h-9 hover:bg-primary/10 hover:text-primary transition-all shadow-sm hover:shadow-md"
                          onClick={() => router.push(`/document/${document.id}`)}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1.5" />
                          View
                        </Button>
                        <Button variant="ghost" size="sm" className="flex-1 text-xs h-9 hover:bg-primary/10 hover:text-primary transition-all shadow-sm hover:shadow-md">
                          <Download className="h-3.5 w-3.5 mr-1.5" />
                          Download
                        </Button>
                        <Button variant="ghost" size="sm" className="h-9 w-9 p-0 hover:bg-primary/10 hover:text-primary transition-all shadow-sm hover:shadow-md shrink-0">
                          <Share2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="list" className="mt-0">
              <Card className="shadow-lg border-border/50">
                <div className="divide-y divide-border/50">
                  {filteredDocuments.map((document, index) => (
                    <div key={document.id} className="p-5 hover:bg-muted/30 transition-all duration-200 group">
                      <div className="flex items-center justify-between gap-6">
                        <div className="flex items-center gap-5 flex-1 min-w-0">
                          <div className="p-3 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
                            <FileText className="h-6 w-6 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-base truncate group-hover:text-primary transition-colors">{document.title}</h3>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-2 flex-wrap">
                              <span className="font-medium">{document.department}</span>
                              <span className="text-border">•</span>
                              <span>{document.uploadedBy}</span>
                              <span className="text-border">•</span>
                              <span>{document.uploadDate}</span>
                              <span className="text-border">•</span>
                              <span className="font-semibold">{document.size}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="text-xs font-medium shadow-sm">
                            {document.type}
                          </Badge>
                          {getStatusBadge(document.status)}
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="hover:bg-primary/10 hover:text-primary transition-all shadow-sm hover:shadow-md"
                            onClick={() => router.push(`/document/${document.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary transition-all shadow-sm hover:shadow-md">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary transition-all shadow-sm hover:shadow-md">
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Premium Pagination */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/20 border border-border/50">
            <p className="text-sm text-muted-foreground font-medium">
              Page <span className="font-bold text-foreground">1</span> of <span className="font-bold">1</span>
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled className="shadow-sm">Previous</Button>
              <Button variant="outline" size="sm" disabled className="shadow-sm">Next</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentSearchPage;