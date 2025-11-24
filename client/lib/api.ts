/**
 * API Client Instance - DataTrack
 * 
 * Singleton instance of APIClient configured with:
 * - Base URL from environment
 * - Global error handlers
 * - Automatic token management
 * - Retry logic
 * 
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { APIClient, ApiError } from '@/services/api-client';
import { toast } from 'sonner';

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const apiClient = new APIClient({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',
  timeout: 30000, // 30 seconds
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
  
  // Global unauthorized handler
  onUnauthorized: () => {
    // Clear any stored state
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      
      // Redirect to login
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login?expired=true';
      }
    }
  },
  
  // Global error handler
  onError: (error: ApiError) => {
    // Only show toast for non-auth errors (auth errors handled by onUnauthorized)
    if (!error.isAuthError) {
      // Don't show error toast if it's a validation error (component will handle)
      if (!error.isValidationError) {
        console.error('API Error:', error);
        
        // Show user-friendly error messages
        if (error.isServerError) {
          toast.error('Server error. Please try again later.');
        } else if (error.isNotFoundError) {
          toast.error('Resource not found.');
        } else if (error.code === 'NETWORK_ERROR') {
          toast.error('Network error. Please check your connection.');
        } else if (error.code === 'TIMEOUT') {
          toast.error('Request timeout. Please try again.');
        } else {
          toast.error(error.message || 'An error occurred');
        }
      }
    }
  },
});

// ============================================================================
// EXPORT
// ============================================================================

export default apiClient;
export { ApiError } from '@/services/api-client';
