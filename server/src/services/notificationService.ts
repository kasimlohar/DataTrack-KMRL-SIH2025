/**
 * Notification Service - Multi-channel notification delivery
 * Handles WebSocket, database, and email notifications
 */

import pool from '../config/postgres.js';
import { emailService } from './emailService.js';
import { websocketService } from './websocketService.js';

export interface NotificationData {
  userId: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  category: 'document_processing' | 'upload' | 'compliance' | 'system' | 'deadline' | 'assignment';
  priority?: 'low' | 'normal' | 'high' | 'critical';
  documentId?: string;
  actionUrl?: string;
  actionLabel?: string;
  metadata?: Record<string, any>;
  expiresAt?: Date;
}

interface NotificationPreferences {
  enableWebsocket: boolean;
  enableEmail: boolean;
  enableSms: boolean;
  categories: string[];
  minPriority: string;
  quietHoursEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

class NotificationService {
  /**
   * Send notification via all appropriate channels
   */
  async sendNotification(data: NotificationData): Promise<{ id: string; deliveredVia: string[] }> {
    const {
      userId,
      type,
      title,
      message,
      category,
      priority = 'normal',
      documentId,
      actionUrl,
      actionLabel,
      metadata = {},
      expiresAt,
    } = data;

    const deliveredVia: string[] = [];

    try {
      // 1. Check user preferences
      const preferences = await this.getUserPreferences(userId);

      if (!this.shouldSendNotification(preferences, category, priority)) {
        console.log(`⏭️  Notification skipped for user ${userId} (preferences)`);
        return { id: '', deliveredVia: [] };
      }

      // 2. Check quiet hours
      if (this.isQuietHours(preferences)) {
        console.log(`🔇 Quiet hours active for user ${userId}`);
        // Still save to DB, but don't send real-time
      }

      // 3. Save to database (always)
      const notificationId = await this.saveToDatabase({
        userId,
        documentId,
        type,
        title,
        message,
        priority,
        category,
        actionUrl,
        actionLabel,
        metadata,
        expiresAt,
      });

      // 4. Send via WebSocket (real-time)
      if (preferences.enableWebsocket && !this.isQuietHours(preferences)) {
        const sent = websocketService.sendNotification(userId, {
          id: notificationId,
          type,
          title,
          message,
          priority,
          category,
          documentId,
          actionUrl,
          actionLabel,
        });

        if (sent) {
          deliveredVia.push('websocket');
        }
      }

      // 5. Send via Email (for high/critical priority or if user is offline)
      if (
        preferences.enableEmail &&
        (priority === 'high' || priority === 'critical' || !websocketService.isUserOnline(userId))
      ) {
        const user = await this.getUserEmail(userId);
        if (user?.email) {
          const sent = await emailService.sendNotificationEmail(user.email, {
            userName: user.name || 'User',
            notificationTitle: title,
            notificationMessage: message,
            notificationType: type,
            priority,
            actionUrl,
            actionLabel,
          });

          if (sent) {
            deliveredVia.push('email');
            await this.markEmailSent(notificationId);
          }
        }
      }

      // 6. Update delivery status in DB
      await this.updateDeliveryStatus(notificationId, deliveredVia);

      console.log(`📬 Notification sent to user ${userId} via: ${deliveredVia.join(', ')}`);

      return { id: notificationId, deliveredVia };
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }

  /**
   * Save notification to database
   */
  private async saveToDatabase(data: {
    userId: string;
    documentId?: string;
    type: string;
    title: string;
    message: string;
    priority: string;
    category: string;
    actionUrl?: string;
    actionLabel?: string;
    metadata?: Record<string, any>;
    expiresAt?: Date;
  }): Promise<string> {
    const query = `
      INSERT INTO notification (
        user_id, document_id, type, title, message, priority, category,
        action_url, action_label, metadata, expires_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id
    `;

    const values = [
      data.userId,
      data.documentId || null,
      data.type,
      data.title,
      data.message,
      data.priority,
      data.category,
      data.actionUrl || null,
      data.actionLabel || null,
      JSON.stringify(data.metadata || {}),
      data.expiresAt || null,
    ];

    const result = await pool.query(query, values);
    return result.rows[0].id;
  }

  /**
   * Update delivery status
   */
  private async updateDeliveryStatus(notificationId: string, deliveredVia: string[]): Promise<void> {
    const query = `
      UPDATE notification
      SET delivered_via = $1
      WHERE id = $2
    `;

    await pool.query(query, [JSON.stringify(deliveredVia), notificationId]);
  }

  /**
   * Mark email as sent
   */
  private async markEmailSent(notificationId: string): Promise<void> {
    const query = `
      UPDATE notification
      SET email_sent = TRUE, email_sent_at = NOW()
      WHERE id = $1
    `;

    await pool.query(query, [notificationId]);
  }

  /**
   * Get user email and name
   */
  private async getUserEmail(userId: string): Promise<{ email: string; name: string } | null> {
    const query = 'SELECT email, name FROM "user" WHERE id = $1';
    const result = await pool.query(query, [userId]);

    return result.rows[0] || null;
  }

  /**
   * Get user notification preferences
   */
  private async getUserPreferences(userId: string): Promise<NotificationPreferences> {
    const query = 'SELECT * FROM notification_preference WHERE user_id = $1';
    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      // Return default preferences
      return {
        enableWebsocket: true,
        enableEmail: true,
        enableSms: false,
        categories: ['document_processing', 'upload', 'compliance', 'system', 'deadline', 'assignment'],
        minPriority: 'normal',
        quietHoursEnabled: false,
      };
    }

    const pref = result.rows[0];
    return {
      enableWebsocket: pref.enable_websocket,
      enableEmail: pref.enable_email,
      enableSms: pref.enable_sms,
      categories: pref.categories || [],
      minPriority: pref.min_priority,
      quietHoursEnabled: pref.quiet_hours_enabled,
      quietHoursStart: pref.quiet_hours_start,
      quietHoursEnd: pref.quiet_hours_end,
    };
  }

