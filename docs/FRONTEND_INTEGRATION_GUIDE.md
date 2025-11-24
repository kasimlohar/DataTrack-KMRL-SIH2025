# Frontend Integration Guide - Analytics API

## Quick Start

### 1. Install Dependencies
```bash
cd client
npm install @tanstack/react-query axios
```

### 2. Create API Client

**`lib/api/analytics.ts`**
```typescript
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token interceptor
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Analytics API methods
export const analyticsAPI = {
  async getExecutiveDashboard(params?: {
    timeRange?: '7-days' | '30-days' | '3-months' | '1-year';
    department?: string;
  }) {
    const { data } = await apiClient.get('/analytics/dashboard', { params });
    return data;
  },

  async getPerformanceAnalytics(params?: {
    timeRange?: '7-days' | '30-days' | '3-months' | '1-year';
    department?: string;
    category?: string;
  }) {
    const { data } = await apiClient.get('/analytics/performance', { params });
    return data;
  },

  async getComplianceAnalytics(params?: {
    timeRange?: '7-days' | '30-days' | '3-months' | '1-year';
    department?: string;
  }) {
    const { data } = await apiClient.get('/analytics/compliance', { params });
    return data;
  },

  async getDepartmentAnalytics(params?: {
    timeRange?: '7-days' | '30-days' | '3-months' | '1-year';
    department?: string;
  }) {
    const { data } = await apiClient.get('/analytics/departments', { params });
    return data;
  },

  async getQuickSummary() {
    const { data } = await apiClient.get('/analytics/summary');
    return data;
  },
};

export default apiClient;
```

### 3. Set Up React Query

**`app/providers.tsx`**
```typescript
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000, // 5 minutes
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

**`app/layout.tsx`**
```typescript
import { Providers } from './providers';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

---

## Dashboard Implementations

### Executive Dashboard

**`app/(dashboard)/dashboard/page.tsx`**
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '@/lib/api/analytics';
import { useState } from 'react';

export default function ExecutiveDashboard() {
  const [timeRange, setTimeRange] = useState<'7-days' | '30-days' | '3-months' | '1-year'>('30-days');

  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics', 'dashboard', timeRange],
    queryFn: () => analyticsAPI.getExecutiveDashboard({ timeRange }),
  });

  if (isLoading) return <DashboardSkeleton />;
  if (error) return <ErrorState error={error} />;

  const { metrics, uploadTrends, complianceStatus, recentActivity } = data.data;

  return (
    <div className="space-y-8">
      {/* Time Range Selector */}
      <Select value={timeRange} onValueChange={setTimeRange}>
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="7-days">Last 7 days</SelectItem>
          <SelectItem value="30-days">Last 30 days</SelectItem>
          <SelectItem value="3-months">Last 3 months</SelectItem>
          <SelectItem value="1-year">Last 1 year</SelectItem>
        </SelectContent>
      </Select>

      {/* KPI Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Documents"
          value={metrics.totalDocuments.count.toLocaleString()}
          change={metrics.totalDocuments.growth}
          icon={FileText}
        />
        <KPICard
          title="Processing Queue"
          value={metrics.processingQueue.count.toLocaleString()}
          status={metrics.processingQueue.status}
          icon={Clock}
        />
        {/* ... other KPI cards */}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Document Upload Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={uploadTrends}>
                <Area dataKey="value" stroke="hsl(var(--primary))" fill="url(#gradient)" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <ComplianceStatusChart data={complianceStatus} />
      </div>

      {/* Recent Activity */}
      <ActivityFeed activities={recentActivity} />
    </div>
  );
}
```

### Analytics Dashboard

**`app/(dashboard)/analytics/page.tsx`**
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '@/lib/api/analytics';
import { useState } from 'react';

export default function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('30-days');

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'performance', timeRange],
    queryFn: () => analyticsAPI.getPerformanceAnalytics({ timeRange }),
  });

  if (isLoading) return <AnalyticsSkeleton />;

  const { performance, processingTrends, categoryDistribution, departmentPerformance } = data.data;

  return (
    <div className="space-y-6">
      {/* Performance KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <PerformanceCard
          title="Avg Processing Time"
          value={`${performance.avgProcessingTime.value}${performance.avgProcessingTime.unit}`}
          change={performance.avgProcessingTime.change}
          trend={performance.avgProcessingTime.trend}
        />
        <PerformanceCard
          title="Accuracy Rate"
          value={`${performance.accuracyRate.percentage}%`}
          change={performance.accuracyRate.change}
          trend={performance.accuracyRate.trend}
        />
        {/* ... other KPIs */}
      </div>

      {/* Charts */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProcessingTrendChart data={processingTrends} />
            <CategoryDistributionChart data={categoryDistribution} />
          </div>
        </TabsContent>

        <TabsContent value="departments">
          <DepartmentPerformanceTable data={departmentPerformance} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

### Compliance Dashboard

**`app/(dashboard)/compliance/page.tsx`**
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '@/lib/api/analytics';

export default function ComplianceDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'compliance'],
    queryFn: () => analyticsAPI.getComplianceAnalytics({ timeRange: '30-days' }),
  });

  if (isLoading) return <ComplianceSkeleton />;

  const { metrics, trends, departmentCompliance, riskDistribution, recentAlerts } = data.data;

  return (
    <div className="space-y-6">
      {/* Compliance Metrics */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <ComplianceCard
          title="Overall Compliance"
          value={`${metrics.overallCompliance.percentage}%`}
          status={metrics.overallCompliance.status}
        />
        {/* ... other metrics */}
      </div>

      {/* Charts and Tables */}
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <ComplianceTrendsChart data={trends} />
          <DepartmentComplianceTable data={departmentCompliance} />
        </div>

        <div className="space-y-6">
          <RiskDistributionChart data={riskDistribution} />
          <RecentAlertsPanel alerts={recentAlerts} />
        </div>
      </div>
    </div>
  );
}
```

