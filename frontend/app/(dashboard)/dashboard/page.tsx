"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDocumentUpdates } from "@/hooks/use-sse";
import { analyticsAPI } from "@/lib/api-service";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
  FolderOpen,
  Search,
  TrendingUp,
  Upload,
  Wifi,
  WifiOff
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

// Health Status Component
function HealthStatusBadge() {
  const [healthStatus, setHealthStatus] = useState<{
    status: 'healthy' | 'degraded' | 'down';
    message?: string;
    lastChecked?: string;
  }>({ status: 'down' });

  const checkHealth = async () => {
    try {
      // Prefer calling getHealth if the API exposes it, otherwise fall back to a lightweight processing stats call
      const getHealthFn = (analyticsAPI as { getHealth?: () => Promise<any> }).getHealth;
      if (typeof getHealthFn === 'function') {
        const response = await getHealthFn();
        if (response?.success) {
          setHealthStatus({
            status: 'healthy',
            message: response.data?.message || 'All systems operational',
            lastChecked: new Date().toISOString()
          });
        } else {
          setHealthStatus({
            status: 'degraded',
            message: 'Partial system availability',
            lastChecked: new Date().toISOString()
          });
        }
      } else {
        // Fallback: if getHealth is not available, call getProcessingStats to verify backend reachability
        const response = await analyticsAPI.getProcessingStats();
        if (response) {
          setHealthStatus({
            status: 'healthy',
            message: 'Services reachable (fallback check)',
            lastChecked: new Date().toISOString()
          });
        } else {
          setHealthStatus({
            status: 'degraded',
            message: 'Partial system availability',
            lastChecked: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error('Health check failed:', error);
      setHealthStatus({
        status: 'down',
        message: 'Backend services unavailable',
        lastChecked: new Date().toISOString()
      });
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const getHealthIcon = () => {
    switch (healthStatus.status) {
      case 'healthy':
        return <Wifi className="h-3 w-3" />;
      case 'degraded':
        return <AlertCircle className="h-3 w-3" />;
      case 'down':
        return <WifiOff className="h-3 w-3" />;
    }
  };

  const getHealthVariant = (): "default" | "secondary" | "destructive" | "outline" => {
    switch (healthStatus.status) {
      case 'healthy':
        return 'default';
      case 'degraded':
        return 'secondary';
      case 'down':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <Badge
      variant={getHealthVariant()}
      className="gap-1 text-xs"
      title={`${healthStatus.message} • Last checked: ${healthStatus.lastChecked ? new Date(healthStatus.lastChecked).toLocaleTimeString() : 'Never'}`}
    >
      {getHealthIcon()}
      {healthStatus.status === 'healthy' ? 'Online' :
        healthStatus.status === 'degraded' ? 'Limited' : 'Offline'}
    </Badge>
  );
}

const DashboardPage = () => {
  const router = useRouter();

  // Real-time state - initialize as null to show loading
  const [documents, setDocuments] = useState<any[] | null>(null);
  const [stats, setStats] = useState({
    totalDocuments: 0,
    pendingApprovals: 0,
    processing: 0,
    completedToday: 0,
    failed: 0
  });
  const [categoryDistribution, setCategoryDistribution] = useState<any[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<any[]>([]);
  const [priorityAlerts, setPriorityAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use SSE for real-time updates
  const { isConnected } = useDocumentUpdates();

  // Track processing documents from SSE or initialize empty
  const processingDocuments = documents?.filter(doc => doc.status === 'PROCESSING') ?? [];

  const documentStats = [
    { name: "Jan", value: 120 },
    { name: "Feb", value: 150 },
    { name: "Mar", value: 180 },
    { name: "Apr", value: 220 },
    { name: "May", value: 190 },
    { name: "Jun", value: 250 },
  ];

  // Map category distribution to chart format
  const complianceData = categoryDistribution.map((cat: any) => ({
    name: cat.category || 'Unknown',
    value: cat.count || 0,
    color: getColorForCategory(cat.category)
  }));

  // Helper to get consistent colors for categories
  function getColorForCategory(category: string): string {
    const colorMap: Record<string, string> = {
      'Invoice': 'hsl(var(--primary))',
      'Contract': 'hsl(var(--success))',
      'Report': 'hsl(var(--warning))',
      'Letter': 'hsl(var(--info))',
      'Other': 'hsl(var(--muted))'
    };
    return colorMap[category] || 'hsl(var(--accent))';
  }

  // Fetch real dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        const dashboardData = await analyticsAPI.getDashboardStats();

        // Update stats
        setStats({
          totalDocuments: dashboardData.total_documents || 0,
          pendingApprovals: dashboardData.pending_approvals || 0,
          processing: dashboardData.processing_count || 0,
          completedToday: dashboardData.completed_today || 0,
          failed: dashboardData.failed_count || 0
        });

        // Update category distribution
        setCategoryDistribution(dashboardData.category_distribution || []);

        // Update recent documents
        setRecentDocuments(dashboardData.recent_documents || []);

        // Update priority alerts
        setPriorityAlerts(dashboardData.priority_alerts || []);

      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
        const errorMessage = err instanceof Error ? err.message : 'Failed to load dashboard data';
        setError(errorMessage);

        // Use default/mock data on error
        setStats({
          totalDocuments: 0,
          pendingApprovals: 0,
          processing: 0,
          completedToday: 0,
          failed: 0,
        });

        toast.error('Unable to load dashboard data', {
          description: 'Using default view. Please check your connection.'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Update stats when SSE documents change
  useEffect(() => {
    if (documents && documents.length > 0) {
      const processingCount = processingDocuments.length;
      const completedTodayCount = documents.filter(doc =>
        doc.created_at && new Date(doc.created_at).toDateString() === new Date().toDateString()
      ).length;

      setStats(prev => ({
        ...prev,
        processing: processingCount,
        completedToday: completedTodayCount,
        totalDocuments: documents.length
      }));
    }
  }, [documents, processingDocuments]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center space-x-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Executive Dashboard</h1>
            <p className="text-muted-foreground">Welcome to DataTrack Document Management System</p>
          </div>
          <HealthStatusBadge />
        </div>
        <div className="flex gap-2">
          {isConnected && (
            <Badge variant="outline" className="gap-1">
              <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
              Live Updates
            </Badge>
          )}
          <Button onClick={() => router.push("/upload")} className="bg-gradient-primary">
            <Upload className="h-4 w-4 mr-2" />
            Upload Document
          </Button>
          <Button variant="outline" onClick={() => router.push("/search")}>
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Documents</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : stats.totalDocuments.toLocaleString()}
            </div>
            <p className="text-xs text-success flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              +{documents?.length ?? 0} recently processed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Processing Queue</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : stats.processing}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.failed > 0 ? `${stats.failed} failed` : 'Documents pending'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : stats.pendingApprovals}
            </div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : stats.completedToday}
            </div>
            <p className="text-xs text-muted-foreground">+8 from yesterday</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analytics */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Document Upload Trends</CardTitle>
                <CardDescription>Monthly document processing volume</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={documentStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Bar dataKey="value" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Category Distribution</CardTitle>
                <CardDescription>Documents by category</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    Loading...
                  </div>
                ) : complianceData.length === 0 ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    No category data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={complianceData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {complianceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="compliance">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Priority Alerts</CardTitle>
                <CardDescription>High priority documents requiring attention</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {loading ? (
                  <div className="text-muted-foreground text-sm">Loading alerts...</div>
                ) : priorityAlerts.length === 0 ? (
                  <div className="text-muted-foreground text-sm">No priority alerts</div>
                ) : (
                  priorityAlerts.slice(0, 3).map((alert, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <FolderOpen className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <span className="font-medium block">{alert.title || alert.filename || 'Untitled'}</span>
                          <span className="text-xs text-muted-foreground">Priority: {alert.priority_score}</span>
                        </div>
                      </div>
                      <Badge variant="destructive">
                        Urgent
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Alerts</CardTitle>
                <CardDescription>System notifications and warnings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { icon: AlertTriangle, message: "3 documents require immediate review", type: "warning" },
                  { icon: CheckCircle, message: "Backup completed successfully", type: "success" },
                  { icon: Clock, message: "Scheduled maintenance in 2 hours", type: "info" },
                ].map((alert, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 rounded-lg border">
                    <alert.icon className={`h-4 w-4 ${alert.type === "warning" ? "text-warning" :
                      alert.type === "success" ? "text-success" : "text-info"
                      }`} />
                    <span className="text-sm">{alert.message}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Recent Documents</CardTitle>
              <CardDescription>Latest documents processed by the system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="text-muted-foreground text-sm">Loading recent documents...</div>
              ) : recentDocuments.length === 0 ? (
                <div className="text-muted-foreground text-sm">No recent documents</div>
              ) : (
                recentDocuments.map((doc, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
                    onClick={() => router.push(`/documents/${doc.id}`)}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                        {doc.category?.[0] || 'D'}
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {doc.title || doc.filename || 'Untitled Document'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {doc.category || 'Unknown'} • {new Date(doc.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <Badge variant={doc.status === 'COMPLETED' ? 'default' : 'secondary'}>
                      {doc.status}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Temporary test component for notifications */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Test Notifications</CardTitle>
          <CardDescription>Click the buttons below to test the notification system</CardDescription>
        </CardHeader>
        <CardContent>
          {/* <TestToast /> */}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardPage;
