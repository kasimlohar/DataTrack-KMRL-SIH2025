import { DocumentProcessorServiceClient } from '@google-cloud/documentai';
import { ImageAnnotatorClient } from '@google-cloud/vision';
import mammoth from 'mammoth';
import { tmpdir } from 'os';
import { fromBuffer } from 'pdf2pic';
import { GOOGLE_CREDENTIALS_PATH, config } from '../config/env.js';
import {
  LanguageDetectionDetail,
  LanguageDetectionResult,
  OCRPageResult,
  OCRResult,
  TextBlock
} from '../types/ai.types.js';
import { imagePreprocessor } from '../utils/imagePreprocessor.js';

// PDF processing via image conversion (pdf-parse removed due to ESM incompatibility)
// Using pdf2pic + Google Vision as primary method for all PDFs

// File type detection
type FileType = 'pdf' | 'image' | 'text' | 'docx' | 'unknown';

interface FileTypeDetectionResult {
  type: FileType;
  mimeType?: string;
  confidence: number;
}

/**
 * Enhanced OCR Service with preprocessing, multi-format support, and Malayalam optimization
 *
 * Features:
 * - Image preprocessing (deskew, contrast enhancement, noise removal)
 * - Multi-format support: PDF, DOCX, PNG, JPG, TIFF
 * - PDF text extraction fallback (extract embedded text before OCR)
 * - Page-level OCR for multi-page documents
 * - Malayalam text detection and optimization
 * - Retry logic with partial results
 */
export class OCRService {
  private visionClient!: ImageAnnotatorClient;
  private documentAIClient!: DocumentProcessorServiceClient;
  private maxRetries = 3;
  private retryDelay = 1000; // milliseconds
  private enablePreprocessing = true; // Flag to enable/disable preprocessing

  constructor() {
    this.initializeVisionClient();
    this.initializeDocumentAIClient();
  }

  private initializeVisionClient() {
    try {
      const credentialsPath = GOOGLE_CREDENTIALS_PATH;

      if (!credentialsPath) {
        console.warn('⚠️  GOOGLE_APPLICATION_CREDENTIALS not set - OCR for images will fail');
        console.warn('   Text-based documents (DOCX, text PDFs) will still work');
        // Don't throw, allow service to work for non-image files
        return;
      }

      console.log(`🔑 Initializing Google Cloud Vision with credentials: ${credentialsPath}`);

      this.visionClient = new ImageAnnotatorClient({
        keyFilename: credentialsPath,
      });

      console.log('✅ Google Cloud Vision client initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Google Cloud Vision client:', error);
      console.error('   Image OCR will not work, but DOCX and text extraction will continue to function');
      // Allow construction to continue for non-Vision use cases
    }
  }

  private initializeDocumentAIClient() {
    try {
      const credentialsPath = GOOGLE_CREDENTIALS_PATH;

      if (!credentialsPath) {
        console.warn('⚠️  GOOGLE_APPLICATION_CREDENTIALS not set - Document AI will not work');
        return;
      }

      console.log(`🔑 Initializing Google Document AI with credentials: ${credentialsPath}`);
      console.log(`   Project: ${config.googleCloudProjectId}, Location: ${config.googleDocumentAILocation}`);

      this.documentAIClient = new DocumentProcessorServiceClient({
        keyFilename: credentialsPath,
      });

      console.log('✅ Google Document AI client initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Google Document AI client:', error);
      console.error('   Scanned PDF OCR will fall back to Vision API');
    }
  }

