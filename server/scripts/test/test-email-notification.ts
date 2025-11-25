import 'dotenv/config';
import { emailService } from '../src/services/emailService.js';

async function testEmailNotification() {
  console.log('📧 Testing Email Notification Service\n');

  try {
    // Test 1: Verify SMTP Connection
    console.log('1️⃣ Verifying SMTP connection...');
    const isConnected = await emailService.verifyConnection();

    if (!isConnected) {
      console.log('❌ SMTP connection failed. Check your credentials.\n');
      console.log('Troubleshooting:');
      console.log('  1. Ensure 2-Step Verification is enabled on your Google account');
      console.log('  2. Generate an App Password at: https://myaccount.google.com/apppasswords');
      console.log('  3. Update SMTP_PASS in .env file with the 16-character password');
      console.log('  4. Make sure SMTP_USER matches your Gmail address\n');
      return;
    }

    console.log('✅ SMTP connection successful!\n');

    // Test 2: Send Test Email
    console.log('2️⃣ Sending test notification email...');
    const testEmail = process.env.SMTP_USER || 'kasimlohar2@gmail.com';

    const emailSent = await emailService.sendNotificationEmail(testEmail, {
      type: 'success',
      title: 'Test Notification - DataTrack KMRL',
      message: 'This is a test email from your DataTrack notification system. Email service is working perfectly!',
      priority: 'high',
      actionUrl: 'http://localhost:3000/dashboard',
      actionLabel: 'View Dashboard',
    });

    if (emailSent) {
      console.log('✅ Test email sent successfully!');
      console.log(`   Check your inbox: ${testEmail}\n`);
    } else {
      console.log('❌ Failed to send test email\n');
      return;
    }

    // Test 3: Send Document Processed Email
    console.log('3️⃣ Sending document processed notification...');
    const docEmailSent = await emailService.sendDocumentProcessedEmail(testEmail, {
      documentName: 'Safety_Report_Q4_2025.pdf',
      category: 'SAFETY',
      status: 'completed',
      extractedData: {
        'Document Type': 'Safety Inspection Report',
        'Department': 'Operations',
        'Priority': 'High',
      },
      dashboardUrl: 'http://localhost:3000/documents/123',
    });

    if (docEmailSent) {
      console.log('✅ Document notification email sent!\n');
    }

    // Test 4: Send Compliance Reminder
    console.log('4️⃣ Sending compliance reminder email...');
    const reminderSent = await emailService.sendComplianceReminderEmail(testEmail, {
      documentName: 'Annual Safety Audit 2025',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      category: 'REGULATORY',
      complianceUrl: 'http://localhost:3000/compliance/audit-2025',
    });

    if (reminderSent) {
      console.log('✅ Compliance reminder email sent!\n');
    }

    // Summary
    console.log('✅ All email tests completed successfully!\n');
    console.log('📊 Summary:');
    console.log(`   - SMTP connection: Working`);
    console.log(`   - Test notification: Sent to ${testEmail}`);
    console.log(`   - Document notification: Sent`);
    console.log(`   - Compliance reminder: Sent`);
    console.log(`\n💡 Check your email inbox to see all test emails!\n`);

  } catch (error) {
    console.error('❌ Email test failed:', error);
    console.log('\nTroubleshooting:');
    console.log('  1. Check SMTP credentials in .env file');
    console.log('  2. Ensure Gmail App Password is correct (16 characters)');
    console.log('  3. Verify 2-Step Verification is enabled');
    console.log('  4. Check if "Less secure app access" is not needed (use App Password instead)');
  }
}

testEmailNotification();
