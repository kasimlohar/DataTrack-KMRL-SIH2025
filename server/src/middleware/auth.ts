import { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../types/auth.js';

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
      email: decoded.email,
      role: decoded.role,
      department: decoded.department,
    };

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
