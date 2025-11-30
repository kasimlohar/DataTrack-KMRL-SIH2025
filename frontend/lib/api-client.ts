// frontend/lib/api-client.ts
import { AuthService } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'

/**
 * Enhanced fetch wrapper that automatically includes auth headers and parses JSON.
 * Returns a normalized object { ok, status, data, error, raw }.
 */
export async function apiClient(
  url: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: any; error?: any; raw?: Response }> {
  const token = await AuthService.getToken?.() // may be undefined if not implemented

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {})
  }

  // only set JSON content-type for JSON body requests; do not force for presigned uploads etc.
  if (options.body && !(options.body instanceof FormData) && !(options.body instanceof URLSearchParams) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const config: RequestInit = {
    ...options,
    headers
  }

  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`

  try {
    const res = await fetch(fullUrl, config)

    const contentType = res.headers.get('content-type') || ''
    let parsed: any = null
    if (contentType.includes('application/json')) {
      parsed = await res.json()
    } else {
      // not JSON — preserve text
      parsed = await res.text()
    }

    if (!res.ok) {
      return { ok: false, status: res.status, error: parsed, raw: res }
    }

    // Normalized success shape
    return { ok: true, status: res.status, data: parsed, raw: res }
  } catch (err) {
    return { ok: false, status: 0, error: err, raw: undefined as any }
  }
}

/**
 * Convenience helpers
 */
export const api = {
  get: (url: string, options?: RequestInit) => apiClient(url, { method: 'GET', ...options }),
  post: (url: string, data?: any, options?: RequestInit) =>
    apiClient(url, { method: 'POST', body: data ? JSON.stringify(data) : undefined, ...options }),
  put: (url: string, data?: any, options?: RequestInit) =>
    apiClient(url, { method: 'PUT', body: data ? JSON.stringify(data) : undefined, ...options }),
  delete: (url: string, options?: RequestInit) => apiClient(url, { method: 'DELETE', ...options })
}
