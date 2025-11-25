/**
 * WebSocket Service - Real-time Communication
 * Manages Socket.io connections, rooms, and real-time notifications
 */

import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import type { JWTPayload } from '../types/auth.js';
import { verifyToken } from './authService.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
  userDepartment?: string;
}

interface SocketUser {
  socketId: string;
  userId: string;
  role: string;
  department: string;
  connectedAt: Date;
}

class WebSocketService {
  private io: Server | null = null;
  private connectedUsers: Map<string, SocketUser[]> = new Map(); // userId -> sockets

  /**
   * Initialize Socket.io server
   */
  initialize(httpServer: HTTPServer): void {
    this.io = new Server(httpServer, {
      cors: {
        origin: [
          'http://localhost:3000',
          'http://localhost:8080',
          'http://localhost:3001',
          process.env.CLIENT_URL || ''
        ].filter(Boolean),
        methods: ['GET', 'POST'],
        credentials: true,
      },
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    // Authentication middleware
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
        const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

        // Development/Test mode: Allow userId-based auth for testing
        if (isDevelopment && !token && socket.handshake.auth.userId) {
          console.log('⚠️  DEV MODE: Bypassing JWT auth for WebSocket');
          socket.userId = socket.handshake.auth.userId;
          socket.userRole = socket.handshake.auth.role || 'STAFF';
          socket.userDepartment = socket.handshake.auth.department || 'OPERATIONS';
          return next();
        }

        if (!token) {
          return next(new Error('Authentication token required'));
        }

        // Verify JWT token
        const payload = await verifyToken(token) as JWTPayload;

        if (!payload || !payload.userId) {
          return next(new Error('Invalid token'));
        }

        // Attach user info to socket
        socket.userId = payload.userId;
        socket.userRole = payload.role;
        socket.userDepartment = payload.department;

        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });

    // Connection handler
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      this.handleConnection(socket);
    });

    console.log('✅ WebSocket server initialized');
  }

  /**
   * Handle new socket connection
   */
  private handleConnection(socket: AuthenticatedSocket): void {
    const { userId, userRole, userDepartment } = socket;

    if (!userId) {
      socket.disconnect();
      return;
    }

    console.log(`🔌 User connected: ${userId} (${socket.id})`);

    // Track connected user
    const userSockets = this.connectedUsers.get(userId) || [];
    userSockets.push({
      socketId: socket.id,
      userId,
      role: userRole || 'viewer',
      department: userDepartment || 'unknown',
      connectedAt: new Date(),
    });
    this.connectedUsers.set(userId, userSockets);

    // Join user-specific room
    socket.join(`user:${userId}`);

    // Join role-based room
    if (userRole) {
      socket.join(`role:${userRole}`);
    }

    // Join department-based room
    if (userDepartment) {
      socket.join(`department:${userDepartment}`);
    }

    // Send connection success
    socket.emit('connected', {
      userId,
      timestamp: new Date().toISOString(),
      rooms: Array.from(socket.rooms),
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      this.handleDisconnection(socket);
    });

    // Handle custom events
    this.setupEventHandlers(socket);
  }

  /**
   * Handle socket disconnection
   */
  private handleDisconnection(socket: AuthenticatedSocket): void {
    const { userId } = socket;

    if (!userId) return;

    console.log(`🔌 User disconnected: ${userId} (${socket.id})`);

    // Remove socket from connected users
    const userSockets = this.connectedUsers.get(userId) || [];
    const updatedSockets = userSockets.filter(s => s.socketId !== socket.id);

    if (updatedSockets.length === 0) {
      this.connectedUsers.delete(userId);
    } else {
      this.connectedUsers.set(userId, updatedSockets);
    }
  }

  /**
   * Setup custom event handlers
   */
  private setupEventHandlers(socket: AuthenticatedSocket): void {
    // Mark notification as read
    socket.on('notification:read', (notificationId: string) => {
      console.log(`Notification ${notificationId} marked as read by ${socket.userId}`);
      // This will be handled by the notification service
    });

    // Request notification history
    socket.on('notification:request_history', (callback) => {
      if (typeof callback === 'function') {
        callback({ success: true, message: 'Use API endpoint for history' });
      }
    });

    // Typing indicators for chat (future feature)
    socket.on('typing:start', (data) => {
      socket.to(`document:${data.documentId}`).emit('user:typing', {
        userId: socket.userId,
        documentId: data.documentId,
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(`document:${data.documentId}`).emit('user:stopped_typing', {
        userId: socket.userId,
        documentId: data.documentId,
      });
    });
  }

  /**
   * Send notification to specific user
   */
  sendToUser(userId: string, event: string, data: any): boolean {
    if (!this.io) {
      console.warn('WebSocket not initialized');
      return false;
    }

    this.io.to(`user:${userId}`).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  /**
   * Send notification to all users in a role
   */
  sendToRole(role: string, event: string, data: any): boolean {
    if (!this.io) {
      console.warn('WebSocket not initialized');
      return false;
    }

    this.io.to(`role:${role}`).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  /**
   * Send notification to all users in a department
   */
  sendToDepartment(department: string, event: string, data: any): boolean {
    if (!this.io) {
      console.warn('WebSocket not initialized');
      return false;
    }

    this.io.to(`department:${department}`).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  /**
   * Broadcast to all connected users
   */
  broadcast(event: string, data: any): boolean {
    if (!this.io) {
      console.warn('WebSocket not initialized');
      return false;
    }

    this.io.emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  /**
   * Get connected user count
   */
  getConnectedUserCount(): number {
    return this.connectedUsers.size;
  }

  /**
   * Get all connected users info
   */
  getConnectedUsers(): Array<{ userId: string; connections: number; role: string; department: string }> {
    const users: Array<{ userId: string; connections: number; role: string; department: string }> = [];

    this.connectedUsers.forEach((sockets, userId) => {
      if (sockets.length > 0) {
        users.push({
          userId,
          connections: sockets.length,
          role: sockets[0].role,
          department: sockets[0].department,
        });
      }
    });

    return users;
  }

  /**
   * Send real-time notification
   */
  sendNotification(userId: string, notification: {
    id: string;
    type: string;
    title: string;
    message: string;
    priority: string;
    category: string;
    documentId?: string;
    actionUrl?: string;
    actionLabel?: string;
  }): boolean {
    return this.sendToUser(userId, 'notification:new', notification);
  }

  /**
   * Notify about document processing status
   */
  notifyDocumentStatus(userId: string, documentId: string, status: string, details?: any): boolean {
    return this.sendToUser(userId, 'document:status', {
      documentId,
      status,
      details,
    });
  }

  /**
   * Get server instance (for advanced usage)
   */
  getIO(): Server | null {
    return this.io;
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
