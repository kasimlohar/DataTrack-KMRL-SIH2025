import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { aiProcessingService } from '../src/services/aiProcessingService.js';
import { KMRLDocumentCategory } from '../src/types/ai.types.js';

const __filename = fileURLToPath(import.meta.url);

/**
 * Test script for AI services
 * Tests the complete AI processing pipeline
 */
async function testAIServices() {
  console.log('🚀 Starting DataTrack AI Services Test\n');

  try {
    // Test 1: Service Health Check
    console.log('1️⃣ Testing Service Health...');
    const health = await aiProcessingService.getHealthStatus();
    console.log(`   Overall Health: ${health.overall}`);
    console.log(`   Services: OCR=${health.services.ocr}, Classification=${health.services.classification}, Entities=${health.services.entityExtraction}, Priority=${health.services.priorityCalculation}`);
    if (health.errors.length > 0) {
      console.log(`   ⚠️ Warnings: ${health.errors.join(', ')}`);
    }
    console.log('');

    // Test 2: OCR Only
    console.log('2️⃣ Testing OCR Service...');
    try {
      // Create a test document buffer (you can replace this with actual file reading)
      const testText = "KMRL Safety Report\nDate: 25/11/2024\nStation: Aluva\nIncident Type: Emergency\nAmount: ₹50,000\nJob Card: JOB-2024-1234";
      const testText = "KMRL Safety Report\nDate: 25/11/2024\nStation: Aluva\nIncident Type: Emergency\nAmount: ₹50,000\nJob Card: JOB-2024-1234";
      const testBuffer = Buffer.from(testText); // Simulated for testing

      console.log(`   ⚠️ Note: Using simulated text buffer for OCR test`);
      console.log(`   Text: "${testText}"`);
      // Use the buffer so linters/compilers don't report it as unused
      console.log(`   Buffer length: ${testBuffer.length} bytes`);
      console.log('');
      console.log(`   ❌ OCR Test Error: ${error.message}`);
    }

    // Test 3: Classification Service
    console.log('3️⃣ Testing Classification Service...');
    try {
      const { classificationService } = await import('../src/services/classificationService.js');

      const testCases = [
        {
          text: "Emergency safety incident at Aluva station requiring immediate attention. Critical infrastructure failure.",
          expected: 'SAFETY'
        },
        {
          text: "Monthly maintenance schedule for rolling stock. Service due on 30th November 2024.",
          expected: 'MAINTENANCE'
        },
        {
          text: "Purchase order #PO-2024-5678 for track maintenance equipment worth ₹5,50,000.",
          expected: 'FINANCIAL'
        },
        {
          text: "സുരക്ഷ റിപ്പോർട്ട് - അലുവ സ്റ്റേഷനിൽ അപകടം സംഭവിച്ചു",
          expected: 'SAFETY'
        }
      ];

      for (const testCase of testCases) {
        const result = await classificationService.classifyDocument(testCase.text);
        const isCorrect = result.category === testCase.expected;
        console.log(`   ${isCorrect ? '✅' : '❌'} Text: "${testCase.text.substring(0, 50)}..."`);
        console.log(`   Predicted: ${result.category} (${result.confidence.toFixed(2)} confidence)`);
        console.log(`   Expected: ${testCase.expected}`);
        console.log(`   Reasoning: ${result.reasoning}`);
        console.log('');
      }
    } catch (error) {
      console.log(`   ❌ Classification Test Error: ${error.message}`);
    }

    // Test 4: Entity Extraction Service
    console.log('4️⃣ Testing Entity Extraction Service...');
    try {
      const { entityExtractionService } = await import('../src/services/entityExtractionService.js');

      const testText = `Invoice #INV-2024-9876 for maintenance work at Kochi Metro.
Date: 15/12/2024
Amount: ₹2,50,000 (Two lakhs fifty thousand)
Location: Aluva Station
Contractor: Mr. John Doe, Senior Engineer
Department: Engineering
Urgency: Critical maintenance required immediately
Job Card: JOB-2024-5555`;

      const result = await entityExtractionService.extractEntities(
        testText,
        KMRLDocumentCategory.MAINTENANCE
      );

      console.log(`   ✅ Found ${result.entities.dates.length} dates:`);
      result.entities.dates.forEach(date =>
        console.log(`      - ${date.text} → ${date.date.toISOString().split('T')[0]} (${date.type})`)
      );

      console.log(`   ✅ Found ${result.entities.amounts.length} amounts:`);
      result.entities.amounts.forEach(amount =>
        console.log(`      - ${amount.text} → ₹${amount.amount.toLocaleString('en-IN')} (${amount.type})`)
      );

      console.log(`   ✅ Found ${result.entities.locations.length} locations:`);
      result.entities.locations.forEach(location =>
        console.log(`      - ${location.text} → ${location.location} (${location.type})`)
      );

      console.log(`   ✅ Found ${result.entities.persons.length} persons:`);
      result.entities.persons.forEach(person =>
        console.log(`      - ${person.text} → ${person.name} (${person.role || 'N/A'})`)
      );

      console.log(`   ✅ Found ${result.entities.referenceNumbers.length} references:`);
      result.entities.referenceNumbers.forEach(ref =>
        console.log(`      - ${ref.text} → ${ref.number} (${ref.type})`)
      );

      console.log(`   ✅ Found ${result.entities.urgencyKeywords.length} urgency keywords: ${result.entities.urgencyKeywords.join(', ')}`);
      console.log('');
    } catch (error) {
      console.log(`   ❌ Entity Extraction Test Error: ${error.message}`);
    }

    // Test 5: Priority Calculation Service
    console.log('5️⃣ Testing Priority Calculation Service...');
    try {
      const { priorityCalculationService } = await import('../src/services/priorityCalculationService.js');

      const testCases = [
        {
          category: KMRLDocumentCategory.SAFETY,
          entities: {
            dates: [{ text: '25/11/2024', date: new Date(), type: 'deadline' }],
            amounts: [],
            locations: [{ text: 'Aluva Station', location: 'Aluva', type: 'station' }],
            persons: [],
            referenceNumbers: [],
            departments: ['Safety'],
            urgencyKeywords: ['emergency', 'critical', 'immediate']
          },
          description: 'Safety emergency with critical urgency'
        },
        {
          category: KMRLDocumentCategory.FINANCIAL,
          entities: {
            dates: [],
            amounts: [{ text: '₹10,00,000', amount: 1000000, currency: 'INR', type: 'invoice' }],
            locations: [],
            persons: [],
            referenceNumbers: [],
            departments: ['Finance'],
            urgencyKeywords: []
          },
          description: 'Financial document with large amount'
        },
        {
          category: KMRLDocumentCategory.HR,
          entities: {
            dates: [],
            amounts: [],
            locations: [],
            persons: [],
            referenceNumbers: [],
            departments: ['HR'],
            urgencyKeywords: []
          },
          description: 'Regular HR document'
        }
      ];

      for (const testCase of testCases) {
        const result = await priorityCalculationService.calculatePriority(
          testCase.category,
          testCase.entities
        );

        console.log(`   📊 ${testCase.description}:`);
        console.log(`      Category: ${testCase.category}`);
        console.log(`      Priority: ${result.priority}/10`);
        console.log(`      Reasoning: ${result.reasoning}`);
        console.log('');
      }
    } catch (error) {
      console.log(`   ❌ Priority Calculation Test Error: ${error.message}`);
    }

    // Test 6: Complete Pipeline (Simulated)
    console.log('6️⃣ Testing Complete Pipeline (Simulated)...');
    try {
      // Since we can't easily create a real image buffer for testing,
      // we'll simulate the complete pipeline with text processing only
      const simulatedText = `KMRL महानत्व जाँच रिपोर्ट
स्टेशन: कोच्चि सेंट्रल
दिनांक: 25/11/2024
गुरुता: तुरंत
रकम: ₹5,00,000
संदर्भ: JOB-2024-7890

मुख्य बिंदुs:
1. प्लेटफॉर्म सुरक्षा जांच
2. एस्केलेटर मरम्मत आवश्यक
3. आपातकालीन बैकअप सिस्टम चेक

अनुशंसा: तुरंत कार्रवाई की आवश्यकता`;

      console.log(`   📝 Processing simulated document...`);
      console.log(`   Text: "${simulatedText.substring(0, 100)}..."`);

      // Test individual services with the text
      const { classificationService } = await import('../src/services/classificationService.js');
      const { entityExtractionService } = await import('../src/services/entityExtractionService.js');
      const { priorityCalculationService } = await import('../src/services/priorityCalculationService.js');

      const simulatedOCR = {
        success: true,
        fullText: simulatedText,
        confidence: 0.95,
        language: 'mixed',
        blocks: [],
        metadata: { processingTime: 1000, apiProvider: 'Simulated', textLength: simulatedText.length }
      };
    };

    // Run classification
    const classification = await classificationService.classifyDocument(simulatedText, 'mixed');

    // Run entity extraction
    const entities = await entityExtractionService.extractEntities(
      simulatedText,
      classification.category,
      'mixed'
    );

    // Run priority calculation
    const priority = await priorityCalculationService.calculatePriority(
      classification.category,
      entities.entities,
      simulatedText
    );

    console.log(`   ✅ Simulated Pipeline Results:`);
    console.log(`      OCR: ${simulatedOCR.fullText.length} chars, ${simulatedOCR.language} language`);
    console.log(`      Classification: ${classification.category} (${classification.confidence.toFixed(2)} confidence)`);
    console.log(`      Entities: ${entities.entities.dates.length} dates, ${entities.entities.amounts.length} amounts, ${entities.entities.locations.length} locations`);
    console.log(`      Priority: ${priority.priority}/10 - ${priority.reasoning.split(';')[priority.reasoning.split(';').length - 1].trim()}`);
    console.log('');
  } catch (error) {
    console.log(`   ❌ Complete Pipeline Test Error: ${error.message}`);
  }

  console.log('🎉 DataTrack AI Services Test Completed!');
  console.log('\n📋 Test Summary:');
  console.log('   ✅ Service health check completed');
  console.log('   ✅ Classification service tested with 4 test cases');
  console.log('   ✅ Entity extraction service tested');
  console.log('   ✅ Priority calculation service tested with 3 scenarios');
  console.log('   ✅ Complete pipeline simulation completed');
  console.log('\n🔧 Next Steps:');
  console.log('   1. Set up Google Cloud Vision API credentials');
  console.log('   2. Set up Gemini API key');
  console.log('   3. Test with real document files');
  console.log('   4. Integrate with document upload controller');

} catch (error) {
  console.error('💥 Test failed:', error);
  process.exit(1);
}
}

// Run the test
if (import.meta.url === `file://${process.argv[1]}`) {
  testAIServices().catch(console.error);
}
