# Quick Start Guide - DataTrack

## Start Backend & Frontend

### Option 1: Start Both Servers (Recommended)

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```
Wait for: `🚀 Server running on http://localhost:8000`

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```
Wait for: `Ready on http://localhost:3000`

### Option 2: Quick Test

Open two terminals and run:

```bash
# Terminal 1
cd server && npm run dev

# Terminal 2 (wait for backend to start first)
cd client && npm run dev
```

## Verify Integration

1. Backend should be running on: http://localhost:8000
   - Test: http://localhost:8000/health (should return JSON)

2. Frontend should be running on: http://localhost:3000
   - Open in browser

3. Click "Quick Access" for `admin@kmrl.gov.in`
   - Should login successfully
   - Should redirect to dashboard

## Common Issues

### Backend Not Running
**Error:** `ERR_CONNECTION_REFUSED` on port 8000
**Fix:** Start the backend server first

### Port Already in Use
**Error:** `Port 8000 is already in use`
**Fix:**
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8000 | xargs kill -9
```

### Database Connection Error
**Fix:** Check `.env` file has correct Supabase credentials

### TypeScript Errors
**Fix:** Clear cache and rebuild:
```bash
cd client
rm -rf .next
npm run dev
```

## Test Login Accounts

- **Admin:** admin@kmrl.gov.in / Admin@123
- **Engineer:** engineer@kmrl.gov.in / Engineer@123
- **Safety:** safety@kmrl.gov.in / Safety@123

## Next Steps After Login

1. Upload a document
2. View analytics dashboard
3. Test search functionality
4. Check notifications
5. Test WebSocket connection (check console for "✅ WebSocket connected")
