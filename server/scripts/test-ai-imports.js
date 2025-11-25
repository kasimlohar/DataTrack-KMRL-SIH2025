// Test script to verify AI services imports are working
const path = require('path');

async function testImports() {
  try {
    console.log('Testing AI services imports...\n');

    // Test individual service imports
    console.log('✓ Testing classifier service...');
    const { ClassificationService, classificationService } = require('./src/services/ai/classifier');
    console.log('✓ Classifier service imported successfully');
    console.log('  - ClassificationService class:', typeof ClassificationService);
    console.log('  - classificationService instance:', typeof classificationService);

    console.log('\n✓ Testing extractor service...');
    const { EntityExtractionService, entityExtractionService } = require('./src/services/ai/extractor');
    console.log('✓ Extractor service imported successfully');
    console.log('  - EntityExtractionService class:', typeof EntityExtractionService);
    console.log('  - entityExtractionService instance:', typeof entityExtractionService);

    console.log('\n✓ Testing index exports...');
    const aiServices = require('./src/services/ai/index');
    console.log('✓ Index exports imported successfully');
    console.log('  - Available exports:', Object.keys(aiServices).slice(0, 10).join(', '), '...');

    // Test a simple function call
    console.log('\n✓ Testing function calls...');
    const sampleClassification = classificationService.getSampleClassification('safety-report.pdf');
    console.log('✓ Sample classification:', sampleClassification.category, '-', sampleClassification.confidence);

    const sampleEntities = entityExtractionService.getSampleEntities('SAFETY');
    console.log('✓ Sample entities:', sampleEntities.entities.length, 'entities found');

    console.log('\n🎉 All imports working correctly!');

  } catch (error) {
    console.error('❌ Import test failed:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testImports();
