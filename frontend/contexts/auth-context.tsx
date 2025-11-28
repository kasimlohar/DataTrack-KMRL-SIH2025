'use client'

import { AuthService, type AuthUser } from '@/lib/auth'
import React, { createContext, useContext, useEffect, useState } from 'react'

interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name?: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial user
    AuthService.getCurrentUser().then(setUser).finally(() => setLoading(false))

    // Listen for auth changes
    const { data: { subscription } } = AuthService.onAuthStateChange(setUser)

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    await AuthService.signIn(email, password)
    // User state will be updated via onAuthStateChange
  }

  const signUp = async (email: string, password: string, name?: string) => {
    await AuthService.signUp(email, password, name)
    // User state will be updated via onAuthStateChange
  }

  const signOut = async () => {
    await AuthService.signOut()
    // User state will be updated via onAuthStateChange
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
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
