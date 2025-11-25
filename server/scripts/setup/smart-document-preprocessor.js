#!/usr/bin/env node

/**
 * Smart Document Preprocessor
 * Handles both text-based and image-based documents intelligently
 *
 * Flow:
 * 1. Detect document type (text-based vs image-based)
 * 2. Text PDFs → Direct text extraction
 * 3. Image/Scanned PDFs → Convert to images → OCR
 * 4. Combined text → Classification & Entity Extraction
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFParser from 'pdf2pic';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SmartDocumentPreprocessor {
  constructor() {
    this.tempDir = path.join(__dirname, 'temp-processing');
    this.ensureTempDir();
  }

  ensureTempDir() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  /**
   * Main preprocessing pipeline
   */
  async processDocument(fileBuffer, filename, mimeType) {
    console.log(`🔄 Processing: ${filename} (${mimeType})`);

    const result = {
      filename,
      mimeType,
      processingMethod: null,
      extractedText: '',
      confidence: 0,
      images: [],
      errors: [],
      processingTime: Date.now()
    };

    try {
      if (mimeType === 'application/pdf') {
        return await this.processPDF(fileBuffer, filename, result);
      } else if (mimeType.startsWith('image/')) {
        return await this.processImage(fileBuffer, filename, result);
      } else if (mimeType === 'text/plain' || mimeType.includes('text')) {
        return await this.processTextFile(fileBuffer, filename, result);
      } else {
        throw new Error(`Unsupported file type: ${mimeType}`);
      }
    } catch (error) {
      result.errors.push(error.message);
      console.error(`❌ Processing failed for ${filename}:`, error.message);
      return result;
    } finally {
      result.processingTime = Date.now() - result.processingTime;
    }
  }

  /**
   * Smart PDF Processing - tries text extraction first, then OCR
   */
  async processPDF(fileBuffer, filename, result) {
    console.log('   📄 PDF detected - trying smart processing...');

    // Step 1: Try direct text extraction first
    try {
      const textResult = await this.extractTextFromPDF(fileBuffer);

      if (textResult.text && textResult.text.trim().length > 50) {
        console.log('   ✅ Text-based PDF - direct extraction successful');
        result.processingMethod = 'direct_text_extraction';
        result.extractedText = textResult.text;
        result.confidence = 0.95; // High confidence for direct text
        return result;
      } else {
        console.log('   📸 Text extraction minimal - trying OCR approach...');
      }
    } catch (error) {
      console.log('   ⚠️ Direct text extraction failed - trying OCR approach...');
      result.errors.push(`Text extraction failed: ${error.message}`);
    }

    // Step 2: Convert PDF to images and apply OCR
    try {
      const images = await this.convertPDFToImages(fileBuffer, filename);
      result.images = images;

      let combinedText = '';
      let totalConfidence = 0;
      let validPages = 0;

      for (const imagePath of images) {
        const ocrResult = await this.performOCR(imagePath);
        if (ocrResult.text && ocrResult.text.trim().length > 10) {
          combinedText += ocrResult.text + '\\n\\n';
          totalConfidence += ocrResult.confidence;
          validPages++;
        }
      }

      if (validPages > 0) {
        result.processingMethod = 'pdf_to_image_ocr';
        result.extractedText = combinedText.trim();
        result.confidence = totalConfidence / validPages;
        console.log(`   ✅ OCR successful - extracted text from ${validPages} pages`);
      } else {
        throw new Error('OCR failed to extract meaningful text');
      }

    } catch (error) {
      result.errors.push(`OCR processing failed: ${error.message}`);
      console.log('   ❌ OCR processing failed');
    }

    return result;
  }

  /**
   * Direct text extraction from PDF
   */
  async extractTextFromPDF(fileBuffer) {
    try {
      // Using pdf-parse for direct text extraction
      const pdfParse = await import('pdf-parse');
      const data = await pdfParse.default(fileBuffer);

      return {
        text: data.text,
        pages: data.numpages,
        info: data.info
      };
    } catch (error) {
      throw new Error(`PDF text extraction failed: ${error.message}`);
    }
  }

  /**
   * Convert PDF pages to images for OCR
   */
  async convertPDFToImages(fileBuffer, filename) {
    const pdfPath = path.join(this.tempDir, `${filename}_${Date.now()}.pdf`);
    fs.writeFileSync(pdfPath, fileBuffer);

    try {
      // Using pdf2pic to convert PDF to images
      const convert = PDFParser.fromPath(pdfPath, {
        density: 300,           // Higher DPI for better OCR
        saveFilename: "page",
        savePath: this.tempDir,
        format: "png",
        width: 2000,            // High resolution
        height: 2000
      });

      const results = await convert.bulk(-1); // Convert all pages

      const imagePaths = results.map(result => result.path);
      console.log(`   📸 Converted PDF to ${imagePaths.length} images`);

      return imagePaths;
    } catch (error) {
      throw new Error(`PDF to image conversion failed: ${error.message}`);
    } finally {
      // Clean up PDF file
      if (fs.existsSync(pdfPath)) {
        fs.unlinkSync(pdfPath);
      }
    }
  }

  /**
   * Process image files directly
   */
  async processImage(fileBuffer, filename, result) {
    console.log('   🖼️ Image detected - applying OCR...');

    const imagePath = path.join(this.tempDir, `${filename}_${Date.now()}`);
    fs.writeFileSync(imagePath, fileBuffer);

    try {
      const ocrResult = await this.performOCR(imagePath);

      result.processingMethod = 'direct_image_ocr';
      result.extractedText = ocrResult.text;
      result.confidence = ocrResult.confidence;
      result.images = [imagePath];

      console.log('   ✅ Image OCR successful');
      return result;
    } finally {
      // Clean up image file
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
  }

  /**
   * Process text files directly
   */
  async processTextFile(fileBuffer, filename, result) {
    console.log('   📝 Text file detected - direct processing...');

    result.processingMethod = 'direct_text_file';
    result.extractedText = fileBuffer.toString('utf-8');
    result.confidence = 0.99; // Perfect confidence for text files

    console.log('   ✅ Text file processed successfully');
    return result;
  }

  /**
   * Perform OCR on image using Google Cloud Vision
   */
  async performOCR(imagePath) {
    const { OCRService } = await import('./src/services/ai/ocr.js');
    const ocrService = new OCRService();

    const imageBuffer = fs.readFileSync(imagePath);
    const mimeType = this.getMimeTypeFromPath(imagePath);

    const result = await ocrService.extractText(imageBuffer, mimeType, {
      languageHints: ['en', 'ml'],
      maxFileSize: 10 * 1024 * 1024
    });

    return {
      text: result.text || '',
      confidence: result.confidence || 0,
      language: result.language || 'en'
    };
  }

  /**
   * Get MIME type from file path
   */
  getMimeTypeFromPath(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.tiff': 'image/tiff',
      '.bmp': 'image/bmp'
    };
    return mimeTypes[ext] || 'image/jpeg';
  }

  /**
   * Clean up temporary files
   */
  cleanup() {
    try {
      if (fs.existsSync(this.tempDir)) {
        const files = fs.readdirSync(this.tempDir);
        files.forEach(file => {
          const filePath = path.join(this.tempDir, file);
          fs.unlinkSync(filePath);
        });
        fs.rmdirSync(this.tempDir);
      }
    } catch (error) {
      console.warn('⚠️ Cleanup warning:', error.message);
    }
  }

  /**
   * Complete document processing pipeline
   */
  async processDocumentComplete(fileBuffer, filename, mimeType, userId = 'system') {
    console.log('🚀 Starting complete document processing pipeline...');
    console.log('================================================');

    const startTime = Date.now();

    // Step 1: Smart Preprocessing
    console.log('Step 1: Smart Document Preprocessing...');
    const preprocessResult = await this.processDocument(fileBuffer, filename, mimeType);

    if (!preprocessResult.extractedText || preprocessResult.extractedText.length < 10) {
      console.log('❌ No text extracted - cannot proceed with AI processing');
      return {
        success: false,
        error: 'No text content could be extracted from document',
        preprocessResult,
        processingTime: Date.now() - startTime
      };
    }

    console.log(`✅ Text extracted (${preprocessResult.extractedText.length} chars)`);
    console.log(`   Method: ${preprocessResult.processingMethod}`);
    console.log(`   Confidence: ${(preprocessResult.confidence * 100).toFixed(1)}%`);

    // Step 2: Document Classification
    console.log('\\nStep 2: Document Classification...');
    let classification = null;
    try {
      const { ClassificationService } = await import('./src/services/ai/classifier.js');
      const classifier = new ClassificationService();

      const detectedLanguage = this.detectLanguage(preprocessResult.extractedText);
      classification = await classifier.classifyDocument(preprocessResult.extractedText, detectedLanguage);

      console.log(`✅ Classification: ${classification.category} (${(classification.confidence * 100).toFixed(1)}%)`);
      console.log(`   Department: ${classification.department}`);
    } catch (error) {
      console.log(`⚠️ Classification failed: ${error.message}`);
    }

    // Step 3: Entity Extraction
    console.log('\\nStep 3: Entity Extraction...');
    let entities = null;
    try {
      const { EntityExtractionService } = await import('./src/services/ai/extractor.js');
      const extractor = new EntityExtractionService();

      entities = await extractor.extractEntities(
        preprocessResult.extractedText,
        classification?.category || 'OPERATIONAL',
        classification?.language || 'en'
      );

      console.log(`✅ Entities extracted: ${entities.entities?.length || 0}`);
      console.log(`   Amounts: ${entities.amounts?.length || 0}`);
      console.log(`   Dates: ${entities.dates?.length || 0}`);
      console.log(`   Locations: ${entities.locations?.length || 0}`);
    } catch (error) {
      console.log(`⚠️ Entity extraction failed: ${error.message}`);
    }

    // Step 4: Priority Calculation
    console.log('\\nStep 4: Priority Calculation...');
    let priority = 5; // Default
    try {
      if (classification) {
        priority = this.calculatePriority(classification, entities, preprocessResult.extractedText);
        console.log(`✅ Priority calculated: ${priority}/10`);
      }
    } catch (error) {
      console.log(`⚠️ Priority calculation failed: ${error.message}`);
    }

    const totalTime = Date.now() - startTime;
    console.log(`\\n🎯 Complete processing finished in ${totalTime}ms`);

    return {
      success: true,
      document: {
        filename,
        originalMimeType: mimeType,
        processingMethod: preprocessResult.processingMethod,
        extractedText: preprocessResult.extractedText,
        textConfidence: preprocessResult.confidence,
        classification,
        entities,
        priority,
        language: classification?.language || 'en',
        processingTime: totalTime,
        userId
      },
      preprocessResult,
      errors: preprocessResult.errors
    };
  }

  detectLanguage(text) {
    const malayalamPattern = /[\\u0D00-\\u0D7F]/;
    return malayalamPattern.test(text) ? 'ml' : 'en';
  }

  calculatePriority(classification, entities, text) {
    let score = 5;

    // Category-based priority
    const categoryScores = {
      'SAFETY': 9,
      'FINANCIAL': 7,
      'REGULATORY': 8,
      'ENGINEERING': 6,
      'MAINTENANCE': 6,
      'HR': 5,
      'LEGAL': 7,
      'OPERATIONAL': 4
    };

    score = categoryScores[classification.category] || 5;

    // Confidence modifier
    if (classification.confidence > 0.9) score += 1;
    if (classification.confidence < 0.7) score -= 1;

    // Urgency keywords
    const urgencyKeywords = ['urgent', 'emergency', 'critical', 'immediate', 'asap', 'priority'];
    const hasUrgency = urgencyKeywords.some(keyword =>
      text.toLowerCase().includes(keyword)
    );
    if (hasUrgency) score += 2;

    return Math.min(Math.max(score, 1), 10);
  }
}

