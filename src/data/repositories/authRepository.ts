/**
 * VARUNA Authentication Repository
 * Centralizes Firebase Authentication operations, session persistence,
 * and backend user profile synchronization.
 */

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onIdTokenChanged,
  updateProfile,
  User as FirebaseUser,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signInWithCredential,
} from 'firebase/auth';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { getFirebaseAuth } from '../config/firebase';

WebBrowser.maybeCompleteAuthSession();
import { isFirebaseConfigured, ENV } from '../config/environment';
import { apiClient } from '../api/client';
import {
  LoginCredentials,
  SignUpPayload,
  AuthResult,
  UserProfile,
} from '../../domain/models/auth';

const DEV_MOCK_USER: UserProfile = {
  uid: 'dev-user-captain-01',
  email: 'captain@varunamarine.in',
  displayName: 'Captain Ramesh V.',
  phoneNumber: '+91 98480 22334',
  photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
  role: 'captain',
  vesselName: 'Ocean Pioneer',
  harborHomePort: 'Visakhapatnam Harbor Pier 4',
  licenseNumber: 'IND-DG-MAR-2024-8842',
};

const DEV_MOCK_TOKEN = 'mock-dev-captain-token-01';

class AuthRepository {
  private activeProfile: UserProfile | null = null;

  /**
   * Convert Firebase User to VARUNA UserProfile
   */
  private mapFirebaseUserToProfile(
    fbUser: FirebaseUser,
    customData?: Partial<UserProfile>
  ): UserProfile {
    // Prioritize fbUser.photoURL, then providerData (e.g. Google profile photo), then customData
    let photoURL =
      fbUser.photoURL ||
      fbUser.providerData?.find((p) => Boolean(p?.photoURL))?.photoURL ||
      customData?.photoURL ||
      null;

    // Enhance Google photo quality for high-DPI retina displays
    if (photoURL && photoURL.includes('googleusercontent.com') && photoURL.includes('=s96-c')) {
      photoURL = photoURL.replace('=s96-c', '=s300-c');
    }

    const displayName =
      fbUser.displayName ||
      fbUser.providerData?.find((p) => Boolean(p?.displayName))?.displayName ||
      customData?.displayName ||
      'Captain';

    return {
      uid: fbUser.uid,
      email: fbUser.email,
      displayName,
      phoneNumber: fbUser.phoneNumber || null,
      photoURL,
      role: customData?.role || 'captain',
      vesselName: customData?.vesselName || undefined,
      harborHomePort: customData?.harborHomePort || undefined,
      licenseNumber: customData?.licenseNumber || 'IND-DG-MAR-2024-8842',
    };
  }

  /**
   * Synchronize local session with backend /api/v1/auth/me
   */
  public async fetchBackendProfile(idToken: string): Promise<UserProfile> {
    try {
      apiClient.setAuthToken(idToken);
      const profile = await apiClient.get<UserProfile>('/auth/me', {
        requiresAuth: true,
      });
      // Retain Google photoURL or displayName if backend profile omitted them
      if (this.activeProfile?.photoURL && !profile.photoURL) {
        profile.photoURL = this.activeProfile.photoURL;
      }
      if (this.activeProfile?.displayName && !profile.displayName) {
        profile.displayName = this.activeProfile.displayName;
      }
      this.activeProfile = profile;
      return profile;
    } catch (error) {
      console.warn('[AuthRepository] Failed to fetch profile from backend, using active or fallback:', error);
      if (this.activeProfile) return this.activeProfile;
      return DEV_MOCK_USER;
    }
  }

