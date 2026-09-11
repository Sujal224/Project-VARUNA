/**
 * VARUNA Authentication Domain Models
 */

import { UserProfile, UserSession } from './types';

export type { UserProfile, UserSession };

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignUpPayload {
  fullName: string;
  email: string;
  password: string;
  vesselName?: string;
  harborHomePort?: string;
}

export interface AuthResult {
  user: UserProfile;
  idToken: string;
  isMock?: boolean;
}
