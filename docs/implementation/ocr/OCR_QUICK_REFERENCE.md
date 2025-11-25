# OCR Verification - Quick Reference Card

## 🚀 Start Testing (3 Steps)

### 1. Run Verification Script
```powershell
cd "d:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025"
.\scripts\verify-ocr-quick.ps1
```

### 2. Start Servers (2 Terminals)
```powershell
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

### 3. Test Upload
1. Open: http://localhost:3000/upload
2. Login with test account
3. Click sample document
4. Watch 5-step processing
5. Click "View Results"
6. Check all 5 tabs

---

## ✅ What to Verify

### Frontend Upload Page
- [ ] Drag & drop works
- [ ] Sample documents clickable
- [ ] Progress pipeline animates (5 steps)
- [ ] Processing completes in < 30 seconds
- [ ] "View Results" button appears

### OCR Results Display (5 Tabs)
- [ ] **Summary**: Classification, department, key info
- [ ] **Text**: Full extracted text, copy button works
- [ ] **Entities**: Badges for entities, key-value pairs
- [ ] **Classification**: Document type, department, priority
- [ ] **Quality**: Confidence score, quality issues

### Backend API
- [ ] F12 → Network → POST /api/documents/upload
- [ ] Response: `success: true`, document ID returned
- [ ] GET /api/documents/{id} returns `content` object
- [ ] `content.extracted_text` populated
- [ ] `content.ocr_confidence` between 0.70-1.00

### Supabase Database
- [ ] Go to Supabase Dashboard → Tables
- [ ] `document` table has uploaded record
- [ ] `document_content` table has OCR data:
  - `extracted_text` (TEXT)
  - `ocr_confidence` (DECIMAL)
  - `language_detected` (VARCHAR)
  - `extracted_entities` (JSONB)
  - `key_value_pairs` (JSONB)

---

## 🐛 Quick Fixes

### Servers Not Running
```powershell
# Check ports
Get-NetTCPConnection | Where-Object {$_.LocalPort -in 3000,5000}

# Start backend
cd server; npm run dev

# Start frontend
cd client; npm run dev
```

### Missing pdfjs-dist
```powershell
cd server
npm install pdfjs-dist
```

### OCR Results Empty
- Check browser console (F12) for errors
- Check server terminal for backend errors
- Verify Google Cloud credentials in `server/.env`

### Database Connection Error
- Check `server/.env` has correct Supabase credentials
- Restart server after env changes
- Verify internet connection

---

## 📊 Expected Results

| Test | Expected Confidence | Time |
|------|-------------------|------|
| English PDF | 90-95% | 10-15s |
| Malayalam PDF | 85-92% | 12-18s |
| Mixed Language | 80-90% | 15-20s |
| DOCX | 100% | 5-10s |
| Scanned Image | 80-92% | 15-25s |

---

## 📚 Documentation

| File | Purpose |
|------|---------|
| `OCR_VERIFICATION_SUMMARY.md` | This guide (quick reference) |
| `OCR_VERIFICATION_PLAN.md` | Detailed verification steps |
| `OCR_QUICK_START.md` | Getting started guide |
| `DOCUMENT_AI_SETUP.md` | Document AI processor setup |
| `scripts/verify-ocr-quick.ps1` | Automated verification script |

---

## 🎯 Success Checklist

- [ ] Backend server running (port 5000)
- [ ] Frontend server running (port 3000)
- [ ] Google Cloud credentials configured
- [ ] Supabase credentials configured
- [ ] pdfjs-dist installed
- [ ] Sample document uploads successfully
- [ ] OCR results display in UI
- [ ] Malayalam text renders correctly
- [ ] Data persists in Supabase
- [ ] No errors in console

---

## 💡 Pro Tips

1. **Use Sample Documents First**: They have pre-mapped OCR results for demo
2. **Check Network Tab**: F12 → Network to see API responses
3. **Watch Server Logs**: Terminal output shows processing steps
4. **Test Malayalam**: Verify Unicode rendering with Malayalam sample
5. **Check Confidence**: Good documents should be > 80%

---

## 🔗 Quick Links

- Frontend: http://localhost:3000/upload
- Backend Health: http://localhost:5000/health
- Supabase Dashboard: https://supabase.com/dashboard
- Document AI Console: https://console.cloud.google.com/ai/document-ai

---

**Status**: ✅ Ready for Testing
**Last Updated**: 2025-01-23
