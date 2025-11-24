import {
  ClassificationResult,
  DocumentProcessingResult,
  EntityExtractionResult,
  KMRLDocumentCategory,
  OCRResult,
  PriorityCalculationResult,
  ProcessingOptions
} from '../types/ai.types';

import { classificationService } from './classificationService';
import { entityExtractionService } from './entityExtractionService';
import { ocrService } from './ocrService';
import { priorityCalculationService } from './priorityCalculationService';

/**
 * Main AI Processing Service
 * Orchestrates all AI services for complete document processing pipeline
 */
export class AIProcessingService {
  private processingQueue: Map<string, Promise<DocumentProcessingResult>> = new Map();

  /**
   * Process a document through the complete AI pipeline
   * OCR → Classification → Entity Extraction → Priority Calculation
   */
  async processDocument(
    fileBuffer: Buffer,
    documentId: string,
    options: ProcessingOptions = {}
  ): Promise<DocumentProcessingResult> {
    const startTime = Date.now();

    try {
      // Check if already processing
      if (this.processingQueue.has(documentId)) {
        return await this.processingQueue.get(documentId)!;
      }

      // Start processing pipeline
      const processingPromise = this.executeProcessingPipeline(fileBuffer, documentId, options);
      this.processingQueue.set(documentId, processingPromise);

      const result = await processingPromise;

      // Clean up queue
      this.processingQueue.delete(documentId);

      return result;

    } catch (error) {
      this.processingQueue.delete(documentId);
      console.error('Document processing failed:', error);

      return {
        ocr: this.getFailedOCRResult(error),
        classification: this.getFailedClassificationResult(error),
        entities: this.getFailedEntityResult(error),
        priority: this.getFailedPriorityResult(error),
        processingTime: Date.now() - startTime,
        success: false,
        documentId
      };
    }
  }

  private async executeProcessingPipeline(
    fileBuffer: Buffer,
    documentId: string,
    options: ProcessingOptions
  ): Promise<DocumentProcessingResult> {
    const startTime = Date.now();

    // Step 1: OCR - Extract text from document
    console.log(`[${documentId}] Starting OCR processing...`);
    const ocrResult = await ocrService.extractTextFromDocument(fileBuffer);

    if (!ocrResult.success || !ocrResult.fullText) {
      throw new Error(`OCR failed: ${ocrResult.error}`);
    }

    console.log(`[${documentId}] OCR completed. Text length: ${ocrResult.fullText.length}, Language: ${ocrResult.language}`);

    // Step 2: Classification - Determine document category
    let classificationResult: ClassificationResult;
    if (options.classify !== false) {
      console.log(`[${documentId}] Starting document classification...`);
      classificationResult = await classificationService.classifyDocument(
        ocrResult.fullText,
        ocrResult.language
      );
      console.log(`[${documentId}] Classification completed. Category: ${classificationResult.category}, Confidence: ${classificationResult.confidence}`);
    } else {
      classificationResult = this.getSkippedClassificationResult();
    }

    // Step 3: Entity Extraction - Extract structured information
    let entityResult: EntityExtractionResult;
    if (options.extractEntities !== false && classificationResult.success) {
      console.log(`[${documentId}] Starting entity extraction...`);
      entityResult = await entityExtractionService.extractEntities(
        ocrResult.fullText,
        classificationResult.category,
        ocrResult.language
      );
      console.log(`[${documentId}] Entity extraction completed. Found: ${entityResult.entities.dates.length} dates, ${entityResult.entities.amounts.length} amounts, ${entityResult.entities.locations.length} locations`);
    } else {
      entityResult = this.getSkippedEntityResult();
    }

    // Step 4: Priority Calculation - Calculate document priority
    let priorityResult: PriorityCalculationResult;
    if (options.priority !== false && classificationResult.success && entityResult.success) {
      console.log(`[${documentId}] Starting priority calculation...`);
      priorityResult = await priorityCalculationService.calculatePriority(
        classificationResult.category,
        entityResult.entities,
        ocrResult.fullText
      );
      console.log(`[${documentId}] Priority calculation completed. Priority: ${priorityResult.priority}/10`);
    } else {
      priorityResult = this.getSkippedPriorityResult(classificationResult.category);
    }

    const processingTime = Date.now() - startTime;
    console.log(`[${documentId}] Complete processing pipeline finished in ${processingTime}ms`);

    return {
      ocr: ocrResult,
      classification: classificationResult,
      entities: entityResult,
      priority: priorityResult,
      processingTime,
      success: true,
      documentId
    };
  }

