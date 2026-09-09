/**
 * Module augmentation for 'firebase/auth'.
 *
 * Exposes the React Native persistence function using Firebase's own
 * publicly exported Persistence and ReactNativeAsyncStorage types.
 */

import 'firebase/auth';
import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(
    storage: ReactNativeAsyncStorage
  ): Persistence;
}
