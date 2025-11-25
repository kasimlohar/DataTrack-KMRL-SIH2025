import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  ClassificationResult,
  KMRLDocumentCategory,
  MALAYALAM_TERMS
} from '../types/ai.types';

/**
 * Document Classification Service using Gemini 2.5 Flash
 * Classifies documents into 8 KMRL categories with bilingual support
 */
export class ClassificationService {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor() {
    this.initializeGemini();
  }

  private initializeGemini() {
    const apiKey = process.env.GEMINI_API_KEY;

    console.log('[ClassificationService] Initializing Gemini...');
    console.log(`[ClassificationService] API Key present: ${!!apiKey}, Length: ${apiKey?.length || 0}`);

    if (!apiKey) {
      throw new Error('Missing GEMINI_API_KEY environment variable');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.1, // Low temperature for consistent classification
        topK: 1,
        topP: 0.8,
        maxOutputTokens: 512, // Reduced - classification only needs JSON response
        responseModalities: ['TEXT'], // Force text-only output
      },
      // Disable extended thinking mode to prevent token exhaustion
      systemInstruction: 'You are a document classifier. Respond ONLY with the requested JSON. Do not explain or think aloud.',
    });
  }

  /**
   * Classify document text into KMRL categories
   */
  async classifyDocument(text: string, detectedLanguage?: 'en' | 'ml' | 'mixed'): Promise<ClassificationResult> {
    const startTime = Date.now();

    try {
      // Preprocess text for better classification
      const processedText = this.preprocessText(text);

      const result = await this.performClassificationWithRetry(processedText, detectedLanguage);
      const processingTime = Date.now() - startTime;

      return {
        success: true,
        category: result.category,
        subcategory: result.subcategory,
        confidence: result.confidence,
        reasoning: result.reasoning,
        alternativeCategories: result.alternativeCategories,
        metadata: {
          processingTime,
          textLength: text.length,
          language: detectedLanguage || 'en'
        }
      };
    } catch (error) {
      console.error('Document classification failed:', error);
      return {
        success: false,
        category: KMRLDocumentCategory.OPERATIONAL, // Default fallback
        subcategory: 'unknown',
        confidence: 0,
        reasoning: 'Classification failed due to error',
        metadata: {
          processingTime: Date.now() - startTime,
          textLength: text.length,
          language: detectedLanguage || 'en'
        },
        error: error instanceof Error ? error.message : 'Unknown classification error'
      };
    }
  }

  private async performClassificationWithRetry(
    text: string,
    language?: 'en' | 'ml' | 'mixed'
  ): Promise<{
    category: KMRLDocumentCategory;
    subcategory: string;
    confidence: number;
    reasoning: string;
    alternativeCategories?: Array<{ category: KMRLDocumentCategory; confidence: number }>;
  }> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const prompt = this.buildClassificationPrompt(text, language);
        console.log(`[Classification] Prompt length: ${prompt.length} chars`);
        console.log(`[Classification] Calling Gemini API...`);

        const result = await this.model.generateContent(prompt);
        console.log(`[Classification] Got result object:`, !!result);
        console.log(`[Classification] Has response:`, !!result?.response);
        console.log(`[Classification] Response candidates:`, result?.response?.candidates?.length || 0);
        console.log(`[Classification] Prompt feedback:`, result?.response?.promptFeedback);

        const response = result.response.text();

        console.log(`[Classification] Gemini response length: ${response.length}`);
        if (!response || response.trim().length === 0) {
          console.warn('[Classification] Empty response from Gemini API');
          console.warn('[Classification] Full result:', JSON.stringify(result, null, 2));
          throw new Error('Empty response from Gemini API');
        }

        return this.parseClassificationResponse(response);
      } catch (error) {
        lastError = error as Error;
        console.warn(`Classification attempt ${attempt}/${this.maxRetries} failed:`, error);

        if (attempt < this.maxRetries) {
          await this.sleep(this.retryDelay * attempt);
        }
      }
    }

    throw lastError || new Error('Classification failed after all retry attempts');
  }

  private buildClassificationPrompt(text: string, language?: 'en' | 'ml' | 'mixed'): string {
    const truncatedText = text.length > 1500 ? text.substring(0, 1500) + '...' : text;

    return `Classify this KMRL (Kochi Metro) document. Respond ONLY with JSON, no explanation.

CATEGORIES: ENGINEERING, MAINTENANCE, SAFETY, FINANCIAL, REGULATORY, HR, LEGAL, OPERATIONAL

DOCUMENT TEXT:
"""
${truncatedText}
"""

OUTPUT FORMAT (JSON only):
{"category":"ENGINEERING","subcategory":"design","confidence":0.95,"reasoning":"brief reason"}`;
  }

  private parseClassificationResponse(response: string): {
    category: KMRLDocumentCategory;
    subcategory: string;
    confidence: number;
    reasoning: string;
    alternativeCategories?: Array<{ category: KMRLDocumentCategory; confidence: number }>;
  } {
    try {
      // Clean response - remove markdown code blocks if present
      const cleanedResponse = response
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();

      const parsed = JSON.parse(cleanedResponse);

      // Validate category
      const category = this.validateCategory(parsed.category);

      return {
        category,
        subcategory: parsed.subcategory || 'unknown',
        confidence: Math.min(Math.max(parsed.confidence || 0.8, 0), 1),
        reasoning: parsed.reasoning || 'No reasoning provided',
        alternativeCategories: this.validateAlternativeCategories(parsed.alternativeCategories)
      };
    } catch (error) {
      console.error('Failed to parse classification response:', error);
      console.error('Raw response:', response);

      // Fallback classification based on keywords
      return this.fallbackClassification(response);
    }
  }

  private validateCategory(category: string): KMRLDocumentCategory {
    const upperCategory = category?.toUpperCase();

    if (Object.values(KMRLDocumentCategory).includes(upperCategory as KMRLDocumentCategory)) {
      return upperCategory as KMRLDocumentCategory;
    }

    // Default fallback
    return KMRLDocumentCategory.OPERATIONAL;
  }

  private validateAlternativeCategories(
    alternatives: any[]
  ): Array<{ category: KMRLDocumentCategory; confidence: number }> | undefined {
    if (!Array.isArray(alternatives)) return undefined;

    return alternatives
      .map(alt => ({
        category: this.validateCategory(alt.category),
        confidence: Math.min(Math.max(alt.confidence || 0, 0), 1)
      }))
      .slice(0, 2); // Limit to 2 alternatives
  }

  private fallbackClassification(text: string): {
    category: KMRLDocumentCategory;
    subcategory: string;
    confidence: number;
    reasoning: string;
  } {
    const lowerText = text.toLowerCase();

    // Define keyword patterns for each category
    const patterns = [
      {
        category: KMRLDocumentCategory.SAFETY,
        keywords: ['safety', 'accident', 'incident', 'emergency', 'സുരക്ഷ', 'അപകടം'],
        confidence: 0.8
      },
      {
        category: KMRLDocumentCategory.MAINTENANCE,
        keywords: ['maintenance', 'repair', 'service', 'breakdown', 'അറ്റകുറ്റപ്പണി'],
        confidence: 0.8
      },
      {
        category: KMRLDocumentCategory.FINANCIAL,
        keywords: ['invoice', 'payment', 'budget', 'cost', 'rupees', '₹', 'സാമ്പത്തിക'],
        confidence: 0.8
      },
      {
        category: KMRLDocumentCategory.ENGINEERING,
        keywords: ['drawing', 'design', 'technical', 'specification', 'എഞ്ചിനീയറിംഗ്'],
        confidence: 0.8
      },
      {
        category: KMRLDocumentCategory.HR,
        keywords: ['employee', 'staff', 'recruitment', 'training', 'leave'],
        confidence: 0.8
      },
      {
        category: KMRLDocumentCategory.LEGAL,
        keywords: ['contract', 'agreement', 'legal', 'court', 'നിയമം'],
        confidence: 0.8
      },
      {
        category: KMRLDocumentCategory.REGULATORY,
        keywords: ['compliance', 'regulation', 'directive', 'statutory'],
        confidence: 0.8
      }
    ];

    // Find best matching category
    let bestMatch = {
      category: KMRLDocumentCategory.OPERATIONAL,
      confidence: 0.5,
      reasoning: 'Fallback classification - no clear category indicators found'
    };

    for (const pattern of patterns) {
      const matchCount = pattern.keywords.filter(keyword =>
        lowerText.includes(keyword)
      ).length;

      if (matchCount > 0) {
        const confidence = Math.min(pattern.confidence * (matchCount / pattern.keywords.length) + 0.2, 0.9);
        if (confidence > bestMatch.confidence) {
          bestMatch = {
            category: pattern.category,
            confidence,
            reasoning: `Fallback classification based on keywords: ${pattern.keywords.filter(k => lowerText.includes(k)).join(', ')}`
          };
        }
      }
    }

    return {
      ...bestMatch,
      subcategory: 'general'
    };
  }

  private preprocessText(text: string): string {
    // Transliterate common Malayalam terms for better classification
    let processedText = text;

    Object.entries(MALAYALAM_TERMS).forEach(([malayalam, english]) => {
      const regex = new RegExp(malayalam, 'g');
      processedText = processedText.replace(regex, `${malayalam} (${english})`);
    });

    return processedText;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Batch classify multiple documents
   */
  async classifyBatch(documents: Array<{ id: string; text: string; language?: 'en' | 'ml' | 'mixed' }>): Promise<Array<{ id: string; result: ClassificationResult }>> {
    const results = await Promise.allSettled(
      documents.map(async doc => ({
        id: doc.id,
        result: await this.classifyDocument(doc.text, doc.language)
      }))
    );

    return results
      .filter(result => result.status === 'fulfilled')
      .map(result => (result as PromiseFulfilledResult<any>).value);
  }

  /**
   * Get category-specific keywords for validation
   */
  getCategoryKeywords(category: KMRLDocumentCategory): string[] {
    const keywordMap = {
      [KMRLDocumentCategory.ENGINEERING]: ['drawing', 'design', 'technical', 'specification', 'CAD', 'blueprint'],
      [KMRLDocumentCategory.MAINTENANCE]: ['maintenance', 'repair', 'service', 'job card', 'breakdown', 'preventive'],
      [KMRLDocumentCategory.SAFETY]: ['safety', 'accident', 'incident', 'emergency', 'CMRS', 'audit'],
      [KMRLDocumentCategory.FINANCIAL]: ['invoice', 'payment', 'budget', 'cost', 'tender', 'purchase'],
      [KMRLDocumentCategory.REGULATORY]: ['compliance', 'regulation', 'directive', 'statutory', 'MoHUA'],
      [KMRLDocumentCategory.HR]: ['employee', 'staff', 'recruitment', 'training', 'policy', 'leave'],
      [KMRLDocumentCategory.LEGAL]: ['contract', 'agreement', 'legal', 'court', 'MoU', 'dispute'],
      [KMRLDocumentCategory.OPERATIONAL]: ['schedule', 'service', 'passenger', 'train', 'operation', 'ridership']
    };

    return keywordMap[category] || [];
  }
}

// Export singleton instance
export const classificationService = new ClassificationService();
