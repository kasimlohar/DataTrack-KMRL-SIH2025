/**
 * Notification Integration Examples
 * Shows how to integrate notifications with document processing workflows
 */

import { notificationService } from '../services/notificationService.js';
import { websocketService } from '../services/websocketService.js';

// ============================================================================
// EXAMPLE 1: Document Upload Notification
// ============================================================================

/**
 * Called after a document is successfully uploaded
 */
export async function handleDocumentUpload(documentData: {
  id: string;
  title: string;
  userId: string;
  fileName: string;
  fileSize: number;
}) {
  try {
    // Send upload confirmation notification
    await notificationService.notifyDocumentUpload(
      documentData.userId,
      documentData.id,
      documentData.title
    );

    console.log(`✅ Upload notification sent for document ${documentData.id}`);
  } catch (error) {
    console.error('Failed to send upload notification:', error);
  }
}

// ============================================================================
// EXAMPLE 2: Document Processing Complete Notification
// ============================================================================

/**
 * Called when AI processing completes (OCR + Classification + Extraction)
 */
export async function handleDocumentProcessed(processingResult: {
  documentId: string;
  title: string;
  userId: string;
  category: string;
  subcategory: string;
  priorityScore: number;
  extractedEntities: any;
}) {
  try {
    const {
      documentId,
      title,
      userId,
      category,
      subcategory,
      priorityScore,
    } = processingResult;

    // 1. Send processing complete notification
    await notificationService.notifyDocumentProcessed(
      userId,
      documentId,
      title,
      category
    );

    // 2. If high priority, send additional alert
    if (priorityScore >= 7) {
      await notificationService.notifyHighPriorityDocument(
        userId,
        documentId,
        title,
        priorityScore
      );
    }

    // 3. Send real-time status update via WebSocket
    websocketService.notifyDocumentStatus(
      userId,
      documentId,
      'COMPLETED',
      {
        category,
        subcategory,
        priorityScore,
      }
    );

    console.log(`✅ Processing notifications sent for document ${documentId}`);
  } catch (error) {
    console.error('Failed to send processing notification:', error);
  }
}

// ============================================================================
// EXAMPLE 3: Document Routing Notification
// ============================================================================

/**
 * Called when a document is auto-routed to stakeholders
 */
export async function notifyDocumentRouting(routingData: {
  documentId: string;
  title: string;
  category: string;
  assignedUsers: Array<{ userId: string; name: string; role: string }>;
  assignedDepartments: string[];
  priorityScore: number;
}) {
  try {
    const {
      documentId,
      title,
      assignedUsers,
      assignedDepartments,
    } = routingData;

    // Notify each assigned user
    for (const user of assignedUsers) {
      await notificationService.notifyDocumentAssignment(
        user.userId,
        documentId,
        title,
        'System' // or actual assigner name
      );
    }

    // Broadcast to department rooms via WebSocket
    for (const department of assignedDepartments) {
      websocketService.sendToDepartment(department, 'document:assigned', {
        documentId,
        title,
        category: routingData.category,
      });
    }

    console.log(`✅ Routing notifications sent for document ${documentId}`);
  } catch (error) {
    console.error('Failed to send routing notifications:', error);
  }
}

// ============================================================================
// EXAMPLE 4: Compliance Deadline Notification
// ============================================================================

/**
 * Called by scheduled job to check and notify about approaching deadlines
 */
