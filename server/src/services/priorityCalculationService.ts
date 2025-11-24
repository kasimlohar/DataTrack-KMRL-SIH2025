import {
  ExtractedEntities,
  KMRLDocumentCategory,
  PriorityAdjustment,
  PriorityCalculationResult,
  PriorityFactors,
  URGENCY_KEYWORDS
} from '../types/ai.types';

/**
 * Priority Calculation Service for KMRL Documents
 * Calculates priority score (1-10) based on multiple factors
 */
export class PriorityCalculationService {
  private readonly baseScore = 5;

  /**
   * Calculate priority score for a document
   */
  async calculatePriority(
    category: KMRLDocumentCategory,
    entities: ExtractedEntities,
    documentText?: string
  ): Promise<PriorityCalculationResult> {
    const startTime = Date.now();

    try {
      const factors = this.analyzePriorityFactors(category, entities, documentText);
      const { score, adjustments } = this.calculateScore(factors);
      const reasoning = this.generateReasoning(factors, adjustments);

      return {
        success: true,
        priority: Math.min(Math.max(Math.round(score), 1), 10), // Ensure 1-10 range
        reasoning,
        factors,
        metadata: {
          processingTime: Date.now() - startTime,
          baseScore: this.baseScore,
          adjustments
        }
      };
    } catch (error) {
      console.error('Priority calculation failed:', error);
      return {
        success: false,
        priority: this.baseScore,
        reasoning: 'Priority calculation failed, using default score',
        factors: this.getDefaultFactors(category),
        metadata: {
          processingTime: Date.now() - startTime,
          baseScore: this.baseScore,
          adjustments: []
        },
        error: error instanceof Error ? error.message : 'Unknown priority calculation error'
      };
    }
  }

  /**
   * Analyze factors that affect document priority
   */
  private analyzePriorityFactors(
    category: KMRLDocumentCategory,
    entities: ExtractedEntities,
    documentText?: string
  ): PriorityFactors {
    // Extract urgency keywords from entities and document text
    const urgencyKeywords = this.extractUrgencyKeywords(entities, documentText);

    // Check for deadlines
    const nearestDeadline = this.findNearestDeadline(entities.dates);

    // Check for financial amounts
    const maxAmount = this.getMaxFinancialAmount(entities.amounts);

    // Analyze safety and regulatory compliance
    const safetyRelated = this.isSafetyRelated(category, urgencyKeywords);
    const regulatoryCompliance = this.isRegulatoryCompliance(category, entities);

    return {
      urgencyKeywords,
      hasDeadline: nearestDeadline !== null,
      daysUntilDeadline: nearestDeadline,
      documentCategory: category,
      financialAmount: maxAmount,
      safetyRelated,
      regulatoryCompliance
    };
  }

  /**
   * Calculate final priority score with adjustments
   */
  private calculateScore(factors: PriorityFactors): { score: number; adjustments: PriorityAdjustment[] } {
    let score = this.baseScore;
    const adjustments: PriorityAdjustment[] = [];

    // 1. Category-based baseline adjustment
    const categoryAdjustment = this.getCategoryAdjustment(factors.documentCategory);
    if (categoryAdjustment !== 0) {
      score += categoryAdjustment;
      adjustments.push({
        factor: `Document Category: ${factors.documentCategory}`,
        adjustment: categoryAdjustment,
        reasoning: this.getCategoryReasoning(factors.documentCategory)
      });
    }

    // 2. Urgency keywords adjustment
    if (factors.urgencyKeywords.length > 0) {
      const urgencyAdjustment = Math.min(factors.urgencyKeywords.length * 2, 4); // Max +4
      score += urgencyAdjustment;
      adjustments.push({
        factor: 'Urgency Keywords',
        adjustment: urgencyAdjustment,
        reasoning: `Found ${factors.urgencyKeywords.length} urgency keyword(s): ${factors.urgencyKeywords.join(', ')}`
      });
    }

    // 3. Deadline proximity adjustment
    if (factors.hasDeadline && factors.daysUntilDeadline !== undefined) {
      const deadlineAdjustment = this.getDeadlineAdjustment(factors.daysUntilDeadline);
      if (deadlineAdjustment !== 0) {
        score += deadlineAdjustment;
        adjustments.push({
          factor: 'Deadline Proximity',
          adjustment: deadlineAdjustment,
          reasoning: this.getDeadlineReasoning(factors.daysUntilDeadline)
        });
      }
    }

    // 4. Safety-related adjustment
    if (factors.safetyRelated) {
      const safetyAdjustment = 2;
      score += safetyAdjustment;
      adjustments.push({
        factor: 'Safety Related',
        adjustment: safetyAdjustment,
        reasoning: 'Document contains safety-related content requiring higher priority'
      });
    }

    // 5. Regulatory compliance adjustment
    if (factors.regulatoryCompliance) {
      const complianceAdjustment = 1.5;
      score += complianceAdjustment;
      adjustments.push({
        factor: 'Regulatory Compliance',
        adjustment: complianceAdjustment,
        reasoning: 'Document involves regulatory compliance requirements'
      });
    }

    // 6. Financial amount-based adjustment
    if (factors.financialAmount) {
      const financialAdjustment = this.getFinancialAdjustment(factors.financialAmount);
      if (financialAdjustment !== 0) {
        score += financialAdjustment;
        adjustments.push({
          factor: 'Financial Amount',
          adjustment: financialAdjustment,
          reasoning: this.getFinancialReasoning(factors.financialAmount)
        });
      }
    }

    // 7. Ensure safety documents have minimum priority
    if (factors.documentCategory === KMRLDocumentCategory.SAFETY && score < 8) {
      const safetyMinAdjustment = 8 - score;
      score = 8;
      adjustments.push({
        factor: 'Safety Minimum Priority',
        adjustment: safetyMinAdjustment,
        reasoning: 'Safety documents must have minimum priority of 8'
      });
    }

    return { score, adjustments };
  }

