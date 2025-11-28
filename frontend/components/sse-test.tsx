/**
 * Real-time SSE test component for document upload page
 * Allows testing SSE events during development
 */

'use client';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle,
  Loader2,
  Send,
  TestTube,
  Zap
} from "lucide-react";
import { useState } from 'react';
import { toast } from 'sonner';

interface SSETestProps {
  isConnected: boolean;
}

export function SSETestComponent({ isConnected }: SSETestProps) {
  const [testing, setTesting] = useState(false);
  const [testUserId, setTestUserId] = useState("demo-user-123");

  const testDocumentProcessed = async () => {
    if (!isConnected) {
      toast.error("SSE not connected", {
        description: "Connect to SSE first to test events"
      });
      return;
    }

    setTesting(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/realtime/test/document-processed?user_id=${testUserId}`,
        { method: 'POST' }
      );

      if (response.ok) {
        const result = await response.json();
        toast.success("Test event sent!", {
          description: `Document processed event sent to user ${testUserId}`
        });
      } else {
        throw new Error('Failed to send test event');
      }
    } catch (error) {
      console.error('Test error:', error);
      toast.error("Test failed", {
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      setTesting(false);
    }
  };

  const testJobProgress = async () => {
    if (!isConnected) {
      toast.error("SSE not connected", {
        description: "Connect to SSE first to test events"
      });
      return;
    }

    setTesting(true);
    try {
      // Send multiple progress events to simulate processing
      const stages = [
        { progress: 20, stage: "ocr" },
        { progress: 40, stage: "classification" },
        { progress: 60, stage: "extraction" },
        { progress: 80, stage: "priority_scoring" },
        { progress: 100, stage: "completed" }
      ];

      for (let i = 0; i < stages.length; i++) {
        const { progress, stage } = stages[i];

        await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/realtime/test/job-progress?user_id=${testUserId}&progress=${progress}&stage=${stage}`,
          { method: 'POST' }
        );

        // Wait between events to simulate real processing
        if (i < stages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      toast.success("Progress simulation complete!", {
        description: "Sent 5 progress events to demonstrate real-time updates"
      });
    } catch (error) {
      console.error('Progress test error:', error);
      toast.error("Progress test failed", {
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      setTesting(false);
    }
  };

  const testNotification = async () => {
    if (!isConnected) {
      toast.error("SSE not connected", {
        description: "Connect to SSE first to test events"
      });
      return;
    }

    setTesting(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/realtime/test/notification?user_id=${testUserId}&title=Test%20Notification&message=This%20is%20a%20test%20notification%20from%20SSE&type=success`,
        { method: 'POST' }
      );

      if (response.ok) {
        toast.success("Notification test sent!", {
          description: `Test notification sent to user ${testUserId}`
        });
      } else {
        throw new Error('Failed to send notification');
      }
    } catch (error) {
      console.error('Notification test error:', error);
      toast.error("Notification test failed", {
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <TestTube className="h-4 w-4" />
          Real-time SSE Testing
          <Badge variant={isConnected ? "default" : "secondary"}>
            {isConnected ? "Connected" : "Disconnected"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3">
          <div className="space-y-2">
            <Label htmlFor="test-user-id" className="text-sm">Test User ID</Label>
            <Input
              id="test-user-id"
              value={testUserId}
              onChange={(e) => setTestUserId(e.target.value)}
              placeholder="Enter user ID for testing"
              className="text-sm"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <Button
              size="sm"
              variant="outline"
              onClick={testDocumentProcessed}
              disabled={!isConnected || testing}
              className="w-full"
            >
              {testing ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <CheckCircle className="h-3 w-3 mr-1" />
              )}
              Test Document
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={testJobProgress}
              disabled={!isConnected || testing}
              className="w-full"
            >
              {testing ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <Zap className="h-3 w-3 mr-1" />
              )}
              Test Progress
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={testNotification}
              disabled={!isConnected || testing}
              className="w-full"
            >
              {testing ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <Send className="h-3 w-3 mr-1" />
              )}
              Test Notify
            </Button>
          </div>
        </div>

        <div className="text-xs text-muted-foreground space-y-1">
          <p><strong>Test Document:</strong> Sends document_processed event with sample data</p>
          <p><strong>Test Progress:</strong> Sends 5 job_progress events simulating processing stages</p>
          <p><strong>Test Notify:</strong> Sends a notification event with success message</p>
        </div>

        {!isConnected && (
          <div className="flex items-center gap-2 p-2 bg-orange-50 dark:bg-orange-950 rounded text-xs text-orange-600 dark:text-orange-400">
            <AlertCircle className="h-3 w-3" />
            SSE connection required for testing. Check backend server status.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
