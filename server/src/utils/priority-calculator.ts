import type { EntityExtractionResult } from '@/lib/ai/extractor';

interface PriorityCalculationResult {
  score: number;
  reasoning: string[];
  factors: PriorityFactor[];
}

interface PriorityFactor {
  name: string;
  impact: number;
  description: string;
}

interface DocumentMetadata {
  category?: string;
  extractedText?: string;
  deadline?: string;
  amount?: number;
  isEmergency?: boolean;
  department?: string;
}

class PriorityCalculator {
  private readonly HIGH_URGENCY_KEYWORDS = [
    'urgent', 'critical', 'emergency', 'immediate', 'asap',
    'breakdown', 'failure', 'accident', 'fatal', 'danger',
    'overdue', 'expired', 'deadline', 'suspend', 'stop'
  ];

  private readonly MALAYALAM_URGENCY_KEYWORDS = [
    'അടിയന്തര', 'അപകടം', 'അത്യാവശ്യം', 'വേഗത്തിൽ'
  ];

  calculatePriority(
    document: DocumentMetadata,
    entities: EntityExtractionResult
  ): PriorityCalculationResult {
    let score = 5; // Base score
    const reasoning: string[] = [];
    const factors: PriorityFactor[] = [];

    // 1. Urgency keywords analysis
    const urgencyImpact = this.analyzeUrgencyKeywords(document.extractedText || '');
    score += urgencyImpact.impact;
    if (urgencyImpact.impact > 0) {
      factors.push(urgencyImpact);
      reasoning.push(`Urgency keywords detected: +${urgencyImpact.impact} points`);
    }

    // 2. Category-based priority
    const categoryImpact = this.analyzeCategoryPriority(document.category || 'OPERATIONAL');
    score += categoryImpact.impact;
    factors.push(categoryImpact);
    reasoning.push(`${document.category} category: +${categoryImpact.impact} points`);

    // 3. Deadline proximity analysis
    const deadlineImpact = this.analyzeDeadlines(entities.dates);
    score += deadlineImpact.impact;
    if (deadlineImpact.impact > 0) {
      factors.push(deadlineImpact);
      reasoning.push(`Deadline proximity: +${deadlineImpact.impact} points`);
    }

    // 4. Financial impact analysis
    const financialImpact = this.analyzeFinancialImpact(entities.amounts, document.category);
    score += financialImpact.impact;
    if (financialImpact.impact > 0) {
      factors.push(financialImpact);
      reasoning.push(`Financial impact: +${financialImpact.impact} points`);
    }

    // 5. Location-based priority (critical stations)
    const locationImpact = this.analyzeLocationPriority(entities.locations);
    score += locationImpact.impact;
    if (locationImpact.impact > 0) {
      factors.push(locationImpact);
      reasoning.push(`Critical location identified: +${locationImpact.impact} points`);
    }

    // 6. Regulatory compliance check
    const complianceImpact = this.analyzeComplianceUrgency(document.extractedText || '', document.category);
    score += complianceImpact.impact;
    if (complianceImpact.impact > 0) {
      factors.push(complianceImpact);
      reasoning.push(`Compliance requirement: +${complianceImpact.impact} points`);
    }

    // Ensure score is within valid range
    score = Math.min(Math.max(score, 1), 10);

    return {
      score: Math.round(score),
      reasoning,
      factors
    };
  }

  private analyzeUrgencyKeywords(text: string): PriorityFactor {
    const textLower = text.toLowerCase();
    let urgencyCount = 0;

    // Check English urgency keywords
    this.HIGH_URGENCY_KEYWORDS.forEach(keyword => {
      if (textLower.includes(keyword)) {
        urgencyCount++;
      }
    });

    // Check Malayalam urgency keywords
    this.MALAYALAM_URGENCY_KEYWORDS.forEach(keyword => {
      if (text.includes(keyword)) {
        urgencyCount++;
      }
    });

    const impact = Math.min(urgencyCount * 2, 4); // Max +4 points

    return {
      name: 'Urgency Keywords',
      impact,
      description: `Found ${urgencyCount} urgency indicators`
    };
  }

  private analyzeCategoryPriority(category: string): PriorityFactor {
    const categoryWeights: Record<string, number> = {
      'SAFETY': 3,         // Safety always high priority
      'REGULATORY': 2,     // Compliance critical
      'FINANCIAL': 1,      // Important for operations
      'ENGINEERING': 1,    // Technical importance
      'MAINTENANCE': 1,    // Operational continuity
      'LEGAL': 2,          // Legal implications
      'HR': 0,            // Generally lower priority
      'OPERATIONAL': 0     // Base priority
    };

    const impact = categoryWeights[category] || 0;

    return {
      name: 'Document Category',
      impact,
      description: `${category} category base priority`
    };
  }

