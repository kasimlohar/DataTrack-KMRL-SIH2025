"use client";

import { SSETestComponent } from "@/components/sse-test";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { UploadDebugger } from "@/components/upload-debugger";
import { useSSE } from "@/hooks/use-sse";
import { useToast } from "@/hooks/use-toast";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Edit,
  File,
  FileSpreadsheet,
  FileText,
  Image,
  IndianRupee,
  Loader2,
  Plus,
  Shield,
  Upload,
  Users,
  Wifi,
  WifiOff,
  X
} from "lucide-react";
import React, { useCallback, useState } from "react";

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: "preparing" | "uploading" | "uploaded" | "processing" | "completed" | "error";
  progress: number;
  currentStep: number;
  documentId?: string;
  s3Key?: string;
  uploadUrl?: string;
  error?: string;
  ocrResults?: {
    confidence: number;
    language: string;
    extractedText: string;
    keyInfo: { [key: string]: string };
    classification: string;
    department: string;
    priority: string;
    qualityIssues: string[];
    entities: string[];
  };
}

const FileProcessingCard = ({ file, onRemove }: { file: UploadedFile; onRemove: (id: string) => void }) => {
  const [showOCRResults, setShowOCRResults] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState("");

  // Update editedText when ocrResults change
  React.useEffect(() => {
    if (file.ocrResults?.extractedText) {
      setEditedText(file.ocrResults.extractedText);
    }
  }, [file.ocrResults?.extractedText]);
  const FileIcon = getFileIcon(file.type);
  const { toast } = useToast();

  const steps = [
    { name: "Preparing", status: "preparing", estimate: "2s", description: "Getting upload credentials" },
    { name: "Upload", status: "uploading", estimate: "10s", description: "Uploading file to cloud storage" },
    { name: "Uploaded", status: "uploaded", estimate: "1s", description: "Upload confirmed" },
    { name: "Processing", status: "processing", estimate: "30s", description: "AI analysis and extraction" },
    { name: "Complete", status: "completed", estimate: "", description: "Processing complete" }
  ];

  const getStepIcon = (stepIndex: number) => {
    if (stepIndex < file.currentStep || file.status === "completed") return CheckCircle;
    if (stepIndex === file.currentStep && file.status !== "error") return Loader2;
    if (file.status === "error") return AlertCircle;
    return Clock;
  };

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 90) return "default";
    if (confidence >= 70) return "secondary";
    return "destructive";
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "Text has been copied successfully.",
    });
  };

  const saveEditedText = () => {
    // In real app, would save to backend
    setIsEditing(false);
    toast({
      title: "Changes saved",
      description: "OCR results have been updated.",
    });
  };

  return (
    <Card className="transition-shadow hover:shadow-md">
      <div className="relative p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRemove(file.id)}
          className="absolute top-2 right-2 h-6 w-6 p-0 opacity-60 hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </Button>

        <div className="flex items-start gap-4 pr-8">
          <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
            <FileIcon className="h-6 w-6 text-muted-foreground" />
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <p className="text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(file.size)} • {file.type.split('/')[1]?.toUpperCase() || 'FILE'}
              </p>
            </div>

            {/* Horizontal Connected Progress */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  {steps[file.currentStep]?.description || "Processing..."}
                </span>
                {file.status !== "completed" && steps[file.currentStep]?.estimate && (
                  <span className="font-medium text-primary">
                    ~{steps[file.currentStep].estimate} remaining
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between relative">
                {steps.map((step, index) => {
                  const StepIcon = getStepIcon(index);
                  const isActive = index === file.currentStep;
                  const isCompleted = index < file.currentStep || file.status === "completed";
                  const isError = file.status === "error" && index === file.currentStep;

                  return (
                    <div key={step.name} className="flex flex-col items-center relative z-10">
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 bg-background ${isError ? "border-red-200" :
                        isCompleted ? "border-green-200" :
                          isActive ? "border-primary/30" :
                            "bg-muted border-border"
                        }`}>
                        <StepIcon className={`h-4 w-4 ${isError ? "text-red-500" :
                          isCompleted ? "text-green-500" :
                            isActive ? "text-primary animate-spin" :
                              "text-muted-foreground"
                          }`} />
                      </div>
                      <span className={`text-xs mt-1 font-medium ${isError ? "text-red-500" :
                        isCompleted ? "text-green-500" :
                          isActive ? "text-primary" :
                            "text-muted-foreground"
                        }`}>
                        {step.name}
                      </span>
                    </div>
                  );
                })}

                {/* Connection lines */}
                <div className="absolute top-4 left-4 right-4 h-0.5 bg-border -z-0">
                  <div
                    className="h-full bg-green-500 transition-all duration-500"
                    style={{ width: `${(file.currentStep / (steps.length - 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced OCR Results */}
        {file.ocrResults && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Badge variant={getConfidenceBadge(file.ocrResults.confidence)}>
                  {file.ocrResults.confidence}% confidence
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {file.ocrResults.language}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {file.ocrResults.priority} Priority
                </Badge>
                {file.ocrResults.qualityIssues.length > 0 && (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowOCRResults(!showOCRResults)}
                className="text-primary hover:text-primary/80"
              >
                {showOCRResults ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                View Results
              </Button>
            </div>

            {showOCRResults && (
              <Card className="border border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <Tabs defaultValue="summary" className="space-y-4">
                    <TabsList className="grid w-full grid-cols-5">
                      <TabsTrigger value="summary">Summary</TabsTrigger>
                      <TabsTrigger value="text">Text</TabsTrigger>
                      <TabsTrigger value="entities">Entities</TabsTrigger>
                      <TabsTrigger value="classification">Category</TabsTrigger>
                      <TabsTrigger value="quality">Quality</TabsTrigger>
                    </TabsList>

                    <TabsContent value="summary" className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs font-medium text-muted-foreground">CLASSIFICATION</Label>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span className="font-medium">{file.ocrResults.classification}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-medium text-muted-foreground">DEPARTMENT</Label>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-success" />
                            <span className="font-medium">{file.ocrResults.department}</span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-medium text-muted-foreground">KEY INFORMATION</Label>
                        <div className="grid gap-2">
                          {Object.entries(file.ocrResults.keyInfo).slice(0, 3).map(([key, value]) => (
                            <div key={key} className="flex justify-between text-sm py-1 px-2 bg-background rounded border">
                              <span className="font-medium text-muted-foreground">{key}:</span>
                              <span className="text-right">{value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="text" className="space-y-3">
                      <div className="flex gap-2 mb-2">
                        <Button size="sm" variant="outline" onClick={() => copyToClipboard(file.ocrResults!.extractedText)}>
                          <Copy className="h-3 w-3 mr-1" />
                          Copy Text
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsEditing(!isEditing)}
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          {isEditing ? "Cancel" : "Edit Results"}
                        </Button>
                        {isEditing && (
                          <Button size="sm" onClick={saveEditedText}>
                            Save Changes
                          </Button>
                        )}
                      </div>
                      {isEditing ? (
                        <Textarea
                          value={editedText}
                          onChange={(e) => setEditedText(e.target.value)}
                          className="min-h-32 font-mono text-xs"
                          placeholder="Enter extracted text here..."
                        />
                      ) : (
                        <div className="bg-background p-3 rounded text-xs font-mono max-h-40 overflow-y-auto border">
                          {editedText || file.ocrResults.extractedText || "No text extracted"}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        {file.ocrResults.extractedText.length} characters • {file.ocrResults.extractedText.split(' ').length} words
                      </div>
                    </TabsContent>

                    <TabsContent value="entities" className="space-y-3">
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-2 block">EXTRACTED ENTITIES</Label>
                          <div className="flex flex-wrap gap-2">
                            {file.ocrResults.entities.map((entity, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {entity}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-2 block">KEY-VALUE PAIRS</Label>
                          <div className="space-y-1">
                            {Object.entries(file.ocrResults.keyInfo).map(([key, value]) => (
                              <div key={key} className="flex justify-between text-sm py-1 px-2 bg-background rounded border">
                                <span className="font-medium text-muted-foreground">{key}:</span>
                                <span className="text-right font-medium">{value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="classification" className="space-y-3">
                      <div className="grid grid-cols-1 gap-4">
                        <div className="p-3 bg-card rounded border">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span className="font-medium">Document Type</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{file.ocrResults.classification}</p>
                        </div>
                        <div className="p-3 bg-card rounded border">
                          <div className="flex items-center gap-2 mb-2">
                            <Building2 className="h-4 w-4 text-success" />
                            <span className="font-medium">Target Department</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{file.ocrResults.department}</p>
                        </div>
                        <div className="p-3 bg-card rounded border">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="h-4 w-4 text-amber-500" />
                            <span className="font-medium">Priority Level</span>
                          </div>
                          <Badge variant={file.ocrResults.priority === "High" ? "destructive" : file.ocrResults.priority === "Medium" ? "secondary" : "outline"}>
                            {file.ocrResults.priority}
                          </Badge>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="quality" className="space-y-3">
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground mb-2 block">OCR QUALITY ASSESSMENT</Label>
                          <div className="flex items-center gap-2 p-2 bg-card rounded border">
                            <div className={`w-2 h-2 rounded-full ${file.ocrResults.confidence >= 90 ? "bg-green-500" :
                              file.ocrResults.confidence >= 70 ? "bg-amber-500" : "bg-red-500"
                              }`} />
                            <span className="text-sm">
                              {file.ocrResults.confidence >= 90 ? "High Quality" :
                                file.ocrResults.confidence >= 70 ? "Medium Quality" : "Low Quality - Review Recommended"}
                            </span>
                          </div>
                        </div>

                        {file.ocrResults.qualityIssues.length > 0 ? (
                          <div>
                            <Label className="text-xs font-medium text-muted-foreground mb-2 block">QUALITY ISSUES</Label>
                            <div className="space-y-1">
                              {file.ocrResults.qualityIssues.map((issue, index) => (
                                <div key={index} className="flex items-center gap-2 text-sm text-amber-600 p-2 bg-amber-50 rounded border">
                                  <AlertTriangle className="h-3 w-3 flex-shrink-0" />
                                  {issue}
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-green-600 p-2 bg-green-50 rounded border">
                            <CheckCircle className="h-3 w-3" />
                            No quality issues detected - document ready for processing
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const getFileIcon = (type: string) => {
  if (type.startsWith("image/")) return Image;
  if (type.includes("pdf")) return FileText;
  if (type.includes("spreadsheet") || type.includes("excel")) return FileSpreadsheet;
  if (type.includes("document") || type.includes("word")) return FileText;
  return File;
};

const DocumentUploadPage = () => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  // SSE integration for real-time updates (temporarily disabled)
  const { isConnected, error: sseError, lastEvent } = useSSE({
    autoConnect: false, // Disable SSE to prevent server crashes
    handlers: {
      onDocumentProcessed: (data) => {
        console.log('📄 Document processed via SSE:', data);

        // Update the file in our local state
        setFiles(prev => prev.map(file => {
          // Match by document ID or filename
          if (file.documentId === data.document_id || file.name.includes(data.title)) {
            return {
              ...file,
              status: "completed",
              progress: 100,
              currentStep: 4,
              ocrResults: {
                confidence: Math.round((data.confidence || 0.95) * 100),
                language: "English",
                department: data.category?.charAt(0) + data.category?.slice(1).toLowerCase() || "General",
                priority: data.priority >= 8 ? "High" : data.priority >= 5 ? "Medium" : "Low",
                classification: `${data.category} Document`,
                extractedText: data.summary || "Document processed successfully via real-time updates",
                keyInfo: {
                  "Document ID": data.document_id || data.id,
                  "Category": data.category,
                  "Priority": `${data.priority}/10`,
                  "Status": data.status,
                  "Processed": new Date().toLocaleTimeString()
                },
                entities: [data.title, data.category, `Priority ${data.priority}`],
                qualityIssues: []
              }
            };
          }
          return file;
        }));

        // Show success toast
        toast({
          title: "Document processed",
          description: `${data.title} - Priority: ${data.priority}/10`,
        });
      },

      onJobProgress: (data) => {
        console.log('⚡ Job progress via SSE:', data);

        // Update progress for matching file
        setFiles(prev => prev.map(file => {
          if (file.documentId === data.document_id) {
            const progressMap: { [key: string]: number } = {
              "queued": 10,
              "ocr": 20,
              "classification": 40,
              "extraction": 60,
              "priority_scoring": 80,
              "finalizing": 95,
              "completed": 100
            };

            const stepMap: { [key: string]: number } = {
              "queued": 0,
              "ocr": 1,
              "classification": 1,
              "extraction": 2,
              "priority_scoring": 3,
              "finalizing": 3,
              "completed": 4
            };

            return {
              ...file,
              status: data.status === "SUCCESS" ? "completed" : "processing",
              progress: data.progress || progressMap[data.stage] || file.progress,
              currentStep: stepMap[data.stage] || file.currentStep
            };
          }
          return file;
        }));
      },

      onNotification: (data) => {
        console.log('🔔 Notification via SSE:', data);
        // Additional notifications will be handled by toast in SSE hook
      }
    }
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    processFiles(droppedFiles);
  }, []);



  const processFiles = async (fileList: File[]) => {
    // Import the upload service
    const { documentUploadService } = await import('@/lib/upload-service');

    // Create file entries immediately for UI feedback
    const newFiles: UploadedFile[] = fileList.map(file => ({
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: file.size,
      type: file.type,
      status: "preparing" as const,
      progress: 0,
      currentStep: 0,
    }));

    setFiles(prev => [...prev, ...newFiles]);

    toast({
      title: "Files uploading",
      description: `${fileList.length} file(s) added to upload queue.`,
    });

    // Process each file through real upload service
    newFiles.forEach(async (uploadFile, index) => {
      const actualFile = fileList[index];

      try {
        await documentUploadService.uploadFile(
          actualFile,

          // Progress callback
          (fileId, status, progress, step) => {
            setFiles(prev => prev.map(file =>
              file.id === uploadFile.id ? {
                ...file,
                status,
                progress: Math.round(progress),
                currentStep: step
              } : file
            ));
          },

          // Success callback
          (fileId, results) => {
            const ocrResults = documentUploadService.convertToUploadedFile(results).ocrResults;

            setFiles(prev => prev.map(file =>
              file.id === uploadFile.id ? {
                ...file,
                status: "completed" as const,
                progress: 100,
                currentStep: 4,
                documentId: results.document_id || fileId, // Store document ID for SSE tracking
                ocrResults
              } : file
            ));

            // Note: If SSE is connected, the document_processed event will also update the file
            if (!isConnected) {
              toast({
                title: "Document processed",
                description: `${actualFile.name} has been processed successfully.`,
              });
            }
          },

          // Error callback
          (fileId, error) => {
            setFiles(prev => prev.map(file =>
              file.id === uploadFile.id ? {
                ...file,
                status: "error" as const,
                error
              } : file
            ));

            toast({
              title: "Upload failed",
              description: `${actualFile.name}: ${error}`,
              variant: "destructive"
            });
          }
        );

      } catch (error) {
        console.error('Upload error for', actualFile.name, error);

        setFiles(prev => prev.map(file =>
          file.id === uploadFile.id ? {
            ...file,
            status: "error" as const,
            error: error instanceof Error ? error.message : 'Upload failed'
          } : file
        ));
      }
    });
  };

  const getSampleOCRResults = (fileName: string): UploadedFile['ocrResults'] => {
    const samples: { [key: string]: UploadedFile['ocrResults'] } = {
      "Safety Report": {
        confidence: 94,
        language: "English",
        department: "Safety & Compliance",
        priority: "High",
        classification: "Safety Incident Report",
        extractedText: "KOCHI METRO RAIL LIMITED\nSAFETY INCIDENT REPORT - SIR/2024/067\n\nDate: June 15, 2024\nLocation: Aluva Station, Platform 2\nTime: 14:30 IST\n\nINCIDENT SUMMARY:\nA passenger slipped on Platform 2 during monsoon conditions. Minor injury reported.\nImmediate first aid provided by station staff.\n\nDETAILS:\n- Passenger: Mr. Ravi Kumar (Age: 45)\n- Weather: Heavy rainfall\n- Platform condition: Wet surface\n- Injury: Minor bruise on left knee\n- Medical attention: On-site first aid, passenger declined hospital visit\n\nIMMEDIATE ACTIONS TAKEN:\n1. Cordoned off wet area\n2. Deployed additional warning signs\n3. Increased cleaning frequency\n4. Staff briefing on monsoon safety protocols\n\nROOT CAUSE ANALYSIS:\n- Inadequate non-slip surface treatment\n- Delayed response to weather conditions\n- Insufficient drainage on Platform 2\n\nRECOMMENDATIONS:\n1. Install anti-slip mats during monsoon season\n2. Implement real-time weather monitoring system\n3. Review drainage design for Platform 2\n4. Enhance staff training for weather-related safety\n\nPrepared by: John Kumar, Safety Officer\nReviewed by: Dr. Sarah Wilson, Chief Safety Officer\nStatus: Under Investigation",
        keyInfo: {
          "Incident ID": "SIR/2024/067",
          "Date": "June 15, 2024",
          "Location": "Aluva Station Platform 2",
          "Severity": "Minor",
          "Status": "Under Investigation",
          "Reporter": "John Kumar"
        },
        entities: ["John Kumar", "Dr. Sarah Wilson", "Aluva Station", "June 15, 2024", "Platform 2", "Mr. Ravi Kumar"],
        qualityIssues: []
      },
      "Invoice": {
        confidence: 87,
        language: "Mixed (English/Malayalam)",
        department: "Finance",
        priority: "Medium",
        classification: "Bilingual Invoice",
        extractedText: "INVOICE / ഇൻവോയ്സ്\n\nകേരള മെട്രോ റെയിൽ ലിമിറ്റഡ്\nKerala Metro Rail Limited\n\nInvoice No: INV-2024-0892\nDate / തീയതി: 18/06/2024\n\nBill To / ബിൽ ചെയ്യേണ്ടത്:\nവെണ്ടർ നാമം: സപ്ലൈ കോർപ്പറേഷൻ\nSupplier: Supply Corporation\n\nItems / ഇനങ്ങൾ:\n1. സ്റ്റേഷൻ ക്ലീനിംഗ് സപ്ലൈസ് - ₹15,000\n2. Platform maintenance tools - ₹8,500\n3. സേഫ്റ്റി ഇക്വിപ്മെന്റ് - ₹6,200\n\nSubtotal / ഉപആകെ: ₹29,700\nTax / നികുതി (18%): ₹5,346\nGrand Total / ആകെ തുക: ₹35,046\n\nPayment Terms / പേയ്മെന്റ് നിബന്ധനകൾ: 30 days\nDue Date / അവസാന തീയതി: 18/07/2024",
        keyInfo: {
          "Invoice No": "INV-2024-0892",
          "Date": "18/06/2024",
          "Supplier": "Supply Corporation",
          "Subtotal": "₹29,700",
          "Total with Tax": "₹35,046",
          "Due Date": "18/07/2024"
        },
        entities: ["INV-2024-0892", "Supply Corporation", "₹35,046", "18/06/2024", "18/07/2024", "സപ്ലൈ കോർപ്പറേഷൻ"],
        qualityIssues: ["Mixed language content", "Some Malayalam characters unclear in scan"]
      },
      "Employee Notice": {
        confidence: 91,
        language: "Malayalam",
        department: "Human Resources",
        priority: "Low",
        classification: "HR Notice",
        extractedText: "കൊച്ചി മെട്രോ റെയിൽ ലിമിറ്റഡ്\nജീവനക്കാർക്കുള്ള അറിയിപ്പ്\n\nതീയതി: ജൂൺ 20, 2024\nവിഷയം: വാർഷിക അവധി നയം - 2024\n\nപ്രിയ ജീവനക്കാരേ,\n\n2024-ലെ വാർഷിക അവധി നയത്തിൽ ഇനിപ്പറയുന്ന മാറ്റങ്ങൾ വരുത്തിയിട്ടുണ്ട്:\n\n1. വാർഷിക അവധി: 21 ദിവസം (പഴയത്: 18 ദിവസം)\n2. ഉത്സവ അവധി: 12 ദിവസം\n3. അസുഖ അവധി: 12 ദിവസം\n4. മാതൃത്വ അവധി: 180 ദിവസം\n5. പിതൃത്വ അവധി: 15 ദിവസം\n\nഅവധി അപേക്ഷകൾ:\n- 7 ദിവസം മുമ്പ് അപേക്ഷ നൽകണം\n- അടിയന്തര സാഹചര്യങ്ങളിൽ 24 മണിക്കൂർ മുമ്പ്\n- വാർഷിക അവധി ഡിസംബർ 31-നകം എടുക്കണം\n\nകൂടുതൽ വിവരങ്ങൾക്ക് HR വിഭാഗത്തെ സമീപിക്കുക.\n\nനന്ദി,\nലിസ വോങ്\nഹ്യൂമൻ റിസോഴ്സ് മാനേജർ",
        keyInfo: {
          "തീയതി": "ജൂൺ 20, 2024",
          "വാർഷിക അവധി": "21 ദിവസം",
          "അസുഖ അവധി": "12 ദിവസം",
          "മാതൃത്വ അവധി": "180 ദിവസം",
          "പിതൃത്വ അവധി": "15 ദിവസം",
          "HR മാനേജർ": "ലിസ വോങ്"
        },
        entities: ["ലിസ വോങ്", "ജൂൺ 20, 2024", "21 ദിവസം", "12 ദിവസം", "180 ദിവസം", "15 ദിവസം"],
        qualityIssues: []
      }
    };

    // Debug logging
    console.log('Matching filename:', fileName);

    // Improved filename matching with multiple patterns
    if (fileName.toLowerCase().includes('safety')) {
      return samples['Safety Report'];
    }
    if (fileName.toLowerCase().includes('invoice')) {
      return samples['Invoice'];
    }
    if (fileName.toLowerCase().includes('employee') || fileName.toLowerCase().includes('notice') || fileName.toLowerCase().includes('malayalam')) {
      return samples['Employee Notice'];
    }

    return {
      confidence: 85,
      language: "English",
      department: "General",
      priority: "Medium",
      classification: "General Document",
      extractedText: "Document processed successfully. Content extracted and analyzed using OCR technology. This appears to be a general document containing standard business information.",
      keyInfo: {
        "Document Type": "General Document",
        "Status": "Processed",
        "Processing Date": new Date().toLocaleDateString()
      },
      entities: ["Document", "Processing", new Date().toLocaleDateString()],
      qualityIssues: []
    };
  };



  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(file => file.id !== fileId));
    toast({
      title: "File removed",
      description: "File has been removed from the upload queue.",
    });
  };

  const clearAllFiles = () => {
    setFiles([]);
    toast({
      title: "All files cleared",
      description: "Upload queue has been cleared.",
    });
  };

  // Reduced to 3 language variant samples
  const sampleDocuments = [
    {
      name: "Safety Report Q2 2024.pdf",
      size: 2.4 * 1024 * 1024,
      type: "application/pdf",
      department: "Safety & Compliance",
      confidence: 94,
      description: "English safety incident report with detailed analysis",
      icon: Shield
    },
    {
      name: "Invoice Mixed Language.pdf",
      size: 1.2 * 1024 * 1024,
      type: "application/pdf",
      department: "Finance",
      confidence: 87,
      description: "Mixed English/Malayalam invoice demonstrating bilingual OCR",
      icon: IndianRupee
    },
    {
      name: "Employee Notice Malayalam.pdf",
      size: 890 * 1024,
      type: "application/pdf",
      department: "Human Resources",
      confidence: 91,
      description: "Full Malayalam employee notice showcasing native language OCR",
      icon: Users
    }
  ];

  const handleSampleUpload = (sampleDoc: typeof sampleDocuments[0]) => {
    const newFile: UploadedFile = {
      id: Math.random().toString(36).substring(7),
      name: sampleDoc.name,
      size: sampleDoc.size,
      type: sampleDoc.type,
      status: "completed",
      progress: 100,
      currentStep: 4,
      ocrResults: getSampleOCRResults(sampleDoc.name)
    };

    setFiles(prev => [...prev, newFile]);

    toast({
      title: "Sample document processed",
      description: `${sampleDoc.name} processed instantly (demo data).`,
    });
  };

  const handleUploadButtonClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png';
    input.onchange = (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (files) {
        processFiles(Array.from(files));
      }
    };
    input.click();
  };

  const getDepartmentBadgeColor = (department: string) => {
    const colors: { [key: string]: string } = {
      "Safety & Compliance": "bg-red-50 text-red-600 border-red-200",
      "Engineering": "bg-blue-50 text-blue-600 border-blue-200",
      "Finance": "bg-green-50 text-green-600 border-green-200",
      "Human Resources": "bg-purple-50 text-purple-600 border-purple-200",
      "Operations": "bg-amber-50 text-amber-600 border-amber-200"
    };
    return colors[department] || "bg-muted text-muted-foreground border-muted";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-foreground">Document Upload</h1>
            {/* Real-time connection status */}
            <div className="flex items-center gap-1">
              {isConnected ? (
                <>
                  <Wifi className="h-4 w-4 text-green-500" />
                  <Badge variant="outline" className="text-green-600 border-green-200">
                    Real-time
                  </Badge>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 text-gray-400" />
                  <Badge variant="outline" className="text-gray-500">
                    Offline Mode
                  </Badge>
                </>
              )}
            </div>
          </div>
          <p className="text-muted-foreground">
            Upload and process documents for the DataTrack system
            {isConnected && <span className="text-green-600"> • Live progress updates enabled</span>}
          </p>
        </div>
        {files.length > 0 && (
          <Button variant="outline" onClick={clearAllFiles}>
            Clear All ({files.length})
          </Button>
        )}
      </div>

      <Tabs defaultValue="upload" className="space-y-4">
        <TabsList>
          <TabsTrigger value="upload">Upload Files</TabsTrigger>
          <TabsTrigger value="batch">Batch Processing</TabsTrigger>
          <TabsTrigger value="settings">Upload Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          {/* Debug Information */}
          <UploadDebugger />

          {/* Enhanced Upload Area */}
          <Card>
            <CardContent className="p-6">
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 ${dragActive
                  ? "border-primary bg-primary/5 scale-105"
                  : "border-border hover:border-primary/50 hover:bg-primary/5"
                  }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <Upload className={`h-12 w-12 mx-auto mb-4 transition-colors ${dragActive ? "text-primary" : "text-muted-foreground"
                  }`} />
                <h3 className="text-lg font-semibold mb-2">Drag and drop files here</h3>
                <p className="text-muted-foreground mb-4">
                  or click to browse and select files
                </p>
                <Button
                  onClick={handleUploadButtonClick}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Select Files
                </Button>
                <p className="text-xs text-muted-foreground mt-4">
                  <strong>Supported formats:</strong> PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG<br />
                  <strong>Maximum file size:</strong> 50 MB per file
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Enhanced Sample Documents */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Try with Sample Documents
                  </CardTitle>
                  <CardDescription>
                    Test the system with realistic KMRL documents (Demo Mode)
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  Demo Data
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {sampleDocuments.map((doc, index) => {
                  const IconComponent = doc.icon;
                  return (
                    <Card
                      key={index}
                      className="transition-all duration-200 hover:shadow-md hover:scale-105 cursor-pointer border-2"
                      onClick={() => handleSampleUpload(doc)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3 mb-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <IconComponent className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium leading-tight mb-1">{doc.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(doc.size)} • {doc.confidence}% OCR accuracy
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mb-3 overflow-hidden" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                          {doc.description}
                        </p>
                        <div className="flex items-center justify-between">
                          <Badge
                            className={`text-xs border ${getDepartmentBadgeColor(doc.department)}`}
                            variant="secondary"
                          >
                            {doc.department}
                          </Badge>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUploadButtonClick();
                            }}
                          >
                            Upload
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Enhanced File Processing Queue */}
          {files.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Processing Queue</CardTitle>
                    <CardDescription>
                      {files.filter(f => f.status === "completed").length} of {files.length} files processed
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline">
                      {files.filter(f => f.status !== "completed" && f.status !== "error").length} processing
                    </Badge>
                    <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200">
                      {files.filter(f => f.status === "completed").length} completed
                    </Badge>
                    {files.filter(f => f.status === "error").length > 0 && (
                      <Badge variant="destructive">
                        {files.filter(f => f.status === "error").length} errors
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {files.map((file) => (
                  <FileProcessingCard key={file.id} file={file} onRemove={removeFile} />
                ))}
              </CardContent>
            </Card>
          )}

          {/* SSE Testing Component */}
          <SSETestComponent isConnected={isConnected} />
        </TabsContent>

        <TabsContent value="batch" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Batch Processing Configuration</CardTitle>
              <CardDescription>Set default properties for batch document uploads</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="department">Default Department</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="operations">Operations</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="hr">Human Resources</SelectItem>
                      <SelectItem value="engineering">Engineering</SelectItem>
                      <SelectItem value="safety">Safety & Compliance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Default Priority</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tags">Default Tags (comma-separated)</Label>
                <Input
                  id="tags"
                  placeholder="e.g., quarterly-report, review-required, confidential"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Batch Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe this batch of documents..."
                  rows={3}
                />
              </div>
              <Button className="w-full">
                Apply Batch Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Upload & Processing Settings</CardTitle>
              <CardDescription>Configure system-wide document processing preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Auto-processing Mode</Label>
                    <Select defaultValue="enabled">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="enabled">Fully Automatic</SelectItem>
                        <SelectItem value="manual">Manual Review Required</SelectItem>
                        <SelectItem value="conditional">Conditional (based on confidence)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>OCR Processing</Label>
                    <Select defaultValue="auto">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">All Documents</SelectItem>
                        <SelectItem value="images-only">Images & Scanned PDFs Only</SelectItem>
                        <SelectItem value="disabled">Disabled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>File Size Limit (MB)</Label>
                    <Input type="number" defaultValue="50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Confidence Threshold (%)</Label>
                    <Input type="number" defaultValue="70" min="1" max="100" />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Document Retention Policy</Label>
                <Select defaultValue="permanent">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="permanent">Permanent Storage</SelectItem>
                    <SelectItem value="5-years">5 Years</SelectItem>
                    <SelectItem value="7-years">7 Years (Compliance Default)</SelectItem>
                    <SelectItem value="10-years">10 Years</SelectItem>
                    <SelectItem value="custom">Custom Period</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full">
                Save Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DocumentUploadPage;