export { SmartDocumentPreprocessor };

// CLI Test Interface
async function testPreprocessor() {
  if (process.argv.includes('--test')) {
    const preprocessor = new SmartDocumentPreprocessor();

    console.log('🧪 Smart Document Preprocessor Test');
    console.log('===================================');

    // Test with a sample file
    const testFiles = [
      '../data/sample-documents/financial/alter.pdf',
      '../data/sample-documents/test-images' // Look for images
    ];

    for (const testPath of testFiles) {
      const fullPath = path.resolve(__dirname, testPath);

      if (fs.existsSync(fullPath)) {
        if (fs.statSync(fullPath).isDirectory()) {
          // Test images in directory
          const imageFiles = fs.readdirSync(fullPath)
            .filter(f => /\\.(jpg|jpeg|png|tiff|bmp)$/i.test(f))
            .slice(0, 2);

          for (const imageFile of imageFiles) {
            const imagePath = path.join(fullPath, imageFile);
            const buffer = fs.readFileSync(imagePath);
            const mimeType = preprocessor.getMimeTypeFromPath(imagePath);

            const result = await preprocessor.processDocumentComplete(
              buffer, imageFile, mimeType
            );

            console.log('\\n' + '='.repeat(50));
            console.log(`📁 Test Result for: ${imageFile}`);
            console.log(`✅ Success: ${result.success}`);
            if (result.document) {
              console.log(`📊 Method: ${result.document.processingMethod}`);
              console.log(`📊 Text Length: ${result.document.extractedText.length}`);
              console.log(`📊 Category: ${result.document.classification?.category}`);
              console.log(`📊 Priority: ${result.document.priority}/10`);
            }
          }
        } else {
          // Test single file
          const buffer = fs.readFileSync(fullPath);
          const filename = path.basename(fullPath);
          const mimeType = filename.endsWith('.pdf') ? 'application/pdf' : 'text/plain';

          const result = await preprocessor.processDocumentComplete(
            buffer, filename, mimeType
          );

          console.log('\\n' + '='.repeat(50));
          console.log(`📁 Test Result for: ${filename}`);
          console.log(`✅ Success: ${result.success}`);
          if (result.document) {
            console.log(`📊 Method: ${result.document.processingMethod}`);
            console.log(`📊 Text Length: ${result.document.extractedText.length}`);
            console.log(`📊 Category: ${result.document.classification?.category}`);
            console.log(`📊 Priority: ${result.document.priority}/10`);
          }
        }
      }
    }

    preprocessor.cleanup();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  testPreprocessor().catch(console.error);
}
