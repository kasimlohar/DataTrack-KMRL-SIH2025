import React from 'react';

export function UploadDebugger() {
  const testUpload = async () => {
    try {
      console.log('🔍 Starting upload service debug test...');

      // Import the service
      const { documentUploadService } = await import('@/lib/upload-service');
      console.log('✅ Upload service imported successfully');

      // Test getUserId function
      const { AuthService } = await import('@/lib/auth');
      const user = await AuthService.getCurrentUser();
      console.log('👤 Current user:', user);

      // Test API connection
      const testUserId = '18da6012-2c28-4eef-8f6e-90416211db48';

      const testResponse = await fetch('http://localhost:8001/api/documents/presign?user_id=' + testUserId, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: 'debug-test.pdf',
          content_type: 'application/pdf',
          file_size: 1024,
          metadata: { test: true }
        })
      });

      console.log('🌐 API Response Status:', testResponse.status);
      console.log('🌐 API Response Headers:', testResponse.headers);

      const responseText = await testResponse.text();
      console.log('🌐 API Response Body:', responseText);

      if (testResponse.ok) {
        console.log('✅ Backend API is working correctly');
        const data = JSON.parse(responseText);
        console.log('📋 Presigned URL data:', data);
      } else {
        console.error('❌ Backend API error:', responseText);
      }

    } catch (error) {
      console.error('❌ Debug test failed:', error);
      console.error('Stack trace:', error instanceof Error ? error.stack : 'Unknown error');
    }
  };

  React.useEffect(() => {
    testUpload();
  }, []);

  return (
    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
      <h3 className="font-semibold text-yellow-800">🔍 Upload Debug Test Running</h3>
      <p className="text-sm text-yellow-700">Check the browser console for detailed debug information.</p>
    </div>
  );
}