  /**
   * Sign in with Email and Password
   */
  public async signIn(credentials: LoginCredentials): Promise<AuthResult> {
    // Graceful Developer Fallback if Firebase API Key is not yet configured in .env
    if (!isFirebaseConfigured()) {
      console.info('[AuthRepository] Firebase unconfigured - Using local developer session.');
      this.activeProfile = {
        ...DEV_MOCK_USER,
        email: credentials.email || DEV_MOCK_USER.email,
      };
      apiClient.setAuthToken(DEV_MOCK_TOKEN);
      return {
        user: this.activeProfile,
        idToken: DEV_MOCK_TOKEN,
        isMock: true,
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Authentication is not available on this platform.');
    }

    const credential = await signInWithEmailAndPassword(
      auth,
      credentials.email.trim(),
      credentials.password
    );

    const idToken = await credential.user.getIdToken();
    apiClient.setAuthToken(idToken);

    // Sync with backend profile
    let profile: UserProfile;
    try {
      profile = await this.fetchBackendProfile(idToken);
    } catch {
      profile = this.mapFirebaseUserToProfile(credential.user);
    }

    this.activeProfile = profile;
    return {
      user: profile,
      idToken,
      isMock: false,
    };
  }

  /**
   * Sign up with Email, Password, Name, and Vessel Information
   */
  public async signUp(payload: SignUpPayload): Promise<AuthResult> {
    // Graceful Developer Fallback
    if (!isFirebaseConfigured()) {
      console.info('[AuthRepository] Firebase unconfigured - Registering local developer session.');
      this.activeProfile = {
        ...DEV_MOCK_USER,
        displayName: payload.fullName || 'Captain',
        email: payload.email,
        vesselName: payload.vesselName || undefined,
        harborHomePort: payload.harborHomePort || undefined,
      };
      apiClient.setAuthToken(DEV_MOCK_TOKEN);
      return {
        user: this.activeProfile,
        idToken: DEV_MOCK_TOKEN,
        isMock: true,
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Authentication is not available on this platform.');
    }

    const credential = await createUserWithEmailAndPassword(
      auth,
      payload.email.trim(),
      payload.password
    );

    if (payload.fullName) {
      try {
        await updateProfile(credential.user, {
          displayName: payload.fullName,
        });
      } catch (err) {
        console.warn('[AuthRepository] Failed to update displayName:', err);
      }
    }

    const idToken = await credential.user.getIdToken();
    apiClient.setAuthToken(idToken);

    // Register with backend (vesselName & harborHomePort are optional)
    try {
      const registerBody: Record<string, any> = {
        email: payload.email,
        name: payload.fullName,
        role: 'captain',
      };
      if (payload.vesselName) registerBody.vesselName = payload.vesselName;
      if (payload.harborHomePort) registerBody.harborHomePort = payload.harborHomePort;

      await apiClient.post('/auth/register', registerBody);
    } catch (err) {
      console.warn('[AuthRepository] Backend registration non-fatal notice:', err);
    }

    const profile = this.mapFirebaseUserToProfile(credential.user, {
      displayName: payload.fullName,
      vesselName: payload.vesselName || undefined,
      harborHomePort: payload.harborHomePort || undefined,
    });

    this.activeProfile = profile;
    return {
      user: profile,
      idToken,
      isMock: false,
    };
  }

  /**
   * Sign in with Social Provider (Google, Apple, Microsoft)
   */
  public async signInWithSocial(providerName: 'google' | 'apple' | 'microsoft'): Promise<AuthResult> {
    if (!isFirebaseConfigured()) {
      this.activeProfile = {
        ...DEV_MOCK_USER,
        displayName: `Captain (${providerName.toUpperCase()})`,
        email: `captain.${providerName}@varunamarine.in`,
      };
      apiClient.setAuthToken(DEV_MOCK_TOKEN);
      return {
        user: this.activeProfile,
        idToken: DEV_MOCK_TOKEN,
        isMock: true,
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error('Firebase Authentication is not initialized.');
    }

    let provider: any;
    if (providerName === 'google') {
      provider = new GoogleAuthProvider();
      provider.addScope('profile');
      provider.addScope('email');
    } else if (providerName === 'apple') {
      provider = new OAuthProvider('apple.com');
      provider.addScope('email');
      provider.addScope('name');
    } else {
      provider = new OAuthProvider('microsoft.com');
      provider.addScope('user.read');
    }

    if (Platform.OS === 'web') {
      try {
        const credential = await signInWithPopup(auth, provider);
        const idToken = await credential.user.getIdToken();
        apiClient.setAuthToken(idToken);
        const profile = this.mapFirebaseUserToProfile(credential.user);
        this.activeProfile = profile;
        return {
          user: profile,
          idToken,
          isMock: false,
        };
      } catch (err: any) {
        if (err?.code === 'auth/operation-not-allowed') {
          throw new Error(
            `${providerName.toUpperCase()} sign-in is not enabled in your Firebase Console. Go to Authentication > Sign-in method to enable it.`
          );
        }
        if (err?.code === 'auth/popup-closed-by-user') {
          throw new Error('Sign-in popup was closed before completing.');
        }
        if (err?.code === 'auth/cancelled-popup-request') {
          throw new Error('Another sign-in window was opened.');
        }
        throw new Error(err?.message || `Failed to sign in with ${providerName}.`);
      }
    } else {
      // Native Mobile (iOS / Android in Expo Go)
      if (providerName === 'google') {
        const clientId = ENV.GOOGLE_WEB_CLIENT_ID;
        if (!clientId) {
          throw new Error(
            'To enable Google Sign-In on mobile, add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to .env (found in Firebase Console > Authentication > Google > Web SDK configuration).'
          );
        }

        try {
          // Google strictly requires an HTTPS redirect URI for Web Client IDs.
          // Expo provides the AuthSession proxy so Expo Go can receive OAuth responses securely.
          const proxyRedirectUri = 'https://auth.expo.io/@anonymous/project-varuna';
          const returnUrl = AuthSession.getDefaultReturnUrl();
          console.log('[Google Auth] Mobile return URL:', returnUrl);
          console.log('[Google Auth] Google Authorized redirect URI:', proxyRedirectUri);

          const nonce = Math.random().toString(36).substring(2, 15);
          const googleAuthUrl =
            `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${encodeURIComponent(clientId)}` +
            `&redirect_uri=${encodeURIComponent(proxyRedirectUri)}` +
            `&response_type=id_token` +
            `&scope=${encodeURIComponent('openid email profile')}` +
            `&nonce=${encodeURIComponent(nonce)}`;

          // Route via Expo proxy to ensure HTTPS compliance with Google OAuth
          const startUrl =
            `https://auth.expo.io/@anonymous/project-varuna/start?` +
            `authUrl=${encodeURIComponent(googleAuthUrl)}` +
            `&returnUrl=${encodeURIComponent(returnUrl)}`;

          const result = await WebBrowser.openAuthSessionAsync(startUrl, returnUrl);

          if (result.type === 'success' && result.url) {
            let idToken: string | null = null;
            if (result.url.includes('#')) {
              const hashParams = new URLSearchParams(result.url.split('#')[1]);
              idToken = hashParams.get('id_token');
            }
            if (!idToken && result.url.includes('?')) {
              const queryParams = new URLSearchParams(result.url.split('?')[1]?.split('#')[0]);
              idToken = queryParams.get('id_token');
            }

            if (!idToken) {
              const queryParams = new URLSearchParams(
                result.url.includes('?') ? result.url.split('?')[1] : ''
              );
              const err = queryParams.get('error') || queryParams.get('errorCode');
              if (err) {
                throw new Error(`Google sign-in error: ${err}`);
              }
              throw new Error('Google sign-in completed, but no ID token was returned.');
            }

            const credential = GoogleAuthProvider.credential(idToken);
            const userCredential = await signInWithCredential(auth, credential);
            const fbToken = await userCredential.user.getIdToken();
            apiClient.setAuthToken(fbToken);
            const profile = this.mapFirebaseUserToProfile(userCredential.user);
            this.activeProfile = profile;
            return {
              user: profile,
              idToken: fbToken,
              isMock: false,
            };
          } else if (result.type === 'cancel' || result.type === 'dismiss') {
            throw new Error('Sign-in cancelled.');
          } else {
            throw new Error('Google authentication session was cancelled.');
          }
        } catch (err: any) {
          throw new Error(err?.message || 'Google mobile sign-in failed.');
        }
      } else {
        throw new Error(
          `${providerName.toUpperCase()} native mobile sign-in requires an Apple/Microsoft Developer provisioning profile. Please use Email/Password or Google.`
        );
      }
    }
  }

  /**
   * Sign out current user
   */
  public async signOut(): Promise<void> {
    this.activeProfile = null;
    apiClient.setAuthToken(null);

    if (isFirebaseConfigured()) {
      const auth = getFirebaseAuth();
      if (auth) {
        await firebaseSignOut(auth);
      }
    }

    try {
      await apiClient.post('/auth/logout', {}, { requiresAuth: false });
    } catch {
      // Ignored
    }
  }

  /**
   * Subscribe to Firebase Auth state changes
   */
  public subscribeToAuthChanges(
    callback: (user: UserProfile | null, token: string | null) => void
  ): () => void {
    if (!isFirebaseConfigured()) {
      // Dev mode: emit current active profile if logged in
      callback(this.activeProfile, this.activeProfile ? DEV_MOCK_TOKEN : null);
      return () => {};
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      callback(null, null);
      return () => {};
    }

    const unsubscribe = onIdTokenChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          apiClient.setAuthToken(token);
          const profile = this.mapFirebaseUserToProfile(fbUser);
          this.activeProfile = profile;
          callback(profile, token);
        } catch {
          callback(null, null);
        }
      } else {
        this.activeProfile = null;
        apiClient.setAuthToken(null);
        callback(null, null);
      }
    });

    return unsubscribe;
  }
}

export const authRepository = new AuthRepository();
