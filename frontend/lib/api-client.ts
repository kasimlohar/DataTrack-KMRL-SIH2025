import { AuthService } from './auth'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'

/**
 * Enhanced fetch wrapper that automatically includes auth headers
 */
export async function apiClient(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await AuthService.getToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers as Record<string, string>,
  }

  // Add auth header if token exists
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const config: RequestInit = {
    ...options,
    headers
  }

  // Handle relative URLs
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`

  return fetch(fullUrl, config)
}

/**
 * Convenience methods for common HTTP verbs
 */
export const api = {
  get: (url: string, options?: RequestInit) =>
    apiClient(url, { method: 'GET', ...options }),

  post: (url: string, data?: any, options?: RequestInit) =>
    apiClient(url, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    }),

  put: (url: string, data?: any, options?: RequestInit) =>
    apiClient(url, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    }),

  delete: (url: string, options?: RequestInit) =>
    apiClient(url, { method: 'DELETE', ...options })
}
