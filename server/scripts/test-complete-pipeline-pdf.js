git commit - m "fix(ocr): robust PDF text extraction (pdfjs-dist) + pdf2pic fallback; improve entity extraction & normalize priority output"#!/usr/bin / env node

/**
 * Test COMPLETE AI pipeline with real PDF file (text-based)
 * PDF → OCR → Classification → Entity Extraction → Priority Calculation
 */

import { config } from 'dotenv';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from parent directory
config({ path: path.join(__dirname, '../.env') });

console.log('🔄 Testing COMPLETE AI Pipeline with PDF...\n');
console.log('Pipeline: PDF → OCR → Classification → Entities → Priority\n');

async function testCompletePipeline() {
  try {
    const { aiProcessingService } = await import('../src/services/aiProcessingService.ts');

    // Use HR policy PDF - should have clean text
    const pdfPath = path.join(__dirname, '../../data/sample-documents/hr/Feeder-vehicle-policy_KMRL.docx.pdf');

    console.log(`📂 Loading: ${path.basename(pdfPath)}`);
    const pdfBuffer = await fs.readFile(pdfPath);
    console.log(`   Size: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);
    console.log(`   Type: PDF (text-based)\n`);

    console.log('⚡ Processing through complete pipeline...\n');

    const startTime = Date.now();

    const result = await aiProcessingService.processDocument(
      pdfBuffer,
      'test-pdf-001',
      {}
    );

    const duration = Date.now() - startTime;

    if (!result.success) {
      throw new Error(result.error || 'Processing failed');
    }

    console.log('✅ PIPELINE SUCCESS!\n');

    // Display OCR Results
    console.log('=== OCR RESULTS ===');
    const textPreview = result.ocr?.fullText?.substring(0, 200) || 'N/A';
    console.log(`Text Preview: "${textPreview}..."`);
    console.log(`Full Text Length: ${result.ocr?.fullText?.length || 0} characters`);
    console.log(`Language: ${result.ocr?.language || 'N/A'}`);
    console.log(`OCR Time: ${result.ocr?.metadata?.processingTime || 'N/A'}ms\n`);

    // Display Classification Results
    console.log('=== CLASSIFICATION ===');
    console.log(`Category: ${result.classification?.category || 'N/A'}`);
    console.log(`Subcategory: ${result.classification?.subcategory || 'N/A'}`);
    console.log(`Confidence: ${((result.classification?.confidence || 0) * 100).toFixed(1)}%`);
    console.log(`Reasoning: ${result.classification?.reasoning || 'N/A'}\n`);

    // Display Entity Extraction Results
    console.log('=== EXTRACTED ENTITIES ===');
    const entities = result.entities?.entities || result.entities;
    console.log(`Dates: ${entities?.dates?.length > 0 ? entities.dates.map(d => d.text || d).join(', ') : 'None'}`);
    console.log(`Amounts: ${entities?.amounts?.length > 0 ? entities.amounts.map(a => a.text || a).join(', ') : 'None'}`);
    console.log(`Locations: ${entities?.locations?.length > 0 ? entities.locations.map(l => l.location || l.text || l).join(', ') : 'None'}`);
    console.log(`Persons: ${entities?.persons?.length > 0 ? entities.persons.map(p => p.name || p.text || p).join(', ') : 'None'}`);
    console.log(`References: ${entities?.referenceNumbers?.length > 0 ? entities.referenceNumbers.map(r => r.number || r.text || r).join(', ') : 'None'}`);
    console.log(`Departments: ${entities?.departments?.length > 0 ? entities.departments.join(', ') : 'None'}`);
    console.log(`Urgency Keywords: ${entities?.urgencyKeywords?.length > 0 ? entities.urgencyKeywords.join(', ') : 'None'}\n`);

    // Display Priority Calculation Results
    console.log('=== PRIORITY CALCULATION ===');
    const priority = result.priority;
    console.log(`Score: ${priority?.priority || 'N/A'}/10`);
    console.log(`Reasoning: ${priority?.reasoning || 'N/A'}\n`);

    // Display Priority Factors
    if (priority?.factors) {
      console.log('Priority Factors:');
      const factors = priority.factors;
      console.log(`  • Category: ${factors.category || 'N/A'}`);
      console.log(`  • Safety Related: ${factors.safetyRelated || false}`);
      console.log(`  • Regulatory Compliance: ${factors.regulatoryCompliance || false}`);
      console.log(`  • Has Deadline: ${factors.hasDeadline || false}`);
      if (factors.urgencyKeywords && factors.urgencyKeywords.length > 0) {
        console.log(`  • Urgency Keywords: ${factors.urgencyKeywords.join(', ')}`);
      }
      console.log('');
    }

    // Display Adjustments
    if (priority?.metadata?.adjustments && priority.metadata.adjustments.length > 0) {
      console.log('Adjustments:');
      priority.metadata.adjustments.forEach(adj => {
        console.log(`  ${adj.amount > 0 ? '+' : ''}${adj.amount}: ${adj.reason}`);
      });
      console.log('');
    }

    console.log(`⏱️  Total Pipeline Time: ${duration}ms`);

    // Summary Statistics
    console.log('\n=== PIPELINE SUMMARY ===');
    console.log(`✅ OCR: ${result.ocr?.metadata?.processingTime || 'N/A'}ms`);
    console.log(`✅ Classification: ${result.classification?.category || 'N/A'} (${((result.classification?.confidence || 0) * 100).toFixed(0)}%)`);
    console.log(`✅ Entities: ${(entities?.dates?.length || 0) + (entities?.amounts?.length || 0) + (entities?.locations?.length || 0) + (entities?.persons?.length || 0)} extracted`);
    console.log(`✅ Priority: ${priority?.priority || 'N/A'}/10`);
    console.log(`⏱️  Total: ${duration}ms\n`);

  } catch (error) {
    console.error('\n❌ Pipeline Error:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testCompletePipeline();
