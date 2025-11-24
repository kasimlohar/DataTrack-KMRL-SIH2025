/**
 * Authentication Service
 * Handles JWT token verification and user authentication
 */

import jwt from 'jsonwebtoken';
import type { JWTPayload } from '../types/auth.js';

/**
 * Verify JWT token
 */
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;

    return {
      userId: decoded.id || decoded.userId,
      email: decoded.email,
      role: decoded.role,
      department: decoded.department,
    };
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

/**
 * Generate JWT token
 */
export function generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  return jwt.sign(
    payload,
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}
