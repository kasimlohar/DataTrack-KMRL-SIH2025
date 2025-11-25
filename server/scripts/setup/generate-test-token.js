/**
 * Generate Test JWT Token
 * Smart India Hackathon 2025 - DataTrack
 *
 * This script generates a valid JWT token for testing purposes
 * using an existing user ID from the database
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';
import fs from 'fs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!JWT_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Missing required environment variables!');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function generateTestToken() {
  try {
    console.log('\n🔍 Finding existing user in database...\n');

    // Get first user from database
    const { data: users, error } = await supabase
      .from('user')
      .select('id, email, role')
      .limit(5);

    if (error) {
      throw error;
    }

    if (!users || users.length === 0) {
      console.error('❌ No users found in database!');
      console.log('\nPlease create a user first:');
      console.log('  1. Run the seed script: npm run seed');
      console.log('  2. Or create user in Supabase Dashboard\n');
      process.exit(1);
    }

    console.log('✅ Found users:');
    users.forEach((user, index) => {
      console.log(`  ${index + 1}. ${user.email} (${user.role})`);
    });

    // Use first user
    const user = users[0];
    console.log(`\n🎯 Using user: ${user.email} (ID: ${user.id})\n`);

    // Generate token
    const payload = {
      id: user.id,
      userId: user.id,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    console.log('✅ Token generated successfully!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('TOKEN (save this for testing):');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(token);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Save to file
    const tokenData = {
      token,
      email: user.email,
      userId: user.id,
      role: user.role,
      created: new Date().toISOString(),
      expiresIn: '24h'
    };

    fs.writeFileSync('test-token.json', JSON.stringify(tokenData, null, 2));
    console.log('💾 Token saved to: test-token.json\n');

    // Test the token
    console.log('🧪 Token payload:');
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log(JSON.stringify(decoded, null, 2));
    console.log('');

    console.log('📋 Usage in curl:');
    console.log(`curl -H "Authorization: Bearer ${token}" http://localhost:8000/api/documents\n`);

    console.log('📋 Usage in PowerShell:');
    console.log(`$headers = @{ "Authorization" = "Bearer ${token}" }`);
    console.log(`Invoke-RestMethod -Uri "http://localhost:8000/api/documents" -Headers $headers\n`);

  } catch (error) {
    console.error('❌ Error generating token:', error.message);
    process.exit(1);
  }
}

generateTestToken();