  private extractUrgencyKeywords(entities: ExtractedEntities, documentText?: string): string[] {
    const keywords = new Set<string>();

    // Add keywords from entities
    entities.urgencyKeywords.forEach(keyword => keywords.add(keyword.toLowerCase()));

    // If document text is provided, scan for additional urgency keywords
    if (documentText) {
      const lowerText = documentText.toLowerCase();
      URGENCY_KEYWORDS.forEach(keyword => {
        if (lowerText.includes(keyword)) {
          keywords.add(keyword);
        }
      });
    }

    return Array.from(keywords);
  }

  private findNearestDeadline(dates: any[]): number | null {
    const now = new Date();
    let nearestDays: number | null = null;

    for (const dateItem of dates) {
      if (dateItem.type === 'deadline' || dateItem.type === 'scheduled') {
        const daysUntil = Math.ceil((dateItem.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysUntil >= 0 && (nearestDays === null || daysUntil < nearestDays)) {
          nearestDays = daysUntil;
        }
      }
    }

    return nearestDays;
  }

  private getMaxFinancialAmount(amounts: any[]): number | undefined {
    if (amounts.length === 0) return undefined;
    return Math.max(...amounts.map(a => a.amount));
  }

  private isSafetyRelated(category: KMRLDocumentCategory, urgencyKeywords: string[]): boolean {
    if (category === KMRLDocumentCategory.SAFETY) return true;

    const safetyKeywords = ['safety', 'accident', 'incident', 'emergency', 'hazard', 'risk'];
    return urgencyKeywords.some(keyword => safetyKeywords.includes(keyword));
  }

  private isRegulatoryCompliance(category: KMRLDocumentCategory, entities: ExtractedEntities): boolean {
    if (category === KMRLDocumentCategory.REGULATORY) return true;

    // Check for regulatory departments or compliance-related content
    const complianceDepts = ['compliance', 'legal', 'regulatory'];
    return entities.departments.some(dept =>
      complianceDepts.some(compliance => dept.toLowerCase().includes(compliance))
    );
  }

  private getCategoryAdjustment(category: KMRLDocumentCategory): number {
    const adjustments = {
      [KMRLDocumentCategory.SAFETY]: 2,           // Safety is critical
      [KMRLDocumentCategory.REGULATORY]: 1.5,     // Regulatory has deadlines
      [KMRLDocumentCategory.MAINTENANCE]: 1,      // Maintenance affects operations
      [KMRLDocumentCategory.LEGAL]: 1,            // Legal has implications
      [KMRLDocumentCategory.FINANCIAL]: 0.5,      // Financial needs attention
      [KMRLDocumentCategory.ENGINEERING]: 0,      // Normal priority
      [KMRLDocumentCategory.OPERATIONAL]: 0,      // Normal priority
      [KMRLDocumentCategory.HR]: -0.5             // Typically less urgent
    };

    return adjustments[category] || 0;
  }

  private getCategoryReasoning(category: KMRLDocumentCategory): string {
    const reasons = {
      [KMRLDocumentCategory.SAFETY]: 'Safety documents require immediate attention for public safety',
      [KMRLDocumentCategory.REGULATORY]: 'Regulatory documents often have compliance deadlines',
      [KMRLDocumentCategory.MAINTENANCE]: 'Maintenance documents affect operational reliability',
      [KMRLDocumentCategory.LEGAL]: 'Legal documents may have time-sensitive implications',
      [KMRLDocumentCategory.FINANCIAL]: 'Financial documents require timely processing',
      [KMRLDocumentCategory.ENGINEERING]: 'Engineering documents have standard processing priority',
      [KMRLDocumentCategory.OPERATIONAL]: 'Operational documents have standard processing priority',
      [KMRLDocumentCategory.HR]: 'HR documents typically have standard priority'
    };

    return reasons[category] || 'Standard priority for document category';
  }

  private getDeadlineAdjustment(daysUntil: number): number {
    if (daysUntil <= 1) return 3;      // Due today or overdue
    if (daysUntil <= 3) return 2;      // Due within 3 days
    if (daysUntil <= 7) return 1;      // Due within a week
    if (daysUntil <= 14) return 0.5;   // Due within 2 weeks
    return 0;                          // No urgency
  }

  private getDeadlineReasoning(daysUntil: number): string {
    if (daysUntil <= 0) return 'Document is overdue and requires immediate attention';
    if (daysUntil <= 1) return 'Document is due today';
    if (daysUntil <= 3) return `Document is due in ${daysUntil} days`;
    if (daysUntil <= 7) return `Document is due within a week (${daysUntil} days)`;
    if (daysUntil <= 14) return `Document is due within two weeks (${daysUntil} days)`;
    return `Document has upcoming deadline in ${daysUntil} days`;
  }

  private getFinancialAdjustment(amount: number): number {
    if (amount >= 10000000) return 2;    // 1 crore+
    if (amount >= 5000000) return 1.5;   // 50 lakhs+
    if (amount >= 1000000) return 1;     // 10 lakhs+
    if (amount >= 500000) return 0.5;    // 5 lakhs+
    return 0;                            // Below 5 lakhs
  }

  private getFinancialReasoning(amount: number): string {
    const crores = Math.floor(amount / 10000000);
    const lakhs = Math.floor(amount / 100000);

    if (crores > 0) {
      return `High financial amount (₹${crores} crore${crores > 1 ? 's' : ''}) requires priority attention`;
    } else if (lakhs >= 10) {
      return `Significant financial amount (₹${lakhs} lakhs) requires attention`;
    } else if (lakhs >= 5) {
      return `Moderate financial amount (₹${lakhs} lakhs) requires processing`;
    }

    return `Financial amount of ₹${amount.toLocaleString('en-IN')} noted for processing`;
  }

  private generateReasoning(factors: PriorityFactors, adjustments: PriorityAdjustment[]): string {
    const reasons: string[] = [];

    // Base reasoning
    reasons.push(`Base priority score: ${this.baseScore}`);

    // Add adjustment reasons
    adjustments.forEach(adj => {
      const sign = adj.adjustment > 0 ? '+' : '';
      reasons.push(`${adj.factor}: ${sign}${adj.adjustment} (${adj.reasoning})`);
    });

    // Overall assessment
    const totalScore = this.baseScore + adjustments.reduce((sum, adj) => sum + adj.adjustment, 0);
    let assessment = '';

    if (totalScore >= 9) {
      assessment = 'CRITICAL priority requiring immediate action';
    } else if (totalScore >= 7) {
      assessment = 'HIGH priority requiring prompt attention';
    } else if (totalScore >= 5) {
      assessment = 'MEDIUM priority for standard processing';
    } else {
      assessment = 'LOW priority for routine handling';
    }

    reasons.push(`Final assessment: ${assessment}`);

    return reasons.join('; ');
  }

  private getDefaultFactors(category: KMRLDocumentCategory): PriorityFactors {
    return {
      urgencyKeywords: [],
      hasDeadline: false,
      documentCategory: category,
      safetyRelated: category === KMRLDocumentCategory.SAFETY,
      regulatoryCompliance: category === KMRLDocumentCategory.REGULATORY
    };
  }

  /**
   * Calculate priority for multiple documents in batch
   */
  async calculateBatchPriority(
    documents: Array<{
      id: string;
      category: KMRLDocumentCategory;
      entities: ExtractedEntities;
      text?: string;
    }>
  ): Promise<Array<{ id: string; result: PriorityCalculationResult }>> {
    const results = await Promise.allSettled(
      documents.map(async doc => ({
        id: doc.id,
        result: await this.calculatePriority(doc.category, doc.entities, doc.text)
      }))
    );

    return results
      .filter(result => result.status === 'fulfilled')
      .map(result => (result as PromiseFulfilledResult<any>).value);
  }

  /**
   * Get priority thresholds for different action levels
   */
  getPriorityThresholds(): { critical: number; high: number; medium: number; low: number } {
    return {
      critical: 9,  // Requires immediate action
      high: 7,      // Requires prompt attention
      medium: 5,    // Standard processing
      low: 1        // Routine handling
    };
  }

  /**
   * Validate if a priority score makes sense for given factors
   */
  validatePriorityScore(score: number, factors: PriorityFactors): boolean {
    // Safety documents should have at least priority 6
    if (factors.safetyRelated && score < 6) return false;

    // Documents with many urgency keywords should have higher priority
    if (factors.urgencyKeywords.length >= 3 && score < 7) return false;

    // Overdue documents should have high priority
    if (factors.daysUntilDeadline !== undefined && factors.daysUntilDeadline <= 0 && score < 8) return false;

    return true;
  }
}

// Export singleton instance
export const priorityCalculationService = new PriorityCalculationService();
