# AI Processing Services Documentation

This directory contains the complete AI processing pipeline for DataTrack KMRL document automation system.

## Overview

The AI services provide intelligent document processing with bilingual support (English + Malayalam) for the following capabilities:

1. **OCR Service** - Text extraction using Google Cloud Vision API
2. **Classification Service** - Document categorization using Gemini 2.5 Flash
3. **Entity Extraction Service** - Structured information extraction
4. **Priority Calculation Service** - Automated priority scoring
5. **AI Processing Service** - Main orchestrator for complete pipeline

## Quick Start

```typescript
import { aiProcessingService } from './services/aiProcessingService';

// Process a complete document
const result = await aiProcessingService.processDocument(
  fileBuffer,
  'document-id-123',
  {
    priority: true,
    extractEntities: true,
    classify: true
  }
);

console.log('OCR Text:', result.ocr.fullText);
console.log('Category:', result.classification.category);
console.log('Priority:', result.priority.priority);
console.log('Entities:', result.entities.entities);
```

## Environment Variables Required

```bash
# Google Cloud Vision API
GOOGLE_APPLICATION_CREDENTIALS=./config/google-cloud-credentials.json

# Gemini AI API
GEMINI_API_KEY=your-gemini-api-key

# Optional: Google Translate API (for future translation features)
GOOGLE_TRANSLATE_API_KEY=your-translate-api-key
```

## Service Details

### 1. OCR Service (`ocrService.ts`)

**Function**: `extractTextFromDocument(fileBuffer: Buffer)`

**Features**:
- Bilingual OCR (English + Malayalam)
- High-accuracy text extraction
- Confidence scoring
- Language detection
- Retry logic with exponential backoff
- Text block extraction with bounding boxes

**Example**:
```typescript
import { ocrService } from './services/ocrService';

const result = await ocrService.extractTextFromDocument(pdfBuffer);
// {
//   success: true,
//   fullText: "कण्णुर जंक्शन स्टेशन मेंटेनेंस रिपोर्ट...",
//   confidence: 0.94,
//   language: "ml",
//   blocks: [...],
//   metadata: { processingTime: 2341, ... }
// }
```

### 2. Classification Service (`classificationService.ts`)

**Function**: `classifyDocument(text: string, language?)`

**KMRL Categories**:
1. `ENGINEERING` - Technical drawings, specifications, CAD files
2. `MAINTENANCE` - Job cards, repair reports, maintenance schedules
3. `SAFETY` - Incident reports, safety bulletins, audit reports
4. `FINANCIAL` - Invoices, purchase orders, budget documents
5. `REGULATORY` - Government directives, compliance documents
6. `HR` - Policies, announcements, personnel documents
7. `LEGAL` - Contracts, agreements, legal opinions
8. `OPERATIONAL` - Service schedules, passenger reports

**Example**:
```typescript
import { classificationService } from './services/classificationService';

const result = await classificationService.classifyDocument(
  "Station maintenance job card for Aluva platform cleaning",
  "en"
);
// {
//   success: true,
//   category: "MAINTENANCE",
//   subcategory: "job_card",
//   confidence: 0.96,
//   reasoning: "Document contains maintenance job card keywords...",
//   alternativeCategories: [...]
// }
```

### 3. Entity Extraction Service (`entityExtractionService.ts`)

**Function**: `extractEntities(text: string, category: KMRLDocumentCategory, language?)`

**Extracted Entities**:
- **Dates**: Deadlines, creation dates, schedules (supports Malayalam dates)
- **Amounts**: Financial values in ₹, INR (supports lakhs/crores format)
- **Locations**: KMRL stations, depots, offices
- **Persons**: Names, roles, departments
- **Reference Numbers**: PO numbers, job cards, invoice numbers
- **Departments**: KMRL departments mentioned
- **Urgency Keywords**: Priority/urgency indicators

**Example**:
```typescript
import { entityExtractionService } from './services/entityExtractionService';

const result = await entityExtractionService.extractEntities(
  "Invoice #INV-2024-1234 for ₹2,50,000 due on 15/12/2024 at Aluva Station",
  KMRLDocumentCategory.FINANCIAL,
  "en"
);
// {
//   success: true,
//   entities: {
//     dates: [{ text: "15/12/2024", date: Date, type: "deadline", ... }],
//     amounts: [{ text: "₹2,50,000", amount: 250000, currency: "INR", ... }],
//     locations: [{ text: "Aluva Station", location: "Aluva", type: "station", ... }],
//     referenceNumbers: [{ text: "INV-2024-1234", number: "INV-2024-1234", type: "invoice", ... }]
//   }
// }
```

