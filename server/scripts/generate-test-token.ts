import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

const testUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'test@kmrl.com',
  role: 'admin'
};

const token = jwt.sign(
  testUser,
  process.env.JWT_SECRET!,
  { expiresIn: '24h' }
);

console.log('\n🔑 Test JWT Token Generated:\n');
console.log(token);
console.log('\n📋 Use this token in your requests:\n');
console.log(`Authorization: Bearer ${token}`);
console.log('\n👤 User details:');
console.log(JSON.stringify(testUser, null, 2));
