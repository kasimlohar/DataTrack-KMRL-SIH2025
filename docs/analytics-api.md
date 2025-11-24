# Analytics API Endpoints Documentation

## Overview
The Analytics API provides comprehensive metrics and insights for the DataTrack dashboard screens. All endpoints require authentication via Bearer token.

**Base URL:** `/api/analytics`

**Authentication:** All endpoints require `Authorization: Bearer <token>` header

---

## Endpoints

### 1. Executive Dashboard
**GET** `/api/analytics/dashboard`

Returns metrics for the Executive Dashboard including total documents, processing queue, active users, compliance rate, upload trends, and recent activity.

#### Query Parameters
| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `timeRange` | string | No | Time period: `7-days`, `30-days`, `3-months`, `1-year` | `30-days` |
| `startDate` | string | No | ISO 8601 date string (overrides timeRange) | - |
| `endDate` | string | No | ISO 8601 date string | Current date |
| `department` | string | No | Filter by department | All |

#### Response
```typescript
{
  "success": true,
  "data": {
    "metrics": {
      "totalDocuments": {
        "count": 2847,
        "growth": 12.5,           // Percentage
        "monthlyChange": 358      // Absolute number
      },
      "processingQueue": {
        "count": 23,
        "status": "active"        // "active" | "idle"
      },
      "activeUsers": {
        "count": 156,
        "online": 42              // Currently online
      },
      "complianceRate": {
        "percentage": 94.2,
        "status": "excellent"     // "excellent" | "good" | "warning" | "critical"
      }
    },
    "uploadTrends": [
      { "month": "Jan", "value": 120, "year": 2025 },
      { "month": "Feb", "value": 150, "year": 2025 }
      // ... last 6 months
    ],
    "complianceStatus": {
      "compliant": 75,            // Percentage
      "pending": 20,
      "overdue": 5
    },
    "recentActivity": [
      {
        "id": "uuid",
        "userId": "uuid",
        "userName": "John Doe",
        "action": "uploaded",     // "uploaded" | "reviewed" | "approved" | "shared" | "deleted"
        "documentId": "uuid",
        "documentTitle": "Project Proposal V2.pdf",
        "timestamp": "2025-11-24T10:30:00Z"
      }
      // ... last 10 activities
    ],
    "upcomingDeadlines": [
      {
        "id": "uuid",
        "title": "Safety Protocol Review",
        "dueDate": "2025-11-26T00:00:00Z",
        "daysRemaining": 2,
        "status": "warning",      // "warning" | "success"
        "priority": "high",       // "high" | "medium" | "low"
        "department": "Operations"
      }
      // ... next 5 deadlines
    ],
    "recentAlerts": [
      {
        "id": "uuid",
        "type": "warning",        // "warning" | "success" | "info" | "error"
        "message": "3 documents require immediate review",
        "timestamp": "2025-11-24T10:25:00Z",
        "relativeTime": "5 minutes ago"
      }
      // ... last 5 alerts
    ]
  },
  "metadata": {
    "timestamp": "2025-11-24T10:30:00Z",
    "timeRange": "30-days"
  }
}
```

---

### 2. Performance Analytics
**GET** `/api/analytics/performance`

Returns performance metrics, processing trends, category distribution, department performance, user activity heatmap, and volume predictions.

#### Query Parameters
| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `timeRange` | string | No | `7-days`, `30-days`, `3-months`, `1-year` | `30-days` |
| `startDate` | string | No | ISO 8601 date string | - |
| `endDate` | string | No | ISO 8601 date string | Current date |
| `department` | string | No | Filter by department | All |
| `category` | string | No | Filter by category | All |

#### Response
```typescript
{
  "success": true,
  "data": {
    "performance": {
      "avgProcessingTime": {
        "value": 38,
        "unit": "s",              // "s" | "ms" | "min"
        "change": -12,            // Percentage
        "trend": "down"           // "up" | "down"
      },
      "accuracyRate": {
        "percentage": 96.5,
        "change": 2.1,
        "trend": "up"
      },
      "costSavings": {
        "amount": 420000,
        "currency": "₹",
        "change": 18,
        "trend": "up"
      },
      "documentsPerHour": {
        "count": 847,
        "change": 5.3,
        "trend": "up"
      }
    },
    "processingTrends": [
      {
        "month": "Jan",
        "processed": 12400,
        "accuracy": 94.2,
        "year": 2025
      }
      // ... last 6 months
    ],
    "categoryDistribution": [
      {
        "name": "Contracts",
        "value": 1200,            // Document count
        "percentage": 35
      },
      {
        "name": "Invoices",
        "value": 960,
        "percentage": 28
      }
      // ... all categories
    ],
    "departmentPerformance": [
      {
        "name": "Operations",
        "documents": 4500,
        "accuracy": 97.2,
        "efficiency": 89,         // Percentage
        "avgProcessingTime": 42   // Seconds
      }
      // ... all departments
    ],
    "userActivityHeatmap": [
      {
        "hour": "00",
        "Mon": 12, "Tue": 8, "Wed": 15, "Thu": 10,
        "Fri": 20, "Sat": 5, "Sun": 3
      },
      { "hour": "04", "Mon": 5, /* ... */ },
      { "hour": "08", "Mon": 89, /* ... */ }
      // ... every 4 hours
    ],
    "predictions": [
      {
        "month": "Jul",
        "predicted": 19500,
        "confidence": 92,         // Percentage
        "maintenance": "Low",     // "Low" | "Medium" | "High"
        "year": 2025
      }
      // ... next 6 months
    ]
  },
  "metadata": {
    "timestamp": "2025-11-24T10:30:00Z",
    "timeRange": "30-days"
  }
}
```

