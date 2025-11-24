/**
 * Authentication Middleware
 * Handles JWT token verification and generation
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../types/auth.js';

// Validate JWT_SECRET is configured
if (!process.env.JWT_SECRET) {
  console.error('❌ CRITICAL ERROR: JWT_SECRET environment variable is not configured!');
  console.error('🔒 JWT_SECRET is required for authentication to work.');
  console.error('📝 Please add JWT_SECRET to your .env file.');
  console.error('💡 Example: JWT_SECRET=your-super-secret-key-here-min-32-chars');
  console.error('');
  console.error('🛑 Server cannot start without JWT_SECRET.');
  process.exit(1);
}

// Validate JWT_SECRET strength (minimum 32 characters recommended)
if (process.env.JWT_SECRET.length < 32) {
  console.warn('⚠️  WARNING: JWT_SECRET is too short!');
  console.warn('🔒 For production security, JWT_SECRET should be at least 32 characters.');
  console.warn(`📏 Current length: ${process.env.JWT_SECRET.length} characters`);
  console.warn('');

  // In production, enforce minimum length
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ PRODUCTION ERROR: JWT_SECRET must be at least 32 characters in production.');
    console.error('🛑 Server cannot start with weak JWT_SECRET in production.');
    process.exit(1);
  }
}

console.log('✅ JWT_SECRET configured successfully');

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET!, (err: any, decoded: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }

    // Map decoded token to JWTPayload format
    req.user = {
      userId: decoded.id || decoded.userId,
      id: decoded.id || decoded.userId,  // Add id for backward compatibility
      email: decoded.email,
      role: decoded.role,
      department: decoded.department,
    } as any;  // Type cast to allow id property

    next();
  });
};

export const generateToken = (user: { id: string; email: string; role: string; department?: string }) => {
  return jwt.sign(
    {
      userId: user.id,
      id: user.id, // Keep for backward compatibility
      email: user.email,
      role: user.role,
      department: user.department,
    },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};