---

## Reusable Components

### KPI Card Component

**`components/analytics/kpi-card.tsx`**
```typescript
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowUpRight, ArrowDownRight, LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  trend?: 'up' | 'down';
  icon?: LucideIcon;
  status?: string;
}

export function KPICard({ title, value, change, trend, icon: Icon, status }: KPICardProps) {
  const isPositive = trend === 'up';
  const TrendIcon = isPositive ? ArrowUpRight : ArrowDownRight;

  return (
    <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-all">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-sm font-semibold text-muted-foreground">
          {title}
        </CardTitle>
        {Icon && (
          <div className="p-2.5 rounded-xl bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
        {change !== undefined && (
          <div className={`flex items-center gap-1.5 text-sm font-medium mt-2 ${
            isPositive ? 'text-green-600' : 'text-red-600'
          }`}>
            <TrendIcon className="h-4 w-4" />
            {Math.abs(change)}% from last period
          </div>
        )}
        {status && (
          <Badge className="mt-2" variant="secondary">
            {status}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}
```

### Loading Skeleton

**`components/analytics/dashboard-skeleton.tsx`**
```typescript
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      {/* KPI Cards Skeleton */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-4 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-24 mb-2" />
              <Skeleton className="h-4 w-40" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-80 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-80 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

### Error State

**`components/analytics/error-state.tsx`**
```typescript
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <Card className="border-destructive">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h3 className="text-lg font-semibold mb-2">Failed to Load Analytics</h3>
        <p className="text-muted-foreground text-center mb-4">
          {error.message || 'An error occurred while fetching analytics data'}
        </p>
        {onRetry && (
          <Button onClick={onRetry} variant="outline">
            Try Again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
```

---

## Environment Configuration

**`.env.local`**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

**`.env.production`**
```env
NEXT_PUBLIC_API_URL=https://api.datatrack.kmrl.in/api
```

---

## Data Refresh Strategies

### Auto-refresh with React Query
```typescript
const { data } = useQuery({
  queryKey: ['analytics', 'dashboard'],
  queryFn: () => analyticsAPI.getExecutiveDashboard(),
  refetchInterval: 60 * 1000, // Refresh every minute
  staleTime: 30 * 1000, // Consider stale after 30 seconds
});
```

### Manual Refresh Button
```typescript
const { refetch, isRefetching } = useQuery({
  queryKey: ['analytics', 'dashboard'],
  queryFn: () => analyticsAPI.getExecutiveDashboard(),
});

<Button onClick={() => refetch()} disabled={isRefetching}>
  {isRefetching ? <Loader2 className="animate-spin" /> : <RefreshCw />}
  Refresh
</Button>
```

---

## Export Functionality

**`components/analytics/export-button.tsx`**
```typescript
'use client';

import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import axios from 'axios';

export function ExportButton({ type, timeRange }: { type: string; timeRange: string }) {
  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await axios.get(
        `/api/analytics/export?type=${type}&format=${format}&timeRange=${timeRange}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: format === 'csv' ? 'blob' : 'json',
        }
      );

      if (format === 'csv') {
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `analytics-${type}-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const dataStr = JSON.stringify(response.data, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        const link = document.createElement('a');
        link.href = dataUri;
        link.download = `analytics-${type}-${Date.now()}.json`;
        link.click();
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={() => handleExport('csv')}>
        <Download className="h-4 w-4 mr-2" />
        Export CSV
      </Button>
      <Button variant="outline" onClick={() => handleExport('json')}>
        <Download className="h-4 w-4 mr-2" />
        Export JSON
      </Button>
    </div>
  );
}
```

---

## Testing

**`__tests__/analytics-api.test.ts`**
```typescript
import { analyticsAPI } from '@/lib/api/analytics';
import { rest } from 'msw';
import { setupServer } from 'msw/node';

const server = setupServer(
  rest.get('/api/analytics/dashboard', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          metrics: {
            totalDocuments: { count: 2847, growth: 12.5, monthlyChange: 358 },
            // ... mock data
          },
        },
      })
    );
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

test('fetches executive dashboard data', async () => {
  const data = await analyticsAPI.getExecutiveDashboard();
  expect(data.success).toBe(true);
  expect(data.data.metrics.totalDocuments.count).toBe(2847);
});
```

---

## Troubleshooting

### Common Issues

**1. CORS Errors**
```typescript
// server/src/app.ts
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));
```

**2. 401 Unauthorized**
- Check if token is being sent in headers
- Verify token hasn't expired
- Ensure JWT_SECRET matches between frontend and backend

**3. Slow Load Times**
- Check if Redis is running
- Verify database indexes are created
- Monitor network tab for large payloads

**4. TypeScript Errors**
- Copy types from `server/src/types/analytics.types.ts` to frontend
- Or generate shared types package

---

## Performance Tips

1. **Use React Query's caching** - Set appropriate staleTime
2. **Lazy load chart libraries** - Use dynamic imports
3. **Virtualize long lists** - Use react-window for activity feeds
4. **Debounce filter changes** - Avoid excessive API calls
5. **Show skeleton loaders** - Better UX than spinners

---

That's it! You now have everything needed to integrate the analytics API with your frontend dashboards. 🚀
