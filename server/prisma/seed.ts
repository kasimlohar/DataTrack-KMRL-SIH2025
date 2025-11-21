import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create demo users
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@kmrl.gov.in' },
    update: {},
    create: {
      email: 'admin@kmrl.gov.in',
      name: 'KMRL Admin',
      role: 'ADMIN',
      department: 'ADMINISTRATION'
    }
  });

  const engineerUser = await prisma.user.upsert({
    where: { email: 'engineer@kmrl.gov.in' },
    update: {},
    create: {
      email: 'engineer@kmrl.gov.in',
      name: 'Engineering Manager',
      role: 'MANAGER',
      department: 'ENGINEERING'
    }
  });

  const safetyUser = await prisma.user.upsert({
    where: { email: 'safety@kmrl.gov.in' },
    update: {},
    create: {
      email: 'safety@kmrl.gov.in',
      name: 'Safety Officer',
      role: 'OFFICER',
      department: 'SAFETY'
    }
  });

  console.log('Demo users created:', { adminUser, engineerUser, safetyUser });

  // Create sample documents
  const sampleDoc = await prisma.document.create({
    data: {
      title: 'Monthly Safety Report - September 2025',
      originalFilename: 'safety_report_sep_2025.pdf',
      filePath: '/uploads/demo/safety_report_sep_2025.pdf',
      fileSize: 2048576,
      mimeType: 'application/pdf',
      category: 'SAFETY',
      subcategory: 'INCIDENT_REPORT',
      extractedText: 'This is a sample safety report for demonstration purposes.',
      processingStatus: 'COMPLETED',
      createdBy: safetyUser.id
    }
  });

  console.log('Sample document created:', sampleDoc);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });