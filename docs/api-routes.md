# DataTrack API Routes

## Document Management
POST /api/documents/upload
GET /api/documents/:id
GET /api/documents/search
DELETE /api/documents/:id

## AI Processing
POST /api/ai/classify
POST /api/ai/extract-entities
POST /api/ai/summarize
POST /api/ai/ocr

## User & Auth
POST /api/auth/login
POST /api/auth/register
GET /api/users/profile
PUT /api/users/preferences

## Analytics
GET /api/analytics/dashboard
GET /api/analytics/department/:dept
GET /api/analytics/compliance

## Notifications
GET /api/notifications
POST /api/notifications/mark-read