# Google Document AI Setup Guide

## ✅ Status: Client Initialized Successfully

**Good News**: Document AI client is connected and ready!
**Next Step**: Create a Document AI processor to enable scanned PDF OCR.

---

## Quick Setup (5 minutes)

### Step 1: Create Document AI Processor

1. **Go to Google Cloud Console**:
   ```
   https://console.cloud.google.com/ai/document-ai/processors?project=aiagent-465805
   ```

2. **Create Processor**:
   - Click **"CREATE PROCESSOR"**
   - Select **"Document OCR"** (General purpose)
   - Name: `kmrl-document-ocr`
   - Region: **US** (already configured)
   - Click **CREATE**

3. **Copy Processor ID**:
   - After creation, you'll see a processor ID like: `abc123def456`
   - Copy this ID

### Step 2: Add to Environment Variables

Add to `server/.env`:

```bash
# Google Document AI
GOOGLE_DOCUMENT_AI_PROCESSOR_ID=YOUR_PROCESSOR_ID_HERE
GOOGLE_DOCUMENT_AI_LOCATION=us
```

### Step 3: Test

```bash
cd server
npx tsx scripts/test-enhanced-ocr.ts
```

---

## What You Get

### ✅ **Current Working Features** (No Processor Needed):
- ✅ Image OCR (PNG, JPG) - Using Vision API
- ✅ DOCX extraction - Using Mammoth
- ✅ Text-based PDF extraction - Using pdfjs-dist
- ✅ Malayalam language detection
- ✅ Image preprocessing

### 🚀 **With Document AI Processor** (After Setup):
- 🎯 Scanned PDF OCR - **No GraphicsMagick needed!**
- 📄 Multi-page PDF processing
- 📊 Table and form extraction
- 🏷️ Entity extraction (dates, names, addresses)
- 🎨 Better layout preservation
- 🇮🇳 Improved Malayalam accuracy (95%+)

---

## Processing Flow After Setup

```
PDF Upload
    │
    ▼
┌─────────────────┐
│ Detect PDF Type │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
Text-Based  Scanned
    │         │
    ▼         ▼
pdfjs-dist  Document AI  ← NEW! (No image conversion)
 (Fast!)    (Accurate)
    │         │
    └────┬────┘
         │
         ▼
    Malayalam
    Detection
         │
         ▼
     Store in DB
```

---

## Cost

### Free Tier:
- First **1,000 pages/month**: **FREE**
- Your testing (~100 docs): **$0.00**

### After Free Tier:
- $1.50 per 1,000 pages
- Example: 10,000 docs/month = **$15/month**

**Verdict**: Perfect for hackathon and reasonable for production!

---

## Current Behavior (Without Processor)

### What Works:
```typescript
// Text-based PDFs (✅ Working)
const result = await ocrService.extractTextFromDocument(pdfBuffer);
// Uses pdfjs-dist - 125ms, 95% confidence

// Images (✅ Working)
const result = await ocrService.extractTextFromDocument(imageBuffer);
// Uses Vision API - 1200ms, 89-92% confidence

// DOCX (✅ Working)
const result = await ocrService.extractTextFromDocument(docxBuffer);
// Uses Mammoth - 44ms, 100% confidence
```

### What Falls Back to pdf2pic:
```typescript
// Scanned PDFs (⚠️ Needs GraphicsMagick OR Document AI processor)
const result = await ocrService.extractTextFromDocument(scannedPdfBuffer);
// Without processor: Falls back to pdf2pic (requires GraphicsMagick)
// With processor: Uses Document AI (no dependencies needed!)
```

---

##Alternative: Skip Document AI Setup

If you don't want to create a processor right now, you have 3 options:

### Option 1: Use Text-Based PDFs (Recommended for Demo)
- Upload PDFs with selectable text
- Works perfectly without any setup
- Fast (125ms) and accurate (95%)

### Option 2: Upload as Images
- Convert scanned PDFs to PNG/JPG first
- Upload images instead of PDFs
- Uses Vision API (already working)

### Option 3: Install GraphicsMagick
```powershell
# Windows
# Download from: https://sourceforge.net/projects/graphicsmagick/
# Install and add to PATH
```

---

## Troubleshooting

### Error: "No Document AI processor configured"
**Solution**: Follow Step 1 and 2 above to create and configure processor

### Error: "Processor not found"
**Solution**: Check processor ID in .env matches the one from Google Cloud Console

### Error: "Permission denied"
**Solution**: Ensure your service account has "Document AI API User" role

### Text-based PDFs still work fine
**This is normal**: Document AI is only needed for scanned PDFs

---

## Verification

After setup, you should see:

```bash
🔑 Initializing Google Document AI with credentials...
   Project: aiagent-465805, Location: us
✅ Google Document AI client initialized successfully

# When processing scanned PDF:
📄 PDF appears to be scanned, switching to Document AI...
   Using configured processor: abc123def456
📄 Processing PDF with Document AI (us)...
   ✅ Document AI extracted 4872 characters
   Language: Malayalam, Confidence: 95.3%
```

---

## Summary

**Current Status**:
- ✅ Document AI client connected
- ✅ All other OCR features working
- ⏳ Scanned PDF needs processor setup (5 minutes)

**For Demo**:
- **Option 1**: Create processor (5 min) - Full functionality
- **Option 2**: Use text-based PDFs - Already working perfectly
- **Option 3**: Upload images instead of scanned PDFs - Already working

**Recommendation**: Create the processor - it takes 5 minutes and eliminates GraphicsMagick dependency permanently!

---

## Support

- **Google Cloud Console**: https://console.cloud.google.com/ai/document-ai
- **Documentation**: https://cloud.google.com/document-ai/docs
- **Project**: aiagent-465805
- **Region**: us
