/**
 * VARUNA Auth Repository
 *
 * Orchestrates the complete authentication session lifecycle:
 *   Firebase Auth ──► getIdToken ──► apiClient.setAuthToken
 *                 ──► POST /auth/verify ──► profile_exists?
 *                 ──► GET /auth/profile (existing) or POST /auth/profile (new)
 *                 ──► UserSession
 *
 * Architecture rules enforced here:
 * - All token transport uses Authorization: Bearer (set on apiClient).
 * - Role and status are never sent from the client to the backend.
 * - No mock data injection. No fallback fabrication.
 * - Raw Firebase errors and network errors never escape this boundary
 *   — they are mapped to friendly AuthRepositoryError instances.
 */

import { User } from 'firebase/auth';
import { authService } from '../firebase/authService';
import { authApi, BackendUserProfile, ProfileCreateRequest } from '../api/auth';
import { apiClient } from '../api/client';

// ---------------------------------------------------------------------------
// Session model
// ---------------------------------------------------------------------------

/**
 * Canonical frontend session representation.
 * profile is null when authentication is pending or the user is signed out.
 */
export interface UserSession {
  uid: string;
  email: string | null;
  profile: BackendUserProfile | null;
  isAuthenticated: boolean;
  /** True when the Firebase user is verified but profile creation is required. */
  needsProfileCreation: boolean;
}

// ---------------------------------------------------------------------------
// Error boundary
// ---------------------------------------------------------------------------

export class AuthRepositoryError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AuthRepositoryError';
    this.code = code;
  }
}

/** Map Firebase AuthError codes to user-friendly messages. */
function mapFirebaseError(error: unknown): AuthRepositoryError {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: string }).code;
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return new AuthRepositoryError(code, 'Invalid email or password. Please try again.');
      case 'auth/email-already-in-use':
        return new AuthRepositoryError(code, 'An account with this email already exists.');
      case 'auth/weak-password':
        return new AuthRepositoryError(code, 'Password must be at least 6 characters.');
      case 'auth/invalid-email':
        return new AuthRepositoryError(code, 'Please enter a valid email address.');
      case 'auth/too-many-requests':
        return new AuthRepositoryError(code, 'Too many attempts. Please wait a moment and try again.');
      case 'auth/network-request-failed':
        return new AuthRepositoryError(code, 'Network error. Please check your connection.');
      case 'auth/user-disabled':
        return new AuthRepositoryError(code, 'This account has been disabled. Please contact support.');
      default:
        return new AuthRepositoryError(code, 'Authentication failed. Please try again.');
    }
  }
  return new AuthRepositoryError('unknown', 'An unexpected error occurred. Please try again.');
}

