import compression from 'compression';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import http from 'http';
import morgan from 'morgan';
import { errorHandler, errorLogger, notFoundHandler } from './middleware/errorHandler';
import apiRoutes from './routes/index';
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

// CORS configuration - Production-ready with origin whitelist
const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

// Allowed origins whitelist
const allowedOrigins = [
  'http://localhost:3000', // Next.js dev (default)
  'http://localhost:3001', // Alternative dev port
  'http://localhost:8080', // Next.js dev (actual port)
  'https://datatrack-kmrl.vercel.app', // Production frontend
  process.env.FRONTEND_URL, // Dynamic frontend URL from env
  process.env.CLIENT_URL, // Legacy env variable support
].filter(Boolean); // Remove undefined values

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, Postman, curl)
    if (!origin) {
      return callback(null, true);
    }

    // In development, allow all origins
    if (isDevelopment) {
      return callback(null, true);
    }

    // In production, check whitelist
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`⚠️ Blocked CORS request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true, // Allow cookies and authorization headers
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400, // 24 hours - cache preflight requests
};

app.use(cors(corsOptions));

// Note: Preflight (OPTIONS) requests are automatically handled by cors() middleware above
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

// Mount notifications BEFORE /api router (to avoid catch-all 404 handler)
app.use('/api/notifications', notificationRoutes);

// Mount all API routes (auth, documents, search, analytics)
app.use('/api', apiRoutes);

// Error logging middleware (before error handler)
app.use(errorLogger);

// Centralized error handler
app.use(errorHandler);

// 404 handler (must be last)
app.use(notFoundHandler);

httpServer.listen(PORT, () => {
  console.log('🚀 DataTrack Server Started');
  console.log('━'.repeat(60));
  console.log(`📍 Server URL: http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('━'.repeat(60));
  console.log('📡 Available Endpoints:');
  console.log(`   ✓ Health Check:     http://localhost:${PORT}/health`);
  console.log(`   ✓ API Info:         http://localhost:${PORT}/api`);
  console.log(`   ✓ Auth:             http://localhost:${PORT}/api/auth`);
  console.log(`   ✓ Documents:        http://localhost:${PORT}/api/documents`);
  console.log(`   ✓ Search:           http://localhost:${PORT}/api/search`);
  console.log(`   ✓ Analytics:        http://localhost:${PORT}/api/analytics`);
  console.log(`   ✓ Notifications:    http://localhost:${PORT}/api/notifications`);
  console.log(`   ✓ WebSocket:        ws://localhost:${PORT}/socket.io`);
  console.log('━'.repeat(60));
  console.log(`🔌 WebSocket Connections: ${websocketService.getConnectedUserCount()}`);
  console.log('━'.repeat(60));
  console.log('✅ Ready for Smart India Hackathon 2025 Demo!');
  console.log('━'.repeat(60));
});
