# Real-Time Notification System - Implementation Complete

## 🎉 Overview

A complete real-time notification system for DataTrack with multi-channel delivery (WebSocket, Database, Email) has been successfully implemented.

## ✅ Implementation Summary

### 1. **Database Schema** ✓
- Created `notification` table with comprehensive fields
- Added `notification_preference` table for user settings
- Implemented indexes for performance optimization
- Added triggers for automatic timestamp updates
- Migration file: `db/migrations/008_create_notifications.sql`

### 2. **WebSocket Server** ✓
- Implemented Socket.io integration with Express
- JWT authentication for WebSocket connections
- User rooms (user-specific, role-based, department-based)
- Real-time event handling (connect, disconnect, typing indicators)
- Connection tracking and online status
- File: `src/services/websocketService.ts`

### 3. **Email Service** ✓
- Nodemailer integration with SMTP support
- Beautiful HTML email templates
- Priority-based email delivery
- Support for various notification types
- File: `src/services/emailService.ts`

### 4. **Notification Service** ✓
- Multi-channel delivery logic (WebSocket + DB + Email)
- User preference checking
- Quiet hours support
- Priority-based routing
- Category filtering
- Helper methods for common notification types
- File: `src/services/notificationService.ts`

### 5. **API Endpoints** ✓
- GET `/api/notifications` - List notifications with pagination
- GET `/api/notifications/unread-count` - Get unread count
- POST `/api/notifications/:id/read` - Mark as read
- POST `/api/notifications/mark-all-read` - Mark all as read
- DELETE `/api/notifications/:id` - Delete notification
- POST `/api/notifications/test` - Send test notification (dev only)
- File: `src/controllers/notificationController.ts`
- Routes: `src/routes/notifications.ts`

### 6. **Server Integration** ✓
- Updated main server to use HTTP server with Socket.io
- Added notification routes to Express app
- WebSocket initialization on server start
- Files: `src/index.ts`, `src/types/auth.ts`, `src/services/authService.ts`

### 7. **Integration Examples** ✓
- Document upload notifications
- Processing complete notifications
- High priority alerts
- Compliance deadline reminders
- Error notifications
- Batch processing progress
- System-wide alerts
- File: `src/services/notificationIntegration.ts`

---

## 📦 Dependencies Installed

```json
{
  "socket.io": "^4.x",
  "nodemailer": "^6.x",
  "@types/nodemailer": "^6.x"
}
```

---

## 🔧 Configuration Required

### Environment Variables

Add to `.env`:

```bash
# WebSocket Configuration
CLIENT_URL=http://localhost:3000

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=DataTrack KMRL <noreply@datatrack.kmrl.com>

# JWT Configuration (already exists)
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
```

### Gmail SMTP Setup (for testing)
1. Enable 2-factor authentication on Google account
2. Generate app password: https://myaccount.google.com/apppasswords
3. Use app password in `SMTP_PASS`

---

## 🚀 Usage

### Running the Server

```bash
cd server
npm install
npm run dev
```

The server will now include:
- 🔌 WebSocket endpoint: `ws://localhost:8000/socket.io`
- 📬 Notification API: `http://localhost:8000/api/notifications`

### Database Migration

Run the notification tables migration:

```bash
# Using Supabase CLI
supabase db push

# Or execute SQL directly
psql -U postgres -d datatrack < db/migrations/008_create_notifications.sql
```

---

## 🧪 Testing

### 1. Test WebSocket Connection

Create a test HTML file:

```html
<!DOCTYPE html>
<html>
<head>
  <title>WebSocket Test</title>
  <script src="https://cdn.socket.io/4.5.4/socket.io.min.js"></script>
</head>
<body>
  <h1>WebSocket Test</h1>
  <div id="status">Disconnected</div>
  <div id="messages"></div>

  <script>
    const socket = io('http://localhost:8000', {
      auth: {
        token: 'YOUR_JWT_TOKEN_HERE'
      }
    });

    socket.on('connect', () => {
      document.getElementById('status').textContent = 'Connected!';
      console.log('Connected to WebSocket');
    });

    socket.on('notification:new', (data) => {
      const div = document.createElement('div');
      div.textContent = `${data.title}: ${data.message}`;
      document.getElementById('messages').appendChild(div);
    });

    socket.on('disconnect', () => {
      document.getElementById('status').textContent = 'Disconnected';
    });
  </script>
</body>
</html>
```

### 2. Test API Endpoints

```bash
# Get JWT token first (from login endpoint)
export TOKEN="your-jwt-token"

# Get notifications
curl http://localhost:8000/api/notifications \
  -H "Authorization: Bearer $TOKEN"

# Get unread count
curl http://localhost:8000/api/notifications/unread-count \
  -H "Authorization: Bearer $TOKEN"

# Send test notification
curl -X POST http://localhost:8000/api/notifications/test \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Alert",
    "message": "This is a test notification",
    "priority": "high"
  }'

# Mark notification as read
curl -X POST http://localhost:8000/api/notifications/{id}/read \
  -H "Authorization: Bearer $TOKEN"

# Mark all as read
curl -X POST http://localhost:8000/api/notifications/mark-all-read \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Test Email Service

```typescript
// In your code
import { emailService } from './services/emailService.js';

// Verify connection
await emailService.verifyConnection();

// Send test email
await emailService.sendNotificationEmail('user@example.com', {
  userName: 'Test User',
  notificationTitle: 'Test Notification',
  notificationMessage: 'This is a test email notification',
  notificationType: 'info',
  priority: 'normal',
});
```

---

## 🔄 Integration with Document Processing

### Example: Document Upload

```typescript
import { notificationService } from './services/notificationService.js';

