/**
 * Main Routes Index - DataTrack
 * Central router that combines all API route modules
 */

import { Router } from 'express';
import analyticsRoutes from './analytics';
import authRoutes from './auth';
import documentRoutes from './documents';
import searchRoutes from './search';

const router = Router();

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'DataTrack API',
    version: '1.0.0',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * API info endpoint
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    service: 'DataTrack API',
    version: '1.0.0',
    description: 'AI-powered document automation system for KMRL',
    documentation: '/api/docs',
    endpoints: {
      auth: '/api/auth',
      documents: '/api/documents',
      search: '/api/search',
      analytics: '/api/analytics',
      health: '/api/health',
    },
    timestamp: new Date().toISOString(),
  });
});

/**
 * Mount route modules
 */
router.use('/auth', authRoutes);
router.use('/documents', documentRoutes);
router.use('/search', searchRoutes);
router.use('/analytics', analyticsRoutes);

// TODO: Add these routes when implemented
// router.use('/dashboard', dashboardRoutes);
// router.use('/users', usersRoutes);

/**
 * 404 handler for API routes
 * Note: This will catch all unmatched routes
 */
router.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
      availableEndpoints: {
        auth: '/api/auth',
        documents: '/api/documents',
        search: '/api/search',
        analytics: '/api/analytics',
        health: '/api/health',
      },
    },
  });
});

export default router;
