"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, Area, AreaChart } from "recharts";
import { 
  FileText, 
  Upload, 
  Search, 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  TrendingUp,
  Users,
  FolderOpen,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Sparkles
} from "lucide-react";
import { useRouter } from "next/navigation";

const DashboardPage = () => {
  const router = useRouter();

  const documentStats = [
    { name: "Jan", value: 120 },
    { name: "Feb", value: 150 },
    { name: "Mar", value: 180 },
    { name: "Apr", value: 220 },
    { name: "May", value: 190 },
    { name: "Jun", value: 250 },
  ];

  const complianceData = [
    { name: "Compliant", value: 75, color: "hsl(var(--success))" },
    { name: "Pending", value: 20, color: "hsl(var(--warning))" },
    { name: "Overdue", value: 5, color: "hsl(var(--destructive))" },
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* Premium Header Section */}
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Executive Dashboard</h1>
            <p className="text-muted-foreground text-sm mt-1">Welcome back! Here's what's happening today.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={() => router.push("/upload")} 
            className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Document
          </Button>
          <Button 
            variant="outline" 
            onClick={() => router.push("/search")}
            className="h-11 w-11 rounded-xl border-2 hover:bg-accent transition-all p-0 flex items-center justify-center"
          >
            <Search className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Premium KPI Cards with Glassmorphism */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Documents Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-2xl bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent backdrop-blur-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <CardContent className="pt-6 pb-6 relative">
            <div className="flex items-start justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-violet-500/10 flex items-center justify-center ring-1 ring-violet-500/20">
                <FileText className="h-6 w-6 text-violet-500" />
              </div>
              <Badge className="bg-green-500/10 text-green-600 border-0 font-semibold rounded-lg px-2 py-1 pointer-events-none">
                <ArrowUpRight className="h-3 w-3 mr-1" />
                12.5%
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Total Documents</p>
              <h3 className="text-4xl font-bold tracking-tight">2,847</h3>
              <p className="text-xs text-muted-foreground">+358 from last month</p>
            </div>
          </CardContent>
        </Card>

        {/* Processing Queue Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent backdrop-blur-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <CardContent className="pt-6 pb-6 relative">
            <div className="flex items-start justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center ring-1 ring-amber-500/20">
                <Clock className="h-6 w-6 text-amber-500" />
              </div>
              <Badge className="bg-amber-500/10 text-amber-600 border-0 font-semibold rounded-lg px-2 py-1 pointer-events-none">
                Active
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Processing Queue</p>
              <h3 className="text-4xl font-bold tracking-tight">23</h3>
              <p className="text-xs text-muted-foreground">Documents pending</p>
            </div>
          </CardContent>
        </Card>

        {/* Active Users Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-2xl bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent backdrop-blur-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <CardContent className="pt-6 pb-6 relative">
            <div className="flex items-start justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-purple-500/10 flex items-center justify-center ring-1 ring-purple-500/20">
                <Users className="h-6 w-6 text-purple-500" />
              </div>
              <Badge className="bg-purple-500/10 text-purple-600 border-0 font-semibold rounded-lg px-2 py-1 pointer-events-none">
                <Activity className="h-3 w-3 mr-1" />
                Live
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Active Users</p>
              <h3 className="text-4xl font-bold tracking-tight">156</h3>
              <p className="text-xs text-muted-foreground">Online right now</p>
            </div>
          </CardContent>
        </Card>

        {/* Compliance Rate Card */}
        <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-2xl bg-gradient-to-br from-green-500/10 via-green-500/5 to-transparent backdrop-blur-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <CardContent className="pt-6 pb-6 relative">
            <div className="flex items-start justify-between mb-4">
              <div className="h-12 w-12 rounded-xl bg-green-500/10 flex items-center justify-center ring-1 ring-green-500/20">
                <Shield className="h-6 w-6 text-green-500" />
              </div>
              <Badge className="bg-green-500/10 text-green-600 border-0 font-semibold rounded-lg px-2 py-1 pointer-events-none">
                <Sparkles className="h-3 w-3 mr-1" />
                Excellent
              </Badge>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-medium text-muted-foreground">Compliance Rate</p>
              <h3 className="text-4xl font-bold tracking-tight">94.2%</h3>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-green-500/10">
                <div className="h-full bg-green-500 transition-all" style={{ width: '94.2%' }} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Premium Charts Section */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 rounded-xl border-0 h-12">
          <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md px-6 h-10 font-medium transition-all">
            Overview
          </TabsTrigger>
          <TabsTrigger value="compliance" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md px-6 h-10 font-medium transition-all">
            Compliance
          </TabsTrigger>
          <TabsTrigger value="activity" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md px-6 h-10 font-medium transition-all">
            Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Enhanced Area Chart */}
            <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-bold">Document Upload Trends</CardTitle>
                    <CardDescription className="text-sm">Monthly processing volume with growth indicators</CardDescription>
                  </div>
                  <Badge variant="secondary" className="rounded-lg font-semibold">
                    +18% YoY
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pb-6">
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={documentStats}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                    <XAxis 
                      dataKey="name" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "12px",
                        padding: "12px"
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      fill="url(#colorValue)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Enhanced Donut Chart */}
            <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-bold">Compliance Status</CardTitle>
                    <CardDescription className="text-sm">Real-time compliance distribution</CardDescription>
                  </div>
                  <Badge variant="secondary" className="rounded-lg font-semibold bg-green-500/10 text-green-600 border-0">
                    94% Healthy
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pb-6">
                <div className="flex items-center justify-between">
                  <ResponsiveContainer width="60%" height={280}>
                    <PieChart>
                      <Pie
                        data={complianceData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={100}
                        paddingAngle={3}
                      >
                        {complianceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '12px',
                          padding: '8px 12px',
                          color: 'hsl(var(--popover-foreground))'
                        }}
                        labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                        itemStyle={{ color: 'hsl(var(--foreground))' }}
                        cursor={{ fill: 'hsl(var(--primary) / 0.1)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-4 w-40">
                    {complianceData.map((item, index) => (
                      <div key={index} className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-sm font-medium">{item.name}</span>
                        </div>
                        <p className="text-2xl font-bold pl-5">{item.value}%</p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Premium Compliance Deadlines */}
            <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-bold">Compliance Deadlines</CardTitle>
                <CardDescription className="text-sm">Upcoming document review deadlines</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { title: "Safety Protocol Review", due: "2 days", status: "warning", priority: "high" },
                  { title: "Environmental Report", due: "5 days", status: "success", priority: "medium" },
                  { title: "Financial Statement Q2", due: "1 week", status: "success", priority: "low" },
                ].map((item, index) => (
                  <div 
                    key={index} 
                    className="flex items-center justify-between p-4 rounded-xl border-0 bg-muted/30 hover:bg-muted/50 transition-all duration-200 group cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                        item.status === "warning" 
                          ? "bg-amber-500/10" 
                          : "bg-green-500/10"
                      }`}>
                        <FolderOpen className={`h-5 w-5 ${
                          item.status === "warning" ? "text-amber-500" : "text-green-500"
                        }`} />
                      </div>
                      <div>
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">{item.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Priority: {item.priority}</p>
                      </div>
                    </div>
                    <Badge 
                      variant={item.status === "warning" ? "destructive" : "secondary"}
                      className="rounded-lg font-semibold px-3 py-1"
                    >
                      {item.due}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Premium Alerts */}
            <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-bold">Recent Alerts</CardTitle>
                <CardDescription className="text-sm">System notifications and warnings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { icon: AlertTriangle, message: "3 documents require immediate review", type: "warning", time: "5 min ago" },
                  { icon: CheckCircle, message: "Backup completed successfully", type: "success", time: "1 hour ago" },
                  { icon: Clock, message: "Scheduled maintenance in 2 hours", type: "info", time: "Just now" },
                ].map((alert, index) => (
                  <div 
                    key={index} 
                    className="flex items-start gap-4 p-4 rounded-xl border-0 bg-muted/30 hover:bg-muted/50 transition-all duration-200 group cursor-pointer"
                  >
                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      alert.type === "warning" ? "bg-amber-500/10" :
                      alert.type === "success" ? "bg-green-500/10" : "bg-violet-500/10"
                    }`}>
                      <alert.icon className={`h-5 w-5 ${
                        alert.type === "warning" ? "text-amber-500" :
                        alert.type === "success" ? "text-green-500" : "text-violet-500"
                      }`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium group-hover:text-primary transition-colors">{alert.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{alert.time}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-6">
          <Card className="border-0 shadow-lg rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-xl font-bold">Recent Activity</CardTitle>
                  <CardDescription className="text-sm">Latest system activity and user actions</CardDescription>
                </div>
                <Button variant="ghost" size="sm" className="rounded-lg">
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { user: "John Doe", action: "uploaded", document: "Project Proposal V2.pdf", time: "2 minutes ago", color: "blue" },
                { user: "Sarah Smith", action: "reviewed", document: "Budget Report 2024.xlsx", time: "15 minutes ago", color: "purple" },
                { user: "Mike Johnson", action: "approved", document: "Safety Guidelines.docx", time: "1 hour ago", color: "green" },
                { user: "Lisa Wong", action: "shared", document: "Meeting Minutes.pdf", time: "3 hours ago", color: "amber" },
              ].map((activity, index) => (
                <div 
                  key={index} 
                  className="flex items-start gap-4 p-4 rounded-xl hover:bg-muted/30 transition-all duration-200 group cursor-pointer border-0"
                >
                  <div className={`w-12 h-12 rounded-xl bg-${activity.color}-500/10 flex items-center justify-center text-sm font-bold flex-shrink-0 group-hover:scale-110 transition-transform duration-200`}>
                    {activity.user.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">
                      <span className="text-foreground">{activity.user}</span>
                      <span className="text-muted-foreground mx-1">{activity.action}</span>
                      <span className="text-foreground font-semibold truncate block sm:inline">{activity.document}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="rounded-lg text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    View
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DashboardPage;
