"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { 
  Download, 
  Share2, 
  Edit, 
  Trash2, 
  FileText, 
  User, 
  Calendar, 
  FolderOpen,
  Tag,
  Shield,
  Clock,
  MessageSquare,
  Star,
  Eye
} from "lucide-react";

const DocumentViewerPage = () => {
  const params = useParams();
  const id = params.id as string;
  const [comments, setComments] = useState([
    {
      id: 1,
      author: "John Doe",
      date: "2024-06-15 10:30",
      text: "This document has been reviewed and approved for compliance.",
      type: "approval"
    },
    {
      id: 2,
      author: "Sarah Smith",
      date: "2024-06-14 15:45",
      text: "Please review section 3.2 for accuracy before final approval.",
      type: "review"
    }
  ]);

  // Mock document data
  const document = {
    id: id || "1",
    title: "Safety Compliance Report Q2 2024",
    type: "PDF",
    department: "Safety & Compliance",
    uploadedBy: "John Doe",
    uploadDate: "2024-06-15",
    modifiedDate: "2024-06-16",
    size: "2.4 MB",
    tags: ["safety", "compliance", "quarterly"],
    status: "approved",
    compliance: true,
    description: "Comprehensive safety compliance report covering Q2 2024 operations, including incident analysis, safety metrics, and regulatory compliance status.",
    version: "1.2",
    classification: "Internal",
    retentionPeriod: "7 years",
    nextReview: "2024-12-15"
  };

  const extractedEntities = [
    { type: "Person", value: "John Doe", confidence: 0.95 },
    { type: "Organization", value: "KMRL", confidence: 0.98 },
    { type: "Date", value: "Q2 2024", confidence: 0.92 },
    { type: "Location", value: "Kochi", confidence: 0.88 },
    { type: "Document Type", value: "Safety Report", confidence: 0.96 }
  ];

  const addComment = (text: string) => {
    const newComment = {
      id: comments.length + 1,
      author: "Current User",
      date: new Date().toLocaleString(),
      text,
      type: "comment"
    };
    setComments([...comments, newComment]);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Premium Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl flex items-center justify-center shadow-lg ring-1 ring-primary/20">
              <FileText className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                {document.title}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30 shadow-sm">
              <FolderOpen className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">{document.department}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30 shadow-sm">
              <User className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">{document.uploadedBy}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30 shadow-sm">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">{document.uploadDate}</span>
            </div>
            <Badge 
              className={`${
                document.status === "approved" 
                  ? "bg-success/10 text-success border-success/20" 
                  : "bg-muted text-muted-foreground"
              } shadow-sm font-semibold`}
            >
              {document.status}
            </Badge>
            {document.compliance && (
              <Badge variant="outline" className="text-success border-success/30 bg-success/5 shadow-sm font-semibold">
                <Shield className="h-3 w-3 mr-1" />
                Compliant
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-all">
            <Star className="h-4 w-4 mr-2" />
            Favorite
          </Button>
          <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-all">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-all">
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
          <Button size="lg" className="shadow-lg hover:shadow-xl transition-all">
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Premium Document Viewer */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl font-bold">Document Preview</CardTitle>
              <CardDescription className="text-base">
                {document.type} • {document.size} • Version {document.version}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-border/50 rounded-xl p-16 text-center bg-gradient-to-br from-muted/30 to-muted/10 hover:border-primary/30 transition-all">
                <div className="w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/10 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-6 ring-1 ring-primary/20">
                  <FileText className="h-10 w-10 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-2">Document Preview</h3>
                <p className="text-muted-foreground mb-6 text-base">
                  Document viewer would be embedded here
                </p>
                <div className="flex gap-3 justify-center">
                  <Button size="lg" className="shadow-lg hover:shadow-xl transition-all">
                    <Eye className="h-4 w-4 mr-2" />
                    Open in New Tab
                  </Button>
                  <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-all">
                    <Download className="h-4 w-4 mr-2" />
                    Download Original
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Premium Tabs */}
          <Tabs defaultValue="details" className="space-y-5">
            <TabsList className="grid w-full grid-cols-4 h-12 p-1 bg-muted/50 rounded-xl shadow-sm">
              <TabsTrigger value="details" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md transition-all">
                Details
              </TabsTrigger>
              <TabsTrigger value="ai-insights" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md transition-all">
                AI Insights
              </TabsTrigger>
              <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md transition-all">
                History
              </TabsTrigger>
              <TabsTrigger value="compliance" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md transition-all">
                Compliance
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-0">
              <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-bold">Document Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                      <Label className="text-sm font-semibold text-muted-foreground">Classification</Label>
                      <p className="text-base font-medium mt-1">{document.classification}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                      <Label className="text-sm font-semibold text-muted-foreground">Retention Period</Label>
                      <p className="text-base font-medium mt-1">{document.retentionPeriod}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                      <Label className="text-sm font-semibold text-muted-foreground">Next Review</Label>
                      <p className="text-base font-medium mt-1">{document.nextReview}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                      <Label className="text-sm font-semibold text-muted-foreground">Last Modified</Label>
                      <p className="text-base font-medium mt-1">{document.modifiedDate}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="p-4 rounded-xl bg-gradient-to-br from-muted/30 to-muted/10 border border-border/50">
                    <Label className="text-sm font-semibold text-muted-foreground">Description</Label>
                    <p className="text-base leading-relaxed mt-2">{document.description}</p>
                  </div>
                  <Separator />
                  <div>
                    <Label className="text-sm font-semibold text-muted-foreground mb-3 block">Tags</Label>
                    <div className="flex flex-wrap gap-2">
                      {document.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-sm font-medium shadow-sm px-3 py-1">
                          <Tag className="h-3.5 w-3.5 mr-1.5" />
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-insights" className="mt-0">
              <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-bold">AI-Extracted Insights</CardTitle>
                  <CardDescription className="text-base">Key entities and information extracted from the document</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-3">
                    {extractedEntities.map((entity, index) => (
                      <div key={index} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-gradient-to-r from-muted/30 to-transparent hover:shadow-md transition-all">
                        <div>
                          <p className="font-semibold text-base">{entity.value}</p>
                          <p className="text-sm text-muted-foreground font-medium">{entity.type}</p>
                        </div>
                        <Badge variant="outline" className="bg-primary/5 border-primary/20 font-semibold shadow-sm">
                          {Math.round(entity.confidence * 100)}% confidence
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <Separator />
                  <div className="p-5 rounded-xl bg-gradient-to-br from-primary/5 to-transparent border border-primary/10">
                    <h4 className="font-bold text-base mb-3 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      AI Summary
                    </h4>
                    <p className="text-base leading-relaxed text-muted-foreground">
                      This document appears to be a quarterly safety compliance report for Q2 2024, 
                      containing safety metrics, incident analysis, and regulatory compliance information 
                      for KMRL operations in Kochi.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-bold">Version History</CardTitle>
                  <CardDescription className="text-base">Track all changes and versions of this document</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { version: "1.2", date: "2024-06-16", author: "John Doe", changes: "Updated compliance section" },
                      { version: "1.1", date: "2024-06-15", author: "Sarah Smith", changes: "Added Q2 metrics" },
                      { version: "1.0", date: "2024-06-14", author: "John Doe", changes: "Initial version" }
                    ].map((version) => (
                      <div key={version.version} className="flex items-center justify-between p-4 rounded-xl border border-border/50 hover:shadow-md hover:border-primary/30 transition-all group">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="font-semibold shadow-sm">v{version.version}</Badge>
                            <span className="font-semibold text-base group-hover:text-primary transition-colors">{version.changes}</span>
                          </div>
                          <p className="text-sm text-muted-foreground font-medium">
                            {version.author} • {version.date}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary transition-all">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary transition-all">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="compliance" className="mt-0">
              <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-bold">Compliance Information</CardTitle>
                  <CardDescription className="text-base">Regulatory compliance status and requirements</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-5 rounded-xl border-2 border-success/30 bg-success/10 shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="h-5 w-5 text-success" />
                        <span className="font-bold text-base">Compliance Status</span>
                      </div>
                      <p className="text-base font-semibold text-success">Fully Compliant</p>
                    </div>
                    <div className="p-5 rounded-xl border border-border/50 bg-gradient-to-br from-muted/30 to-transparent shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="h-5 w-5 text-primary" />
                        <span className="font-bold text-base">Next Review</span>
                      </div>
                      <p className="text-base font-semibold text-foreground">{document.nextReview}</p>
                    </div>
                  </div>
                  <Separator />
                  <div>
                    <h4 className="font-bold text-base mb-4">Regulatory Requirements</h4>
                    <div className="space-y-3">
                      {[
                        "Metro Railway Safety Standards - Met",
                        "Environmental Compliance - Met",
                        "Data Protection Requirements - Met",
                        "Financial Reporting Standards - Met"
                      ].map((requirement, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center">
                            <Shield className="h-4 w-4 text-success" />
                          </div>
                          <span className="text-sm font-medium">{requirement}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Premium Sidebar */}
        <div className="space-y-6">
          {/* Premium Comments */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <MessageSquare className="h-5 w-5 text-primary" />
                Comments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {comments.map((comment) => (
                  <div key={comment.id} className="p-4 rounded-xl border border-border/50 bg-gradient-to-br from-muted/30 to-transparent hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold">{comment.author}</span>
                      <span className="text-xs text-muted-foreground font-medium">{comment.date}</span>
                    </div>
                    <p className="text-sm leading-relaxed">{comment.text}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <Textarea 
                  placeholder="Add a comment..." 
                  className="min-h-[100px] rounded-xl shadow-sm hover:shadow-md transition-shadow resize-none"
                />
                <Button size="lg" className="w-full shadow-lg hover:shadow-xl transition-all">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Add Comment
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Premium Related Documents */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold">Related Documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                "Safety Protocol Guidelines",
                "Q1 2024 Safety Report", 
                "Safety Guidelines v2.1",
                "Incident Report Template"
              ].map((title, index) => (
                <div key={index} className="p-3 rounded-xl border border-border/50 text-sm hover:bg-muted/50 hover:shadow-md hover:border-primary/30 cursor-pointer transition-all group">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <span className="font-medium group-hover:text-primary transition-colors">{title}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

function Label({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={`text-sm font-medium ${className || ""}`} {...props}>
      {children}
    </label>
  );
}

export default DocumentViewerPage;
