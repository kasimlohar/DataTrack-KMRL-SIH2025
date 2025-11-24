/**
 * Email Service - Email notifications for high-priority alerts
 */

import type { Transporter } from 'nodemailer';
import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface NotificationEmailData {
  userName: string;
  notificationTitle: string;
  notificationMessage: string;
  notificationType: string;
  priority: string;
  actionUrl?: string;
  actionLabel?: string;
}

class EmailService {
  private transporter: Transporter | null = null;
  private isEnabled: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize email transporter
   */
  private initialize(): void {
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    };

    // Only enable if SMTP credentials are configured
    if (emailConfig.auth.user && emailConfig.auth.pass) {
      this.transporter = nodemailer.createTransport(emailConfig);
      this.isEnabled = true;
      console.log('✅ Email service initialized');
    } else {
      console.warn('⚠️  Email service disabled (SMTP credentials not configured)');
    }
  }

  /**
   * Send generic email
   */
  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.isEnabled || !this.transporter) {
      console.warn('Email service not enabled');
      return false;
    }

    try {
      const mailOptions = {
        from: `DataTrack KMRL <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html),
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log(`📧 Email sent: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error('Email send error:', error);
      return false;
    }
  }

  /**
   * Send notification email
   */
  async sendNotificationEmail(
    recipientEmail: string,
    data: NotificationEmailData
  ): Promise<boolean> {
    const html = this.generateNotificationEmailTemplate(data);

    return this.sendEmail({
      to: recipientEmail,
      subject: `[DataTrack] ${data.notificationTitle}`,
      html,
    });
  }

  /**
   * Generate notification email HTML template
   */
  private generateNotificationEmailTemplate(data: NotificationEmailData): string {
    const priorityColors: Record<string, string> = {
      low: '#10b981',
      normal: '#3b82f6',
      high: '#f59e0b',
      critical: '#ef4444',
    };

    const priorityColor = priorityColors[data.priority] || '#3b82f6';

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.notificationTitle}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a8a; padding: 30px 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: bold;">
                DataTrack KMRL
              </h1>
              <p style="margin: 5px 0 0; color: #93c5fd; font-size: 14px;">
                Document Management System
              </p>
            </td>
          </tr>

          <!-- Priority Badge -->
          <tr>
            <td style="padding: 20px 40px 0;">
              <div style="display: inline-block; background-color: ${priorityColor}; color: #ffffff; padding: 6px 12px; border-radius: 4px; font-size: 12px; font-weight: bold; text-transform: uppercase;">
                ${data.priority} Priority
              </div>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 20px 40px;">
              <h2 style="margin: 0 0 15px; color: #1f2937; font-size: 20px;">
                ${data.notificationTitle}
              </h2>
              <p style="margin: 0 0 20px; color: #4b5563; font-size: 16px; line-height: 1.6;">
                ${data.notificationMessage}
              </p>

              ${data.actionUrl ? `
                <table cellpadding="0" cellspacing="0" style="margin: 20px 0;">
                  <tr>
                    <td style="background-color: #3b82f6; border-radius: 6px; text-align: center;">
                      <a href="${data.actionUrl}" style="display: block; padding: 12px 30px; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 16px;">
                        ${data.actionLabel || 'View Details'}
                      </a>
                    </td>
                  </tr>
                </table>
              ` : ''}
            </td>
          </tr>

          <!-- User Info -->
          <tr>
            <td style="padding: 0 40px 20px;">
              <p style="margin: 0; color: #6b7280; font-size: 14px;">
                Hello ${data.userName},
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px 40px; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px; color: #6b7280; font-size: 13px;">
                This is an automated notification from DataTrack KMRL.
              </p>
              <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                © ${new Date().getFullYear()} Kochi Metro Rail Limited. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();
  }

  /**
   * Send document processing completion email
   */
  async sendDocumentProcessedEmail(
    recipientEmail: string,
    userName: string,
    documentTitle: string,
    documentId: string,
    category: string
  ): Promise<boolean> {
    return this.sendNotificationEmail(recipientEmail, {
      userName,
      notificationTitle: 'Document Processing Complete',
      notificationMessage: `Your document "${documentTitle}" has been successfully processed and classified as ${category}.`,
      notificationType: 'success',
      priority: 'normal',
      actionUrl: `${process.env.CLIENT_URL}/documents/${documentId}`,
      actionLabel: 'View Document',
    });
  }

  /**
   * Send compliance deadline reminder email
   */
  async sendComplianceReminderEmail(
    recipientEmail: string,
    userName: string,
    documentTitle: string,
    deadline: string,
    documentId: string
  ): Promise<boolean> {
    return this.sendNotificationEmail(recipientEmail, {
      userName,
      notificationTitle: 'Compliance Deadline Approaching',
      notificationMessage: `Compliance deadline for "${documentTitle}" is approaching on ${deadline}. Please take necessary action.`,
      notificationType: 'warning',
      priority: 'high',
      actionUrl: `${process.env.CLIENT_URL}/documents/${documentId}`,
      actionLabel: 'Review Document',
    });
  }

  /**
   * Send critical alert email
   */
  async sendCriticalAlertEmail(
    recipientEmail: string,
    userName: string,
    alertTitle: string,
    alertMessage: string,
    actionUrl?: string
  ): Promise<boolean> {
    return this.sendNotificationEmail(recipientEmail, {
      userName,
      notificationTitle: alertTitle,
      notificationMessage: alertMessage,
      notificationType: 'error',
      priority: 'critical',
      actionUrl,
      actionLabel: 'Take Action',
    });
  }

  /**
   * Strip HTML tags for plain text version
   */
  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  /**
   * Verify email service connection
   */
  async verifyConnection(): Promise<boolean> {
    if (!this.isEnabled || !this.transporter) {
      return false;
    }

    try {
      await this.transporter.verify();
      console.log('✅ Email service connection verified');
      return true;
    } catch (error) {
      console.error('Email service verification failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const emailService = new EmailService();