export async function checkComplianceDeadlines() {
  try {
    // This would typically be run by a scheduled job (cron)
    // Query documents with upcoming deadlines from database

    const upcomingDeadlines = await getUpcomingComplianceDeadlines();

    for (const item of upcomingDeadlines) {
      const daysRemaining = Math.ceil(
        (item.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      // Notify responsible users
      for (const userId of item.responsibleUsers) {
        await notificationService.notifyComplianceDeadline(
          userId,
          item.documentId,
          item.title,
          item.deadline,
          daysRemaining
        );
      }
    }

    console.log(`✅ Compliance deadline notifications sent`);
  } catch (error) {
    console.error('Failed to send compliance notifications:', error);
  }
}

// ============================================================================
// EXAMPLE 5: Document Processing Error Notification
// ============================================================================

/**
 * Called when document processing fails
 */
export async function handleDocumentProcessingError(errorData: {
  documentId: string;
  title: string;
  userId: string;
  error: string;
  stage: 'OCR' | 'CLASSIFICATION' | 'EXTRACTION';
}) {
  try {
    await notificationService.sendNotification({
      userId: errorData.userId,
      type: 'error',
      title: 'Document Processing Failed',
      message: `Processing failed for "${errorData.title}" at ${errorData.stage} stage. ${errorData.error}`,
      category: 'document_processing',
      priority: 'normal',
      documentId: errorData.documentId,
      actionUrl: `/documents/${errorData.documentId}`,
      actionLabel: 'View Details',
    });

    console.log(`✅ Error notification sent for document ${errorData.documentId}`);
  } catch (error) {
    console.error('Failed to send error notification:', error);
  }
}

// ============================================================================
// EXAMPLE 6: Bulk Document Processing Status
// ============================================================================

/**
 * Send progress updates for batch document processing
 */
export async function notifyBatchProcessingProgress(progressData: {
  userId: string;
  batchId: string;
  total: number;
  completed: number;
  failed: number;
  current: string;
}) {
  try {
    // Real-time progress via WebSocket
    websocketService.sendToUser(progressData.userId, 'batch:progress', {
      batchId: progressData.batchId,
      progress: {
        total: progressData.total,
        completed: progressData.completed,
        failed: progressData.failed,
        percentage: Math.round((progressData.completed / progressData.total) * 100),
      },
      currentDocument: progressData.current,
    });

    // Send notification when batch completes
    if (progressData.completed + progressData.failed === progressData.total) {
      await notificationService.sendNotification({
        userId: progressData.userId,
        type: progressData.failed === 0 ? 'success' : 'warning',
        title: 'Batch Processing Complete',
        message: `Processed ${progressData.completed} of ${progressData.total} documents successfully.${progressData.failed > 0 ? ` ${progressData.failed} failed.` : ''
          }`,
        category: 'document_processing',
        priority: 'normal',
        metadata: {
          batchId: progressData.batchId,
          stats: {
            total: progressData.total,
            completed: progressData.completed,
            failed: progressData.failed,
          },
        },
      });
    }
  } catch (error) {
    console.error('Failed to send batch progress notification:', error);
  }
}

// ============================================================================
// EXAMPLE 7: System-Wide Alerts
// ============================================================================

/**
 * Send critical system alerts to all users or specific roles
 */
export async function sendSystemAlert(alertData: {
  title: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'critical';
  targetRoles?: string[]; // If specified, only send to these roles
  targetDepartments?: string[]; // If specified, only send to these departments
}) {
  try {
    if (alertData.targetRoles) {
      // Send to specific roles
      for (const role of alertData.targetRoles) {
        websocketService.sendToRole(role, 'system:alert', {
          title: alertData.title,
          message: alertData.message,
          priority: alertData.priority,
        });
      }
    } else if (alertData.targetDepartments) {
      // Send to specific departments
      for (const department of alertData.targetDepartments) {
        websocketService.sendToDepartment(department, 'system:alert', {
          title: alertData.title,
          message: alertData.message,
          priority: alertData.priority,
        });
      }
    } else {
      // Broadcast to all users
      await notificationService.broadcastSystemAlert(
        alertData.title,
        alertData.message,
        alertData.priority
      );
    }

    console.log(`✅ System alert sent: ${alertData.title}`);
  } catch (error) {
    console.error('Failed to send system alert:', error);
  }
}

// ============================================================================
// HELPER FUNCTIONS (Would be implemented in actual services)
// ============================================================================

async function getUpcomingComplianceDeadlines(): Promise<
  Array<{
    documentId: string;
    title: string;
    deadline: Date;
    responsibleUsers: string[];
  }>
> {
  // This would query the database for documents with upcoming compliance deadlines
  // For now, return empty array as placeholder
  return [];
}

// ============================================================================
// USAGE IN ACTUAL CONTROLLERS
// ============================================================================

/**
 * Example: Document upload controller
 */
export async function uploadDocumentExample(req: any, res: any) {
  try {
    // 1. Upload file to storage
    // const uploadedFile = await uploadToS3(file);

    // 2. Create database record
    // const document = await createDocumentRecord({...});

    // 3. Send notification
    await handleDocumentUpload({
      id: 'doc-uuid',
      title: 'Sample Document.pdf',
      userId: req.user.userId,
      fileName: 'Sample Document.pdf',
      fileSize: 1024000,
    });

    // 4. Start async processing
    // processDocumentAsync(document.id);

    res.json({
      success: true,
      data: { /* document data */ },
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, error: 'Upload failed' });
  }
}

/**
 * Example: AI processing complete handler
 */
export async function onProcessingComplete(processingResult: any) {
  try {
    // 1. Update document status in database
    // await updateDocumentStatus(processingResult.documentId, 'COMPLETED');

    // 2. Send notifications
    await handleDocumentProcessed(processingResult);

    // 3. Trigger routing logic
    // await routeDocument(processingResult);
  } catch (error) {
    console.error('Processing completion handler error:', error);
  }
}

// ============================================================================
// EXPORT ALL INTEGRATION FUNCTIONS
// ============================================================================

export const notificationIntegration = {
  handleDocumentUpload,
  handleDocumentProcessed,
  notifyDocumentRouting,
  checkComplianceDeadlines,
  handleDocumentProcessingError,
  notifyBatchProcessingProgress,
  sendSystemAlert,
};
