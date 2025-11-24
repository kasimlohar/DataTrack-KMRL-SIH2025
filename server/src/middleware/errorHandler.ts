/**
 * Error Handler Middleware
 * Centralized error handling for the DataTrack API
 *
 * Features:
 * - Custom ApiError class for structured errors
 * - Multer file upload error handling
 * - Supabase database error handling
 * - JWT authentication error handling
 * - Generic error handling with stack traces (dev mode)
 * - Not Found (404) handler
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';

/**
 * Custom API Error class
 * Used to throw consistent errors throughout the application
 */
export class ApiError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    code: string = 'ERROR',
    isOperational: boolean = true,
    stack: string = ''
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }

    // Set the prototype explicitly
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

/**
 * Common API Errors
 */
export class ValidationError extends ApiError {
  constructor(message: string) {
    super(400, message, 'VALIDATION_ERROR');
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message: string = 'Unauthorized access') {
    super(401, message, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends ApiError {
  constructor(message: string = 'Access forbidden') {
    super(403, message, 'FORBIDDEN');
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = 'Resource not found') {
    super(404, message, 'NOT_FOUND');
  }
}

export class ConflictError extends ApiError {
  constructor(message: string) {
    super(409, message, 'CONFLICT');
  }
}

export class InternalError extends ApiError {
  constructor(message: string = 'Internal server error') {
    super(500, message, 'INTERNAL_ERROR', false);
  }
}

/**
 * Main Error Handler Middleware
 * Catches all errors and sends appropriate responses
 */
export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('❌ Error caught by error handler:');
  console.error('📍 Path:', req.method, req.originalUrl);
  console.error('🔥 Error:', err);

  // Default error values
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  let details: any = undefined;

  // Handle Multer file upload errors
  if (err instanceof MulterError) {
    statusCode = 400;
    code = 'FILE_UPLOAD_ERROR';

    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File size exceeds the maximum limit of 10MB';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files uploaded at once (maximum 10)';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected file field in upload';
        break;
      case 'LIMIT_FIELD_KEY':
        message = 'Field name is too long';
        break;
      case 'LIMIT_FIELD_VALUE':
        message = 'Field value is too long';
        break;
      case 'LIMIT_FIELD_COUNT':
        message = 'Too many fields in request';
        break;
      case 'LIMIT_PART_COUNT':
        message = 'Too many parts in multipart request';
        break;
      default:
        message = `File upload error: ${err.message}`;
    }

    details = { code: err.code };
  }
  // Handle custom API errors
  else if (err instanceof ApiError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  }
  // Handle Supabase errors
  else if (err.message && err.message.includes('PGRST')) {
    statusCode = 500;
    code = 'DATABASE_ERROR';
    message = 'Database operation failed';
    details = { originalError: err.message };
  }
  // Handle JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  }
  // Handle validation errors (e.g., from Zod or express-validator)
  else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = err.message;
  }
  // Generic error
  else {
    statusCode = 500;
    code = 'INTERNAL_ERROR';
    message = err.message || 'An unexpected error occurred';
  }

  // Prepare error response
  const errorResponse: any = {
    success: false,
    error: {
      code,
      message,
    },
  };

  // Add details if available
  if (details) {
    errorResponse.error.details = details;
  }

  // Add stack trace in development mode
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'dev') {
    errorResponse.error.stack = err.stack;
    errorResponse.error.name = err.name;
  }

  // Add request info in development
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'dev') {
    errorResponse.request = {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    };
  }

  // Log error details
  console.error('📤 Sending error response:', JSON.stringify(errorResponse, null, 2));

  // Send error response
  res.status(statusCode).json(errorResponse);
};

/**
 * Not Found (404) Handler
 * Handles requests to undefined routes
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  console.warn(`⚠️ 404 Not Found: ${req.method} ${req.originalUrl}`);

  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      availableRoutes: {
        auth: '/api/auth (login, register)',
        documents: '/api/documents (upload, list, search)',
        search: '/api/search (full-text, semantic)',
        analytics: '/api/analytics (stats, reports)',
        health: '/api/health (system status)',
      },
    },
  });
};

/**
 * Async Handler Wrapper
 * Wraps async route handlers to catch errors automatically
 *
 * @example
 * router.get('/documents', asyncHandler(async (req, res) => {
 *   const docs = await getDocuments();
 *   res.json(docs);
 * }));
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Error Logger Middleware (optional)
 * Logs errors to external service (e.g., Sentry, LogRocket)
 */
export const errorLogger = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // TODO: Add external error logging service integration
  // Examples:
  // - Sentry.captureException(err)
  // - LogRocket.captureException(err)
  // - Custom logging to database/file

  console.error('📝 Error logged at:', new Date().toISOString());
  console.error('👤 User:', (req as any).user?.userId || 'anonymous');
  console.error('🌐 IP:', req.ip);
  console.error('📱 User-Agent:', req.get('user-agent'));

  // Pass to next error handler
  next(err);
};