  private analyzeDeadlines(dates: any[]): PriorityFactor {
    if (dates.length === 0) {
      return {
        name: 'Deadline Analysis',
        impact: 0,
        description: 'No deadlines detected'
      };
    }

    let nearestDeadline: Date | null = null;
    const now = new Date();

    dates.forEach(dateEntity => {
      const parsedDate = this.parseDate(dateEntity.value);
      if (parsedDate && parsedDate > now) {
        if (!nearestDeadline || parsedDate < nearestDeadline) {
          nearestDeadline = parsedDate;
        }
      }
    });

    if (!nearestDeadline) {
      return {
        name: 'Deadline Analysis',
        impact: 0,
        description: 'No future deadlines found'
      };
    }

    const daysUntilDeadline = Math.ceil(
      (nearestDeadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    let impact = 0;
    let description = '';

    if (daysUntilDeadline <= 1) {
      impact = 4;
      description = 'Deadline today or tomorrow';
    } else if (daysUntilDeadline <= 3) {
      impact = 3;
      description = 'Deadline within 3 days';
    } else if (daysUntilDeadline <= 7) {
      impact = 2;
      description = 'Deadline within 1 week';
    } else if (daysUntilDeadline <= 14) {
      impact = 1;
      description = 'Deadline within 2 weeks';
    } else {
      impact = 0;
      description = `Deadline in ${daysUntilDeadline} days`;
    }

    return {
      name: 'Deadline Proximity',
      impact,
      description
    };
  }

  private analyzeFinancialImpact(amounts: any[], category?: string): PriorityFactor {
    if (amounts.length === 0 || category !== 'FINANCIAL') {
      return {
        name: 'Financial Impact',
        impact: 0,
        description: 'No financial impact assessed'
      };
    }

    let maxAmount = 0;
    amounts.forEach(amountEntity => {
      const amount = this.parseAmount(amountEntity.value);
      if (amount > maxAmount) {
        maxAmount = amount;
      }
    });

    let impact = 0;
    let description = '';

    if (maxAmount > 50000000) { // >5 crore
      impact = 3;
      description = `High value transaction: ₹${this.formatAmount(maxAmount)}`;
    } else if (maxAmount > 10000000) { // >1 crore
      impact = 2;
      description = `Significant amount: ₹${this.formatAmount(maxAmount)}`;
    } else if (maxAmount > 1000000) { // >10 lakhs
      impact = 1;
      description = `Moderate amount: ₹${this.formatAmount(maxAmount)}`;
    } else {
      impact = 0;
      description = `Standard amount: ₹${this.formatAmount(maxAmount)}`;
    }

    return {
      name: 'Financial Impact',
      impact,
      description
    };
  }

  private analyzeLocationPriority(locations: any[]): PriorityFactor {
    // Critical stations with high passenger traffic
    const criticalStations = [
      'MG Road', 'Ernakulam South', 'Vyttila', 'Aluva',
      'JLN Stadium', 'Town Hall', 'Maharajas'
    ];

    const hasCriticalLocation = locations.some(location =>
      criticalStations.some(critical =>
        location.value.toLowerCase().includes(critical.toLowerCase())
      )
    );

    return {
      name: 'Location Priority',
      impact: hasCriticalLocation ? 1 : 0,
      description: hasCriticalLocation
        ? 'Involves critical/high-traffic station'
        : 'Standard location priority'
    };
  }

  private analyzeComplianceUrgency(text: string, category?: string): PriorityFactor {
    const complianceKeywords = [
      'CMRS', 'RVNL', 'DMRC', 'audit', 'inspection', 'compliance',
      'regulation', 'statutory', 'mandatory', 'violation'
    ];

    const textLower = text.toLowerCase();
    const hasComplianceTerms = complianceKeywords.some(keyword =>
      textLower.includes(keyword.toLowerCase())
    );

    if (category === 'REGULATORY' && hasComplianceTerms) {
      return {
        name: 'Regulatory Compliance',
        impact: 2,
        description: 'Regulatory document with compliance terms'
      };
    } else if (hasComplianceTerms) {
      return {
        name: 'Compliance Reference',
        impact: 1,
        description: 'Contains compliance-related terms'
      };
    }

    return {
      name: 'Compliance Check',
      impact: 0,
      description: 'No specific compliance urgency detected'
    };
  }

  private parseDate(dateStr: string): Date | null {
    // Handle DD/MM/YYYY and DD-MM-YYYY formats
    const dateRegex = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/;
    const match = dateStr.match(dateRegex);

    if (match) {
      const [, day, month, year] = match;
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }

    return null;
  }

  private parseAmount(amountStr: string): number {
    // Remove currency symbols and spaces
    const cleanAmount = amountStr.replace(/[₹\s,]/g, '');

    // Handle lakhs and crores
    if (amountStr.toLowerCase().includes('crore')) {
      return parseFloat(cleanAmount) * 10000000; // 1 crore = 10 million
    } else if (amountStr.toLowerCase().includes('lakh')) {
      return parseFloat(cleanAmount) * 100000; // 1 lakh = 100 thousand
    }

    return parseFloat(cleanAmount) || 0;
  }

  private formatAmount(amount: number): string {
    if (amount >= 10000000) {
      return `${(amount / 10000000).toFixed(1)} crore`;
    } else if (amount >= 100000) {
      return `${(amount / 100000).toFixed(1)} lakh`;
    }
    return amount.toLocaleString('en-IN');
  }
}

export const priorityCalculator = new PriorityCalculator();

export function calculatePriority(
  document: DocumentMetadata,
  entities: EntityExtractionResult
): PriorityCalculationResult {
  return priorityCalculator.calculatePriority(document, entities);
}

// Type exports
export type { PriorityCalculationResult, PriorityFactor, DocumentMetadata };
