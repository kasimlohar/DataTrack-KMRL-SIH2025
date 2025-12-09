"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { tasksAPI } from "@/lib/api-service";
import { AlertCircle, CheckCircle, Clock, FileText, Loader2, Play, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface Task {
  id: string;
  document_id: string;
  title: string;
  description?: string;
  status: string;
  priority: number;
  creator_email: string;
  assignee_email?: string;
  created_at: string;
  updated_at: string;
  due_date?: string;
  document?: {
    filename: string;
    document_type: string;
  };
}

interface TasksResponse {
  tasks: Task[];
  total: number;
  page: number;
  page_size: number;
}

export default function StaffInboxPage() {
  const { role, user } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [submitComment, setSubmitComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [stats, setStats] = useState({ assigned: 0, in_progress: 0 });

  // Check authorization
  useEffect(() => {
    if (!loading && role && !['admin', 'manager', 'officer', 'staff'].includes(role)) {
      toast.error("Access denied. Staff role required.");
      router.push('/dashboard');
    }
  }, [role, loading, router]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      // Fetch tasks assigned to current user with status assigned or in_progress
      const response = await tasksAPI.getTasks({
        assignee: 'me',
        sort_by: 'priority',
        sort_order: 'desc'
      }) as TasksResponse;

      // Filter to only show assigned and in_progress tasks
      const filteredTasks = (response.tasks || []).filter(
        (t: Task) => t.status === 'assigned' || t.status === 'in_progress'
      );
      setTasks(filteredTasks);

      // Calculate stats
      const assignedCount = filteredTasks.filter((t: Task) => t.status === 'assigned').length;
      const inProgressCount = filteredTasks.filter((t: Task) => t.status === 'in_progress').length;
      setStats({ assigned: assignedCount, in_progress: inProgressCount });
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role && ['admin', 'manager', 'officer', 'staff'].includes(role)) {
      fetchTasks();
    }
  }, [role]);

  const handleStartWork = async (task: Task) => {
    try {
      await tasksAPI.changeStatus(task.id, 'in_progress');
      toast.success('Task started');
      fetchTasks(); // Refresh the list
    } catch (error: any) {
      console.error('Failed to start task:', error);
      toast.error(error.message || 'Failed to start task');
    }
  };

  const handleSubmitClick = (task: Task) => {
    setSelectedTask(task);
    setSubmitComment("");
    setSubmitDialogOpen(true);
  };

  const handleSubmitTask = async () => {
    if (!selectedTask) return;

    try {
      setSubmitting(true);
      await tasksAPI.changeStatus(
        selectedTask.id,
        'submitted',
        submitComment || undefined,
        { submitted_at: new Date().toISOString() }
      );

      toast.success('Task submitted for review');
      setSubmitDialogOpen(false);
      fetchTasks(); // Refresh the list
    } catch (error: any) {
      console.error('Failed to submit task:', error);
      toast.error(error.message || 'Failed to submit task');
    } finally {
      setSubmitting(false);
    }
  };

  const getPriorityBadge = (priority: number) => {
    if (priority >= 8) {
      return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" />Critical</Badge>;
    } else if (priority >= 5) {
      return <Badge variant="default" className="gap-1 bg-orange-500"><Clock className="h-3 w-3" />High</Badge>;
    } else {
      return <Badge variant="secondary" className="gap-1"><CheckCircle className="h-3 w-3" />Normal</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: any; label: string }> = {
      assigned: { variant: "default", label: "Assigned" },
      in_progress: { variant: "default", label: "In Progress" },
    };

    const config = statusConfig[status] || { variant: "secondary", label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Tasks</h1>
        <p className="text-muted-foreground mt-2">
          Tasks assigned to you
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.assigned}</div>
            <p className="text-xs text-muted-foreground">Ready to start</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Play className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.in_progress}</div>
            <p className="text-xs text-muted-foreground">Currently working</p>
          </CardContent>
        </Card>
      </div>

      {/* Tasks List */}
      <Card>
        <CardHeader>
          <CardTitle>Active Tasks</CardTitle>
          <CardDescription>
            Tasks you need to work on
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No tasks assigned</p>
              <p className="text-sm mt-2">Tasks assigned to you will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3 mb-2">
                      <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-base mb-1">{task.title}</h3>
                        {task.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {getPriorityBadge(task.priority)}
                      {getStatusBadge(task.status)}
                      {task.document?.filename && (
                        <Badge variant="outline" className="gap-1">
                          <FileText className="h-3 w-3" />
                          {task.document.filename}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        Assigned {new Date(task.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {task.status === 'assigned' && (
                      <Button
                        onClick={() => handleStartWork(task)}
                        size="sm"
                        variant="outline"
                        className="gap-2"
                      >
                        <Play className="h-4 w-4" />
                        Start Work
                      </Button>
                    )}
                    {task.status === 'in_progress' && (
                      <Button
                        onClick={() => handleSubmitClick(task)}
                        size="sm"
                        className="gap-2"
                      >
                        <Send className="h-4 w-4" />
                        Submit
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Submit Dialog */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Task</DialogTitle>
            <DialogDescription>
              Submit this task for review
            </DialogDescription>
          </DialogHeader>

          {selectedTask && (
            <div className="space-y-4 py-4">
              <div className="p-3 rounded-lg bg-muted">
                <p className="font-medium text-sm mb-1">{selectedTask.title}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedTask.document?.filename || 'No document'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="submit-comment">Summary (optional)</Label>
                <Textarea
                  id="submit-comment"
                  placeholder="Add a summary of work completed..."
                  value={submitComment}
                  onChange={(e) => setSubmitComment(e.target.value)}
                  disabled={submitting}
                  rows={4}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSubmitDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitTask}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Submit Task
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