/** Map backend API errors (non-2xx) to user-friendly messages. */
function mapApiError(error: unknown): AuthRepositoryError {
  if (typeof error === 'object' && error !== null && 'statusCode' in error) {
    const status = (error as { statusCode: number }).statusCode;
    if (status === 401) return new AuthRepositoryError('api/unauthorized', 'Session expired. Please sign in again.');
    if (status === 409) return new AuthRepositoryError('api/conflict', 'A profile already exists for this account.');
    if (status === 404) return new AuthRepositoryError('api/not-found', 'Profile not found. Please sign in again.');
    if (status >= 500) return new AuthRepositoryError('api/server-error', 'Server error. Please try again shortly.');
  }
  return new AuthRepositoryError('api/unknown', 'Could not reach the VARUNA server. Please check your connection.');
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

class AuthRepository {
  // ---------------------------------------------------------------------------
  // Core session orchestration
  // ---------------------------------------------------------------------------

  /**
   * Called by App.tsx's onAuthStateChanged handler when Firebase emits a user.
   * Orchestrates token exchange, backend verification, and profile fetch/creation.
   *
   * Returns a fully-populated UserSession on success.
   * Returns needsProfileCreation=true when the user exists in Firebase but has
   * no backend Firestore profile yet — caller should invoke createProfile().
   *
   * Never returns mock data.
   */
  public async restoreSession(firebaseUser: User): Promise<UserSession> {
    // 1. Get a fresh ID token and arm the API client
    let idToken: string;
    try {
      idToken = await firebaseUser.getIdToken(/* forceRefresh= */ true);
    } catch (error: unknown) {
      throw mapFirebaseError(error);
    }
    apiClient.setAuthToken(idToken);

    // 2. Verify token with the backend
    let profileExists: boolean;
    try {
      const verifyResp = await authApi.verifyToken();
      if (!verifyResp.success || !verifyResp.data) {
        throw new AuthRepositoryError('api/verify-failed', 'Token verification failed.');
      }
      profileExists = verifyResp.data.profile_exists;
    } catch (error: unknown) {
      if (error instanceof AuthRepositoryError) throw error;
      throw mapApiError(error);
    }

    // 3a. Profile exists — fetch it
    if (profileExists) {
      return this._fetchProfileSession(firebaseUser);
    }

    // 3b. No profile yet — signal the caller
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      profile: null,
      isAuthenticated: true,
      needsProfileCreation: true,
    };
  }

  // ---------------------------------------------------------------------------
  // Sign in
  // ---------------------------------------------------------------------------

  /**
   * Sign in with email and password via Firebase, then restore the backend session.
   * Throws AuthRepositoryError on any failure.
   */
  public async signIn(email: string, password: string): Promise<UserSession> {
    let firebaseUser: User;
    try {
      firebaseUser = await authService.signIn(email, password);
    } catch (error: unknown) {
      throw mapFirebaseError(error);
    }
    return this.restoreSession(firebaseUser);
  }

  // ---------------------------------------------------------------------------
  // Sign up
  // ---------------------------------------------------------------------------

  /**
   * Create a new Firebase user, then immediately restore the backend session.
   * The backend profile is NOT created here — the caller receives a session with
   * needsProfileCreation=true and should invoke createProfile().
   */
  public async signUp(email: string, password: string): Promise<UserSession> {
    let firebaseUser: User;
    try {
      firebaseUser = await authService.signUp(email, password);
    } catch (error: unknown) {
      throw mapFirebaseError(error);
    }
    return this.restoreSession(firebaseUser);
  }

  // ---------------------------------------------------------------------------
  // Profile creation (onboarding)
  // ---------------------------------------------------------------------------

  /**
   * Create the Firestore backend profile for a newly registered user.
   * Must only be called when session.needsProfileCreation === true.
   * Role and status are strictly server-assigned.
   */
  public async createProfile(data: ProfileCreateRequest): Promise<BackendUserProfile> {
    try {
      const resp = await authApi.createProfile(data);
      if (!resp.success || !resp.data) {
        throw new AuthRepositoryError('api/create-failed', 'Profile creation failed. Please try again.');
      }
      return resp.data;
    } catch (error: unknown) {
      if (error instanceof AuthRepositoryError) throw error;
      throw mapApiError(error);
    }
  }

  // ---------------------------------------------------------------------------
  // Sign out
  // ---------------------------------------------------------------------------

  /**
   * Sign out from Firebase and clear the API client token.
   * Backend has no dedicated logout endpoint.
   */
  public async signOut(): Promise<void> {
    try {
      await authService.signOut();
    } catch {
      // Firebase sign-out failures are non-fatal; always clear local state.
    } finally {
      apiClient.setAuthToken(null);
    }
  }

  // ---------------------------------------------------------------------------
  // Profile fetch
  // ---------------------------------------------------------------------------

  /**
   * Fetch the current user profile from the backend.
   * Requires the API client to already hold a valid token.
   */
  public async getProfile(): Promise<BackendUserProfile> {
    try {
      const resp = await authApi.getProfile();
      if (!resp.success || !resp.data) {
        throw new AuthRepositoryError('api/profile-missing', 'Profile not found. Please sign in again.');
      }
      return resp.data;
    } catch (error: unknown) {
      if (error instanceof AuthRepositoryError) throw error;
      throw mapApiError(error);
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async _fetchProfileSession(firebaseUser: User): Promise<UserSession> {
    try {
      const resp = await authApi.getProfile();
      if (!resp.success || !resp.data) {
        throw new AuthRepositoryError('api/profile-missing', 'Profile not found. Please sign in again.');
      }
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        profile: resp.data,
        isAuthenticated: true,
        needsProfileCreation: false,
      };
    } catch (error: unknown) {
      if (error instanceof AuthRepositoryError) throw error;
      throw mapApiError(error);
    }
  }
}

export const authRepository = new AuthRepository();
