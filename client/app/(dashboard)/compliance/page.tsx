"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Shield, 
  FileText, 
  Calendar as CalendarIcon,
  TrendingUp,
  TrendingDown,
  Filter,
  Download
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

const ComplianceDashboardPage = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const complianceMetrics = [
    {
      title: "Overall Compliance",
      value: "94.2%",
      change: "+2.1%",
      trend: "up",
      icon: Shield,
      color: "text-green-600"
    },
    {
      title: "Documents Reviewed",
      value: "847",
      change: "+12%",
      trend: "up", 
      icon: FileText,
      color: "text-blue-600"
    },
    {
      title: "Pending Reviews",
      value: "23",
      change: "-5%",
      trend: "down",
      icon: Clock,
      color: "text-yellow-600"
    },
    {
      title: "Critical Issues",
      value: "3",
      change: "-2",
      trend: "down",
      icon: AlertTriangle,
      color: "text-red-600"
    }
  ];

  const complianceData = [
    { month: "Jan", compliant: 89, nonCompliant: 11 },
    { month: "Feb", compliant: 92, nonCompliant: 8 },
    { month: "Mar", compliant: 88, nonCompliant: 12 },
    { month: "Apr", compliant: 94, nonCompliant: 6 },
    { month: "May", compliant: 91, nonCompliant: 9 },
    { month: "Jun", compliant: 94, nonCompliant: 6 }
  ];

  const departmentCompliance = [
    { department: "Operations", compliance: 96, total: 156 },
    { department: "Finance", compliance: 94, total: 89 },
    { department: "HR", compliance: 92, total: 67 },
    { department: "Engineering", compliance: 89, total: 134 },
    { department: "Safety", compliance: 98, total: 78 }
  ];

  const riskDistribution = [
    { name: "Low Risk", value: 65, color: "#22c55e" },
    { name: "Medium Risk", value: 28, color: "#f59e0b" },
    { name: "High Risk", value: 7, color: "#ef4444" }
  ];

  const recentAlerts = [
    {
      id: 1,
      type: "critical",
      message: "Safety compliance document overdue",
      department: "Operations",
      timestamp: "2 hours ago",
      action: "Review Required"
    },
    {
      id: 2,
      type: "warning",
      message: "Financial report pending approval",
      department: "Finance",
      timestamp: "4 hours ago",
      action: "Pending"
    },
    {
      id: 3,
      type: "info",
      message: "New compliance standard published",
      department: "All",
      timestamp: "1 day ago",
      action: "Update Required"
    }
  ];

  const getAlertColor = (type: string) => {
    switch (type) {
      case "critical": return "text-red-600";
      case "warning": return "text-yellow-600";
      case "info": return "text-blue-600";
      default: return "text-gray-600";
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "critical": return AlertTriangle;
      case "warning": return Clock;
      case "info": return CheckCircle;
      default: return AlertTriangle;
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Premium Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Compliance Dashboard
          </h1>
          <p className="text-muted-foreground text-lg">Monitor regulatory compliance and risk management</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="shadow-sm hover:shadow-md transition-shadow">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button size="lg" className="shadow-lg hover:shadow-xl transition-all">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Premium Metrics Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {complianceMetrics.map((metric) => {
          const Icon = metric.icon;
          const TrendIcon = metric.trend === "up" ? TrendingUp : TrendingDown;
          return (
            <Card key={metric.title} className="relative overflow-hidden shadow-lg border-border/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 relative z-10">
                <CardTitle className="text-sm font-semibold text-muted-foreground">{metric.title}</CardTitle>
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-sm group-hover:shadow-md transition-shadow">
                  <Icon className={`h-5 w-5 ${metric.color}`} />
                </div>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="text-3xl font-bold text-foreground mb-2">{metric.value}</div>
                <div className={`text-sm flex items-center gap-1.5 font-medium ${
                  metric.trend === "up" ? "text-green-600" : "text-red-600"
                }`}>
                  <TrendIcon className="h-4 w-4" />
                  {metric.change} from last month
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Premium Compliance Trends */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-6">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl font-bold">Compliance Trends</CardTitle>
                  <CardDescription className="text-base mt-1">Monthly compliance performance overview</CardDescription>
                </div>
                <Badge className="bg-success/10 text-success border-success/30 shadow-sm">
                  ↑ Trending Up
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={complianceData}>
                  <defs>
                    <linearGradient id="complianceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    tickLine={false}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <YAxis 
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    tickLine={false}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="compliant" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    name="Compliant %"
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 5 }}
                    activeDot={{ r: 7, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Premium Department Performance */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-6">
              <CardTitle className="text-xl font-bold">Department Compliance</CardTitle>
              <CardDescription className="text-base mt-1">Compliance rates by department</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {departmentCompliance.map((dept) => (
                  <div key={dept.department} className="space-y-3 p-4 rounded-xl bg-gradient-to-r from-muted/30 to-transparent hover:from-muted/50 transition-all">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-foreground">{dept.department}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-muted-foreground">
                          ({dept.total} docs)
                        </span>
                        <Badge className={`${
                          dept.compliance >= 95 ? 'bg-success/10 text-success border-success/30' :
                          dept.compliance >= 90 ? 'bg-primary/10 text-primary border-primary/30' :
                          'bg-warning/10 text-warning border-warning/30'
                        } font-bold shadow-sm`}>
                          {dept.compliance}%
                        </Badge>
                      </div>
                    </div>
                    <Progress value={dept.compliance} className="h-3 shadow-inner" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Premium Recent Alerts */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-bold">Recent Alerts</CardTitle>
              <CardDescription className="text-sm mt-0.5">Latest compliance notifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                {recentAlerts.map((alert) => {
                  const AlertIcon = getAlertIcon(alert.type);
                  return (
                    <div key={alert.id} className={`flex items-start gap-3 p-3 rounded-lg border shadow-sm hover:shadow-md transition-all ${
                      alert.type === 'critical' ? 'border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-900/30' :
                      alert.type === 'warning' ? 'border-yellow-200 bg-yellow-50/50 dark:bg-yellow-950/20 dark:border-yellow-900/30' :
                      'border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-900/30'
                    }`}>
                      <div className={`p-1.5 rounded-md shadow-sm ${
                        alert.type === 'critical' ? 'bg-red-100 dark:bg-red-900/30' :
                        alert.type === 'warning' ? 'bg-yellow-100 dark:bg-yellow-900/30' :
                        'bg-blue-100 dark:bg-blue-900/30'
                      }`}>
                        <AlertIcon className={`h-4 w-4 ${getAlertColor(alert.type)}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm mb-0.5 line-clamp-1">{alert.message}</p>
                        <p className="text-xs text-muted-foreground mb-1.5">{alert.department}</p>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground font-medium">{alert.timestamp}</p>
                          <Badge variant="outline" className="shadow-sm text-xs h-5">{alert.action}</Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Premium Sidebar */}
        <div className="space-y-6">
          {/* Premium Calendar */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-primary" />
                Compliance Calendar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-lg border-0"
              />
            </CardContent>
          </Card>

          {/* Premium Risk Distribution */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all bg-gradient-to-br from-background to-muted/20">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Risk Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={riskDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    strokeWidth={3}
                    stroke="hsl(var(--background))"
                  >
                    {riskDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {riskDistribution.map((risk, index) => (
                  <div key={index} className="flex items-center justify-between p-2.5 rounded-lg bg-background/80 border border-border/50">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: risk.color }} />
                      <span className="text-sm font-medium">{risk.name}</span>
                    </div>
                    <Badge className="font-bold shadow-sm" style={{ backgroundColor: risk.color, color: 'white', borderColor: risk.color }}>
                      {risk.value}%
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Premium Quick Actions */}
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-bold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button variant="outline" className="w-full justify-start h-11 shadow-sm hover:shadow-md hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all">
                <FileText className="h-4 w-4 mr-3" />
                Generate Report
              </Button>
              <Button variant="outline" className="w-full justify-start h-11 shadow-sm hover:shadow-md hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all">
                <Shield className="h-4 w-4 mr-3" />
                Review Policies
              </Button>
              <Button variant="outline" className="w-full justify-start h-11 shadow-sm hover:shadow-md hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all">
                <CalendarIcon className="h-4 w-4 mr-3" />
                Schedule Audit
              </Button>
              <Button variant="outline" className="w-full justify-start h-11 shadow-sm hover:shadow-md hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all">
                <AlertTriangle className="h-4 w-4 mr-3" />
                View Violations
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ComplianceDashboardPage;
