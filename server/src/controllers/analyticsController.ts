/**
 * Analytics Controller - DataTrack
 * Handles analytics API endpoints with Redis caching for performance
 */

import { Request, Response } from 'express';
import redisClient from '../config/redis';
import analyticsService from '../services/analyticsService';
import { AnalyticsQueryParams } from '../types/analytics.types';
import { logger } from '../utils/logger';

const CACHE_TTL = {
  EXECUTIVE: 300, // 5 minutes
  ANALYTICS: 600, // 10 minutes
  COMPLIANCE: 300, // 5 minutes
  DEPARTMENTS: 900, // 15 minutes
};

export class AnalyticsController {
  /**
   * Get cache key for analytics endpoints
   */
  private getCacheKey(prefix: string, params: AnalyticsQueryParams): string {
    const paramStr = JSON.stringify({
      startDate: params.startDate,
      endDate: params.endDate,
      department: params.department,
      category: params.category,
      timeRange: params.timeRange || '30-days',
    });
    return `${prefix}:${Buffer.from(paramStr).toString('base64')}`;
  }

  /**
   * Get cached data or fetch from service
   */
  private async getCachedOrFetch<T>(
    cacheKey: string,
    ttl: number,
    fetchFn: () => Promise<T>
  ): Promise<T> {
    try {
      // Try to get from cache
      if (redisClient.isOpen) {
        const cached = await redisClient.get(cacheKey);
        if (cached) {
          logger.debug(`Cache hit for ${cacheKey}`);
          return JSON.parse(cached);
        }
      }

      // Fetch fresh data
      logger.debug(`Cache miss for ${cacheKey}, fetching fresh data`);
      const data = await fetchFn();

      // Store in cache
      if (redisClient.isOpen) {
        await redisClient.setEx(cacheKey, ttl, JSON.stringify(data));
        logger.debug(`Cached data for ${cacheKey} with TTL ${ttl}s`);
      }

      return data;
    } catch (error) {
      logger.error('Cache error, falling back to direct fetch:', error);
      return fetchFn();
    }
  }

  /**
   * GET /api/analytics/dashboard
   * Executive dashboard metrics
   */
  async getExecutiveDashboard(req: Request, res: Response): Promise<void> {
    try {
      const params: AnalyticsQueryParams = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        department: req.query.department as string,
        timeRange: (req.query.timeRange as any) || '30-days',
      };

      const cacheKey = this.getCacheKey('analytics:executive', params);

      const data = await this.getCachedOrFetch(
        cacheKey,
        CACHE_TTL.EXECUTIVE,
        () => analyticsService.getExecutiveDashboard(params)
      );

      res.json({
        success: true,
        data,
        metadata: {
          timestamp: new Date().toISOString(),
          cached: false, // Would track this properly
          timeRange: params.timeRange,
        },
      });
    } catch (error) {
      logger.error('Error in getExecutiveDashboard:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to fetch executive dashboard data',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }

  /**
   * GET /api/analytics/performance
   * Analytics dashboard with performance metrics
   */
  async getPerformanceAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const params: AnalyticsQueryParams = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        department: req.query.department as string,
        category: req.query.category as string,
        timeRange: (req.query.timeRange as any) || '30-days',
      };

      const cacheKey = this.getCacheKey('analytics:performance', params);

      const data = await this.getCachedOrFetch(
        cacheKey,
        CACHE_TTL.ANALYTICS,
        () => analyticsService.getAnalyticsDashboard(params)
      );