### 4. Priority Calculation Service (`priorityCalculationService.ts`)

**Function**: `calculatePriority(category, entities, documentText?)`

**Priority Factors**:
- **Base Score**: 5 (adjustable)
- **Urgency Keywords**: +2 each (max +4)
- **Deadline Proximity**: +1 to +3 based on days
- **Document Category**: SAFETY (+2), REGULATORY (+1.5), etc.
- **Financial Amount**: +0.5 to +2 based on amount
- **Safety Minimum**: Safety docs get minimum priority 8

**Priority Ranges**:
- 9-10: **CRITICAL** (immediate action required)
- 7-8: **HIGH** (prompt attention needed)
- 5-6: **MEDIUM** (standard processing)
- 1-4: **LOW** (routine handling)

**Example**:
```typescript
import { priorityCalculationService } from './services/priorityCalculationService';

const result = await priorityCalculationService.calculatePriority(
  KMRLDocumentCategory.SAFETY,
  entities, // from extraction service
  "Emergency safety incident report - critical action required"
);
// {
//   success: true,
//   priority: 9,
//   reasoning: "Base priority: 5; Document Category: SAFETY: +2; Urgency Keywords: +4; Final: CRITICAL",
//   factors: { urgencyKeywords: ["emergency", "critical"], safetyRelated: true, ... }
// }
```

### 5. AI Processing Service (`aiProcessingService.ts`)

**Main Function**: `processDocument(fileBuffer, documentId, options?)`

This is the main orchestrator that runs the complete pipeline:
OCR → Classification → Entity Extraction → Priority Calculation

**Example**:
```typescript
import { aiProcessingService } from './services/aiProcessingService';

const result = await aiProcessingService.processDocument(
  fileBuffer,
  'doc-123',
  {
    priority: true,
    extractEntities: true,
    classify: true,
    language: 'ml'
  }
);

// Complete processing result with all services
console.log('Processing successful:', result.success);
console.log('Total time:', result.processingTime, 'ms');
console.log('OCR text length:', result.ocr.fullText.length);
console.log('Classified as:', result.classification.category);
console.log('Priority score:', result.priority.priority);
```

## Bilingual Support

### Malayalam Language Support

The services handle Malayalam content through:

1. **OCR Language Hints**: `['en', 'ml']` for Google Vision
2. **Malayalam Term Recognition**: Common terms mapped to English
3. **Number Conversion**: Malayalam numerals (൦൧൨൩) to Arabic (0123)
4. **Date Format Parsing**: Malayalam date formats supported
5. **Currency Recognition**: രൂപ, ലക്ഷം, കോടി recognized and converted

### Mixed Language Documents

Documents with both English and Malayalam text are handled automatically:
- Language detection identifies mixed content
- Both languages processed in classification
- Entities extracted from both language portions
- Transliteration applied for better understanding

## Error Handling & Reliability

### Retry Logic
- **OCR Service**: 3 retries with exponential backoff
- **Classification**: 3 retries with rate limiting protection
- **Entity Extraction**: 3 retries with fallback to rule-based extraction
- **Priority Calculation**: Fallback to default scoring

### Fallback Mechanisms
- **Classification Fallback**: Keyword-based classification if AI fails
- **Entity Extraction Fallback**: Regex-based extraction as backup
- **Priority Fallback**: Rule-based priority if calculation fails

### Error Response Format
All services return consistent error information:
```typescript
{
  success: false,
  error: "Detailed error message",
  // ... service-specific default values
}
```

## Performance Optimization

### Batch Processing
```typescript
// Process multiple documents efficiently
const results = await aiProcessingService.processBatch([
  { id: 'doc1', buffer: buffer1 },
  { id: 'doc2', buffer: buffer2 }
], 3); // concurrency limit
```

### Selective Processing
```typescript
// Skip certain processing steps for faster results
const result = await aiProcessingService.processDocument(buffer, 'doc-id', {
  classify: true,
  extractEntities: false,  // Skip entity extraction
  priority: false          // Skip priority calculation
});
```

### Health Monitoring
```typescript
// Check service health
const health = await aiProcessingService.getHealthStatus();
console.log('Overall health:', health.overall); // 'healthy' | 'degraded' | 'unhealthy'
console.log('Service status:', health.services);
console.log('Errors:', health.errors);
```

