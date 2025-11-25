# MANUAL TEST CHECKLIST - Upload System
## DataTrack KMRL - Smart India Hackathon 2025

**Date**: November 25, 2025
**Tester**: _________________________
**Environment**: Development / Staging / Production (circle one)

---

## PRE-TEST SETUP ✅

### Environment Check
- [ ] Backend server running on http://localhost:8000
- [ ] Frontend server running on http://localhost:8080
- [ ] Database connection verified (Supabase)
- [ ] Storage bucket configured (Supabase Storage)
- [ ] AI services API keys configured (Gemini)
- [ ] Test user account created (test@kmrl.com)

### Browser Setup
- [ ] Chrome/Edge browser opened
- [ ] Developer console open (F12)
- [ ] Network tab visible
- [ ] Console tab visible
- [ ] No cached data (Ctrl+Shift+Delete)

---

## TEST SUITE 1: BASIC UPLOAD FUNCTIONALITY

### Test 1.1: Single File Upload (PDF)
**URL**: http://localhost:8080/test-upload

| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Navigate to upload page | Page loads without errors | ⬜ | |
| 2 | Check WebSocket status badge | Shows "🟢 Real-time Connected" | ⬜ | |
| 3 | Select Category: SAFETY | Dropdown shows selected value | ⬜ | |
| 4 | Select Department: ENGINEERING | Dropdown shows selected value | ⬜ | |
| 5 | Click upload area | File dialog opens | ⬜ | |
| 6 | Select a PDF file (< 10MB) | File appears in "Selected Files" | ⬜ | |
| 7 | Verify file size shown | Size in MB displayed correctly | ⬜ | |
| 8 | Click "Upload 1 File" button | Upload starts | ⬜ | |
| 9 | Watch progress bar | Progress goes from 0% to 100% | ⬜ | |
| 10 | Watch processing stages | "Uploading" stage completes | ⬜ | |
| 11 | Wait for OCR stage | "OCR" stage shows in-progress | ⬜ | |
| 12 | Wait for Classification | "Classification" stage shows | ⬜ | |
| 13 | Wait for Extraction | "Extraction" stage shows | ⬜ | |
| 14 | Verify completion | All stages show green checkmarks | ⬜ | |
| 15 | Check toast notification | Success toast appears | ⬜ | |
| 16 | Check console logs | No errors in console | ⬜ | |
| 17 | Check Network tab | POST request to /api/documents/upload succeeded | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 1.2: Drag and Drop Upload
**URL**: http://localhost:8080/test-upload

| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Open file explorer | Find a test DOCX file | ⬜ | |
| 2 | Drag file to upload area | Border highlights in blue | ⬜ | |
| 3 | Drop file | File added to queue | ⬜ | |
| 4 | Verify file in queue | File name and size shown | ⬜ | |
| 5 | Click "Upload 1 File" | Upload starts | ⬜ | |
| 6 | Verify upload completes | "Complete" badge shown | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 1.3: Multiple File Upload
**URL**: http://localhost:8080/test-upload

| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Add 3 different files to queue | All 3 files shown in "Selected Files" | ⬜ | |
| 2 | Verify counter shows "3" | Counter updates correctly | ⬜ | |
| 3 | Click "Upload 3 Files" | All files start uploading | ⬜ | |
| 4 | Watch "Processing Queue" | 3 separate cards shown | ⬜ | |
| 5 | Verify each file progresses | Individual progress bars update | ⬜ | |
| 6 | Wait for all to complete | All show "Complete" badge | ⬜ | |
| 7 | Click "Clear Completed" | Completed files removed from view | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

## TEST SUITE 2: ERROR HANDLING

### Test 2.1: File Too Large (> 10MB)
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Try to upload file > 10MB | Error message appears | ⬜ | |
| 2 | Check error message | "File too large" shown | ⬜ | |
| 3 | Verify upload blocked | File not added to queue | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 2.2: Invalid File Type
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Try to upload .exe or .zip | File rejected | ⬜ | |
| 2 | Check error toast | "Invalid file type" shown | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 2.3: Network Error During Upload
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Start upload | Upload begins | ⬜ | |
| 2 | Disconnect network (airplane mode) | Upload fails | ⬜ | |
| 3 | Check error state | "Failed" badge shown | ⬜ | |
| 4 | Reconnect network | Network restored | ⬜ | |
| 5 | Click "Retry" button | Upload restarts | ⬜ | |
| 6 | Verify completion | Upload succeeds | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 2.4: Upload Without Authentication
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Log out (if applicable) | Logged out state | ⬜ | |
| 2 | Try to upload file | 401 Unauthorized error | ⬜ | |
| 3 | Verify redirect to login | Redirected to /login page | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

## TEST SUITE 3: REAL-TIME PROGRESS

