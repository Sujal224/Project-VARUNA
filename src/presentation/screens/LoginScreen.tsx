/**
 * VARUNA Login Screen
 *
 * Connects to real Firebase Authentication via authRepository.
 * On success, authRepository.signIn() exchanges the Firebase ID token
 * with the FastAPI backend and returns a UserSession.
 *
 * All errors are mapped to friendly messages by authRepository —
 * raw Firebase or network errors never reach this component.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { authRepository, UserSession, AuthRepositoryError } from '../../data/repositories/authRepository';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface LoginScreenProps {
  onLoginSuccess: (session: UserSession) => void;
  onNavigateToSignUp: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const LoginScreen: React.FC<LoginScreenProps> = React.memo(({
  onLoginSuccess,
  onNavigateToSignUp,
}) => {
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = useCallback(async () => {
    const trimmedEmail = email.trim();
    const trimmedPassword = password;

    // Basic client-side guard
    if (!trimmedEmail || !trimmedPassword) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const session = await authRepository.signIn(trimmedEmail, trimmedPassword);

      if (session.needsProfileCreation) {
        // Edge case: existing Firebase user with no backend profile.
        // Treat as authenticated — App.tsx will handle profile creation gate.
        onLoginSuccess(session);
        return;
      }

      onLoginSuccess(session);
    } catch (error: unknown) {
      if (error instanceof AuthRepositoryError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [email, password, onLoginSuccess]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 32) + 24, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand mark */}
        <View style={styles.brandSection}>
          <Text style={styles.brandTitle}>VARUNA</Text>
          <Text style={styles.brandSubtitle}>Marine Intelligence</Text>
        </View>

        {/* Headline */}
        <View style={styles.headlineSection}>
          <Text style={styles.headline}>Welcome back.</Text>
          <Text style={styles.subheadline}>Sign in to continue to your dashboard.</Text>
        </View>

        {/* Form */}
        <View style={styles.formSection}>
          {/* Email */}
          <View style={styles.fieldWrapper}>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.textInput}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!isLoading}
            />
          </View>

          {/* Password */}
          <View style={styles.fieldWrapper}>
            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              style={styles.textInput}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              editable={!isLoading}
            />
          </View>

          {/* Error message */}
          {errorMessage !== null && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Sign In button */}
          <TouchableOpacity
            style={[styles.primaryButton, isLoading && styles.primaryButtonDisabled]}
            onPress={handleLogin}
            activeOpacity={0.82}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Sign In</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer: navigate to sign-up */}
        <View style={styles.footerSection}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={onNavigateToSignUp} disabled={isLoading}>
            <Text style={styles.footerLink}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#EBF5FE',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },

  /* Brand */
  brandSection: {
    alignItems: 'center',
    marginBottom: 36,
  },
  brandTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    letterSpacing: 4,
    color: '#0E1E38',
  },
  brandSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    letterSpacing: 2,
    color: '#55708E',
    marginTop: 4,
    textTransform: 'uppercase',
  },

  /* Headline */
  headlineSection: {
    marginBottom: 28,
  },
  headline: {
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    color: '#0E1E38',
    letterSpacing: -0.7,
  },
  subheadline: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#55708E',
    marginTop: 6,
    lineHeight: 20,
  },

  /* Form */
  formSection: {
    gap: 14,
    marginBottom: 28,
  },
  fieldWrapper: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
  },
  textInput: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(215, 230, 245, 0.9)',
    paddingHorizontal: 14,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#0E1E38',
  },

  /* Error */
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#EF4444',
    lineHeight: 18,
  },

  /* Primary button */
  primaryButton: {
    height: 52,
    backgroundColor: '#1D4ED8',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryButtonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  /* Footer */
  footerSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#55708E',
  },
  footerLink: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13.5,
    color: '#1D4ED8',
  },
});
