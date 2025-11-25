import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  EntityExtractionResult,
  ExtractedAmount,
  ExtractedDate,
  ExtractedEntities,
  ExtractedLocation,
  ExtractedPerson,
  ExtractedReference,
  KMRLDocumentCategory,
  KMRL_STATIONS
} from '../types/ai.types';

/**
 * Entity Extraction Service using Gemini 2.5 Flash
 * Extracts structured information from bilingual documents
 */
export class EntityExtractionService {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor() {
    this.initializeGemini();
  }

  private initializeGemini() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('Missing GEMINI_API_KEY environment variable');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.1,
        topK: 1,
        topP: 0.8,
        maxOutputTokens: 2048, // Increased to match classification service
      },
    });
  }

  /**
   * Extract entities from document text
   * Using Gemini 2.5 Flash with same configuration as classification service
   */
  async extractEntities(
    text: string,
    category: KMRLDocumentCategory,
    detectedLanguage?: 'en' | 'ml' | 'mixed'
  ): Promise<EntityExtractionResult> {
    const startTime = Date.now();

    try {
      // Try Gemini extraction first (using same working config as classification)
      console.log('[EntityExtraction] Attempting Gemini extraction...');
      const entities = await this.performExtractionWithRetry(text, category, detectedLanguage);
      const processingTime = Date.now() - startTime;

      return {
        success: true,
        entities,
        metadata: {
          processingTime,
          textLength: text.length,
          language: detectedLanguage || 'en'
        }
      };
    } catch (error) {
      console.error('Entity extraction failed, falling back to rule-based:', error);
      // Fallback to rule-based extraction
      const entities = this.enhanceWithRuleBasedExtraction(text, this.getEmptyEntities());
      return {
        success: true,
        entities,
        metadata: {
          processingTime: Date.now() - startTime,
          textLength: text.length,
          language: detectedLanguage || 'en'
        }
      };
    }
  }

  private async performExtractionWithRetry(
    text: string,
    category: KMRLDocumentCategory,
    language?: 'en' | 'ml' | 'mixed'
  ): Promise<ExtractedEntities> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const prompt = this.buildExtractionPrompt(text, category, language);
        const result = await this.model.generateContent(prompt);
        const response = result.response.text();

        console.log(`[EntityExtraction] Gemini response length: ${response.length}`);
        if (!response || response.trim().length === 0) {
          console.warn('[EntityExtraction] Empty response from Gemini API');
          throw new Error('Empty response from Gemini API');
        }

        const aiEntities = this.parseExtractionResponse(response);

        // Enhance with rule-based extraction for better accuracy
        const enhancedEntities = this.enhanceWithRuleBasedExtraction(text, aiEntities);

        return enhancedEntities;
      } catch (error) {
        lastError = error as Error;
        console.warn(`Entity extraction attempt ${attempt}/${this.maxRetries} failed:`, error);

        if (attempt < this.maxRetries) {
          await this.sleep(this.retryDelay * attempt);
        }
      }
    }

    throw lastError || new Error('Entity extraction failed after all retry attempts');
  }

  private buildExtractionPrompt(
    text: string,
    category: KMRLDocumentCategory,
    language?: 'en' | 'ml' | 'mixed'
  ): string {
    // Validate that text is actual content, not an ID
    if (!text || text.trim().length === 0) {
      console.warn('[EntityExtraction] Empty text provided, using placeholder');
      text = 'No content available';
    }

    if (text.length < 50 && /^[a-f0-9\-]{36}$/i.test(text.trim())) {
      console.warn('[EntityExtraction] Text looks like a UUID, likely invalid input');
      text = 'Invalid document content';
    }

    const truncatedText = text.length > 1500 ? text.substring(0, 1500) + '...' : text;

    return `You are an information extraction system for KMRL (Kochi Metro Rail Limited).
Extract structured information from the following document text.

DOCUMENT TEXT:
"""
${truncatedText}
"""

Extract and return ONLY valid JSON in this exact format (no markdown, no explanations):
{
  "dates": [{"text": "found date text", "date": "2024-11-23", "format": "YYYY-MM-DD", "confidence": 0.9, "type": "general"}],
  "amounts": [{"text": "Rs 10000", "value": 10000, "currency": "INR", "confidence": 0.9}],
  "locations": [{"text": "Aluva", "name": "Aluva", "type": "station", "confidence": 0.9}],
  "persons": [{"text": "John Doe", "name": "John Doe", "role": "", "confidence": 0.8}],
  "referenceNumbers": [{"text": "PO-2024-123", "value": "PO-2024-123", "type": "purchase_order", "confidence": 0.9}],
  "departments": ["Engineering"],
  "urgencyKeywords": ["urgent", "immediate"]
}

If no entities are found, return empty arrays. Return ONLY the JSON object.`;
  }

  private parseExtractionResponse(response: string): ExtractedEntities {
    try {
      // Check if response is an error message
      if (response.toLowerCase().includes('sorry') ||
          response.toLowerCase().includes('cannot') ||
          response.toLowerCase().includes('unable')) {
        console.warn('[EntityExtraction] Gemini returned error message instead of JSON');
        console.warn('[EntityExtraction] Response:', response.substring(0, 200));
        return this.getEmptyEntities();
      }

      // Clean response - remove markdown code blocks and whitespace
      let cleanedResponse = response
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();

      // Try to find JSON object in the response
      const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedResponse = jsonMatch[0];
      }

      const parsed = JSON.parse(cleanedResponse);

      return {
        dates: this.validateDates(parsed.dates || []),
        amounts: this.validateAmounts(parsed.amounts || []),
        locations: this.validateLocations(parsed.locations || []),
        persons: this.validatePersons(parsed.persons || []),
        referenceNumbers: this.validateReferences(parsed.referenceNumbers || []),
        departments: Array.isArray(parsed.departments) ? parsed.departments : [],
        urgencyKeywords: Array.isArray(parsed.urgencyKeywords) ? parsed.urgencyKeywords : []
      };
    } catch (error) {
      console.error('[EntityExtraction] Failed to parse extraction response:', error);
      console.error('[EntityExtraction] Raw response:', response.substring(0, 500));

      // Return empty entities if parsing fails
      return this.getEmptyEntities();
    }
  }

  private validateDates(dates: any[]): ExtractedDate[] {
    return dates
      .map(d => {
        try {
          const parsedDate = new Date(d.date);
          if (isNaN(parsedDate.getTime())) return null;

          return {
            text: d.text || '',
            date: parsedDate,
            format: d.format || 'unknown',
            confidence: Math.min(Math.max(d.confidence || 0.8, 0), 1),
            type: this.validateDateType(d.type)
          };
        } catch {
          return null;
        }
      })
      .filter(d => d !== null) as ExtractedDate[];
  }

  private validateAmounts(amounts: any[]): ExtractedAmount[] {
    return amounts
      .map(a => {
        try {
          const amount = parseFloat(a.amount);
          if (isNaN(amount)) return null;

          return {
            text: a.text || '',
            amount,
            currency: a.currency || 'INR',
            confidence: Math.min(Math.max(a.confidence || 0.8, 0), 1),
            type: this.validateAmountType(a.type)
          };
        } catch {
          return null;
        }
      })
      .filter(a => a !== null) as ExtractedAmount[];
  }

  private validateLocations(locations: any[]): ExtractedLocation[] {
    return locations
      .map(l => ({
        text: l.text || '',
        location: l.location || l.text || '',
        type: this.validateLocationType(l.type),
        confidence: Math.min(Math.max(l.confidence || 0.8, 0), 1),
        coordinates: l.coordinates
      }))
      .filter(l => l.text.length > 0);
  }

  private validatePersons(persons: any[]): ExtractedPerson[] {
    return persons
      .map(p => ({
        text: p.text || '',
        name: p.name || p.text || '',
        role: p.role,
        department: p.department,
        confidence: Math.min(Math.max(p.confidence || 0.8, 0), 1)
      }))
      .filter(p => p.name.length > 0);
  }

  private validateReferences(references: any[]): ExtractedReference[] {
    return references
      .map(r => ({
        text: r.text || '',
        number: r.number || r.text || '',
        type: this.validateReferenceType(r.type),
        confidence: Math.min(Math.max(r.confidence || 0.8, 0), 1)
      }))
      .filter(r => r.number.length > 0);
  }

  private enhanceWithRuleBasedExtraction(
    text: string,
    aiEntities: ExtractedEntities
  ): ExtractedEntities {
    // Enhance with rule-based patterns for better accuracy
    const enhanced = { ...aiEntities };

    // Extract additional dates using regex
    enhanced.dates.push(...this.extractDatesWithRegex(text));

    // Extract additional amounts using regex
    enhanced.amounts.push(...this.extractAmountsWithRegex(text));

    // Extract KMRL stations
    enhanced.locations.push(...this.extractKMRLStations(text));

    // Extract reference numbers using patterns
    enhanced.referenceNumbers.push(...this.extractReferencesWithRegex(text));

    // Extract urgency keywords
    enhanced.urgencyKeywords.push(...this.extractUrgencyKeywords(text));

    // Deduplicate and sort by confidence
    return this.deduplicateEntities(enhanced);
  }

  private extractDatesWithRegex(text: string): ExtractedDate[] {
    const dates: ExtractedDate[] = [];

    // Pattern for DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
    const dateRegex = /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})\b/g;
    let match;

    while ((match = dateRegex.exec(text)) !== null) {
      try {
        const [full, day, month, year] = match;
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

        if (!isNaN(date.getTime())) {
          dates.push({
            text: full,
            date,
            format: 'DD/MM/YYYY',
            confidence: 0.9,
            type: 'other'
          });
        }
      } catch {
        // Skip invalid dates
      }
    }

    return dates;
  }

  private extractAmountsWithRegex(text: string): ExtractedAmount[] {
    const amounts: ExtractedAmount[] = [];

    // Pattern for Indian currency format
    const amountRegex = /₹\s*([\d,]+(?:\.\d{2})?)|(\d+(?:,\d{2,3})*)\s*(?:rupees?|inr|₹)/gi;
    let match;

    while ((match = amountRegex.exec(text)) !== null) {
      try {
        const amountStr = match[1] || match[2];
        const amount = parseFloat(amountStr.replace(/,/g, ''));

        if (!isNaN(amount)) {
          amounts.push({
            text: match[0],
            amount,
            currency: 'INR',
            confidence: 0.8,
            type: 'other'
          });
        }
      } catch {
        // Skip invalid amounts
      }
    }

    return amounts;
  }

  private extractKMRLStations(text: string): ExtractedLocation[] {
    const locations: ExtractedLocation[] = [];

    for (const station of KMRL_STATIONS) {
      const regex = new RegExp(`\\b${station}\\b`, 'gi');
      if (regex.test(text)) {
        locations.push({
          text: station,
          location: station,
          type: 'station',
          confidence: 0.95
        });
      }
    }

    return locations;
  }

  private extractReferencesWithRegex(text: string): ExtractedReference[] {
    const references: ExtractedReference[] = [];

    // Pattern for PO numbers, job cards, etc.
    const patterns = [
      { regex: /PO[\/\-\s]*(\d+)/gi, type: 'po' as const },
      { regex: /Job\s*Card[\/\-\s]*(\d+)/gi, type: 'job_card' as const },
      { regex: /Invoice[\/\-\s]*(\d+)/gi, type: 'invoice' as const },
      { regex: /Ticket[\/\-\s]*(\d+)/gi, type: 'ticket' as const }
    ];

    for (const pattern of patterns) {
      let match;
      while ((match = pattern.regex.exec(text)) !== null) {
        references.push({
          text: match[0],
          number: match[1],
          type: pattern.type,
          confidence: 0.85
        });
      }
    }

    return references;
  }

  private extractUrgencyKeywords(text: string): string[] {
    const urgencyKeywords = [
      'urgent', 'emergency', 'critical', 'immediate', 'asap', 'priority',
      'breakdown', 'failure', 'accident', 'incident', 'safety issue',
      'deadline', 'overdue', 'expired', 'due today', 'final notice'
    ];

    const found: string[] = [];
    const lowerText = text.toLowerCase();

    for (const keyword of urgencyKeywords) {
      if (lowerText.includes(keyword)) {
        found.push(keyword);
      }
    }

    return found;
  }

  private deduplicateEntities(entities: ExtractedEntities): ExtractedEntities {
    // Remove duplicates based on text/value similarity
    return {
      dates: this.deduplicateArray(entities.dates, (a, b) => a.text === b.text),
      amounts: this.deduplicateArray(entities.amounts, (a, b) => a.text === b.text),
      locations: this.deduplicateArray(entities.locations, (a, b) => a.text === b.text),
      persons: this.deduplicateArray(entities.persons, (a, b) => a.name === b.name),
      referenceNumbers: this.deduplicateArray(entities.referenceNumbers, (a, b) => a.number === b.number),
      departments: [...new Set(entities.departments)],
      urgencyKeywords: [...new Set(entities.urgencyKeywords)]
    };
  }

  private deduplicateArray<T>(array: T[], compareFn: (a: T, b: T) => boolean): T[] {
    const result: T[] = [];

    for (const item of array) {
      if (!result.some(existing => compareFn(existing, item))) {
        result.push(item);
      }
    }

    return result.sort((a: any, b: any) => (b.confidence || 0) - (a.confidence || 0));
  }

  private getEmptyEntities(): ExtractedEntities {
    return {
      dates: [],
      amounts: [],
      locations: [],
      persons: [],
      referenceNumbers: [],
      departments: [],
      urgencyKeywords: []
    };
  }

  private validateDateType(type: string): ExtractedDate['type'] {
    const validTypes = ['deadline', 'created', 'modified', 'scheduled', 'other'];
    return validTypes.includes(type) ? type as ExtractedDate['type'] : 'other';
  }

  private validateAmountType(type: string): ExtractedAmount['type'] {
    const validTypes = ['invoice', 'budget', 'salary', 'fine', 'other'];
    return validTypes.includes(type) ? type as ExtractedAmount['type'] : 'other';
  }

  private validateLocationType(type: string): ExtractedLocation['type'] {
    const validTypes = ['station', 'depot', 'office', 'other'];
    return validTypes.includes(type) ? type as ExtractedLocation['type'] : 'other';
  }

  private validateReferenceType(type: string): ExtractedReference['type'] {
    const validTypes = ['po', 'invoice', 'job_card', 'ticket', 'other'];
    return validTypes.includes(type) ? type as ExtractedReference['type'] : 'other';
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Convert Malayalam numerals to Arabic numerals
   */
  private convertMalayalamNumerals(text: string): string {
    const malayalamDigits = '൦൧൨൩൪൫൬൭൮൯';
    const arabicDigits = '0123456789';

    let result = text;
    for (let i = 0; i < malayalamDigits.length; i++) {
      const regex = new RegExp(malayalamDigits[i], 'g');
      result = result.replace(regex, arabicDigits[i]);
    }

    return result;
  }
}

// Export singleton instance
export const entityExtractionService = new EntityExtractionService();
