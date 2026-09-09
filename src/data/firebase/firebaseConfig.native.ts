/**
 * VARUNA Firebase Client Initialisation — React Native (iOS & Android)
 *
 * Initialises the Firebase JS SDK exactly once and configures
 * React Native auth persistence via AsyncStorage so tokens survive app restarts.
 *
 * Fast Refresh resilience:
 * If an Auth instance is already initialized, safely recovers it via getAuth(firebaseApp).
 * All other errors are rethrown.
 */

import { getApps, initializeApp, FirebaseApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth, getAuth, Auth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ENV } from '../config/environment';

const firebaseClientConfig = {
  apiKey: ENV.FIREBASE_API_KEY,
  authDomain: ENV.FIREBASE_AUTH_DOMAIN,
  projectId: ENV.FIREBASE_PROJECT_ID,
  storageBucket: ENV.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: ENV.FIREBASE_MESSAGING_SENDER_ID,
  appId: ENV.FIREBASE_APP_ID,
} as const;

const firebaseApp: FirebaseApp =
  getApps().length === 0
    ? initializeApp(firebaseClientConfig)
    : getApps()[0];

let firebaseAuth: Auth;

try {
  firebaseAuth = initializeAuth(firebaseApp, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error: unknown) {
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
