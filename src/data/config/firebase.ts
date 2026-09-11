/**
 * VARUNA Firebase Client Configuration
 * Initializes modular Firebase App and Auth with cross-platform persistence.
 * - On React Native (iOS / Android): Uses AsyncStorage for persistent offline sessions.
 * - On Web: Uses standard browser persistence (IndexedDB / LocalStorage).
 * - Safe initialization: Never throws or crashes if keys are unconfigured.
 */

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  Auth,
  initializeAuth,
  getAuth,
} from 'firebase/auth';
import * as FirebaseAuth from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { ENV, isFirebaseConfigured } from './environment';

let firebaseAppInstance: FirebaseApp | null = null;
let firebaseAuthInstance: Auth | null = null;

export const getFirebaseApp = (): FirebaseApp | null => {
  if (!isFirebaseConfigured()) {
    return null;
  }

  if (!firebaseAppInstance) {
    if (getApps().length > 0) {
      firebaseAppInstance = getApp();
    } else {
      try {
        firebaseAppInstance = initializeApp({
          apiKey: ENV.FIREBASE_API_KEY,
          authDomain: ENV.FIREBASE_AUTH_DOMAIN,
          projectId: ENV.FIREBASE_PROJECT_ID,
          storageBucket: ENV.FIREBASE_STORAGE_BUCKET,
          messagingSenderId: ENV.FIREBASE_MESSAGING_SENDER_ID || undefined,
          appId: ENV.FIREBASE_APP_ID || undefined,
        });
      } catch (err) {
        console.warn('[VARUNA Firebase] Error initializing Firebase App:', err);
        return null;
      }
    }
  }

  return firebaseAppInstance;
};

export const getFirebaseAuth = (): Auth | null => {
  if (!isFirebaseConfigured()) {
    return null;
  }

  if (!firebaseAuthInstance) {
    const app = getFirebaseApp();
    if (!app) return null;

    try {
      if (Platform.OS === 'web') {
        firebaseAuthInstance = getAuth(app);
      } else {
        const getRnPersistence = (FirebaseAuth as any).getReactNativePersistence;
        if (typeof getRnPersistence === 'function') {
          try {
            firebaseAuthInstance = initializeAuth(app, {
              persistence: getRnPersistence(AsyncStorage),
            });
          } catch {
            firebaseAuthInstance = getAuth(app);
          }
        } else {
          firebaseAuthInstance = getAuth(app);
        }
      }
    } catch (err) {
      console.warn('[VARUNA Firebase] Error initializing Firebase Auth:', err);
      try {
        firebaseAuthInstance = getAuth(app);
      } catch {
        return null;
      }
    }
  }

  return firebaseAuthInstance;
};
