/**
 * Authentication Context - DataTrack
 *
 * Provides authentication state and methods throughout the app.
 * Handles:
 * - User login/logout
 * - Token management
 * - User state persistence
 * - Automatic token refresh (if implemented)
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import apiClient from '@/lib/api';
import type { User } from '@/types/api';
import { useRouter } from 'next/navigation';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  refreshUser: () => Promise<void>;
}

// ============================================================================
// CONTEXT
// ============================================================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================================================
// PROVIDER
// ============================================================================

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Load user on mount if token exists
  useEffect(() => {
    loadUserFromStorage();
  }, []);

  // Load user from localStorage and verify with API
  const loadUserFromStorage = async () => {
    try {
      const token = apiClient.getToken();

      if (!token) {
        setLoading(false);
        return;
      }

      // Try to load user from API
      await refreshUser();

    } catch (error) {
      console.error('Failed to load user:', error);
      // Clear invalid token
      apiClient.clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Refresh user data from API
  const refreshUser = async () => {
    try {
      const response = await apiClient.auth.me();
      setUser(response.user);
    } catch (error) {
      console.error('Failed to refresh user:', error);
      apiClient.clearToken();
      setUser(null);
      throw error;
    }
  };

  // Login user
  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.auth.login({ email, password });

      // Handle new response structure: response.data contains user, token, session
      const userData = (response as any).data?.user || response.user;

      if (!userData) {
        throw new Error('Invalid login response: user data missing');
      }

      // Set user state
      setUser(userData);

      // Show success message
      toast.success(`Welcome back, ${userData.name}!`);

      // Redirect to dashboard
      router.push('/dashboard');

    } catch (error: any) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  // Logout user
  const logout = async () => {
    try {
      // Call logout API
      await apiClient.auth.logout();
    } catch (error) {
      console.error('Logout error:', error);
      // Continue with logout even if API call fails
    } finally {
      // Clear user state
      setUser(null);

      // Clear token
      apiClient.clearToken();

      // Show message
      toast.info('You have been logged out');

      // Redirect to login
      router.push('/login');
    }
  };

  // Context value
  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ============================================================================
// HOOK
// ============================================================================

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

// ============================================================================
// EXPORT
// ============================================================================

export default AuthProvider;