---

### 3. Compliance Analytics
**GET** `/api/analytics/compliance`

Returns compliance dashboard metrics including overall compliance, reviewed documents, pending reviews, critical issues, compliance trends, department compliance, risk distribution, and recent alerts.

#### Query Parameters
| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `timeRange` | string | No | `7-days`, `30-days`, `3-months`, `1-year` | `30-days` |
| `startDate` | string | No | ISO 8601 date string | - |
| `endDate` | string | No | ISO 8601 date string | Current date |
| `department` | string | No | Filter by department | All |

#### Response
```typescript
{
  "success": true,
  "data": {
    "metrics": {
      "overallCompliance": {
        "percentage": 94.2,
        "change": 2.1,
        "trend": "up",
        "status": "excellent"   // "excellent" | "good" | "warning" | "critical"
      },
      "documentsReviewed": {
        "count": 847,
        "change": 12,
        "trend": "up"
      },
      "pendingReviews": {
        "count": 23,
        "change": -5,
        "trend": "down"
      },
      "criticalIssues": {
        "count": 3,
        "change": -2,
        "trend": "down"
      }
    },
    "trends": [
      {
        "month": "Jan",
        "compliant": 89,        // Percentage
        "nonCompliant": 11,
        "year": 2025
      }
      // ... last 6 months
    ],
    "departmentCompliance": [
      {
        "department": "Operations",
        "compliance": 96,       // Percentage
        "total": 156,
        "compliant": 150,
        "nonCompliant": 6
      }
      // ... all departments
    ],
    "riskDistribution": [
      {
        "name": "Low Risk",
        "value": 65,            // Percentage
        "color": "#22c55e",
        "count": 550            // Absolute count
      },
      {
        "name": "Medium Risk",
        "value": 28,
        "color": "#f59e0b",
        "count": 237
      },
      {
        "name": "High Risk",
        "value": 7,
        "color": "#ef4444",
        "count": 59
      }
    ],
    "recentAlerts": [
      {
        "id": "uuid",
        "type": "critical",     // "critical" | "warning" | "info"
        "message": "Safety compliance document overdue",
        "department": "Operations",
        "timestamp": "2025-11-24T08:30:00Z",
        "relativeTime": "2 hours ago",
        "action": "Review Required",
        "documentId": "uuid"
      }
      // ... last 10 alerts
    ]
  },
  "metadata": {
    "timestamp": "2025-11-24T10:30:00Z",
    "timeRange": "30-days"
  }
}
```

---

### 4. Department Breakdown
**GET** `/api/analytics/departments`

Returns detailed department metrics and performance breakdown.

#### Query Parameters
| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `timeRange` | string | No | `7-days`, `30-days`, `3-months`, `1-year` | `30-days` |
| `startDate` | string | No | ISO 8601 date string | - |
| `endDate` | string | No | ISO 8601 date string | Current date |
| `department` | string | No | Filter specific department | All |

#### Response
```typescript
{
  "success": true,
  "data": {
    "departments": [
      {
        "department": "Operations",
        "totalDocuments": 4500,
        "processingSpeed": 94.2,      // Documents per hour
        "accuracy": 97.2,             // Percentage
        "efficiency": 89,             // Percentage
        "compliance": 96,             // Percentage
        "activeUsers": 45,
        "avgDocumentSize": 2.4,       // MB
        "storageUsed": 10.8           // GB
      }
      // ... all departments
    ],
    "trends": [],                     // Department trends over time (optional)
    "topPerformers": {
      "byVolume": [
        // Top 5 departments by document count
      ],
      "byAccuracy": [
        // Top 5 departments by accuracy
      ],
      "byCompliance": [
        // Top 5 departments by compliance rate
      ]
    }
  },
  "metadata": {
    "timestamp": "2025-11-24T10:30:00Z",
    "timeRange": "30-days"
  }
}
```

---

