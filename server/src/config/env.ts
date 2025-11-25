/**
 * Environment Configuration
 * Ensures proper loading and resolution of environment variables
 */

import dotenv from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env file
dotenv.config();

/**
 * Resolve Google Cloud credentials path
 * Converts relative paths to absolute paths
 */
export function getGoogleCredentialsPath(): string | undefined {
  const credentials = process.env.GOOGLE_APPLICATION_CREDENTIALS;

  if (!credentials) {
    return undefined;
  }

  // If it's a relative path, resolve it relative to server root
  if (credentials.startsWith('.')) {
    const serverRoot = resolve(process.cwd());
    return resolve(serverRoot, credentials);
  }

  return credentials;
}

/**
 * Environment configuration with proper type safety
 */
export const config = {
  // Server
  port: parseInt(process.env.PORT || '8000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',

  // Supabase
  supabaseUrl: process.env.SUPABASE_URL!,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY!,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY!,
  databaseUrl: process.env.DATABASE_URL!,

  // AI/ML
  geminiApiKey: process.env.GEMINI_API_KEY!,
  googleApplicationCredentials: getGoogleCredentialsPath(),
  googleCloudProjectId: process.env.GOOGLE_CLOUD_PROJECT_ID,

  // Google Document AI
  googleDocumentAIProcessorId: process.env.GOOGLE_DOCUMENT_AI_PROCESSOR_ID || '',
  googleDocumentAILocation: process.env.GOOGLE_DOCUMENT_AI_LOCATION || 'us',

  // Pinecone
  pineconeApiKey: process.env.PINECONE_API_KEY!,
  pineconeIndexName: process.env.PINECONE_INDEX_NAME || 'kmrl-documents',
  pineconeEnvironment: process.env.PINECONE_ENVIRONMENT || 'us-east-1-aws',

  // Storage
  useSupabaseStorage: process.env.USE_SUPABASE_STORAGE === 'true',
  awsRegion: process.env.AWS_REGION || 'ap-south-1',
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  s3BucketName: process.env.S3_BUCKET_NAME || 'kmrl-datatrack-docs',
  storageBucket: process.env.STORAGE_BUCKET || 'kmrl-datatrack-docs',

  // Redis
  redisUrl: process.env.REDIS_URL,
  redisToken: process.env.REDIS_TOKEN,

  // JWT
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-key',

  // Email
  smtpHost: process.env.SMTP_HOST,
  smtpPort: parseInt(process.env.SMTP_PORT || '2525', 10),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
} as const;

/**
 * Validate required environment variables
 */
export function validateEnv(): void {
  const required = [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_KEY',
    'DATABASE_URL',
    'GEMINI_API_KEY',
    'PINECONE_API_KEY',
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:', missing.join(', '));
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // Warn about optional but recommended variables
  if (!config.googleApplicationCredentials) {
    console.warn('⚠️  GOOGLE_APPLICATION_CREDENTIALS not set - Image OCR will not work');
  }

  console.log('✅ Environment variables validated');
}

// Export resolved Google credentials path for use in services
export const GOOGLE_CREDENTIALS_PATH = getGoogleCredentialsPath();
