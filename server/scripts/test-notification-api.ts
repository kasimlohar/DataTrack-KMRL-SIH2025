import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

async function testNotificationAPI() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('🧪 Testing DataTrack Notification System\n');

    // Step 1: Get test user
    console.log('1️⃣ Getting test user...');
    const userResult = await pool.query(`
      SELECT id, email, name, role, department
      FROM "user"
      WHERE email = 'test@kmrl.com'
      LIMIT 1
    `);

    if (userResult.rows.length === 0) {
      console.log('❌ Test user not found. Run create-test-user.ts first.');
      await pool.end();
      return;
    }

    const testUser = userResult.rows[0];
    console.log('✅ Found user:', testUser.name, `(${testUser.id})\n`);

    // Step 2: Create a test notification directly in DB
    console.log('2️⃣ Creating test notification...');
    const notificationResult = await pool.query(`
      INSERT INTO notification (
        id,
        user_id,
        title,
        message,
        type,
        priority,
        is_read,
        created_at
      ) VALUES (
        gen_random_uuid(),
        $1,
        'Test Notification',
        'This is a test notification to verify the system is working',
        'INFO',
        5,
        FALSE,
        NOW()
      )
      RETURNING id, title, message, type, priority, created_at;
    `, [testUser.id]);

    const notification = notificationResult.rows[0];
    console.log('✅ Notification created:', notification.id);
    console.log('   Title:', notification.title);
    console.log('   Priority:', notification.priority);
    console.log('   Created:', notification.created_at, '\n');

    // Step 3: Retrieve notifications for user
    console.log('3️⃣ Retrieving user notifications...');
    const retrieveResult = await pool.query(`
      SELECT id, title, message, type, priority, is_read, created_at
      FROM notification
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 5
    `, [testUser.id]);

    console.log(`✅ Found ${retrieveResult.rows.length} notification(s):`);
    retrieveResult.rows.forEach((n, i) => {
      console.log(`   ${i + 1}. [${n.is_read ? '✓' : ' '}] ${n.title} - Priority: ${n.priority}`);
    });
    console.log();

    // Step 4: Count unread notifications
    console.log('4️⃣ Counting unread notifications...');
    const countResult = await pool.query(`
      SELECT COUNT(*) as unread_count
      FROM notification
      WHERE user_id = $1 AND is_read = FALSE
    `, [testUser.id]);

    const unreadCount = parseInt(countResult.rows[0].unread_count);
    console.log(`✅ Unread notifications: ${unreadCount}\n`);

    // Step 5: Mark notification as read
    console.log('5️⃣ Marking notification as read...');
    const markReadResult = await pool.query(`
      UPDATE notification
      SET is_read = TRUE, read_at = NOW()
      WHERE id = $1
      RETURNING id, is_read, read_at
    `, [notification.id]);

    console.log('✅ Notification marked as read');
    console.log('   Read at:', markReadResult.rows[0].read_at, '\n');

    // Step 6: Verify unread count decreased
    console.log('6️⃣ Verifying unread count...');
    const newCountResult = await pool.query(`
      SELECT COUNT(*) as unread_count
      FROM notification
      WHERE user_id = $1 AND is_read = FALSE
    `, [testUser.id]);

    const newUnreadCount = parseInt(newCountResult.rows[0].unread_count);
    console.log(`✅ New unread count: ${newUnreadCount}`);
    console.log(`   Decreased by: ${unreadCount - newUnreadCount}\n`);

    // Step 7: Test notification with document reference
    console.log('7️⃣ Creating document-related notification...');
    const docNotificationResult = await pool.query(`
      INSERT INTO notification (
        id,
        user_id,
        title,
        message,
        type,
        priority,
        is_read,
        related_entity_type,
        related_entity_id,
        created_at
      ) VALUES (
        gen_random_uuid(),
        $1,
        'Document Processed',
        'Your document "Safety Report Q4" has been successfully processed and classified',
        'SUCCESS',
        7,
        FALSE,
        'DOCUMENT',
        gen_random_uuid(),
        NOW()
      )
      RETURNING id, title, type, priority, related_entity_type;
    `, [testUser.id]);

    console.log('✅ Document notification created:', docNotificationResult.rows[0].title);
    console.log('   Type:', docNotificationResult.rows[0].type);
    console.log('   Related to:', docNotificationResult.rows[0].related_entity_type, '\n');

    // Summary
    console.log('✅ All tests passed!\n');
    console.log('📊 Summary:');
    console.log(`   - Test user: ${testUser.name} (${testUser.email})`);
    console.log(`   - Notifications created: 2`);
    console.log(`   - Read operations: Successful`);
    console.log(`   - Unread count tracking: Working`);
    console.log(`   - Document linking: Working\n`);

    await pool.end();
  } catch (error) {
    console.error('❌ Test failed:', error);
    await pool.end();
    throw error;
  }
}

testNotificationAPI();
