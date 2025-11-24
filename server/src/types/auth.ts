/**
 * Authentication types
 */

import { Request } from 'express';

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  department?: string;
  iat?: number;
  exp?: number;
}

export interface AuthRequest extends Request {
  user?: JWTPayload;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role?: string;
  department?: string;
}
