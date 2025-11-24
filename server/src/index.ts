import compression from 'compression';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import http from 'http';
import morgan from 'morgan';
import analyticsRoutes from './routes/analytics.ts';
import authRoutes from './routes/auth.ts';
import notificationRoutes from './routes/notifications.ts';
import { websocketService } from './services/websocketService.js';

dotenv.config();

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 8000;

// Initialize WebSocket server
websocketService.initialize(httpServer);

// Middleware
app.use(helmet());

// CORS configuration - Allow development testing
const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
app.use(cors({
  origin: isDevelopment
    ? true // Allow all origins in development (including file:// for testing)
    : (process.env.CLIENT_URL || 'http://localhost:3000'),
  credentials: true
}));
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);

// Default API info
app.get('/api', (req, res) => {
  res.json({
    message: 'DataTrack API v1.0 - Ready for SIH 2025',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      analytics: '/api/analytics',
      notifications: '/api/notifications',
      websocket: '/socket.io',
    },
    websocket: {
      connected: websocketService.getConnectedUserCount(),
      path: '/socket.io',
    },
  });
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

httpServer.listen(PORT, () => {
  console.log(`🚀 DataTrack Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔌 API info: http://localhost:${PORT}/api`);
  console.log(`🤖 AI Services: http://localhost:${PORT}/api/ai/health`);
  console.log(`🔐 Auth endpoints: http://localhost:${PORT}/api/auth`);
  console.log(`📬 Notifications: http://localhost:${PORT}/api/notifications`);
  console.log(`⚡ WebSocket: ws://localhost:${PORT}/socket.io`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});
