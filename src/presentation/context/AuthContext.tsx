/**
 * VARUNA Authentication Context & Provider
 * Manages global authentication lifecycle, session synchronization,
 * and user state across screens.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authRepository } from '../../data/repositories/authRepository';
import { isFirebaseConfigured } from '../../data/config/environment';
import {
  UserProfile,
  LoginCredentials,
  SignUpPayload,
} from '../../domain/models/auth';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  isFirebaseLive: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  loginWithSocial: (provider: 'google' | 'apple' | 'microsoft') => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const isFirebaseLive = isFirebaseConfigured();

  // Listen to auth state transitions
  useEffect(() => {
    const unsubscribe = authRepository.subscribeToAuthChanges((currentUser, currentToken) => {
      setUser(currentUser);
      setToken(currentToken);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const result = await authRepository.signIn(credentials);
      setUser(result.user);
      setToken(result.idToken);
    } catch (err: any) {
      let friendlyMessage = 'Authentication failed. Please check your credentials.';
      const msg = err?.message || String(err);

      if (msg.includes('user-not-found') || msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        friendlyMessage = 'Invalid email or password. Please try again.';
      } else if (msg.includes('too-many-requests')) {
        friendlyMessage = 'Too many failed attempts. Please wait a few minutes before trying again.';
      } else if (msg.includes('network-request-failed')) {
        friendlyMessage = 'Network connection failed. Check your internet connection.';
      } else if (msg.includes('invalid-email')) {
        friendlyMessage = 'Please enter a valid email address.';
      }

      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loginWithSocial = useCallback(async (provider: 'google' | 'apple' | 'microsoft') => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const result = await authRepository.signInWithSocial(provider);
      setUser(result.user);
      setToken(result.idToken);
    } catch (err: any) {
      const msg = err?.message || `Failed to sign in with ${provider}.`;
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signUp = useCallback(async (payload: SignUpPayload) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const result = await authRepository.signUp(payload);
      setUser(result.user);
      setToken(result.idToken);
    } catch (err: any) {
      let friendlyMessage = 'Account creation failed. Please check your details.';
      const msg = err?.message || String(err);

      if (msg.includes('email-already-in-use')) {
        friendlyMessage = 'An account with this email address already exists.';
      } else if (msg.includes('weak-password')) {
        friendlyMessage = 'Password must be at least 6 characters long.';
      } else if (msg.includes('invalid-email')) {
        friendlyMessage = 'Please enter a valid email address.';
      }

      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authRepository.signOut();
      setUser(null);
      setToken(null);
      setAuthError(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        authError,
        isFirebaseLive,
        login,
        loginWithSocial,
        signUp,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