  /**
   * Enhanced text extraction with preprocessing and multi-format support
   * - PDFs: Try direct text extraction first, fallback to OCR for scanned pages
   * - DOCX: Extract text directly using mammoth
   * - Images: Apply preprocessing then use Google Vision OCR
   * - Text: Direct extraction
   */
  async extractTextFromDocument(fileBuffer: Buffer, enablePreprocessing: boolean = true): Promise<OCRResult> {
    const startTime = Date.now();
    this.enablePreprocessing = enablePreprocessing;

    try {
      // Detect file type
      const fileTypeResult = this.detectFileType(fileBuffer);
      console.log(`✅ Detected file type: ${fileTypeResult.type} (${fileTypeResult.mimeType || 'N/A'})`);

      let result: OCRResult;

      switch (fileTypeResult.type) {
        case 'pdf':
          result = await this.extractFromPDF(fileBuffer);
          break;

        case 'docx':
          result = await this.extractFromDOCX(fileBuffer);
          break;

        case 'text':
          result = await this.extractFromText(fileBuffer);
          break;

        case 'image':
          result = await this.extractFromImage(fileBuffer);
          break;

        default:
          // Try image OCR as fallback
          console.warn('⚠️ Unknown file type, attempting image OCR...');
          result = await this.extractFromImage(fileBuffer);
          break;
      }

      // Add enhanced language detection
      if (result.success && result.fullText) {
        result.detectedLanguages = this.detectMultipleLanguages(result.fullText);
      }

      // Update processing time
      result.metadata.processingTime = Date.now() - startTime;
      return result;

    } catch (error) {
      console.error('❌ Document text extraction failed:', error);
      return {
        success: false,
        fullText: '',
        confidence: 0,
        language: 'en',
        blocks: [],
        metadata: {
          processingTime: Date.now() - startTime,
          apiProvider: 'Enhanced OCR',
          textLength: 0,
          preprocessingApplied: false
        },
        error: error instanceof Error ? error.message : 'Unknown extraction error'
      };
    }
  }

  /**
   * Detect file type from buffer content (enhanced with DOCX support)
   */
  private detectFileType(buffer: Buffer): FileTypeDetectionResult {
    // Check magic numbers (first bytes)
    if (buffer.length < 8) {
      return { type: 'unknown', confidence: 0.5 };
    }

    // PDF: starts with %PDF-
    if (buffer.toString('utf8', 0, 5) === '%PDF-') {
      return { type: 'pdf', mimeType: 'application/pdf', confidence: 1.0 };
    }

    // DOCX: ZIP format starting with PK (Office Open XML)
    if (buffer[0] === 0x50 && buffer[1] === 0x4B && buffer.length > 100) {
      // Check if it contains word/ directory (DOCX signature)
      const signature = buffer.toString('utf8', 0, Math.min(4000, buffer.length));
      if (signature.includes('word/') || signature.includes('[Content_Types].xml')) {
        return { type: 'docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', confidence: 1.0 };
      }
    }

    // PNG: starts with \x89PNG
    if (buffer[0] === 0x89 && buffer.toString('utf8', 1, 4) === 'PNG') {
      return { type: 'image', mimeType: 'image/png', confidence: 1.0 };
    }

    // JPEG: starts with \xFF\xD8\xFF
    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
      return { type: 'image', mimeType: 'image/jpeg', confidence: 1.0 };
    }

    // TIFF: starts with II (little-endian) or MM (big-endian)
    if ((buffer[0] === 0x49 && buffer[1] === 0x49) || (buffer[0] === 0x4D && buffer[1] === 0x4D)) {
      return { type: 'image', mimeType: 'image/tiff', confidence: 1.0 };
    }

    // GIF: starts with GIF87a or GIF89a
    if (buffer.toString('utf8', 0, 3) === 'GIF') {
      return { type: 'image', mimeType: 'image/gif', confidence: 1.0 };
    }

    // WebP: starts with RIFF....WEBP
    if (buffer.toString('utf8', 0, 4) === 'RIFF' && buffer.toString('utf8', 8, 12) === 'WEBP') {
      return { type: 'image', mimeType: 'image/webp', confidence: 1.0 };
    }

    // Plain text: check if mostly printable ASCII/UTF-8
    const sample = buffer.toString('utf8', 0, Math.min(1000, buffer.length));
    const printableRatio = (sample.match(/[\x20-\x7E\n\r\t\u0D00-\u0D7F]/g) || []).length / sample.length;

    if (printableRatio > 0.7) {
      return { type: 'text', mimeType: 'text/plain', confidence: printableRatio };
    }

