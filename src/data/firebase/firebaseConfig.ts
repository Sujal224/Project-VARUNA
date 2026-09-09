/**
 * VARUNA Firebase Client Initialisation
 *
 * Initialises the Firebase JS SDK (modular API) exactly once and configures
 * React Native auth persistence via AsyncStorage so tokens survive app restarts.
 *
 * All configuration is read exclusively from ENV — never hardcoded here.
 *
 * Exports:
 *   firebaseApp  — the initialised FirebaseApp instance
 *   firebaseAuth — the Auth instance bound to firebaseApp
 */

import { getApps, initializeApp, FirebaseApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth, getAuth, Auth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ENV } from '../config/environment';

// ---------------------------------------------------------------------------
// Firebase client configuration
// All values come from ENV which is populated via EXPO_PUBLIC_* env vars.
// ---------------------------------------------------------------------------
const firebaseClientConfig = {
  apiKey: ENV.FIREBASE_API_KEY,
  authDomain: ENV.FIREBASE_AUTH_DOMAIN,
  projectId: ENV.FIREBASE_PROJECT_ID,
  storageBucket: ENV.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: ENV.FIREBASE_MESSAGING_SENDER_ID,
  appId: ENV.FIREBASE_APP_ID,
} as const;

// ---------------------------------------------------------------------------
// Initialise Firebase app — idempotent guard prevents double-init in
// Expo fast-refresh and test environments.
// ---------------------------------------------------------------------------
const firebaseApp: FirebaseApp =
  getApps().length === 0
    ? initializeApp(firebaseClientConfig)
    : getApps()[0];

// ---------------------------------------------------------------------------
// Initialise Firebase Auth with React Native AsyncStorage persistence.
// Preferred path is initializeAuth with AsyncStorage persistence.
// If already initialized (e.g. during Expo Fast Refresh), safely obtain
// the existing Auth instance via getAuth(firebaseApp).
// ---------------------------------------------------------------------------
let firebaseAuth: Auth;

try {
  firebaseAuth = initializeAuth(firebaseApp, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error: unknown) {
  // Specifically detect the 'auth/already-initialized' error code from Firebase JS SDK
  // (e.g. during Expo Fast Refresh). Any other initialization failure is preserved and re-thrown.
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'auth/already-initialized'
  ) {
    firebaseAuth = getAuth(firebaseApp);
  } else {
    throw error;
  }
}

export { firebaseApp, firebaseAuth };