  /**
   * Process only OCR for a document
   */
  async processOCROnly(fileBuffer: Buffer): Promise<OCRResult> {
    return await ocrService.extractTextFromDocument(fileBuffer);
  }

  /**
   * Process only classification for extracted text
   */
  async processClassificationOnly(
    text: string,
    language?: 'en' | 'ml' | 'mixed'
  ): Promise<ClassificationResult> {
    return await classificationService.classifyDocument(text, language);
  }

  /**
   * Process only entity extraction for classified text
   */
  async processEntityExtractionOnly(
    text: string,
    category: KMRLDocumentCategory,
    language?: 'en' | 'ml' | 'mixed'
  ): Promise<EntityExtractionResult> {
    return await entityExtractionService.extractEntities(text, category, language);
  }

  /**
   * Process only priority calculation for extracted entities
   */
  async processPriorityOnly(
    category: KMRLDocumentCategory,
    entities: any,
    text?: string
  ): Promise<PriorityCalculationResult> {
    return await priorityCalculationService.calculatePriority(category, entities, text);
  }

  /**
   * Process multiple documents in batch
   */
  async processBatch(
    documents: Array<{
      id: string;
      buffer: Buffer;
      options?: ProcessingOptions;
    }>,
    concurrency: number = 3
  ): Promise<Array<{ id: string; result: DocumentProcessingResult }>> {
    const results: Array<{ id: string; result: DocumentProcessingResult }> = [];
    const batches: Array<Array<typeof documents[0]>> = [];

    // Split into batches
    for (let i = 0; i < documents.length; i += concurrency) {
      batches.push(documents.slice(i, i + concurrency));
    }

    // Process each batch
    for (const batch of batches) {
      const batchResults = await Promise.allSettled(
        batch.map(async doc => ({
          id: doc.id,
          result: await this.processDocument(doc.buffer, doc.id, doc.options)
        }))
      );

      // Add successful results
      batchResults.forEach(result => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          console.error('Batch processing failed for document:', result.reason);
        }
      });
    }

    return results;
  }

  /**
   * Get processing status for a document
   */
  getProcessingStatus(documentId: string): 'processing' | 'completed' | 'not_found' {
    if (this.processingQueue.has(documentId)) {
      return 'processing';
    }
    // In a real implementation, you might check a cache or database
    return 'not_found';
  }

  /**
   * Cancel processing for a document (if possible)
   */
  cancelProcessing(documentId: string): boolean {
    if (this.processingQueue.has(documentId)) {
      this.processingQueue.delete(documentId);
      return true;
    }
    return false;
  }

  /**
   * Get health status of all AI services
   */
  async getHealthStatus(): Promise<{
    overall: 'healthy' | 'degraded' | 'unhealthy';
    services: {
      ocr: boolean;
      classification: boolean;
      entityExtraction: boolean;
      priorityCalculation: boolean;
    };
    errors: string[];
  }> {
    const errors: string[] = [];
    const services = {
      ocr: true,
      classification: true,
      entityExtraction: true,
      priorityCalculation: true
    };

    // Test OCR service
    try {
      // Create a small test image buffer (1x1 white pixel)
      const testBuffer = Buffer.from([0xFF, 0xFF, 0xFF]);
      await ocrService.extractTextFromDocument(testBuffer);
    } catch (error) {
      services.ocr = false;
      errors.push(`OCR service error: ${error}`);
    }

    // Test classification service
    try {
      await classificationService.classifyDocument('test document content');
    } catch (error) {
      services.classification = false;
      errors.push(`Classification service error: ${error}`);
    }

    // Test entity extraction service
    try {
      await entityExtractionService.extractEntities(
        'test document content',
        KMRLDocumentCategory.OPERATIONAL
      );
    } catch (error) {
      services.entityExtraction = false;
      errors.push(`Entity extraction service error: ${error}`);
    }

    // Test priority calculation service
    try {
      await priorityCalculationService.calculatePriority(
        KMRLDocumentCategory.OPERATIONAL,
        {
          dates: [],
          amounts: [],
          locations: [],
          persons: [],
          referenceNumbers: [],
          departments: [],
          urgencyKeywords: []
        }
      );
    } catch (error) {
      services.priorityCalculation = false;
      errors.push(`Priority calculation service error: ${error}`);
    }

    // Determine overall health
    const healthyServices = Object.values(services).filter(healthy => healthy).length;
    let overall: 'healthy' | 'degraded' | 'unhealthy';

    if (healthyServices === 4) {
      overall = 'healthy';
    } else if (healthyServices >= 2) {
      overall = 'degraded';
    } else {
      overall = 'unhealthy';
    }

    return {
      overall,
      services,
      errors
    };
  }

  /**
   * Clear processing queue (useful for shutdown or reset)
   */
  clearQueue(): void {
    this.processingQueue.clear();
  }

  /**
   * Get current processing queue size
   */
  getQueueSize(): number {
    return this.processingQueue.size;
  }

  // Helper methods for failed/skipped results
  private getFailedOCRResult(error: any): OCRResult {
    return {
      success: false,
      fullText: '',
      confidence: 0,
      language: 'en',
      blocks: [],
      metadata: {
        processingTime: 0,
        apiProvider: 'Google Cloud Vision',
        textLength: 0
      },
      error: error instanceof Error ? error.message : 'OCR processing failed'
    };
  }

  private getFailedClassificationResult(error: any): ClassificationResult {
    return {
      success: false,
      category: KMRLDocumentCategory.OPERATIONAL,
      subcategory: 'unknown',
      confidence: 0,
      reasoning: 'Classification failed',
      metadata: {
        processingTime: 0,
        textLength: 0,
        language: 'en'
      },
      error: error instanceof Error ? error.message : 'Classification processing failed'
    };
  }

  private getFailedEntityResult(error: any): EntityExtractionResult {
    return {
      success: false,
      entities: {
        dates: [],
        amounts: [],
        locations: [],
        persons: [],
        referenceNumbers: [],
        departments: [],
        urgencyKeywords: []
      },
      metadata: {
        processingTime: 0,
        textLength: 0,
        language: 'en'
      },
      error: error instanceof Error ? error.message : 'Entity extraction failed'
    };
  }

  private getFailedPriorityResult(error: any): PriorityCalculationResult {
    return {
      success: false,
      priority: 5,
      reasoning: 'Priority calculation failed, using default',
      factors: {
        urgencyKeywords: [],
        hasDeadline: false,
        documentCategory: KMRLDocumentCategory.OPERATIONAL,
        safetyRelated: false,
        regulatoryCompliance: false
      },
      metadata: {
        processingTime: 0,
        baseScore: 5,
        adjustments: []
      },
      error: error instanceof Error ? error.message : 'Priority calculation failed'
    };
  }

  private getSkippedClassificationResult(): ClassificationResult {
    return {
      success: true,
      category: KMRLDocumentCategory.OPERATIONAL,
      subcategory: 'general',
      confidence: 0.5,
      reasoning: 'Classification skipped by request',
      metadata: {
        processingTime: 0,
        textLength: 0,
        language: 'en'
      }
    };
  }

  private getSkippedEntityResult(): EntityExtractionResult {
    return {
      success: true,
      entities: {
        dates: [],
        amounts: [],
        locations: [],
        persons: [],
        referenceNumbers: [],
        departments: [],
        urgencyKeywords: []
      },
      metadata: {
        processingTime: 0,
        textLength: 0,
        language: 'en'
      }
    };
  }

  private getSkippedPriorityResult(category: KMRLDocumentCategory): PriorityCalculationResult {
    return {
      success: true,
      priority: 5,
      reasoning: 'Priority calculation skipped by request, using default',
      factors: {
        urgencyKeywords: [],
        hasDeadline: false,
        documentCategory: category,
        safetyRelated: false,
        regulatoryCompliance: false
      },
      metadata: {
        processingTime: 0,
        baseScore: 5,
        adjustments: []
      }
    };
  }
}

// Export singleton instance
export const aiProcessingService = new AIProcessingService();

// Export individual services for direct access if needed
export {
  classificationService,
  entityExtractionService, ocrService, priorityCalculationService
};