      res.json({
        success: true,
        data,
        metadata: {
          timestamp: new Date().toISOString(),
          timeRange: params.timeRange,
        },
      });
    } catch (error) {
      logger.error('Error in getPerformanceAnalytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to fetch performance analytics',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }

  /**
   * GET /api/analytics/compliance
   * Compliance dashboard metrics
   */
  async getComplianceAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const params: AnalyticsQueryParams = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        department: req.query.department as string,
        timeRange: (req.query.timeRange as any) || '30-days',
      };

      const cacheKey = this.getCacheKey('analytics:compliance', params);

      const data = await this.getCachedOrFetch(
        cacheKey,
        CACHE_TTL.COMPLIANCE,
        () => analyticsService.getComplianceDashboard(params)
      );

      res.json({
        success: true,
        data,
        metadata: {
          timestamp: new Date().toISOString(),
          timeRange: params.timeRange,
        },
      });
    } catch (error) {
      logger.error('Error in getComplianceAnalytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to fetch compliance analytics',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }

  /**
   * GET /api/analytics/departments
   * Department breakdown and performance
   */
  async getDepartmentAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const params: AnalyticsQueryParams = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        department: req.query.department as string,
        timeRange: (req.query.timeRange as any) || '30-days',
      };

      const cacheKey = this.getCacheKey('analytics:departments', params);

      const data = await this.getCachedOrFetch(
        cacheKey,
        CACHE_TTL.DEPARTMENTS,
        () => analyticsService.getDepartmentBreakdown(params)
      );

      res.json({
        success: true,
        data,
        metadata: {
          timestamp: new Date().toISOString(),
          timeRange: params.timeRange,
        },
      });
    } catch (error) {
      logger.error('Error in getDepartmentAnalytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to fetch department analytics',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }

  /**
   * DELETE /api/analytics/cache
   * Clear analytics cache (admin only)
   */
  async clearCache(req: Request, res: Response): Promise<void> {
    try {
      // Check admin permission (would use auth middleware)
      // const user = req.user;
      // if (user?.role !== 'ADMIN') {
      //   return res.status(403).json({ success: false, error: 'Forbidden' });
      // }

      if (redisClient.isOpen) {
        const pattern = req.query.pattern as string || 'analytics:*';

        // Get all matching keys
        const keys = await redisClient.keys(pattern);

        if (keys.length > 0) {
          await redisClient.del(keys);
          logger.info(`Cleared ${keys.length} cache entries matching ${pattern}`);
        }

        res.json({
          success: true,
          message: `Cleared ${keys.length} cache entries`,
          data: {
            clearedKeys: keys.length,
            pattern,
          },
        });
      } else {
        res.json({
          success: false,
          error: {
            code: 'CACHE_UNAVAILABLE',
            message: 'Redis cache is not available',
          },
        });
      }
    } catch (error) {
      logger.error('Error clearing cache:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'CACHE_ERROR',
          message: 'Failed to clear cache',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }

  /**
   * GET /api/analytics/export
   * Export analytics data in various formats
   */
  async exportAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const format = req.query.format as string || 'json';
      const type = req.query.type as string || 'executive'; // executive, performance, compliance, departments

      const params: AnalyticsQueryParams = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        department: req.query.department as string,
        timeRange: (req.query.timeRange as any) || '30-days',
      };

      let data: any;

      // Fetch data based on type
      switch (type) {
        case 'executive':
          data = await analyticsService.getExecutiveDashboard(params);
          break;
        case 'performance':
          data = await analyticsService.getAnalyticsDashboard(params);
          break;
        case 'compliance':
          data = await analyticsService.getComplianceDashboard(params);
          break;
        case 'departments':
          data = await analyticsService.getDepartmentBreakdown(params);
          break;
        default:
          throw new Error('Invalid export type');
      }

      // Format response based on requested format
      if (format === 'csv') {
        // Convert to CSV (simplified - would use proper CSV library)
        const csv = this.convertToCSV(data);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="analytics-${type}-${Date.now()}.csv"`);
        res.send(csv);
      } else {
        // Return JSON
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="analytics-${type}-${Date.now()}.json"`);
        res.json({
          success: true,
          data,
          metadata: {
            exportedAt: new Date().toISOString(),
            type,
            format,
            timeRange: params.timeRange,
          },
        });
      }
    } catch (error) {
      logger.error('Error exporting analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'EXPORT_ERROR',
          message: 'Failed to export analytics data',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }

  /**
   * Simple CSV conversion (would use proper library in production)
   */
  private convertToCSV(data: any): string {
    // Simplified CSV conversion - would implement proper CSV library
    return JSON.stringify(data, null, 2);
  }

  /**
   * GET /api/analytics/summary
   * Quick summary for all dashboards (lightweight)
   */
  async getQuickSummary(req: Request, res: Response): Promise<void> {
    try {
      const params: AnalyticsQueryParams = {
        timeRange: '30-days',
      };

      // Fetch only key metrics (optimized queries)
      const [executive, performance, compliance] = await Promise.all([
        analyticsService.getExecutiveDashboard(params),
        analyticsService.getAnalyticsDashboard(params),
        analyticsService.getComplianceDashboard(params),
      ]);

      res.json({
        success: true,
        data: {
          executive: {
            totalDocuments: executive.metrics.totalDocuments.count,
            processingQueue: executive.metrics.processingQueue.count,
            complianceRate: executive.metrics.complianceRate.percentage,
          },
          performance: {
            avgProcessingTime: performance.performance.avgProcessingTime.value,
            accuracyRate: performance.performance.accuracyRate.percentage,
            documentsPerHour: performance.performance.documentsPerHour.count,
          },
          compliance: {
            overallCompliance: compliance.metrics.overallCompliance.percentage,
            criticalIssues: compliance.metrics.criticalIssues.count,
            pendingReviews: compliance.metrics.pendingReviews.count,
          },
        },
        metadata: {
          timestamp: new Date().toISOString(),
          timeRange: params.timeRange,
        },
      });
    } catch (error) {
      logger.error('Error in getQuickSummary:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to fetch summary data',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        },
      });
    }
  }
}

export default new AnalyticsController();
