/**
 * VARUNA Firebase Client Initialisation — Expo Web
 *
 * Initialises the Firebase JS SDK exactly once and configures
 * standard browser authentication with default browser persistence (indexedDB / localStorage).
 * Uses standard Web Auth persistence.
 */

import { getApps, initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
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

// On Web, getAuth(firebaseApp) initializes or retrieves the Auth instance
// with default browser persistence (indexedDBLocalPersistence / browserLocalPersistence).
const firebaseAuth: Auth = getAuth(firebaseApp);

export { firebaseApp, firebaseAuth };
