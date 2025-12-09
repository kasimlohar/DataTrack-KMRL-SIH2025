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
import { AlertCircle, CheckCircle, Clock, FileText, Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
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

type ReviewAction = 'approve' | 'reject';

export default function HeadInboxPage() {
  const { role, user } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction>('approve');
  const [reviewComment, setReviewComment] = useState("");
  const [reviewing, setReviewing] = useState(false);

  // Check authorization
  useEffect(() => {
    if (!loading && role && !['admin', 'manager', 'officer'].includes(role)) {
      toast.error("Access denied. Officer role required.");
      router.push('/dashboard');
    }
  }, [role, loading, router]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      // Fetch tasks with status=submitted for review
      const response = await tasksAPI.getTasks({
        status: 'submitted',
        sort_by: 'priority',
        sort_order: 'desc'
      }) as TasksResponse;

      setTasks(response.tasks || []);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role && ['admin', 'manager', 'officer'].includes(role)) {
      fetchTasks();
    }
  }, [role]);

  const handleReviewClick = (task: Task, action: ReviewAction) => {
    setSelectedTask(task);
    setReviewAction(action);
    setReviewComment("");
    setReviewDialogOpen(true);
  };

  const handleReviewTask = async () => {
    if (!selectedTask) return;

    try {
      setReviewing(true);
      const newStatus = reviewAction === 'approve' ? 'approved' : 'rejected';

      await tasksAPI.changeStatus(
        selectedTask.id,
        newStatus,
        reviewComment || undefined,
        {
          reviewed_at: new Date().toISOString(),
          reviewer_email: user?.email
        }
      );

      toast.success(
        reviewAction === 'approve'
          ? 'Task approved successfully'
          : 'Task rejected'
      );
      setReviewDialogOpen(false);
      fetchTasks(); // Refresh the list
    } catch (error: any) {
      console.error('Failed to review task:', error);
      toast.error(error.message || 'Failed to review task');
    } finally {
      setReviewing(false);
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
        <h1 className="text-3xl font-bold tracking-tight">Review Queue</h1>
        <p className="text-muted-foreground mt-2">
          Review and approve submitted tasks
        </p>
      </div>

      {/* Stats Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{tasks.length}</div>
          <p className="text-xs text-muted-foreground">Tasks awaiting approval</p>
        </CardContent>
      </Card>

      {/* Tasks List */}
      <Card>
        <CardHeader>
          <CardTitle>Submitted Tasks</CardTitle>
          <CardDescription>
            Tasks submitted for your review
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No tasks to review</p>
              <p className="text-sm mt-2">Submitted tasks will appear here</p>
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
                      <Badge variant="default">Submitted</Badge>
                      {task.document?.filename && (
                        <Badge variant="outline" className="gap-1">
                          <FileText className="h-3 w-3" />
                          {task.document.filename}
                        </Badge>
                      )}
                      {task.assignee_email && (
                        <Badge variant="outline" className="gap-1">
                          By: {task.assignee_email}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        Submitted {new Date(task.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleReviewClick(task, 'reject')}
                      size="sm"
                      variant="outline"
                      className="gap-2 text-destructive hover:text-destructive"
                    >
                      <ThumbsDown className="h-4 w-4" />
                      Reject
                    </Button>
                    <Button
                      onClick={() => handleReviewClick(task, 'approve')}
                      size="sm"
                      className="gap-2"
                    >
                      <ThumbsUp className="h-4 w-4" />
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'approve' ? 'Approve Task' : 'Reject Task'}
            </DialogTitle>
            <DialogDescription>
              {reviewAction === 'approve'
                ? 'Approve this completed task'
                : 'Reject this task and send back for revision'
              }
            </DialogDescription>
          </DialogHeader>

          {selectedTask && (
            <div className="space-y-4 py-4">
              <div className="p-3 rounded-lg bg-muted">
                <p className="font-medium text-sm mb-1">{selectedTask.title}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedTask.document?.filename || 'No document'}
                </p>
                {selectedTask.assignee_email && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Completed by: {selectedTask.assignee_email}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="review-comment">
                  {reviewAction === 'approve' ? 'Comments (optional)' : 'Reason for rejection *'}
                </Label>
                <Textarea
                  id="review-comment"
                  placeholder={
                    reviewAction === 'approve'
                      ? "Add any comments or feedback..."
                      : "Explain what needs to be fixed..."
                  }
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  disabled={reviewing}
                  rows={4}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewDialogOpen(false)}
              disabled={reviewing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReviewTask}
              disabled={reviewing || (reviewAction === 'reject' && !reviewComment)}
              variant={reviewAction === 'reject' ? 'destructive' : 'default'}
            >
              {reviewing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {reviewAction === 'approve' ? (
                    <>
                      <ThumbsUp className="h-4 w-4 mr-2" />
                      Approve
                    </>
                  ) : (
                    <>
                      <ThumbsDown className="h-4 w-4 mr-2" />
                      Reject
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
