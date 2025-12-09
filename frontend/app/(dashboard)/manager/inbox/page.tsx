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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { tasksAPI } from "@/lib/api-service";
import { AlertCircle, CheckCircle, Clock, FileText, Loader2, UserPlus } from "lucide-react";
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

export default function ManagerInboxPage() {
  const { role, user } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [assigneeEmail, setAssigneeEmail] = useState("");
  const [assignComment, setAssignComment] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [stats, setStats] = useState({ todo: 0, assigned: 0, in_progress: 0 });

  // Check authorization
  useEffect(() => {
    if (!loading && role && !['admin', 'manager'].includes(role)) {
      toast.error("Access denied. Manager role required.");
      router.push('/dashboard');
    }
  }, [role, loading, router]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      // Fetch tasks with status=todo for manager inbox
      const response = await tasksAPI.getTasks({
        status: 'todo',
        sort_by: 'priority',
        sort_order: 'desc'
      }) as TasksResponse;

      setTasks(response.tasks || []);

      // Calculate stats
      const todoCount = response.tasks?.filter((t: Task) => t.status === 'todo').length || 0;
      const assignedCount = response.tasks?.filter((t: Task) => t.status === 'assigned').length || 0;
      const inProgressCount = response.tasks?.filter((t: Task) => t.status === 'in_progress').length || 0;
      setStats({ todo: todoCount, assigned: assignedCount, in_progress: inProgressCount });
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role && ['admin', 'manager'].includes(role)) {
      fetchTasks();
    }
  }, [role]);

  const handleAssignClick = (task: Task) => {
    setSelectedTask(task);
    setAssigneeEmail("");
    setAssignComment("");
    setAssignDialogOpen(true);
  };

  const handleAssignTask = async () => {
    if (!selectedTask || !assigneeEmail) {
      toast.error("Please enter an assignee email");
      return;
    }

    try {
      setAssigning(true);
      await tasksAPI.assignTask(
        selectedTask.id,
        assigneeEmail,
        assignComment || undefined
      );

      toast.success(`Task assigned to ${assigneeEmail}`);
      setAssignDialogOpen(false);
      fetchTasks(); // Refresh the list
    } catch (error: any) {
      console.error('Failed to assign task:', error);
      toast.error(error.message || 'Failed to assign task');
    } finally {
      setAssigning(false);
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
      todo: { variant: "secondary", label: "To Do" },
      assigned: { variant: "default", label: "Assigned" },
      in_progress: { variant: "default", label: "In Progress" },
      submitted: { variant: "default", label: "Submitted" },
      approved: { variant: "default", label: "Approved" },
      rejected: { variant: "destructive", label: "Rejected" },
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
        <h1 className="text-3xl font-bold tracking-tight">Manager Inbox</h1>
        <p className="text-muted-foreground mt-2">
          Review and assign tasks to team members
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">To Do</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todo}</div>
            <p className="text-xs text-muted-foreground">Awaiting assignment</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assigned</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.assigned}</div>
            <p className="text-xs text-muted-foreground">Tasks assigned</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.in_progress}</div>
            <p className="text-xs text-muted-foreground">Being worked on</p>
          </CardContent>
        </Card>
      </div>

      {/* Tasks List */}
      <Card>
        <CardHeader>
          <CardTitle>Unassigned Tasks</CardTitle>
          <CardDescription>
            Tasks waiting to be assigned to team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No tasks to assign</p>
              <p className="text-sm mt-2">New tasks will appear here when documents are uploaded</p>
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
                        Created {new Date(task.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <Button
                    onClick={() => handleAssignClick(task)}
                    size="sm"
                    className="gap-2"
                  >
                    <UserPlus className="h-4 w-4" />
                    Assign
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assign Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Task</DialogTitle>
            <DialogDescription>
              Assign this task to a team member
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
                <Label htmlFor="assignee-email">Assignee Email *</Label>
                <Input
                  id="assignee-email"
                  type="email"
                  placeholder="staff@kmrl.com"
                  value={assigneeEmail}
                  onChange={(e) => setAssigneeEmail(e.target.value)}
                  disabled={assigning}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="assign-comment">Comment (optional)</Label>
                <Textarea
                  id="assign-comment"
                  placeholder="Add instructions or notes for the assignee..."
                  value={assignComment}
                  onChange={(e) => setAssignComment(e.target.value)}
                  disabled={assigning}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAssignDialogOpen(false)}
              disabled={assigning}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssignTask}
              disabled={assigning || !assigneeEmail}
            >
              {assigning ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Assigning...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Assign Task
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
