import { pool } from '../src/config/postgres';

async function seedDatabase() {
  const client = await pool.connect();

  try {
    console.log('🌱 Starting database seeding...\n');

    // Begin transaction
    await client.query('BEGIN');

    // ============================================
    // 1. SEED USERS
    // ============================================
    console.log('👥 Seeding users...');

    const users = [
      // Admin user (already created)
      {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'test@kmrl.com',
        name: 'Test User',
        role: 'ADMIN',
        department: 'OPERATIONS',
        employee_id: 'KMRL001'
      },
      // Directors
      {
        id: '10000000-0000-0000-0000-000000000001',
        email: 'director@kmrl.com',
        name: 'Dr. Rajesh Kumar',
        role: 'DIRECTOR',
        department: 'OPERATIONS',
        employee_id: 'KMRL101'
      },
      {
        id: '10000000-0000-0000-0000-000000000002',
        email: 'cfo@kmrl.com',
        name: 'Priya Menon',
        role: 'DIRECTOR',
        department: 'FINANCE',
        employee_id: 'KMRL102'
      },
      // Managers
      {
        id: '20000000-0000-0000-0000-000000000001',
        email: 'safety.manager@kmrl.com',
        name: 'Suresh Nair',
        role: 'MANAGER',
        department: 'SAFETY',
        employee_id: 'KMRL201'
      },
      {
        id: '20000000-0000-0000-0000-000000000002',
        email: 'eng.manager@kmrl.com',
        name: 'Anil Varma',
        role: 'MANAGER',
        department: 'ENGINEERING',
        employee_id: 'KMRL202'
      },
      {
        id: '20000000-0000-0000-0000-000000000003',
        email: 'hr.manager@kmrl.com',
        name: 'Lakshmi Iyer',
        role: 'MANAGER',
        department: 'HR',
        employee_id: 'KMRL203'
      },
      // Staff
      {
        id: '30000000-0000-0000-0000-000000000001',
        email: 'ops.staff@kmrl.com',
        name: 'Manoj Thomas',
        role: 'STAFF',
        department: 'OPERATIONS',
        employee_id: 'KMRL301'
      },
      {
        id: '30000000-0000-0000-0000-000000000002',
        email: 'finance.staff@kmrl.com',
        name: 'Divya Pillai',
        role: 'STAFF',
        department: 'FINANCE',
        employee_id: 'KMRL302'
      },
      {
        id: '30000000-0000-0000-0000-000000000003',
        email: 'safety.officer@kmrl.com',
        name: 'Vishnu Krishnan',
        role: 'STAFF',
        department: 'SAFETY',
        employee_id: 'KMRL303'
      },
      {
        id: '30000000-0000-0000-0000-000000000004',
        email: 'maintenance.staff@kmrl.com',
        name: 'Ravi Shankar',
        role: 'STAFF',
        department: 'MAINTENANCE',
        employee_id: 'KMRL304'
      }
    ];

    for (const user of users) {
      await client.query(
        `INSERT INTO "user" (id, email, name, role, department, employee_id, is_active, email_verified, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, true, true, NOW() - INTERVAL '${Math.floor(Math.random() * 90)} days')
         ON CONFLICT (id) DO NOTHING`,
        [user.id, user.email, user.name, user.role, user.department, user.employee_id]
      );
    }

    console.log(`✅ Created ${users.length} users\n`);

    // ============================================
    // 2. SEED DOCUMENTS
    // ============================================
    console.log('📄 Seeding documents...');

    const categories = ['ENGINEERING', 'SAFETY', 'FINANCIAL', 'REGULATORY', 'HR', 'OPERATIONAL', 'MAINTENANCE'];
    const statuses = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'APPROVED'];
    const priorities = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    const documentTemplates = [
      { title: 'Safety Inspection Report - Line 1', original_filename: 'safety-inspection-line1.pdf', category: 'SAFETY', priority_score: 9, department: 'SAFETY' },
      { title: 'Monthly Financial Statement - October 2024', original_filename: 'financial-statement-oct2024.pdf', category: 'FINANCIAL', priority_score: 7, department: 'FINANCE' },
      { title: 'Track Maintenance Schedule Q4 2024', original_filename: 'track-maintenance-q4.pdf', category: 'MAINTENANCE', priority_score: 8, department: 'MAINTENANCE' },
      { title: 'Employee Onboarding Checklist', original_filename: 'onboarding-checklist.pdf', category: 'HR', priority_score: 5, department: 'HR' },
      { title: 'Fire Safety Compliance Certificate', original_filename: 'fire-safety-cert.pdf', category: 'REGULATORY', priority_score: 10, department: 'SAFETY' },
      { title: 'Electrical Systems Upgrade Proposal', original_filename: 'electrical-upgrade.pdf', category: 'ENGINEERING', priority_score: 7, department: 'ENGINEERING' },
      { title: 'Daily Operations Report - November 20', original_filename: 'daily-ops-nov20.pdf', category: 'OPERATIONAL', priority_score: 4, department: 'OPERATIONS' },
      { title: 'Vendor Contract - Track Equipment', original_filename: 'vendor-contract-track.pdf', category: 'FINANCIAL', priority_score: 6, department: 'FINANCE' },
      { title: 'Emergency Evacuation Drill Report', original_filename: 'evacuation-drill.pdf', category: 'SAFETY', priority_score: 9, department: 'SAFETY' },
      { title: 'Signal System Maintenance Log', original_filename: 'signal-maintenance.pdf', category: 'MAINTENANCE', priority_score: 7, department: 'MAINTENANCE' },
      { title: 'Staff Training Program Schedule', original_filename: 'training-schedule.pdf', category: 'HR', priority_score: 5, department: 'HR' },
      { title: 'Environmental Impact Assessment', original_filename: 'environmental-impact.pdf', category: 'REGULATORY', priority_score: 8, department: 'ENGINEERING' },
      { title: 'Platform Safety Barriers Installation', original_filename: 'platform-barriers.pdf', category: 'ENGINEERING', priority_score: 9, department: 'ENGINEERING' },
      { title: 'Passenger Complaint Resolution Log', original_filename: 'complaint-resolution.pdf', category: 'OPERATIONAL', priority_score: 6, department: 'OPERATIONS' },
      { title: 'Annual Audit Report 2024', original_filename: 'annual-audit-2024.pdf', category: 'FINANCIAL', priority_score: 10, department: 'FINANCE' },
      { title: 'COVID-19 Safety Protocols Update', original_filename: 'covid-protocols.pdf', category: 'SAFETY', priority_score: 8, department: 'SAFETY' },
      { title: 'Rolling Stock Procurement Plan', original_filename: 'rolling-stock-procurement.pdf', category: 'FINANCIAL', priority_score: 7, department: 'FINANCE' },
      { title: 'Station Cleaning & Hygiene Report', original_filename: 'station-cleaning.pdf', category: 'OPERATIONAL', priority_score: 4, department: 'OPERATIONS' },
      { title: 'Accessibility Compliance Checklist', original_filename: 'accessibility-compliance.pdf', category: 'REGULATORY', priority_score: 7, department: 'ENGINEERING' },
      { title: 'Escalator Maintenance Certificate', original_filename: 'escalator-maintenance.pdf', category: 'MAINTENANCE', priority_score: 8, department: 'MAINTENANCE' },
      { title: 'Employee Performance Reviews Q3', original_filename: 'performance-reviews-q3.pdf', category: 'HR', priority_score: 5, department: 'HR' },
      { title: 'Power Supply Interruption Report', original_filename: 'power-interruption.pdf', category: 'ENGINEERING', priority_score: 9, department: 'ENGINEERING' },
      { title: 'Ticket Revenue Collection Report', original_filename: 'revenue-collection.pdf', category: 'FINANCIAL', priority_score: 6, department: 'FINANCE' },
      { title: 'Fire Extinguisher Inspection Log', original_filename: 'fire-extinguisher-log.pdf', category: 'SAFETY', priority_score: 7, department: 'SAFETY' },
      { title: 'Air Conditioning System Maintenance', original_filename: 'ac-maintenance.pdf', category: 'MAINTENANCE', priority_score: 6, department: 'MAINTENANCE' },
      { title: 'Leave Application Processing Guidelines', original_filename: 'leave-guidelines.pdf', category: 'HR', priority_score: 3, department: 'HR' },
      { title: 'Platform Extension Feasibility Study', original_filename: 'platform-extension.pdf', category: 'ENGINEERING', priority_score: 8, department: 'ENGINEERING' },
      { title: 'Daily Ridership Statistics Report', original_filename: 'ridership-stats.pdf', category: 'OPERATIONAL', priority_score: 5, department: 'OPERATIONS' },
      { title: 'Noise Pollution Control Certificate', original_filename: 'noise-control-cert.pdf', category: 'REGULATORY', priority_score: 6, department: 'ENGINEERING' },
      { title: 'Track Inspection Drone Survey Results', original_filename: 'drone-survey.pdf', category: 'SAFETY', priority_score: 9, department: 'SAFETY' }
    ];

    const documentIds: string[] = [];

    for (let i = 0; i < documentTemplates.length; i++) {
      const template = documentTemplates[i];
      const documentId = `d${String(i + 1).padStart(7, '0')}-0000-0000-0000-000000000001`;
      documentIds.push(documentId);

      const createdBy = users[Math.floor(Math.random() * users.length)].id;
      const daysAgo = Math.floor(Math.random() * 60); // Last 60 days
      const status = statuses[Math.floor(Math.random() * statuses.length)];

      const processingStarted = status !== 'PENDING' ? `NOW() - INTERVAL '${daysAgo} days' + INTERVAL '5 minutes'` : 'NULL';
      const processingCompleted = status === 'COMPLETED' || status === 'APPROVED' ? `NOW() - INTERVAL '${daysAgo} days' + INTERVAL '${10 + Math.floor(Math.random() * 50)} minutes'` : 'NULL';

      await client.query(
        `INSERT INTO document (
          id, title, original_filename, category, priority_score, department, processing_status,
          file_path, file_size, mime_type, created_by, created_at, processing_started_at,
          processing_completed_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
          NOW() - INTERVAL '${daysAgo} days',
          ${processingStarted},
          ${processingCompleted}
        )`,
        [
          documentId,
          template.title,
          template.original_filename,
          template.category,
          template.priority_score,
          template.department,
          status,
          `/uploads/${documentId}.pdf`,
          Math.floor(100000 + Math.random() * 5000000), // 100KB - 5MB
          'application/pdf',
          createdBy
        ]
      );
    }

    console.log(`✅ Created ${documentTemplates.length} documents\n`);

    // ============================================
    // 3. SEED DOCUMENT CONTENT
    // ============================================
    console.log('📝 Seeding document content...');

    for (const docId of documentIds) {
      const hasOCR = Math.random() > 0.1; // 90% have OCR

      if (hasOCR) {
        const ocrConfidence = 0.75 + Math.random() * 0.24; // 75-99%
        const pageCount = Math.floor(1 + Math.random() * 20); // 1-20 pages

        await client.query(
          `INSERT INTO document_content (
            document_id, extracted_text, ocr_confidence, page_count, language_detected, created_at
          ) VALUES ($1, $2, $3, $4, $5, NOW())`,
          [
            docId,
            'Sample extracted text content from OCR processing. This document contains important information regarding KMRL operations and compliance requirements.',
            ocrConfidence,
            pageCount,
            Math.random() > 0.7 ? 'ml' : 'en'
          ]
        );
      }
    }

    console.log(`✅ Created document content for ${documentIds.length} documents\n`);

    // ============================================
    // 4. SEED COMPLIANCE DATA
    // ============================================
    console.log('✅ Seeding compliance data...');

    const complianceTypes = ['Safety Inspection', 'Environmental Compliance', 'Financial Audit', 'Regulatory Review', 'Quality Assurance'];
    const complianceStatuses: Array<'COMPLIANT' | 'NON_COMPLIANT' | 'PENDING' | 'OVERDUE' | 'NEEDS_REVIEW'> = ['COMPLIANT', 'NON_COMPLIANT', 'PENDING', 'OVERDUE', 'NEEDS_REVIEW'];

    let complianceCount = 0;
    for (const docId of documentIds) {
      if (Math.random() > 0.4) { // 60% of documents have compliance records
        const complianceType = complianceTypes[Math.floor(Math.random() * complianceTypes.length)];
        const complianceStatus = complianceStatuses[Math.floor(Math.random() * complianceStatuses.length)];
        const daysAgo = Math.floor(Math.random() * 90);

        await client.query(
          `INSERT INTO document_compliance (
            document_id, compliance_type, compliance_status, assigned_to, notes, created_by, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, NOW() - INTERVAL '${daysAgo} days', NOW() - INTERVAL '${daysAgo} days')`,
          [
            docId,
            complianceType,
            complianceStatus,
            users[Math.floor(Math.random() * users.length)].id,
            complianceStatus === 'NON_COMPLIANT' ? 'Requires immediate attention and corrective action' : 'Document meets all compliance requirements',
            users[Math.floor(Math.random() * users.length)].id
          ]
        );
        complianceCount++;
      }
    }

    console.log(`✅ Created ${complianceCount} compliance records\n`);

    // ============================================
    // 5. SEED NOTIFICATIONS
    // ============================================
    console.log('🔔 Seeding notifications...');

    const notificationTypes: Array<'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS'> = ['INFO', 'WARNING', 'ERROR', 'SUCCESS'];

    let notificationCount = 0;
    for (let i = 0; i < 50; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const notifType = notificationTypes[Math.floor(Math.random() * notificationTypes.length)];
      const daysAgo = Math.floor(Math.random() * 30);

      await client.query(
        `INSERT INTO notification (
          user_id, notification_type, title, message, is_read, document_id, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW() - INTERVAL '${daysAgo} days')`,
        [
          user.id,
          notifType,
          `${notifType} Notification`,
          `You have a new ${notifType.toLowerCase()} notification regarding document processing`,
          Math.random() > 0.4, // 40% unread
          documentIds[Math.floor(Math.random() * documentIds.length)]
        ]
      );
      notificationCount++;
    }

    console.log(`✅ Created ${notificationCount} notifications\n`);

    // ============================================
    // 7. SEED USER ACTIVITY
    // ============================================
    console.log('📊 Seeding user activity...');

    const activityTypes: Array<'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT' | 'SHARE' | 'DOWNLOAD' | 'COMMENT'> = ['CREATE', 'READ', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'SHARE', 'DOWNLOAD', 'COMMENT'];

    let activityCount = 0;
    for (let i = 0; i < 200; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const activityType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
      const daysAgo = Math.floor(Math.random() * 60);

      await client.query(
        `INSERT INTO user_activity (
          user_id, user_email, user_name, activity_type, description, resource_type, resource_id, ip_address, user_agent, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW() - INTERVAL '${daysAgo} days' - INTERVAL '${Math.floor(Math.random() * 24)} hours')`,
        [
          user.id,
          user.email,
          user.name,
          activityType,
          `User ${activityType.toLowerCase()}d a document`,
          'DOCUMENT',
          documentIds[Math.floor(Math.random() * documentIds.length)],
          `192.168.1.${Math.floor(1 + Math.random() * 254)}`,
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        ]
      );
      activityCount++;
    }

    console.log(`✅ Created ${activityCount} user activity records\n`);

    // ============================================
    // 8. SEED PROCESSING JOBS
    // ============================================
    console.log('⚙️ Seeding processing jobs...');

    const jobStatuses = ['completed', 'failed', 'running', 'pending'];
    const jobTypes = ['ocr', 'classification', 'extraction', 'summary'];

    let jobCount = 0;
    for (const docId of documentIds) {
      for (const jobType of jobTypes) {
        const jobStatus = jobStatuses[Math.floor(Math.random() * jobStatuses.length)];
        const daysAgo = Math.floor(Math.random() * 45);

        const startedAt = `NOW() - INTERVAL '${daysAgo} days' + INTERVAL '2 minutes'`;
        const completedAt = jobStatus === 'completed' || jobStatus === 'failed'
          ? `NOW() - INTERVAL '${daysAgo} days' + INTERVAL '${5 + Math.floor(Math.random() * 20)} minutes'`
          : 'NULL';

        await client.query(
          `INSERT INTO processing_job (
            document_id, job_type, job_status, started_at, completed_at, error_message, created_at
          ) VALUES (
            $1, $2, $3, ${startedAt}, ${completedAt}, $4, NOW() - INTERVAL '${daysAgo} days'
          )`,
          [
            docId,
            jobType,
            jobStatus,
            jobStatus === 'failed' ? 'Processing timeout or invalid format' : null
          ]
        );
        jobCount++;
      }
    }

    console.log(`✅ Created ${jobCount} processing jobs\n`);

    // ============================================
    // 9. REFRESH MATERIALIZED VIEW
    // ============================================
    console.log('🔄 Refreshing materialized view...');
    await client.query('REFRESH MATERIALIZED VIEW mv_daily_analytics');
    console.log('✅ Materialized view refreshed\n');

    // Commit transaction
    await client.query('COMMIT');

    console.log('✨ Database seeding completed successfully!\n');
    console.log('📈 Summary:');
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Documents: ${documentTemplates.length}`);
    console.log(`   - Compliance Records: ${complianceCount}`);
    console.log(`   - Notifications: ${notificationCount}`);
    console.log(`   - User Activities: ${activityCount}`);
    console.log(`   - Processing Jobs: ${jobCount}`);

  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDatabase().catch(console.error);
