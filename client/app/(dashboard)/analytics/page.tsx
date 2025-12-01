"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from "recharts";
import { 
  Download, 
  Clock, 
  Target, 
  TrendingUp, 
  Users, 
  Calendar,
  AlertTriangle,
  CheckCircle,
  Activity
} from "lucide-react";
import { useState } from "react";

const kpiData = [
  {
    title: "Avg Processing Time",
    value: "38s",
    change: "-12%",
    icon: Clock,
    trend: "down"
  },
  {
    title: "Accuracy Rate",
    value: "96.5%",
    change: "+2.1%",
    icon: Target,
    trend: "up"
  },
  {
    title: "Cost Savings",
    value: "₹4.2L",
    change: "+18%",
    icon: TrendingUp,
    trend: "up"
  },
  {
    title: "Documents/Hour",
    value: "847",
    change: "+5.3%",
    icon: Activity,
    trend: "up"
  }
];

const documentData = [
  { month: "Jan", processed: 12400, accuracy: 94.2 },
  { month: "Feb", processed: 13890, accuracy: 95.1 },
  { month: "Mar", processed: 15200, accuracy: 96.8 },
  { month: "Apr", processed: 14100, accuracy: 95.9 },
  { month: "May", processed: 16800, accuracy: 96.5 },
  { month: "Jun", processed: 18200, accuracy: 97.2 }
];

const departmentData = [
  { name: "Operations", documents: 4500, accuracy: 97.2, efficiency: 89 },
  { name: "Finance", documents: 3200, accuracy: 96.8, efficiency: 92 },
  { name: "HR", documents: 2100, accuracy: 95.4, efficiency: 87 },
  { name: "Legal", documents: 1800, accuracy: 98.1, efficiency: 94 },
  { name: "Technical", documents: 2900, accuracy: 96.3, efficiency: 91 }
];

const categoryData = [
  { name: "Contracts", value: 35, color: "hsl(var(--primary))" },
  { name: "Invoices", value: 28, color: "hsl(var(--chart-2))" },
  { name: "Reports", value: 22, color: "hsl(var(--chart-3))" },
  { name: "Legal", value: 15, color: "hsl(var(--chart-4))" }
];

const heatmapData = [
  { hour: "00", Mon: 12, Tue: 8, Wed: 15, Thu: 10, Fri: 20, Sat: 5, Sun: 3 },
  { hour: "04", Mon: 5, Tue: 3, Wed: 8, Thu: 6, Fri: 12, Sat: 2, Sun: 1 },
  { hour: "08", Mon: 89, Tue: 92, Wed: 88, Thu: 94, Fri: 87, Sat: 15, Sun: 8 },
  { hour: "12", Mon: 156, Tue: 142, Wed: 159, Thu: 148, Fri: 145, Sat: 32, Sun: 18 },
  { hour: "16", Mon: 134, Tue: 128, Wed: 139, Thu: 131, Fri: 142, Sat: 28, Sun: 22 },
  { hour: "20", Mon: 45, Tue: 38, Wed: 42, Thu: 39, Fri: 48, Sat: 25, Sun: 15 }
];

