/**
 * VARUNA Firebase Auth Service
 *
 * Thin wrapper around Firebase JS SDK (modular API) auth operations.
 * This module is intentionally backend-agnostic — it performs Firebase
 * client-side auth only and does NOT call the VARUNA FastAPI backend.
 * Backend integration (token exchange with /auth/verify) is a separate step.
 *
 * No passwords are stored anywhere.
 * No custom JWTs or custom password hashing are used.
 *
 * Exported functions:
 *   signIn(email, password)              — sign in an existing user
 *   signUp(email, password)              — create a new Firebase user
 *   signOut()                            — revoke the current session
 *   getCurrentUser()                     — return the current FirebaseUser or null
 *   getIdToken(forceRefresh?)            — return a fresh Firebase ID token or null
 *   onAuthStateChanged(callback)         — subscribe to Firebase auth state changes
 */

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  User,
  Unsubscribe,
} from 'firebase/auth';
import { firebaseAuth } from './firebaseConfig';

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

/**
 * Sign in an existing user with email and password.
 * Returns the authenticated FirebaseUser on success.
 * Throws a Firebase AuthError on failure (caller is responsible for handling).
 */
const signIn = async (email: string, password: string): Promise<User> => {
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
  return credential.user;
};

/**
 * Create a new Firebase user with email and password.
 * Returns the newly created FirebaseUser on success.
 * Throws a Firebase AuthError on failure (caller is responsible for handling).
 */
const signUp = async (email: string, password: string): Promise<User> => {
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  return credential.user;
};

/**
 * Sign out the currently authenticated user and clear the persisted session.
 */
const signOut = async (): Promise<void> => {
  await firebaseSignOut(firebaseAuth);
};

/**
 * Return the currently signed-in FirebaseUser, or null if no session is active.
 * This is a synchronous snapshot — use onAuthStateChanged for reactive updates.
 */
const getCurrentUser = (): User | null => {
  return firebaseAuth.currentUser;
};

/**
 * Return the Firebase ID token for the current user, or null if unauthenticated.
 *
 * @param forceRefresh — when true, always fetches a fresh token from Firebase
 *                       (useful immediately before calling the VARUNA backend).
 *                       Defaults to false (returns cached token if valid).
 */
const getIdToken = async (forceRefresh = false): Promise<string | null> => {
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
};

/**
 * Subscribe to Firebase authentication state changes.
 * The callback fires immediately with the current user (or null),
 * then again whenever the auth state changes.
 *
 * @param callback — receives the current FirebaseUser or null
 * @returns An unsubscribe function to stop listening
 */
const onAuthStateChanged = (callback: (user: User | null) => void): Unsubscribe => {
  return firebaseOnAuthStateChanged(firebaseAuth, callback);
};

// ---------------------------------------------------------------------------
// Named export: authService
// ---------------------------------------------------------------------------
export const authService = {
  signIn,
  signUp,
  signOut,
  getCurrentUser,
  getIdToken,
  onAuthStateChanged,
} as const;
