/**
 * Analytics Routes - DataTrack
 * API endpoints for dashboard analytics
 */

import { NextFunction, Request, Response, Router } from 'express';
import analyticsController from '../controllers/analyticsController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

/**
 * Simple validation middleware for analytics query parameters
 */
const validateAnalyticsQuery = (req: Request, res: Response, next: NextFunction) => {
  const { startDate, endDate, timeRange } = req.query;

  // Validate date formats if provided
  if (startDate && isNaN(Date.parse(startDate as string))) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid start date format. Use ISO 8601 format.',
      },
    });
  }

  if (endDate && isNaN(Date.parse(endDate as string))) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid end date format. Use ISO 8601 format.',
      },
    });
  }

  // Validate time range if provided
  const validTimeRanges = ['7-days', '30-days', '3-months', '1-year'];
  if (timeRange && !validTimeRanges.includes(timeRange as string)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `Invalid time range. Must be one of: ${validTimeRanges.join(', ')}`,
      },
    });
  }

  next();
};

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get executive dashboard metrics
 * @access  Private
 * @query   {string} [startDate] - ISO date string
 * @query   {string} [endDate] - ISO date string
 * @query   {string} [department] - Filter by department
 * @query   {string} [timeRange] - 7-days | 30-days | 3-months | 1-year
 */
router.get(
  '/dashboard',
  authenticateToken,
  validateAnalyticsQuery,
  analyticsController.getExecutiveDashboard.bind(analyticsController)
);

/**
 * @route   GET /api/analytics/performance
 * @desc    Get performance analytics (processing metrics, trends, charts)
 * @access  Private
 * @query   {string} [startDate] - ISO date string
 * @query   {string} [endDate] - ISO date string
 * @query   {string} [department] - Filter by department
 * @query   {string} [category] - Filter by document category
 * @query   {string} [timeRange] - 7-days | 30-days | 3-months | 1-year
 */
router.get(
  '/performance',
  authenticateToken,
  validateAnalyticsQuery,
  analyticsController.getPerformanceAnalytics.bind(analyticsController)
);

/**
 * @route   GET /api/analytics/compliance
 * @desc    Get compliance dashboard metrics
 * @access  Private
 * @query   {string} [startDate] - ISO date string
 * @query   {string} [endDate] - ISO date string
 * @query   {string} [department] - Filter by department
 * @query   {string} [timeRange] - 7-days | 30-days | 3-months | 1-year
 */
router.get(
  '/compliance',
  authenticateToken,
  validateAnalyticsQuery,
  analyticsController.getComplianceAnalytics.bind(analyticsController)
);

/**
 * @route   GET /api/analytics/departments
 * @desc    Get department breakdown and performance metrics
 * @access  Private
 * @query   {string} [startDate] - ISO date string
 * @query   {string} [endDate] - ISO date string
 * @query   {string} [department] - Filter specific department
 * @query   {string} [timeRange] - 7-days | 30-days | 3-months | 1-year
 */
router.get(
  '/departments',
  authenticateToken,
  validateAnalyticsQuery,
  analyticsController.getDepartmentAnalytics.bind(analyticsController)
);

/**
 * @route   GET /api/analytics/summary
 * @desc    Get quick summary across all dashboards (lightweight)
 * @access  Private
 */
router.get(
  '/summary',
  authenticateToken,
  analyticsController.getQuickSummary.bind(analyticsController)
);

/**
 * @route   GET /api/analytics/export
 * @desc    Export analytics data (JSON or CSV)
 * @access  Private
 * @query   {string} type - executive | performance | compliance | departments
 * @query   {string} format - json | csv
 * @query   {string} [startDate] - ISO date string
 * @query   {string} [endDate] - ISO date string
 * @query   {string} [timeRange] - 7-days | 30-days | 3-months | 1-year
 */
router.get(
  '/export',
  authenticateToken,
  validateAnalyticsQuery,
  (req: Request, res: Response, next: NextFunction) => {
    const { type, format } = req.query;

    const validTypes = ['executive', 'performance', 'compliance', 'departments'];
    if (!type || !validTypes.includes(type as string)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Invalid export type. Must be one of: ${validTypes.join(', ')}`,
        },
      });
    }

    const validFormats = ['json', 'csv'];
    if (format && !validFormats.includes(format as string)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Invalid format. Must be one of: ${validFormats.join(', ')}`,
        },
      });
    }

    next();
  },
  analyticsController.exportAnalytics.bind(analyticsController)
);

/**
 * @route   DELETE /api/analytics/cache
 * @desc    Clear analytics cache (admin only)
 * @access  Private (Admin)
 * @query   {string} [pattern] - Redis key pattern to clear (default: analytics:*)
 */
router.delete(
  '/cache',
  authenticateToken,
  // TODO: Add admin-only middleware
  analyticsController.clearCache.bind(analyticsController)
);

export default router;
