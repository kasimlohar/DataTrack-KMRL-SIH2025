"use client";

import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { createComplianceNotification, createDocumentNotification, createSystemNotification, useNotificationStore } from "@/stores/notification-store";
import { AlertTriangle, Bell, FileText, Info, Loader2 } from "lucide-react";
import { useState } from "react";

export function TestToast() {
  const { toast } = useToast();
  const { addNotification } = useNotificationStore();
  const [isLoading, setIsLoading] = useState(false);

  const showSuccessToast = () => {
    console.log('Calling toast with success message...');
    const result = toast({
      title: "Success!",
      description: "This is a test success notification",
      variant: "default",
    });
    console.log('Toast result:', result);
  };

  const showErrorToast = () => {
    toast({
      title: "Error!",
      description: "This is a test error notification",
      variant: "destructive",
    });
  };

  const showCustomToast = () => {
    toast({
      title: "Document Processed",
      description: "Your document has been successfully analyzed and categorized.",
    });
  };

  const testApiCall = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/test-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data', timestamp: new Date().toISOString() }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "API Success!",
          description: result.message || "API call completed successfully",
        });
      } else {
        toast({
          title: "API Error!",
          description: result.error || "API call failed",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('API call failed:', error);
      toast({
        title: "Network Error!",
        description: "Failed to connect to API",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // In-App Notification Test Functions
  const testDocumentNotification = () => {
    const notification = createDocumentNotification(
      "Document Upload Complete",
      "Safety Report Q4-2025.pdf has been successfully processed and categorized as 'Safety Compliance'.",
      `doc_${Date.now()}`,
      "success",
      "medium"
    );
    addNotification(notification);
    toast({
      title: "In-App Notification Added",
      description: "Check the notification bell in the header",
    });
  };

  const testSystemNotification = () => {
    const notification = createSystemNotification(
      "System Maintenance Scheduled",
      "Planned maintenance window from 2:00 AM to 4:00 AM tomorrow. Some services may be temporarily unavailable.",
      "info",
      "medium"
    );
    addNotification(notification);
    toast({
      title: "System Notification Added",
      description: "Check the notification center",
    });
  };

  const testComplianceNotification = () => {
    const notification = createComplianceNotification(
      "Compliance Review Required",
      "Document 'Engineering Standards v3.2' requires immediate review due to new regulatory requirements.",
      "high"
    );
    addNotification(notification);
    toast({
      title: "High Priority Notification Added",
      description: "This should show both toast and in-app notification",
      variant: "destructive",
    });
  };

  const testErrorNotification = () => {
    const notification = {
      title: "Processing Failed",
      message: "Unable to process 'Financial_Report_Q4.pdf' - file appears to be corrupted or password protected.",
      type: "error" as const,
      category: "document" as const,
      priority: "high" as const,
      isRead: false,
      isArchived: false,
      actionUrl: "/dashboard/upload",
      actionLabel: "Try Again",
    };
    addNotification(notification);
    toast({
      title: "Error Notification Added",
      description: "Check notification center for details",
      variant: "destructive",
    });
  };

  return (
    <div className="space-y-6 p-4">
      {/* Toast Notifications */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Toast Notifications</h3>
        <div className="flex flex-wrap gap-3">
          <Button onClick={showSuccessToast} variant="default">
            Test Success Toast
          </Button>
          <Button onClick={showErrorToast} variant="destructive">
            Test Error Toast
          </Button>
          <Button onClick={showCustomToast} variant="outline">
            Test Custom Toast
          </Button>
          <Button onClick={testApiCall} disabled={isLoading} variant="secondary">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Test API + Toast
          </Button>
        </div>
      </div>

      {/* In-App Notifications */}
      <div>
        <h3 className="text-lg font-semibold mb-3">In-App Notifications</h3>
        <div className="flex flex-wrap gap-3">
          <Button onClick={testDocumentNotification} variant="default">
            <FileText className="mr-2 h-4 w-4" />
            Document Success
          </Button>
          <Button onClick={testSystemNotification} variant="outline">
            <Info className="mr-2 h-4 w-4" />
            System Info
          </Button>
          <Button onClick={testComplianceNotification} variant="destructive">
            <AlertTriangle className="mr-2 h-4 w-4" />
            Compliance Alert
          </Button>
          <Button onClick={testErrorNotification} variant="secondary">
            <Bell className="mr-2 h-4 w-4" />
            Error Notification
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          These notifications will appear in the notification center (bell icon) in the header
        </p>
      </div>
    </div>
  );
}