  /**
   * Check if notification should be sent based on preferences
   */
  private shouldSendNotification(
    preferences: NotificationPreferences,
    category: string,
    priority: string
  ): boolean {
    // Check category filter
    if (!preferences.categories.includes(category)) {
      return false;
    }

    // Check priority threshold
    const priorityLevels = ['low', 'normal', 'high', 'critical'];
    const minPriorityIndex = priorityLevels.indexOf(preferences.minPriority);
    const currentPriorityIndex = priorityLevels.indexOf(priority);

    return currentPriorityIndex >= minPriorityIndex;
  }

  /**
   * Check if current time is within quiet hours
   */
  private isQuietHours(preferences: NotificationPreferences): boolean {
    if (!preferences.quietHoursEnabled || !preferences.quietHoursStart || !preferences.quietHoursEnd) {
      return false;
    }

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const [startHour, startMin] = preferences.quietHoursStart.split(':').map(Number);
    const [endHour, endMin] = preferences.quietHoursEnd.split(':').map(Number);

    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    if (startTime < endTime) {
      return currentTime >= startTime && currentTime <= endTime;
    } else {
      // Quiet hours span midnight
      return currentTime >= startTime || currentTime <= endTime;
    }
  }

  /**
   * Get user notifications with pagination
   */
  async getNotifications(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      unreadOnly?: boolean;
      category?: string;
    } = {}
  ): Promise<{
    notifications: any[];
    unreadCount: number;
    pagination: { page: number; limit: number; total: number; hasMore: boolean };
  }> {
    const { page = 0, limit = 20, unreadOnly = false, category } = options;

    // Build query
    let query = `
      SELECT n.*, d.title as document_title
      FROM notification n
      LEFT JOIN document d ON n.document_id = d.id
      WHERE n.user_id = $1
    `;

    const params: any[] = [userId];
    let paramIndex = 2;

    if (unreadOnly) {
      query += ` AND n.is_read = FALSE`;
    }

    if (category) {
      query += ` AND n.category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    // Get total count
    const countQuery = query.replace('SELECT n.*, d.title as document_title', 'SELECT COUNT(*)');
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    query += ` ORDER BY n.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, page * limit);

    const result = await pool.query(query, params);

    // Get unread count
    const unreadQuery = 'SELECT COUNT(*) FROM notification WHERE user_id = $1 AND is_read = FALSE';
    const unreadResult = await pool.query(unreadQuery, [userId]);
    const unreadCount = parseInt(unreadResult.rows[0].count);

    return {
      notifications: result.rows,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        hasMore: (page + 1) * limit < total,
      },
    };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    const query = `
      UPDATE notification
      SET is_read = TRUE, read_at = NOW()
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await pool.query(query, [notificationId, userId]);
    return result.rowCount ? result.rowCount > 0 : false;
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: string): Promise<number> {
    const query = `
      UPDATE notification
      SET is_read = TRUE, read_at = NOW()
      WHERE user_id = $1 AND is_read = FALSE
      RETURNING id
    `;

    const result = await pool.query(query, [userId]);
    return result.rowCount || 0;
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const query = 'DELETE FROM notification WHERE id = $1 AND user_id = $2 RETURNING id';
    const result = await pool.query(query, [notificationId, userId]);
    return result.rowCount ? result.rowCount > 0 : false;
  }

  /**
   * Cleanup expired notifications
   */
  async cleanupExpiredNotifications(): Promise<number> {
    const query = 'DELETE FROM notification WHERE expires_at IS NOT NULL AND expires_at < NOW() RETURNING id';
    const result = await pool.query(query);
    const count = result.rowCount || 0;

    if (count > 0) {
      console.log(`🗑️  Cleaned up ${count} expired notifications`);
    }

    return count;
  }

  // ============ HELPER METHODS FOR SPECIFIC NOTIFICATION TYPES ============

  /**
   * Notify document upload
   */
  async notifyDocumentUpload(userId: string, documentId: string, documentTitle: string): Promise<void> {
    await this.sendNotification({
      userId,
      type: 'info',
      title: 'New Document Uploaded',
      message: `Document "${documentTitle}" has been uploaded successfully.`,
      category: 'upload',
      priority: 'normal',
      documentId,
      actionUrl: `/documents/${documentId}`,
      actionLabel: 'View Document',
    });
  }

  /**
   * Notify document processing complete
   */
  async notifyDocumentProcessed(
    userId: string,
    documentId: string,
    documentTitle: string,
    category: string
  ): Promise<void> {
    await this.sendNotification({
      userId,
      type: 'success',
      title: 'Document Processing Complete',
      message: `"${documentTitle}" has been processed and classified as ${category}.`,
      category: 'document_processing',
      priority: 'normal',
      documentId,
      actionUrl: `/documents/${documentId}`,
      actionLabel: 'View Results',
    });
  }

  /**
   * Notify high priority document detected
   */
  async notifyHighPriorityDocument(
    userId: string,
    documentId: string,
    documentTitle: string,
    priorityScore: number
  ): Promise<void> {
    await this.sendNotification({
      userId,
      type: 'warning',
      title: 'High Priority Document Detected',
      message: `Document "${documentTitle}" requires immediate attention (Priority: ${priorityScore}/10).`,
      category: 'document_processing',
      priority: 'high',
      documentId,
      actionUrl: `/documents/${documentId}`,
      actionLabel: 'Review Now',
    });
  }

  /**
   * Notify compliance deadline approaching
   */
  async notifyComplianceDeadline(
    userId: string,
    documentId: string,
    documentTitle: string,
    deadline: Date,
    daysRemaining: number
  ): Promise<void> {
    await this.sendNotification({
      userId,
      type: 'warning',
      title: 'Compliance Deadline Approaching',
      message: `Deadline for "${documentTitle}" is in ${daysRemaining} days (${deadline.toLocaleDateString()}).`,
      category: 'deadline',
      priority: daysRemaining <= 3 ? 'high' : 'normal',
      documentId,
      actionUrl: `/compliance/${documentId}`,
      actionLabel: 'Review',
    });
  }

  /**
   * Notify document assigned to user
   */
  async notifyDocumentAssignment(
    userId: string,
    documentId: string,
    documentTitle: string,
    assignedBy: string
  ): Promise<void> {
    await this.sendNotification({
      userId,
      type: 'info',
      title: 'Document Assigned to You',
      message: `"${documentTitle}" has been assigned to you by ${assignedBy}.`,
      category: 'assignment',
      priority: 'normal',
      documentId,
      actionUrl: `/documents/${documentId}`,
      actionLabel: 'View',
    });
  }

  /**
   * Send system alert
   */
  async sendSystemAlert(
    userId: string,
    title: string,
    message: string,
    priority: 'low' | 'normal' | 'high' | 'critical' = 'normal'
  ): Promise<void> {
    await this.sendNotification({
      userId,
      type: priority === 'critical' ? 'error' : 'info',
      title,
      message,
      category: 'system',
      priority,
    });
  }

  /**
   * Broadcast system alert to all users
   */
  async broadcastSystemAlert(
    title: string,
    message: string,
    priority: 'low' | 'normal' | 'high' | 'critical' = 'normal'
  ): Promise<void> {
    // Get all active users
    const query = 'SELECT id FROM "user" WHERE deleted_at IS NULL';
    const result = await pool.query(query);

    // Send to all users in parallel
    await Promise.all(
      result.rows.map(user =>
        this.sendSystemAlert(user.id, title, message, priority)
      )
    );
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
