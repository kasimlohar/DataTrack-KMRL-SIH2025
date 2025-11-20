/**
 * API Client for KMRL DataTrack Backend
 * Handles authentication and document operations
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001";

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  full_name: string;
  department?: string;
  role?: string;
}

interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: string;
  department?: string;
  is_active: boolean;
  created_at: string;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}

// Token management
export const getAuthToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
};

export const setAuthToken = (token: string): void => {
  if (typeof window !== "undefined") {
    localStorage.setItem("auth_token", token);
  }
};

export const removeAuthToken = (): void => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("auth_token");
  }
};

export const getCurrentUser = (): UserResponse | null => {
  if (typeof window === "undefined") return null;
  const userStr = localStorage.getItem("current_user");
  return userStr ? JSON.parse(userStr) : null;
};

export const setCurrentUser = (user: UserResponse): void => {
  if (typeof window !== "undefined") {
    localStorage.setItem("current_user", JSON.stringify(user));
  }
};

export const removeCurrentUser = (): void => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("current_user");
  }
};

// API functions
export const api = {
  // Authentication
  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Registration failed");
    }

    const result = await response.json();
    setAuthToken(result.access_token);
    setCurrentUser(result.user);
    return result;
  },

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Login failed");
    }

    const result = await response.json();
    setAuthToken(result.access_token);
    setCurrentUser(result.user);
    return result;
  },

  async logout(): Promise<void> {
    removeAuthToken();
    removeCurrentUser();
  },

  async verifyToken(): Promise<boolean> {
    const token = getAuthToken();
    if (!token) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-token`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.ok;
    } catch {
      return false;
    }
  },

  async getCurrentUserInfo(): Promise<UserResponse> {
    const token = getAuthToken();
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to get user info");
    }

    return response.json();
  },

  // Document operations
  async uploadDocument(
    file: File,
    options: {
      ocr_method?: string;
      include_translation?: boolean;
      target_language?: string;
    } = {}
  ): Promise<any> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("ocr_method", options.ocr_method || "document");
    formData.append("include_translation", String(options.include_translation || false));
    formData.append("target_language", options.target_language || "en");

    const token = getAuthToken();
    const headers: HeadersInit = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/documents/process`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Document upload failed");
    }

    return response.json();
  },
};
