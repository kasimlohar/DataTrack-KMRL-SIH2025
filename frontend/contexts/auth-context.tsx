'use client'

import { AuthService, type AuthUser } from '@/lib/auth'
import React, { createContext, useContext, useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { UserRole } from '@/lib/rbac'

/**
 * Minimal local typing for the auth result returned by AuthService methods.
 * We avoid using `any` and keep session/weakPassword as unknown because the
 * concrete types depend on the auth library implementation.
 */
interface AuthResult {
  user: AuthUser | null
  session: unknown
  weakPassword?: unknown
}

interface AuthContextType {
  user: User | null
  role: UserRole | null
  loading: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string, name?: string) => Promise<AuthResult>
  signOut: () => Promise<void>
  clearError: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadUser = async () => {
    try {
      const currentUser = await AuthService.getCurrentUser()
      setUser(currentUser as any)

      if (currentUser) {
        const userRole = currentUser.role as UserRole || 'viewer'
        setRole(userRole)

        if (process.env.NODE_ENV === 'development') {
          console.log('Auth Context - User Role:', userRole)
        }
      } else {
        setRole(null)
      }
    } catch (error) {
      console.error('Failed to load user:', error)
      setUser(null)
      setRole(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUser()

    const { data: { subscription } } = AuthService.onAuthStateChange((newUser) => {
      setUser(newUser)
      setError(null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    try {
      setError(null)
      const result = await AuthService.signIn(email, password)
      return result as unknown as AuthResult
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Sign in failed'
      setError(errorMessage)
      throw err
    }
  }

  const signUp = async (email: string, password: string, name?: string): Promise<AuthResult> => {
    try {
      setError(null)
      const result = await AuthService.signUp(email, password, name)
      return result as unknown as AuthResult
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Sign up failed'
      setError(errorMessage)
      throw err
    }
  }

  const signOut = async (): Promise<void> => {
    try {
      setError(null)
      await AuthService.signOut()
      setUser(null)
      setRole(null)
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Sign out failed'
      setError(errorMessage)
      throw err
    }
  }

  const clearError = () => {
    setError(null)
  }

  return (
    <AuthContext.Provider value={{ user, role, loading, error, signIn, signUp, signOut, clearError, refreshUser: loadUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
