"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, Clock, FileText, Users, Mail, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PendingAlert {
  alert_id: string;
  priority_score: number;
  classification: string;
  filename: string;
  uploaded_by: string;
  target_departments: string[];
  ai_subject: string;
  ai_summary: string;
  recipient_count: number;
  time_remaining: number;
}

export function AlertCountdown() {
  const [alert, setAlert] = useState<PendingAlert | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Poll for countdown updates when dialog is open
  useEffect(() => {
    if (!isOpen || !alert) return;

    const interval = setInterval(async () => {
      try {
        const response = await fetch("http://localhost:8001/api/alerts/pending");
        const data = await response.json();
        if (data.success && data.data.alerts.length > 0) {
          const updatedAlert = data.data.alerts.find((a: PendingAlert) => a.alert_id === alert.alert_id);
          if (updatedAlert) {
            setAlert(updatedAlert);
          } else {
            // Alert finished or cancelled
            setIsOpen(false);
            setAlert(null);
          }
        } else {
          // No more alerts
          setIsOpen(false);
          setAlert(null);
        }
      } catch (error) {
        console.error("Failed to fetch alert updates:", error);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, alert?.alert_id]);

  // Listen for new alert events
  useEffect(() => {
    const handleNewAlert = async (event: CustomEvent) => {
      console.log('[AlertDialog] 🔔 Alert event received');
      
      // Fetch alert details and open dialog
      // Backend waits for this first poll before starting countdown
      try {
        const response = await fetch("http://localhost:8001/api/alerts/pending");
        const data = await response.json();
        
        if (data.success && data.data.alerts.length > 0) {
          const newAlert = data.data.alerts[0];
          setAlert(newAlert);
          setIsOpen(true);
          console.log('[AlertDialog] ✅ Dialog opened - countdown started');
        }
      } catch (error) {
        console.error("[AlertDialog] Failed to fetch alert:", error);
      }
    };

    window.addEventListener("alert-created" as any, handleNewAlert);
    return () => window.removeEventListener("alert-created" as any, handleNewAlert);
  }, []);

  const cancelAlert = async () => {
    if (!alert) return;
    
    setCancelling(true);
    try {
      await fetch(`http://localhost:8001/api/alerts/cancel/${alert.alert_id}`, {
        method: "POST",
      });
      setIsOpen(false);
      setAlert(null);
    } catch (error) {
      console.error("Failed to cancel alert:", error);
    } finally {
      setCancelling(false);
    }
  };

  if (!alert) return null;

  const getPriorityColor = (score: number) => {
    if (score >= 50) return "bg-red-100 text-red-800 border-red-300";
    if (score >= 30) return "bg-orange-100 text-orange-800 border-orange-300";
    return "bg-yellow-100 text-yellow-800 border-yellow-300";
  };

  const getPriorityLabel = (score: number) => {
    if (score >= 50) return "HIGH PRIORITY";
    if (score >= 30) return "MEDIUM PRIORITY";
    return "LOW PRIORITY";
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-orange-600" />
            <span>Email Alert Scheduled</span>
          </DialogTitle>
          <DialogDescription>
            Review the alert details before it sends automatically
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Priority Badge */}
          <div className="flex items-center gap-2">
            <Badge className={`${getPriorityColor(alert.priority_score)} font-semibold`}>
              {getPriorityLabel(alert.priority_score)} (Score: {alert.priority_score})
            </Badge>
            <Badge variant="outline">{alert.classification}</Badge>
          </div>

          {/* Countdown Timer */}
          <div className="bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-300 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-8 w-8 text-orange-600 animate-pulse" />
                <div>
                  <p className="text-sm text-gray-600">Email will be sent in</p>
                  <p className="text-3xl font-bold text-gray-900">{alert.time_remaining}s</p>
                </div>
              </div>
              <Button
                variant="destructive"
                size="lg"
                onClick={cancelAlert}
                disabled={cancelling}
                className="gap-2"
              >
                <XCircle className="h-5 w-5" />
                {cancelling ? "Cancelling..." : "Cancel Alert"}
              </Button>
            </div>
          </div>

          {/* Email Details */}
          <div className="space-y-3 border rounded-lg p-4 bg-gray-50">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-gray-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600">Subject</p>
                <p className="text-base font-semibold text-gray-900">{alert.ai_subject}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="h-5 w-5 text-gray-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600">Summary</p>
                <p className="text-sm text-gray-700 leading-relaxed">{alert.ai_summary}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="h-5 w-5 text-gray-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600">Document</p>
                <p className="text-sm text-gray-900 font-medium">{alert.filename}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 text-gray-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600">Recipients ({alert.recipient_count})</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {alert.target_departments.map((dept) => (
                    <Badge key={dept} variant="secondary" className="text-xs">
                      {dept}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Info */}
          <p className="text-xs text-gray-500 text-center">
            Click "Cancel Alert" to prevent this email from being sent, or let the timer reach 0 to send automatically.
          </p>
        </div>

        <DialogFooter>
          <p className="text-sm text-gray-600">
            Uploaded by: <span className="font-medium">{alert.uploaded_by}</span>
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