    return { type: 'unknown', confidence: 0.3 };
  }

  /**
   * Extract text from PDF using Document AI as primary method
   * Falls back to pdfjs-dist for quick text extraction if Document AI unavailable
   */
  private async extractFromPDF(buffer: Buffer): Promise<OCRResult> {
    const startTime = Date.now();

    try {
      // Primary: Use Document AI for all PDFs (text-based and scanned)
      // Document AI handles both cases and provides better layout, entities, and confidence
      if (this.documentAIClient && config.googleDocumentAIProcessorId) {
        console.log('📄 Processing PDF with Document AI (supports both text and scanned)...');
        try {
          return await this.extractFromPDFWithDocumentAI(buffer);
        } catch (docAIError) {
          console.warn('⚠️  Document AI failed, falling back to pdfjs-dist:', (docAIError as Error).message);
          // Continue to fallback
        }
      } else {
        console.log('📄 Document AI not configured, using pdfjs-dist for text extraction...');
      }

      // Fallback 1: Try pdfjs-dist for text-based PDFs (fast but basic)
      try {
        const textResult = await this.extractPDFText(buffer);
        if (textResult && textResult.length > 50) {
          // Successfully extracted text
          console.log(`   ✅ pdfjs-dist extracted ${textResult.length} characters`);
          return {
            success: true,
            fullText: textResult,
            confidence: 0.95, // High confidence for direct text extraction
            language: this.detectLanguage(textResult).language,
            blocks: [],
            metadata: {
              processingTime: Date.now() - startTime,
              apiProvider: 'pdfjs-dist (direct text)',
              textLength: textResult.length
            }
          };
        }
      } catch (textError) {
        console.log('   PDF text extraction failed:', (textError as Error).message);
      }

      // Fallback 2: For scanned PDFs without Document AI, use pdf2pic + Vision API
      console.log('   📄 PDF appears to be scanned, using Vision API...');
      return await this.extractFromScannedPDF(buffer);
    } catch (error) {
      console.error('❌ PDF processing failed:', error);
      throw new Error(`PDF OCR failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract text from PDF using Google Document AI
   * This method processes PDFs directly without image conversion
   */
  private async extractFromPDFWithDocumentAI(buffer: Buffer): Promise<OCRResult> {
    const startTime = Date.now();

    try {
      if (!this.documentAIClient) {
        console.warn('⚠️  Document AI client not initialized, falling back to pdf2pic + Vision API');
        return await this.extractFromScannedPDF(buffer);
      }

      const projectId = config.googleCloudProjectId;
      const location = config.googleDocumentAILocation;

      // Build processor name
      let processorName: string;

      if (config.googleDocumentAIProcessorId) {
        // Use specific processor if configured
        processorName = `projects/${projectId}/locations/${location}/processors/${config.googleDocumentAIProcessorId}`;
        console.log(`   Using configured processor: ${config.googleDocumentAIProcessorId}`);
      } else {
        // Try to use a general OCR processor
        // Note: You may need to create a processor in Google Cloud Console first
        console.warn('⚠️  No Document AI processor configured. Please create one at:');
        console.warn('   https://console.cloud.google.com/ai/document-ai/processors');
        console.warn('   Falling back to pdf2pic + Vision API...');
        return await this.extractFromScannedPDF(buffer);
      }

      console.log(`📄 Processing PDF with Document AI (${location})...`);

      const request = {
        name: processorName,
        rawDocument: {
          content: buffer.toString('base64'),
          mimeType: 'application/pdf',
        },
      };

      const [result] = await this.documentAIClient.processDocument(request);
      const { document } = result;

      if (!document || !document.text) {
        console.warn('⚠️  No text extracted from PDF by Document AI');
        return {
          success: false,
          fullText: '',
          confidence: 0,
          language: 'en',
          blocks: [],
          metadata: {
            processingTime: Date.now() - startTime,
            apiProvider: 'Google Document AI (no text)',
            textLength: 0
          },
          error: 'No text extracted from document'
        };
      }

      const fullText = document.text;
      console.log(`   ✅ Document AI extracted ${fullText.length} characters`);

      // Calculate average confidence from pages
      let totalConfidence = 0;
      let confidenceCount = 0;

      if (document.pages) {
        for (const page of document.pages) {
          if (page.blocks) {
            for (const block of page.blocks) {
              if (block.layout?.confidence) {
                totalConfidence += block.layout.confidence;
                confidenceCount++;
              }
            }
          }
        }
      }

      const confidence = confidenceCount > 0
        ? totalConfidence / confidenceCount
        : 0.95; // Default high confidence for Document AI

      // Detect language
      const languageResult = this.detectLanguage(fullText);

      // Extract entities if available
      const entities: Array<{
        type: string;
        mentionText: string;
        confidence?: number;
      }> = [];

      if (document.entities && document.entities.length > 0) {
        console.log(`   📋 Found ${document.entities.length} entities`);
        for (const entity of document.entities) {
          if (entity.type && entity.mentionText) {
            entities.push({
              type: entity.type,
              mentionText: entity.mentionText,
              confidence: entity.confidence ?? undefined,
            });
          }
        }
      }

      console.log(`   Language: ${languageResult.language}, Confidence: ${(confidence * 100).toFixed(1)}%`);

      return {
        success: true,
        fullText,
        confidence,
        language: languageResult.language,
        blocks: [],
        pages: document.pages?.map((page, index) => ({
          pageNumber: index + 1,
          text: fullText, // Document AI provides full text, not per-page
          confidence: confidence,
          language: languageResult.language,
          blocks: []
        })),
        metadata: {
          processingTime: Date.now() - startTime,
          apiProvider: 'Google Document AI',
          textLength: fullText.length,
          totalPages: document.pages?.length || 1
        }
        // Note: Entities extracted: ${entities.length} (can be accessed separately if needed)
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('❌ Document AI processing failed:', errorMessage);

      // Check for specific errors
      if (errorMessage.includes('NOT_FOUND') || errorMessage.includes('Processor')) {
        console.error('   ℹ️  Processor not found. Please create a Document AI processor:');
        console.error('   1. Go to: https://console.cloud.google.com/ai/document-ai/processors');
        console.error('   2. Create a "Document OCR" processor');
        console.error('   3. Copy the processor ID and add to .env:');
        console.error('      GOOGLE_DOCUMENT_AI_PROCESSOR_ID=your-processor-id');
        console.error('   Falling back to pdf2pic + Vision API...');
      }

      // Fallback to pdf2pic + Vision API
      console.log('   Attempting fallback to pdf2pic + Vision API...');
      try {
        return await this.extractFromScannedPDF(buffer);
      } catch (fallbackError) {
        throw new Error(
          `Document AI failed: ${errorMessage}. ` +
          `Fallback also failed: ${fallbackError instanceof Error ? fallbackError.message : 'Unknown error'}`
        );
      }
    }
  }

  /**
   * Extract text directly from PDF using pdfjs-dist
   */
  private async extractPDFText(buffer: Buffer): Promise<string> {
    try {
      const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        standardFontDataUrl: undefined,
      });

      const pdf = await loadingTask.promise;
      const textParts: string[] = [];

      // Extract text from all pages
      for (let i = 1; i <= Math.min(pdf.numPages, 10); i++) {  // Limit to first 10 pages
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');
        textParts.push(pageText);
      }

      await pdf.destroy();
      return textParts.join('\n\n');
    } catch (error) {
      throw new Error(`PDF text extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Convert scanned PDF to images and run OCR with preprocessing
   * Note: Requires GraphicsMagick or ImageMagick to be installed on the system
   */
  private async extractFromScannedPDF(buffer: Buffer): Promise<OCRResult> {
    const startTime = Date.now();
    let preprocessingApplied = false;
    let preprocessingDetails: string[] = [];

    try {
      // Configure pdf2pic converter with higher quality
      const converter = fromBuffer(buffer, {
        density: 300, // Higher DPI for better quality
        saveFilename: 'temp-pdf-page',
        savePath: tmpdir(), // Use OS temp directory
        format: 'png',
        width: 3000, // Increased for better OCR
        height: 4000
      });

      // Convert first page - pdf2pic v3.x returns { name, page, path }
      const pageResult = await converter(1, { responseType: 'buffer' }) as any;

      console.log('📄 PDF conversion result:', {
        hasResult: !!pageResult,
        hasName: !!pageResult?.name,
        hasPath: !!pageResult?.path,
        hasBuffer: !!pageResult?.buffer,
        hasBase64: !!pageResult?.base64,
      });

      if (!pageResult) {
        throw new Error('Failed to convert PDF page to image');
      }

      console.log('📄 Converted PDF page to image, running OCR...');

      // pdf2pic returns either buffer, base64 string, or file path
      let imageBuffer: Buffer;
      if (pageResult.buffer) {
        // Direct buffer result
        imageBuffer = pageResult.buffer;
      } else if (pageResult.base64) {
        // Remove data URL prefix if present
        const base64Data = pageResult.base64.replace(/^data:image\/\w+;base64,/, '');
        imageBuffer = Buffer.from(base64Data, 'base64');
      } else if (pageResult.path) {
        // Fallback: read from file path
        const fs = await import('fs/promises');
        imageBuffer = await fs.readFile(pageResult.path);
        // Clean up temp file
        await fs.unlink(pageResult.path).catch(() => { });
      } else {
        throw new Error('PDF conversion did not return buffer, base64, or path');
      }

      console.log('📄 Image buffer ready, size:', imageBuffer.length);

      // Apply preprocessing if enabled
      if (this.enablePreprocessing) {
        console.log('📸 Applying preprocessing to PDF image...');
        const preprocessResult = await imagePreprocessor.autoPreprocess(imageBuffer);
        imageBuffer = preprocessResult.buffer;
        preprocessingApplied = true;
        preprocessingDetails = preprocessResult.appliedOperations;
        console.log(`✅ Preprocessing: ${preprocessingDetails.join(', ')}`);
      }

      // Run OCR on the image
      const ocrResult = await this.performOCRWithRetry(imageBuffer);

      return {
        success: true,
        fullText: ocrResult.fullText,
        confidence: ocrResult.confidence,
        language: ocrResult.language,
        blocks: ocrResult.blocks,
        metadata: {
          processingTime: Date.now() - startTime,
          apiProvider: 'pdf2pic + Google Cloud Vision',
          textLength: ocrResult.fullText.length,
          preprocessingApplied,
          preprocessingDetails: preprocessingApplied ? preprocessingDetails : undefined
        }
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('❌ Scanned PDF OCR failed:', errorMessage);

      // Check if it's a GraphicsMagick/ImageMagick missing error
      if (errorMessage.includes('EOF') || errorMessage.includes('ENOENT') || errorMessage.includes('spawn')) {
        throw new Error(
          'PDF image conversion failed. This feature requires GraphicsMagick or ImageMagick to be installed. ' +
          'For text-based PDFs, direct text extraction will be used instead. ' +
          'To enable scanned PDF OCR: Install GraphicsMagick (https://sourceforge.net/projects/graphicsmagick/) or ImageMagick.'
        );
      }

      throw new Error(`Scanned PDF processing failed: ${errorMessage}`);
    }
  }

  /**
   * Extract text from plain text file
   */
  private async extractFromText(buffer: Buffer): Promise<OCRResult> {
    const startTime = Date.now();

    try {
      // Try UTF-8 first, fallback to other encodings if needed
      let text = buffer.toString('utf8');

      // Validate UTF-8 decoding
      if (!this.isValidText(text)) {
        // Try Latin-1 as fallback
        text = buffer.toString('latin1');
      }

      const language = this.detectLanguage(text);

      return {
        success: true,
        fullText: text,
        confidence: 1.0, // Perfect confidence for direct text
        language: language.language,
        blocks: [],
        metadata: {
          processingTime: Date.now() - startTime,
          apiProvider: 'Direct text extraction',
          textLength: text.length
        }
      };

    } catch (error) {
      throw new Error(`Text extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract text from image using Google Cloud Vision API with preprocessing
   */
  private async extractFromImage(buffer: Buffer): Promise<OCRResult> {
    const startTime = Date.now();
    let preprocessingApplied = false;
    let preprocessingDetails: string[] = [];

    try {
      let imageBuffer = buffer;

      // Apply preprocessing if enabled and valid image
      if (this.enablePreprocessing && await imagePreprocessor.isValidImage(buffer)) {
        console.log('📸 Applying image preprocessing...');
        const preprocessResult = await imagePreprocessor.autoPreprocess(buffer);
        imageBuffer = preprocessResult.buffer;
        preprocessingApplied = true;
        preprocessingDetails = preprocessResult.appliedOperations;
        console.log(`✅ Preprocessing applied: ${preprocessingDetails.join(', ')}`);
      }

      const result = await this.performOCRWithRetry(imageBuffer);

      return {
        success: true,
        fullText: result.fullText,
        confidence: result.confidence,
        language: result.language,
        blocks: result.blocks,
        metadata: {
          processingTime: Date.now() - startTime,
          apiProvider: 'Google Cloud Vision',
          textLength: result.fullText.length,
          preprocessingApplied,
          preprocessingDetails: preprocessingApplied ? preprocessingDetails : undefined
        }
      };

    } catch (error) {
      throw new Error(`Image OCR failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract text from DOCX file
   */
  private async extractFromDOCX(buffer: Buffer): Promise<OCRResult> {
    const startTime = Date.now();

    try {
      console.log('📄 Extracting text from DOCX...');
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value;

      if (!text || text.trim().length === 0) {
        throw new Error('DOCX contains no extractable text');
      }

      const language = this.detectLanguage(text);

      return {
        success: true,
        fullText: text,
        confidence: 1.0, // Perfect confidence for direct text extraction
        language: language.language,
        blocks: [],
        metadata: {
          processingTime: Date.now() - startTime,
          apiProvider: 'Mammoth (DOCX)',
          textLength: text.length,
          preprocessingApplied: false
        }
      };

    } catch (error) {
      throw new Error(`DOCX extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Perform OCR with retry logic and Malayalam optimization
   */
  private async performOCRWithRetry(fileBuffer: Buffer): Promise<{
    fullText: string;
    confidence: number;
    language: 'en' | 'ml' | 'mixed';
    blocks: TextBlock[];
  }> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        if (!this.visionClient) {
          throw new Error('Google Cloud Vision client not initialized. Check GOOGLE_APPLICATION_CREDENTIALS.');
        }

        // Enhanced request with Malayalam-specific optimizations
        const request = {
          image: { content: fileBuffer.toString('base64') },
          features: [
            {
              type: 'TEXT_DETECTION' as const,
              maxResults: 50 // Increase results for better text extraction
            },
            {
              type: 'DOCUMENT_TEXT_DETECTION' as const // Better for dense text documents
            }
          ],
          imageContext: {
            languageHints: ['en', 'ml', 'hi'], // English, Malayalam, Hindi
            // No need for cropHints as we process full image
          }
        };

        const [result] = await this.visionClient.annotateImage(request);

        // Try DOCUMENT_TEXT_DETECTION first (better for text documents)
        let fullText = '';
        let detections: any[] = [];

        if (result.fullTextAnnotation && result.fullTextAnnotation.text) {
          // DOCUMENT_TEXT_DETECTION result - more accurate
          fullText = result.fullTextAnnotation.text;
          detections = result.fullTextAnnotation.pages?.flatMap(page =>
            page.blocks?.flatMap(block =>
              block.paragraphs?.flatMap(para => para.words || []) || []
            ) || []
          ) || [];
          console.log('📄 Using DOCUMENT_TEXT_DETECTION (high accuracy)');
        } else if (result.textAnnotations && result.textAnnotations.length > 0) {
          // Fallback to TEXT_DETECTION
          fullText = result.textAnnotations[0]?.description || '';
          detections = result.textAnnotations.slice(1);
          console.log('📄 Using TEXT_DETECTION (standard)');
        }

        if (!fullText || fullText.trim().length === 0) {
          throw new Error('No text detected in image');
        }

        const blocks = this.extractTextBlocks(detections);
        const confidence = this.calculateAverageConfidence(detections);
        const language = this.detectLanguage(fullText);

        console.log(`✅ OCR successful: ${fullText.length} chars, ${language.language} language, ${(confidence * 100).toFixed(1)}% confidence`);

        return {
          fullText,
          confidence,
          language: language.language,
          blocks
        };

      } catch (error) {
        lastError = error as Error;
        console.warn(`⚠️ OCR attempt ${attempt}/${this.maxRetries} failed:`, error);

        if (attempt < this.maxRetries) {
          await this.sleep(this.retryDelay * attempt); // Exponential backoff
        }
      }
    }

    throw lastError || new Error('OCR failed after all retry attempts');
  }

  private extractTextBlocks(annotations: any[]): TextBlock[] {
    return annotations.map(annotation => {
      const vertices = annotation.boundingPoly?.vertices || [];

      return {
        text: annotation.description || '',
        confidence: annotation.confidence || 0.8, // Default confidence if not provided
        boundingBox: vertices.length >= 4 ? {
          x: Math.min(...vertices.map((v: any) => v.x || 0)),
          y: Math.min(...vertices.map((v: any) => v.y || 0)),
          width: Math.max(...vertices.map((v: any) => v.x || 0)) - Math.min(...vertices.map((v: any) => v.x || 0)),
          height: Math.max(...vertices.map((v: any) => v.y || 0)) - Math.min(...vertices.map((v: any) => v.y || 0))
        } : undefined
      };
    });
  }

  private calculateAverageConfidence(detections: any[]): number {
    if (detections.length === 0) return 0;

    const confidences = detections
      .map(d => d.confidence)
      .filter(c => typeof c === 'number');

    if (confidences.length === 0) return 0.8; // Default confidence

    return confidences.reduce((sum, conf) => sum + conf, 0) / confidences.length;
  }

  /**
   * Detect primary language in text (English, Malayalam, or Mixed)
   */
  detectLanguage(text: string): LanguageDetectionResult {
    // Malayalam Unicode range: 0x0D00-0x0D7F
    const malayalamRegex = /[\u0D00-\u0D7F]/g;
    const englishRegex = /[a-zA-Z]/g;

    const malayalamMatches = (text.match(malayalamRegex) || []).length;
    const englishMatches = (text.match(englishRegex) || []).length;
    const total = malayalamMatches + englishMatches;

    if (total === 0) {
      return {
        language: 'en',
        confidence: 0.5,
        malayalamRatio: 0,
        englishRatio: 0,
        totalCharacters: text.length
      };
    }

    const malayalamRatio = malayalamMatches / total;
    const englishRatio = englishMatches / total;

    let language: 'en' | 'ml' | 'mixed';
    let confidence: number;

    if (malayalamRatio > 0.7) {
      language = 'ml';
      confidence = malayalamRatio;
    } else if (malayalamRatio < 0.2) {
      language = 'en';
      confidence = englishRatio;
    } else {
      language = 'mixed';
      confidence = 0.8; // High confidence for mixed detection
    }

    return {
      language,
      confidence,
      malayalamRatio,
      englishRatio,
      totalCharacters: text.length
    };
  }

  /**
   * Detect multiple languages with confidence scores
   */
  private detectMultipleLanguages(text: string): LanguageDetectionDetail[] {
    const languages: LanguageDetectionDetail[] = [];

    // Malayalam detection
    const malayalamMatches = (text.match(/[\u0D00-\u0D7F]/g) || []).length;
    if (malayalamMatches > 0) {
      const malayalamRatio = malayalamMatches / text.length;
      languages.push({
        language: 'ml',
        script: 'Malayalam',
        confidence: Math.min(malayalamRatio * 2, 1.0) // Boost confidence
      });
    }

    // English detection
    const englishMatches = (text.match(/[a-zA-Z]/g) || []).length;
    if (englishMatches > 0) {
      const englishRatio = englishMatches / text.length;
      languages.push({
        language: 'en',
        script: 'Latin',
        confidence: Math.min(englishRatio * 1.5, 1.0)
      });
    }

    // Hindi/Devanagari detection (bonus)
    const hindiMatches = (text.match(/[\u0900-\u097F]/g) || []).length;
    if (hindiMatches > 0) {
      const hindiRatio = hindiMatches / text.length;
      languages.push({
        language: 'hi',
        script: 'Devanagari',
        confidence: Math.min(hindiRatio * 2, 1.0)
      });
    }

    // Sort by confidence
    return languages.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Validate that extracted text is meaningful (not garbage)
   */
  private isValidText(text: string): boolean {
    if (!text || text.length < 10) return false;
    if (text.length > 1000000) return false; // Suspiciously long

    // Check for reasonable character distribution
    // Allow English letters, Malayalam, numbers, common punctuation, whitespace
    const validChars = text.match(/[a-zA-Z\u0D00-\u0D7F0-9\s.,!?;:()\-—–\n\r\t]/g) || [];
    const validRatio = validChars.length / text.length;

    // At least 60% should be valid characters
    return validRatio > 0.6;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Extract text from multiple pages (for multi-page PDFs) with retry logic
   */
  async extractTextFromPages(pageBuffers: Buffer[]): Promise<OCRResult[]> {
    const results: OCRResult[] = [];

    for (let i = 0; i < pageBuffers.length; i++) {
      console.log(`📄 Processing page ${i + 1}/${pageBuffers.length}...`);

      // Try to extract with retry on failure
      let pageResult: OCRResult | null = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          pageResult = await this.extractTextFromDocument(pageBuffers[i]);
          if (pageResult.success) break;
        } catch (error) {
          console.warn(`⚠️ Page ${i + 1} attempt ${attempt} failed:`, error);
          if (attempt === 2) {
            // Create failed result
            pageResult = {
              success: false,
              fullText: '',
              confidence: 0,
              language: 'en',
              blocks: [],
              metadata: {
                processingTime: 0,
                apiProvider: 'Enhanced OCR',
                textLength: 0
              },
              error: `Page ${i + 1} extraction failed`
            };
          }
        }
      }

      if (pageResult) {
        results.push(pageResult);
      }
    }

    return results;
  }

  /**
   * Combine OCR results from multiple pages with page-level tracking
   */
  combineOCRResults(results: OCRResult[]): OCRResult {
    const successful = results.filter(r => r.success);

    if (successful.length === 0) {
      return {
        success: false,
        fullText: '',
        confidence: 0,
        language: 'en',
        blocks: [],
        pages: [],
        metadata: {
          processingTime: 0,
          apiProvider: 'Enhanced OCR',
          textLength: 0,
          totalPages: results.length,
          preprocessingApplied: false
        },
        error: 'All page extraction attempts failed'
      };
    }

    const fullText = successful.map(r => r.fullText).join('\n\n');
    const averageConfidence = successful.reduce((sum, r) => sum + r.confidence, 0) / successful.length;
    const totalProcessingTime = results.reduce((sum, r) => sum + r.metadata.processingTime, 0);
    const allBlocks = successful.flatMap(r => r.blocks);

    // Create page-level results
    const pages: OCRPageResult[] = results.map((result, index) => ({
      pageNumber: index + 1,
      text: result.fullText,
      confidence: result.confidence,
      language: result.language,
      blocks: result.blocks,
      metadata: {
        processingTime: result.metadata.processingTime,
        textLength: result.fullText.length
      }
    }));

    // Determine primary language
    const languageDetection = this.detectLanguage(fullText);
    const detectedLanguages = this.detectMultipleLanguages(fullText);

    // Check if preprocessing was applied to any page
    const preprocessingApplied = results.some(r => r.metadata.preprocessingApplied);

    return {
      success: true,
      fullText,
      confidence: averageConfidence,
      language: languageDetection.language,
      blocks: allBlocks,
      pages,
      detectedLanguages,
      metadata: {
        processingTime: totalProcessingTime,
        apiProvider: 'Enhanced OCR (multi-page)',
        textLength: fullText.length,
        totalPages: results.length,
        preprocessingApplied
      }
    };
  }

  /**
   * Process multi-page PDF via image conversion with preprocessing
   */
  async extractFromMultiPagePDF(buffer: Buffer, maxPages: number = 10): Promise<OCRResult> {
    const startTime = Date.now();
    let preprocessingApplied = false;

    try {
      console.log('📄 Multi-page PDF - converting pages to images for OCR...');

      const converter = fromBuffer(buffer, {
        density: 300, // Higher quality
        saveFilename: 'temp-pdf-page',
        savePath: tmpdir(),
        format: 'png',
        width: 3000,
        height: 4000
      });

      const pageResults: OCRResult[] = [];
      console.log(`🔄 Processing up to ${maxPages} pages...`);

      for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
        try {
          console.log(`📄 Processing page ${pageNum}/${maxPages}...`);
          const pageImage = await converter(pageNum, { responseType: 'buffer' });

          if (pageImage && pageImage.buffer) {
            let imageBuffer = pageImage.buffer as Buffer;

            // Apply preprocessing if enabled
            if (this.enablePreprocessing) {
              const preprocessResult = await imagePreprocessor.autoPreprocess(imageBuffer);
              imageBuffer = preprocessResult.buffer;
              preprocessingApplied = true;
              console.log(`✅ Page ${pageNum} preprocessed: ${preprocessResult.appliedOperations.join(', ')}`);
            }

            const ocrResult = await this.performOCRWithRetry(imageBuffer);
            pageResults.push({
              success: true,
              fullText: ocrResult.fullText,
              confidence: ocrResult.confidence,
              language: ocrResult.language,
              blocks: ocrResult.blocks,
              metadata: {
                processingTime: 0,
                apiProvider: 'Google Cloud Vision',
                textLength: ocrResult.fullText.length,
                preprocessingApplied
              }
            });
          }
        } catch (error) {
          console.error(`⚠️ Failed to process page ${pageNum} (likely end of document):`, error);
          // Return partial results - don't fail completely
          break;
        }
      }

      if (pageResults.length === 0) {
        throw new Error('Failed to extract text from any page');
      }

      console.log(`✅ Successfully processed ${pageResults.length} pages`);
      const result = this.combineOCRResults(pageResults);

      // Update metadata
      result.metadata.preprocessingApplied = preprocessingApplied;

      return result;

    } catch (error) {
      console.error('❌ Multi-page PDF processing failed:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const ocrService = new OCRService();