async function uploadDocument(userId: string, file: File) {
  // 1. Upload file
  const document = await saveDocument(file);

  // 2. Send notification
  await notificationService.notifyDocumentUpload(
    userId,
    document.id,
    document.title
  );

  // 3. Start async processing
  processDocumentAsync(document.id);
}
```

### Example: Processing Complete

```typescript
async function onProcessingComplete(result: ProcessingResult) {
  // Notify user
  await notificationService.notifyDocumentProcessed(
    result.userId,
    result.documentId,
    result.title,
    result.category
  );

  // If high priority, send alert
  if (result.priorityScore >= 7) {
    await notificationService.notifyHighPriorityDocument(
      result.userId,
      result.documentId,
      result.title,
      result.priorityScore
    );
  }
}
```

See `src/services/notificationIntegration.ts` for complete examples.

---

## 📊 Features

### Multi-Channel Delivery
- ✅ **WebSocket**: Real-time notifications for online users
- ✅ **Database**: Persistent storage for all notifications
- ✅ **Email**: High-priority alerts and offline user notifications

### User Preferences
- ✅ Enable/disable channels (WebSocket, Email, SMS)
- ✅ Category filters (which types to receive)
- ✅ Priority threshold (only show high priority)
- ✅ Quiet hours (mute notifications during specific times)
- ✅ Rate limiting (max notifications per hour)

### Notification Types
- ✅ Document upload
- ✅ Processing complete
- ✅ High priority alerts
- ✅ Compliance deadlines
- ✅ Document assignments
- ✅ System alerts
- ✅ Error notifications

### Real-time Features
- ✅ User online/offline status
- ✅ Room-based broadcasting (user, role, department)
- ✅ Typing indicators (for future chat feature)
- ✅ Connection tracking
- ✅ Automatic reconnection

---

## 🎨 Frontend Integration

### Installing Socket.io Client

```bash
cd client
npm install socket.io-client
```

### React Hook Example

```typescript
// hooks/useNotifications.ts
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export function useNotifications(token: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const socketInstance = io('http://localhost:8000', {
      auth: { token },
    });

    socketInstance.on('connect', () => {
      console.log('WebSocket connected');
    });

    socketInstance.on('notification:new', (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);

      // Show toast
      toast.info(notification.title, {
        description: notification.message,
      });
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [token]);

  return { socket, notifications, unreadCount };
}
```

### Component Example

```typescript
// components/NotificationBell.tsx
'use client';

import { useNotifications } from '@/hooks/useNotifications';
import { Bell } from 'lucide-react';

export function NotificationBell() {
  const { notifications, unreadCount } = useNotifications(token);

  return (
    <div className="relative">
      <Bell className="h-6 w-6" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
          {unreadCount}
        </span>
      )}
    </div>
  );
}
```

---

## 📝 API Response Format

### Success Response

```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "uuid",
        "type": "success",
        "title": "Document Processing Complete",
        "message": "Your document has been processed",
        "priority": "normal",
        "category": "document_processing",
        "read": false,
        "created_at": "2025-11-24T10:00:00Z",
        "document_id": "doc-uuid",
        "action_url": "/documents/doc-uuid",
        "action_label": "View Document"
      }
    ],
    "unreadCount": 5,
    "pagination": {
      "page": 0,
      "limit": 20,
      "total": 50,
      "hasMore": true
    }
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

---

## 🔐 Security

- ✅ JWT authentication for WebSocket connections
- ✅ User-specific room isolation
- ✅ Database-level user ID validation
- ✅ CORS configuration
- ✅ Input validation
- ✅ SQL injection prevention (parameterized queries)

---

## 🚀 Next Steps

### Required for Demo
1. ✅ Run database migration
2. ✅ Configure SMTP credentials in `.env`
3. ⏳ Create frontend notification component
4. ⏳ Integrate with document upload workflow
5. ⏳ Test real-time notifications end-to-end

### Optional Enhancements
- [ ] SMS notifications (Twilio integration)
- [ ] Push notifications (PWA)
- [ ] Notification grouping/batching
- [ ] Mark as read on scroll
- [ ] Notification sound effects
- [ ] Custom notification sounds per category
- [ ] Notification scheduling
- [ ] Digest emails (daily/weekly summary)

---

## 📚 Files Created/Modified

### New Files
1. `db/migrations/008_create_notifications.sql` - Database schema
2. `src/services/websocketService.ts` - WebSocket server
3. `src/services/emailService.ts` - Email service
4. `src/services/notificationService.ts` - Core notification service
5. `src/services/authService.ts` - JWT verification
6. `src/services/notificationIntegration.ts` - Integration examples
7. `src/controllers/notificationController.ts` - API controllers
8. `src/routes/notifications.ts` - API routes
9. `src/types/auth.ts` - Authentication types

### Modified Files
1. `src/index.ts` - Added WebSocket initialization
2. `src/middleware/auth.ts` - Updated to use new auth types
3. `package.json` - Added socket.io and nodemailer

---

## 🐛 Troubleshooting

### WebSocket Connection Issues
```
Error: Authentication token required
```
**Solution**: Ensure JWT token is passed in `auth.token` or `Authorization` header

### Email Not Sending
```
Error: Invalid login
```
**Solution**:
1. Check SMTP credentials in `.env`
2. For Gmail, generate app password
3. Verify SMTP_HOST and SMTP_PORT are correct

### Notifications Not Appearing
```
No notifications received
```
**Solution**:
1. Check user preferences (might be filtered)
2. Verify user is in correct room
3. Check notification priority threshold

---

## 📞 Support

For issues or questions:
1. Check this documentation
2. Review `notificationIntegration.ts` for examples
3. Test with `/api/notifications/test` endpoint
4. Check server logs for errors

---

**Implementation Status**: ✅ Complete
**Last Updated**: 2025-11-24
**Ready for**: Demo Integration & Testing