### Test 3.1: WebSocket Connection
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Open page | WebSocket badge shows "Connecting..." | ⬜ | |
| 2 | Wait 2 seconds | Badge changes to "Real-time Connected" | ⬜ | |
| 3 | Check console | "WebSocket connected" log shown | ⬜ | |
| 4 | Close tab, reopen | WebSocket reconnects automatically | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 3.2: Real-time Progress Updates
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Upload a PDF file | Upload completes | ⬜ | |
| 2 | Watch OCR stage | Progress bar updates in real-time | ⬜ | |
| 3 | Check console | WebSocket events logged: `document:status` | ⬜ | |
| 4 | Watch Classification | Stage changes without page refresh | ⬜ | |
| 5 | Watch Extraction | Stage changes without page refresh | ⬜ | |
| 6 | Verify completion toast | Toast appears when processing done | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

## TEST SUITE 4: UI/UX VALIDATION

### Test 4.1: Responsive Design
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Resize window to mobile (375px) | UI remains usable | ⬜ | |
| 2 | Resize to tablet (768px) | Layout adjusts properly | ⬜ | |
| 3 | Resize to desktop (1920px) | Layout looks good | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 4.2: Loading States
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Start upload | Upload button shows "Uploading..." | ⬜ | |
| 2 | Check button state | Button disabled during upload | ⬜ | |
| 3 | Check progress visualization | Spinner icons animate smoothly | ⬜ | |
| 4 | Verify color coding | Blue for in-progress, green for complete | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 4.3: Accessibility
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Navigate with keyboard (Tab) | Can navigate all elements | ⬜ | |
| 2 | Check focus indicators | Visible focus outlines | ⬜ | |
| 3 | Test screen reader (if available) | Elements announced correctly | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

## TEST SUITE 5: DATABASE VERIFICATION

### Test 5.1: Document Record Creation
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Upload a document | Upload succeeds | ⬜ | |
| 2 | Note document ID from console | ID logged (e.g., uuid format) | ⬜ | |
| 3 | Go to /documents page | Uploaded document appears in list | ⬜ | |
| 4 | Click on document | Document details page opens | ⬜ | |
| 5 | Verify metadata | Category, department shown correctly | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 5.2: Storage Verification
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Upload a document | Upload succeeds | ⬜ | |
| 2 | Check Supabase Storage console | File visible in `documents` bucket | ⬜ | |
| 3 | Click on file | File accessible via public URL | ⬜ | |
| 4 | Verify file path | Path follows pattern: `documents/{timestamp}-{id}-{name}` | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

## TEST SUITE 6: AI PROCESSING VERIFICATION

### Test 6.1: OCR Processing
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Upload PDF with clear text | Upload succeeds | ⬜ | |
| 2 | Wait for processing to complete | "Complete" badge shown | ⬜ | |
| 3 | View document details | Extracted text visible | ⬜ | |
| 4 | Verify OCR confidence | Confidence score > 70% | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

### Test 6.2: Document Classification
| Step | Action | Expected Result | Status | Notes |
|------|--------|----------------|--------|-------|
| 1 | Upload safety report PDF | Upload succeeds | ⬜ | |
| 2 | View document after processing | Category automatically classified | ⬜ | |
| 3 | Verify classification | Category matches document content | ⬜ | |

**Result**: PASS ⬜ / FAIL ⬜
**Issues Found**: ________________________________________________

---

## TEST SUITE 7: CROSS-BROWSER TESTING

### Browser Compatibility Matrix

| Test | Chrome | Firefox | Safari | Edge | Result |
|------|--------|---------|--------|------|--------|
| Upload works | ⬜ | ⬜ | ⬜ | ⬜ | |
| Drag-drop works | ⬜ | ⬜ | ⬜ | ⬜ | |
| WebSocket works | ⬜ | ⬜ | ⬜ | ⬜ | |
| Progress updates | ⬜ | ⬜ | ⬜ | ⬜ | |
| UI looks correct | ⬜ | ⬜ | ⬜ | ⬜ | |

**Issues Found**: ________________________________________________

---

## FINAL VALIDATION - DEMO READINESS

### Critical Features Checklist
- [ ] Can upload PDF without errors
- [ ] Real-time progress shows all stages
- [ ] WebSocket connection stable
- [ ] Toast notifications work
- [ ] Document appears in list after upload
- [ ] Error handling graceful
- [ ] UI looks polished
- [ ] No console errors
- [ ] Fast and responsive
- [ ] Ready to impress judges! 🚀

---

## SUMMARY

**Total Tests Run**: _________
**Tests Passed**: _________
**Tests Failed**: _________
**Success Rate**: _________%

**System Status**: ⬜ READY FOR DEMO / ⬜ NEEDS FIXES

### Critical Issues to Fix Before Demo:
1. ________________________________________________
2. ________________________________________________
3. ________________________________________________

### Minor Issues (Nice to have):
1. ________________________________________________
2. ________________________________________________

---

**Tester Signature**: _________________________
**Date**: _________________________
**Approved for Demo**: YES ⬜ / NO ⬜

---

**For Smart India Hackathon 2025 - Team DataTrack**
