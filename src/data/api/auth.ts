/**
 * VARUNA Authentication API
 *
 * Aligned with the actual FastAPI backend contract:
 *   POST   /auth/verify    — verify Firebase ID token (Bearer only, no body)
 *   POST   /auth/profile   — create initial user profile (201)
 *   GET    /auth/profile   — retrieve current user profile
 *   PATCH  /auth/profile   — update self-service profile fields
 *
 * All responses are wrapped in { success, data, message } (ApiResponse<T>).
 * Role and status are strictly server-assigned — never sent from the client.
 * Token transport: Authorization: Bearer <ID Token> header only.
 */

import { apiClient } from './client';

// ---------------------------------------------------------------------------
// Backend response shapes (mirror backend/app/schemas/user.py)
// ---------------------------------------------------------------------------

/** Payload returned by POST /auth/verify */
export interface TokenVerificationResponse {
  uid: string;
  email: string | null;
  phone_number: string | null;
  profile_exists: boolean;
}

/** Full application profile returned by GET/POST/PATCH /auth/profile */
export interface BackendUserProfile {
  id: string;
  email: string | null;
  phone_number: string | null;
  display_name: string | null;
  /** Server-assigned role: 'fisherman' | 'operator' | 'admin' */
  role: string;
  /** Server-assigned status: 'active' | 'suspended' */
  status: string;
  vessel_id: string | null;
  created_at: string;
  updated_at: string;
}

/** Standard API envelope (ApiResponse<T>) */
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  message: string | null;
}

/** Client payload for creating an initial profile (POST /auth/profile) */
export interface ProfileCreateRequest {
  display_name?: string | null;
  phone_number?: string | null;
  vessel_id?: string | null;
}

/** Client payload for updating self-service fields (PATCH /auth/profile) */
export interface ProfileUpdateRequest {
  display_name?: string | null;
  phone_number?: string | null;
  vessel_id?: string | null;
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------

export const authApi = {
  /**
   * Verify the Firebase ID token with the backend.
   * Token is sent as Authorization: Bearer header via apiClient.
   * No request body is required or sent.
   * Returns TokenVerificationResponse indicating whether a profile exists.
   */
  async verifyToken(): Promise<ApiResponse<TokenVerificationResponse>> {
    return apiClient.post<ApiResponse<TokenVerificationResponse>>('/auth/verify');
  },

  /**
   * Create the initial Firestore profile for a newly registered user.
   * Must be called only when TokenVerificationResponse.profile_exists === false.
   * Role and status are assigned server-side and must NOT be sent by the client.
   */
  async createProfile(data: ProfileCreateRequest): Promise<ApiResponse<BackendUserProfile>> {
    return apiClient.post<ApiResponse<BackendUserProfile>>('/auth/profile', data);
  },

  /**
   * Retrieve the current authenticated user's application profile.
   */
  async getProfile(): Promise<ApiResponse<BackendUserProfile>> {
    return apiClient.get<ApiResponse<BackendUserProfile>>('/auth/profile');
  },

  /**
   * Update self-service profile fields (display_name, phone_number, vessel_id).
   * Role, status, uid, and timestamps cannot be modified by the client.
   */
  async updateProfile(data: ProfileUpdateRequest): Promise<ApiResponse<BackendUserProfile>> {
    return apiClient.request<ApiResponse<BackendUserProfile>>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
};
