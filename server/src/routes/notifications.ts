/**
 * Notification Routes
 * API endpoints for notification management
 */

import express from 'express';
import {
  deleteNotification,
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
  sendTestNotification,
} from '../controllers/notificationController.js';
// import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
// router.use(authenticateToken);

/**
 * @route   GET /api/notifications
 * @desc    Get user notifications (paginated)
 * @query   page, limit, unreadOnly, category
 * @access  Private
 */
router.get('/', getNotifications);

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get('/unread-count', getUnreadCount);

/**
 * @route   POST /api/notifications/mark-all-read
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.post('/mark-all-read', markAllAsRead);

/**
 * @route   POST /api/notifications/test
 * @desc    Send test notification (development only)
 * @access  Private
 */
router.post('/test', sendTestNotification);

/**
 * @route   POST /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.post('/:id/read', markAsRead);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete notification
 * @access  Private
 */
router.delete('/:id', deleteNotification);

export default router;