const predictionData = [
  { month: "Jul", predicted: 19500, maintenance: "Low", confidence: 92 },
  { month: "Aug", predicted: 20800, maintenance: "Medium", confidence: 89 },
  { month: "Sep", predicted: 18900, maintenance: "Low", confidence: 94 },
  { month: "Oct", predicted: 22100, maintenance: "High", confidence: 87 },
  { month: "Nov", predicted: 21500, maintenance: "Medium", confidence: 91 },
  { month: "Dec", predicted: 23200, maintenance: "Low", confidence: 93 }
];

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState("30-days");

  const exportData = (format: string) => {
    // Export functionality would be implemented here
    console.log(`Exporting data in ${format} format`);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Premium Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Analytics Dashboard
          </h1>
          <p className="text-muted-foreground text-lg">Comprehensive insights into document processing performance</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-44 h-11 shadow-sm hover:shadow-md transition-shadow">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7-days">Last 7 days</SelectItem>
              <SelectItem value="30-days">Last 30 days</SelectItem>
              <SelectItem value="3-months">Last 3 months</SelectItem>
              <SelectItem value="1-year">Last 1 year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="lg" onClick={() => exportData("pdf")} className="shadow-sm hover:shadow-md transition-shadow">
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
          <Button variant="outline" size="lg" onClick={() => exportData("excel")} className="shadow-sm hover:shadow-md transition-shadow">
            <Download className="h-4 w-4 mr-2" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Premium KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiData.map((kpi, index) => (
          <Card key={index} className="relative overflow-hidden shadow-lg border-border/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 relative z-10">
              <CardTitle className="text-sm font-semibold text-muted-foreground">
                {kpi.title}
              </CardTitle>
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-sm group-hover:shadow-md transition-shadow">
                <kpi.icon className="h-5 w-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-foreground mb-2">{kpi.value}</div>
              <div className={`text-sm flex items-center gap-1.5 font-medium ${
                kpi.trend === "up" ? "text-green-600" : "text-red-600"
              }`}>
                <TrendingUp className={`h-4 w-4 ${kpi.trend === "down" ? "rotate-180" : ""}`} />
                {kpi.change} from last period
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Premium Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 h-12 p-1 bg-muted/30 shadow-sm">
          <TabsTrigger value="overview" className="data-[state=active]:shadow-md">Overview</TabsTrigger>
          <TabsTrigger value="performance" className="data-[state=active]:shadow-md">Performance</TabsTrigger>
          <TabsTrigger value="departments" className="data-[state=active]:shadow-md">Departments</TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:shadow-md">Users</TabsTrigger>
          <TabsTrigger value="predictions" className="data-[state=active]:shadow-md">Predictions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Premium Document Processing Trend */}
            <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold">Document Processing Trend</CardTitle>
                    <CardDescription className="text-base mt-1">Monthly document processing volume</CardDescription>
                  </div>
                  <Badge className="bg-primary/10 text-primary border-primary/30 shadow-sm">
                    +18% Growth
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={documentData}>
                    <defs>
                      <linearGradient id="processedGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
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
                    <Area 
                      type="monotone" 
                      dataKey="processed" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      fill="url(#processedGradient)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Premium Document Categories */}
            <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <CardTitle className="text-xl font-bold">Document Categories</CardTitle>
                <CardDescription className="text-base mt-1">Distribution by document type</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={320}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={120}
                      paddingAngle={4}
                      dataKey="value"
                      strokeWidth={3}
                      stroke="hsl(var(--background))"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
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
                    <Legend 
                      wrapperStyle={{
                        paddingTop: '20px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6 mt-8">
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-6">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl font-bold">Processing Accuracy Over Time</CardTitle>
                  <CardDescription className="text-base mt-1">Monthly accuracy rate trends</CardDescription>
                </div>
                <Badge className="bg-success/10 text-success border-success/30 shadow-sm">
                  96.5% Avg
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={documentData}>
                  <defs>
                    <linearGradient id="accuracyGradient" x1="0" y1="0" x2="0" y2="1">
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
                    domain={[90, 100]} 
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
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="accuracy" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 6 }}
                    activeDot={{ r: 8, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="departments" className="space-y-6 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Premium Department Performance Chart */}
            <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <CardTitle className="text-xl font-bold">Department Performance</CardTitle>
                <CardDescription className="text-base mt-1">Processing volume by department</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={departmentData}>
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                    <XAxis 
                      dataKey="name" 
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
                    <Bar 
                      dataKey="documents" 
                      fill="url(#barGradient)" 
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Premium Department Details Table */}
            <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <CardTitle className="text-xl font-bold">Department Details</CardTitle>
                <CardDescription className="text-base mt-1">Detailed performance metrics</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="rounded-lg border border-border/50 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/50">
                        <TableHead className="font-bold">Department</TableHead>
                        <TableHead className="font-bold">Accuracy</TableHead>
                        <TableHead className="font-bold">Efficiency</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {departmentData.map((dept) => (
                        <TableRow key={dept.name} className="hover:bg-muted/20 transition-colors">
                          <TableCell className="font-semibold">{dept.name}</TableCell>
                          <TableCell>
                            <Badge 
                              variant={dept.accuracy > 96 ? "default" : "secondary"}
                              className="shadow-sm font-bold"
                            >
                              {dept.accuracy}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={dept.efficiency > 90 ? "default" : "secondary"}
                              className="shadow-sm font-bold"
                            >
                              {dept.efficiency}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-6 mt-8">
          <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
            <CardHeader className="pb-6">
              <CardTitle className="text-xl font-bold">User Activity Heatmap</CardTitle>
              <CardDescription className="text-base mt-1">Peak processing hours throughout the week</CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="space-y-4">
                {heatmapData.map((row) => (
                  <div key={row.hour} className="flex items-center gap-3">
                    <span className="w-12 text-sm font-semibold text-muted-foreground">{row.hour}:00</span>
                    <div className="flex gap-2 flex-1">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                        const value = row[day as keyof typeof row] as number;
                        const intensity = Math.min(value / 100, 1);
                        return (
                          <div
                            key={day}
                            className="flex-1 h-10 rounded-lg text-xs font-bold flex items-center justify-center text-white shadow-sm hover:shadow-md transition-all cursor-pointer"
                            style={{
                              backgroundColor: `hsl(var(--primary) / ${intensity * 0.8 + 0.2})`
                            }}
                            title={`${day}: ${value} documents`}
                          >
                            {value > 50 ? value : ''}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground mt-6 p-4 rounded-lg bg-muted/20">
                  <span className="font-medium">Low Activity</span>
                  <div className="flex gap-1.5">
                    {[0.2, 0.4, 0.6, 0.8, 1.0].map((opacity) => (
                      <div
                        key={opacity}
                        className="w-6 h-6 rounded-md shadow-sm"
                        style={{ backgroundColor: `hsl(var(--primary) / ${opacity})` }}
                      />
                    ))}
                  </div>
                  <span className="font-medium">High Activity</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="predictions" className="space-y-6 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Premium Prediction Chart */}
            <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <CardTitle className="text-xl font-bold">Volume Predictions</CardTitle>
                <CardDescription className="text-base mt-1">Forecasted document processing volume</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={predictionData}>
                    <defs>
                      <linearGradient id="predictionGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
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
                    <Area 
                      type="monotone" 
                      dataKey="predicted" 
                      stroke="hsl(var(--chart-2))" 
                      strokeWidth={3}
                      fill="url(#predictionGradient)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Premium Maintenance Forecast */}
            <Card className="shadow-lg border-border/50 hover:shadow-xl transition-all">
              <CardHeader className="pb-6">
                <CardTitle className="text-xl font-bold">Maintenance Forecast</CardTitle>
                <CardDescription className="text-base mt-1">Predicted system maintenance needs</CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="space-y-3">
                  {predictionData.map((prediction) => (
                    <div key={prediction.month} className="flex items-center justify-between p-4 border-2 rounded-xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="p-2.5 rounded-lg bg-primary/10 shadow-sm">
                          <Calendar className="h-5 w-5 text-primary" />
                        </div>
                        <span className="font-bold text-base">{prediction.month}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge 
                          variant={
                            prediction.maintenance === "Low" ? "default" :
                            prediction.maintenance === "Medium" ? "secondary" : "destructive"
                          }
                          className="shadow-sm font-bold px-3 py-1"
                        >
                          {prediction.maintenance} Risk
                        </Badge>
                        <div className="text-right">
                          <div className="text-xs text-muted-foreground font-medium">Confidence</div>
                          <div className="text-sm font-bold text-foreground">
                            {prediction.confidence}%
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