## Integration Examples

### Document Upload Controller
```typescript
// controllers/documentController.ts
import { aiProcessingService } from '../services/aiProcessingService';

export async function uploadDocument(req: Request, res: Response) {
  try {
    const fileBuffer = req.file?.buffer;
    const documentId = generateId();

    // Start AI processing
    const aiResult = await aiProcessingService.processDocument(
      fileBuffer,
      documentId
    );

    // Save to database
    await saveDocument({
      id: documentId,
      text: aiResult.ocr.fullText,
      category: aiResult.classification.category,
      priority: aiResult.priority.priority,
      entities: aiResult.entities.entities,
      language: aiResult.ocr.language
    });

    res.json({
      success: true,
      data: {
        documentId,
        category: aiResult.classification.category,
        priority: aiResult.priority.priority,
        processingTime: aiResult.processingTime
      }
    });
  } catch (error) {
    console.error('Document upload failed:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}
```

### Real-time Processing Updates
```typescript
// WebSocket implementation for real-time updates
io.on('connection', (socket) => {
  socket.on('process_document', async (data) => {
    const { fileBuffer, documentId } = data;

    try {
      // Start processing with progress updates
      const result = await aiProcessingService.processDocument(
        fileBuffer,
        documentId
      );

      socket.emit('processing_complete', {
        documentId,
        result: {
          category: result.classification.category,
          priority: result.priority.priority,
          summary: result.ocr.fullText.substring(0, 200)
        }
      });
    } catch (error) {
      socket.emit('processing_error', {
        documentId,
        error: error.message
      });
    }
  });
});
```

## Testing

### Unit Tests
```typescript
// __tests__/ai-services.test.ts
import { ocrService, classificationService } from '../services';

describe('AI Services', () => {
  test('OCR extracts text correctly', async () => {
    const mockBuffer = Buffer.from('test');
    const result = await ocrService.extractTextFromDocument(mockBuffer);
    expect(result.success).toBe(true);
    expect(result.fullText).toBeDefined();
  });

  test('Classification categorizes KMRL documents', async () => {
    const text = "Safety incident report for Aluva station";
    const result = await classificationService.classifyDocument(text);
    expect(result.category).toBe('SAFETY');
    expect(result.confidence).toBeGreaterThan(0.8);
  });
});
```

## Troubleshooting

### Common Issues

1. **OCR Fails**
   - Check Google Cloud credentials
   - Verify image format and quality
   - Ensure file size < 10MB

2. **Classification Low Confidence**
   - Document may be unclear or corrupted
   - Try manual classification as fallback
   - Check for mixed languages

3. **Entity Extraction Missing Items**
   - Verify document formatting
   - Check for Malayalam number formats
   - Validate date formats

4. **Priority Calculation Unexpected**
   - Review urgency keyword detection
   - Check deadline parsing
   - Verify category-specific rules

### Debug Mode
Set environment variable `DEBUG=ai-services` for detailed logging:
```bash
DEBUG=ai-services npm start
```

## API Keys Setup

### Google Cloud Vision
1. Create Google Cloud Project
2. Enable Vision API
3. Create Service Account
4. Download credentials JSON
5. Set `GOOGLE_APPLICATION_CREDENTIALS` path

### Gemini API
1. Visit Google AI Studio
2. Create API key
3. Set `GEMINI_API_KEY` environment variable

## Performance Benchmarks

Typical processing times:
- **OCR**: 1-3 seconds per document
- **Classification**: 0.5-1 second per document
- **Entity Extraction**: 1-2 seconds per document
- **Priority Calculation**: <0.1 second per document
- **Complete Pipeline**: 3-6 seconds per document

## Future Enhancements

1. **Caching Layer**: Redis cache for repeated documents
2. **Async Processing**: Queue-based processing for large volumes
3. **Model Fine-tuning**: Custom models for KMRL-specific content
4. **Advanced NER**: Custom Named Entity Recognition models
5. **Multi-language**: Support for additional Indian languages
6. **OCR Post-processing**: Custom correction models for Malayalam
7. **Knowledge Graph**: Document relationship extraction
8. **Auto-routing**: Intelligent document routing to departments

---

**Note**: This implementation follows the KMRL domain knowledge and bilingual support requirements as specified in `ai-rules/07-kmrl-domain-knowledge.md` and `ai-rules/08-bilingual-support.md`.
