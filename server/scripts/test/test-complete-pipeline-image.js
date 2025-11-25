#!/usr/bin/env node

/**
 * Test COMPLETE AI pipeline with real IMAGE file
 * OCR → Classification → Entity Extraction → Priority Calculation
 */

import { config } from 'dotenv';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from parent directory
config({ path: path.join(__dirname, '../.env') });

console.log('🔄 Testing COMPLETE AI Pipeline with Image...\n');
console.log('Pipeline: Image → OCR → Classification → Entities → Priority\n');

async function testCompletePipeline() {
  try {
    const { aiProcessingService } = await import('../src/services/aiProcessingService.ts');

    const imagePath = path.join(__dirname, '../../data/sample-documents/multilingual/mixed.png');

    console.log(`📂 Loading: ${path.basename(imagePath)}`);
    const imageBuffer = await fs.readFile(imagePath);
    console.log(`   Size: ${(imageBuffer.length / 1024).toFixed(2)} KB\n`);

    console.log('⚡ Processing through complete pipeline...\n');
    const startTime = Date.now();

    const result = await aiProcessingService.processDocument(
      imageBuffer,
      'test-image-001',
      {}
    );

    const totalTime = Date.now() - startTime;

    if (result.success) {
      console.log('✅ PIPELINE SUCCESS!\n');
      console.log('=== OCR RESULTS ===');
      console.log(`Text Preview: "${result.ocr.fullText.substring(0, 150)}..."`);
      console.log(`Language: ${result.ocr.language}`);
      console.log(`OCR Time: ${result.ocr.metadata.processingTime}ms\n`);

      console.log('=== CLASSIFICATION ===');
      console.log(`Category: ${result.classification.category}`);
      console.log(`Subcategory: ${result.classification.subcategory}`);
      console.log(`Confidence: ${(result.classification.confidence * 100).toFixed(1)}%`);
      console.log(`Reasoning: ${result.classification.reasoning}\n`);

      console.log('=== EXTRACTED ENTITIES ===');
      const entities = result.entities?.entities || result.entities; // Handle nested structure
      console.log(`Dates: ${entities?.dates?.length > 0 ? entities.dates.map(d => d.text || d).join(', ') : 'None'}`);
      console.log(`Amounts: ${entities?.amounts?.length > 0 ? entities.amounts.map(a => a.text || a).join(', ') : 'None'}`);
      console.log(`Locations: ${entities?.locations?.length > 0 ? entities.locations.map(l => l.location || l.text || l).join(', ') : 'None'}`);
      console.log(`Persons: ${entities?.persons?.length > 0 ? entities.persons.map(p => p.name || p.text || p).join(', ') : 'None'}`);
      console.log(`References: ${entities?.referenceNumbers?.length > 0 ? entities.referenceNumbers.map(r => r.number || r.text || r).join(', ') : 'None'}`);
      console.log(`Departments: ${entities?.departments?.length > 0 ? entities.departments.join(', ') : 'None'}`);
      console.log(`Urgency Keywords: ${entities?.urgencyKeywords?.length > 0 ? entities.urgencyKeywords.join(', ') : 'None'}\n`);

      console.log('=== PRIORITY CALCULATION ===');
      console.log(`Score: ${result.priority.priority}/10`);
      console.log(`Reasoning: ${result.priority.reasoning}`);
      console.log(`\nPriority Factors:`);
      console.log(`  • Category: ${result.priority.factors.documentCategory}`);
      console.log(`  • Safety Related: ${result.priority.factors.safetyRelated}`);
      console.log(`  • Regulatory Compliance: ${result.priority.factors.regulatoryCompliance}`);
      console.log(`  • Has Deadline: ${result.priority.factors.hasDeadline}`);
      if (result.priority.factors.daysUntilDeadline) {
        console.log(`  • Days Until Deadline: ${result.priority.factors.daysUntilDeadline}`);
      }
      if (result.priority.factors.urgencyKeywords.length > 0) {
        console.log(`  • Urgency Keywords: ${result.priority.factors.urgencyKeywords.join(', ')}`);
      }
      if (result.priority.metadata.adjustments.length > 0) {
        console.log(`\nAdjustments:`);
        result.priority.metadata.adjustments.forEach(adj => {
          console.log(`  ${adj.adjustment > 0 ? '+' : ''}${adj.adjustment}: ${adj.reasoning}`);
        });
      }

      console.log(`\n⏱️  Total Pipeline Time: ${totalTime}ms`);
      return true;
    } else {
      console.log('❌ PIPELINE FAILED');
      console.log(`Error: ${result.error}`);
      return false;
    }

  } catch (error) {
    console.log(`❌ Pipeline Error: ${error.message}`);
    console.error(error);
    return false;
  }
}

testCompletePipeline().then(success => {
  process.exit(success ? 0 : 1);
});
