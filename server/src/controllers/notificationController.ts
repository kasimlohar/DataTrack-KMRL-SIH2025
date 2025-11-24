/**
 * Notification Controller
 * Handles notification-related HTTP requests
 */

import { Response } from 'express';
import { notificationService } from '../services/notificationService.js';
import { AuthRequest } from '../types/auth.js';

/**
 * Get user notifications
 * GET /api/notifications
 * Query params: page, limit, unreadOnly, category
 */
export async function getNotifications(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }

    const page = parseInt(req.query.page as string) || 0;
    const limit = parseInt(req.query.limit as string) || 20;
    const unreadOnly = req.query.unreadOnly === 'true';
    const category = req.query.category as string;

    const result = await notificationService.getNotifications(userId, {
      page,
      limit,
      unreadOnly,
      category,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch notifications' },
    });
  }
}

/**
 * Get unread notification count
 * GET /api/notifications/unread-count
 */
export async function getUnreadCount(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }

    const result = await notificationService.getNotifications(userId, { limit: 1 });

    res.json({
      success: true,
      data: {
        unreadCount: result.unreadCount,
      },
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch unread count' },
    });
  }
}

/**
 * Mark notification as read
 * POST /api/notifications/:id/read
 */
export async function markAsRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    const notificationId = req.params.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }

    if (!notificationId) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Notification ID required' },
      });
      return;
    }

    const success = await notificationService.markAsRead(notificationId, userId);

    if (!success) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Notification not found' },
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification marked as read',
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to mark notification as read' },
    });
  }
}

/**
 * Mark all notifications as read
 * POST /api/notifications/mark-all-read
 */
export async function markAllAsRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }

    const count = await notificationService.markAllAsRead(userId);

    res.json({
      success: true,
      data: {
        markedCount: count,
      },
      message: `${count} notification(s) marked as read`,
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to mark notifications as read' },
    });
  }
}

/**
 * Delete notification
 * DELETE /api/notifications/:id
 */
export async function deleteNotification(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    const notificationId = req.params.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }

    if (!notificationId) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Notification ID required' },
      });
      return;
    }

    const success = await notificationService.deleteNotification(notificationId, userId);

    if (!success) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Notification not found' },
      });
      return;
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to delete notification' },
    });
  }
}

/**
 * Test notification (development only)
 * POST /api/notifications/test
 */
export async function sendTestNotification(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Test endpoint disabled in production' },
      });
      return;
    }

    // In development, allow userId to be passed in request body for testing
    const userId = req.user?.userId || req.body.userId;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'User ID required (in auth or body)' },
      });
      return;
    }

    const { type = 'info', title, message, priority = 'normal' } = req.body;

    const notification = await notificationService.sendNotification({
      userId,
      type: type.toLowerCase() as 'info' | 'success' | 'warning' | 'error',
      title: title || 'Test Notification',
      message: message || 'This is a test notification from DataTrack.',
      priority: (priority === 'low' || priority === 'normal' || priority === 'high' || priority === 'critical')
        ? priority
        : 'normal',
      category: 'system',
    });

    res.json({
      success: true,
      data: {
        id: notification?.id || 'created',
        title: title || 'Test Notification',
        message: message || 'This is a test notification from DataTrack.',
        type: type.toUpperCase(),
        priority,
      },
      message: 'Test notification sent successfully',
    });
  } catch (error) {
    console.error('Send test notification error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to send test notification' },
    });
  }
}