### 5. Quick Summary
**GET** `/api/analytics/summary`

Returns a lightweight summary of key metrics across all dashboards (optimized for quick overview).

#### Query Parameters
None (always returns last 30 days)

#### Response
```typescript
{
  "success": true,
  "data": {
    "executive": {
      "totalDocuments": 2847,
      "processingQueue": 23,
      "complianceRate": 94.2
    },
    "performance": {
      "avgProcessingTime": 38,
      "accuracyRate": 96.5,
      "documentsPerHour": 847
    },
    "compliance": {
      "overallCompliance": 94.2,
      "criticalIssues": 3,
      "pendingReviews": 23
    }
  },
  "metadata": {
    "timestamp": "2025-11-24T10:30:00Z",
    "timeRange": "30-days"
  }
}
```

---

### 6. Export Analytics
**GET** `/api/analytics/export`

Export analytics data in JSON or CSV format.

#### Query Parameters
| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `type` | string | **Yes** | `executive`, `performance`, `compliance`, `departments` | - |
| `format` | string | No | `json`, `csv` | `json` |
| `timeRange` | string | No | `7-days`, `30-days`, `3-months`, `1-year` | `30-days` |
| `startDate` | string | No | ISO 8601 date string | - |
| `endDate` | string | No | ISO 8601 date string | Current date |

#### Response
Returns file download with appropriate `Content-Type` and `Content-Disposition` headers.

---

### 7. Clear Cache (Admin Only)
**DELETE** `/api/analytics/cache`

Clear Redis cache for analytics data.

#### Query Parameters
| Parameter | Type | Required | Description | Default |
|-----------|------|----------|-------------|---------|
| `pattern` | string | No | Redis key pattern | `analytics:*` |

#### Response
```typescript
{
  "success": true,
  "message": "Cleared 12 cache entries",
  "data": {
    "clearedKeys": 12,
    "pattern": "analytics:*"
  }
}
```

---

## Error Responses

All endpoints return consistent error responses:

```typescript
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": { /* Additional error context (dev only) */ }
  }
}
```

### Common Error Codes
| Code | Status | Description |
|------|--------|-------------|
| `AUTH_REQUIRED` | 401 | Missing or invalid authentication token |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `VALIDATION_ERROR` | 400 | Invalid query parameters |
| `ANALYTICS_ERROR` | 500 | Internal analytics processing error |
| `CACHE_ERROR` | 500 | Redis cache error |
| `EXPORT_ERROR` | 500 | Data export failed |

---

## Performance Optimizations

1. **Redis Caching**
   - Executive dashboard: 5 minutes TTL
   - Performance analytics: 10 minutes TTL
   - Compliance analytics: 5 minutes TTL
   - Department breakdown: 15 minutes TTL

2. **Database Indexes**
   - All date range queries use indexed columns
   - Composite indexes for department + date queries
   - Materialized view for daily statistics (refreshed nightly)

3. **Pagination**
   - Activity feeds limited to last 10 items
   - Trends limited to last 6 months
   - Use specific date ranges for historical data

---

## Frontend Integration Examples

### React/Next.js Example
```typescript
// lib/api/analytics.ts
export async function getExecutiveDashboard(params: {
  timeRange?: '7-days' | '30-days' | '3-months' | '1-year';
  department?: string;
}) {
  const queryParams = new URLSearchParams(params as any);
  const response = await fetch(`/api/analytics/dashboard?${queryParams}`, {
    headers: {
      'Authorization': `Bearer ${getAuthToken()}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch dashboard data');
  }

  return response.json();
}

// Usage in component
const { data, isLoading } = useQuery({
  queryKey: ['analytics', 'dashboard', timeRange],
  queryFn: () => getExecutiveDashboard({ timeRange }),
  staleTime: 5 * 60 * 1000, // 5 minutes
});
```

### Axios Example
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Authorization': `Bearer ${token}`,
  },
});

const dashboardData = await api.get('/analytics/dashboard', {
  params: { timeRange: '30-days' }
});
```

---

## Rate Limiting

- **Limit**: 100 requests per minute per user
- **Headers**:
  - `X-RateLimit-Limit`: Maximum requests
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset timestamp

---

## Testing

### Example cURL Commands

```bash
# Executive Dashboard
curl -X GET "http://localhost:3001/api/analytics/dashboard?timeRange=30-days" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Performance Analytics
curl -X GET "http://localhost:3001/api/analytics/performance?department=Operations" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Export Data
curl -X GET "http://localhost:3001/api/analytics/export?type=executive&format=csv" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o analytics-export.csv
```

---

## Changelog

### v1.0.0 (2025-11-24)
- Initial release with 7 endpoints
- Support for executive, performance, and compliance dashboards
- Redis caching implementation
- Database performance indexes
- Export functionality (JSON/CSV)
