/**
 * VARUNA Sign Up Screen
 *
 * Two-step registration flow:
 *   Step 1: Firebase account creation (email + password)
 *   Step 2: Backend profile onboarding (display_name only — role is server-assigned)
 *
 * Architecture:
 *   authRepository.signUp()    — Firebase account creation + token verify
 *   authRepository.createProfile() — POST /auth/profile (role server-assigned)
 *
 * Role and status are NEVER sent from the client.
 * All errors are mapped to friendly messages by authRepository.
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  authRepository,
  UserSession,
  AuthRepositoryError,
} from '../../data/repositories/authRepository';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface SignUpScreenProps {
  onSignUpSuccess: (session: UserSession) => void;
  onNavigateToLogin: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const SignUpScreen: React.FC<SignUpScreenProps> = React.memo(({
  onSignUpSuccess,
  onNavigateToLogin,
}) => {
  const insets = useSafeAreaInsets();

  // Form fields
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = useCallback(async () => {
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    // Client-side validation
    if (!trimmedName) {
      setErrorMessage('Please enter your display name.');
      return;
    }
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter a password.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      // Step 1: Create Firebase account and verify token
      const session = await authRepository.signUp(trimmedEmail, password);

      // Step 2: Create Firestore profile (role server-assigned as FISHERMAN)
      const profile = await authRepository.createProfile({
        display_name: trimmedName,
      });

      // Return a fully populated session
      const finalSession: UserSession = {
        uid: session.uid,
        email: session.email,
        profile,
        isAuthenticated: true,
        needsProfileCreation: false,
      };

      onSignUpSuccess(finalSession);
    } catch (error: unknown) {
      if (error instanceof AuthRepositoryError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [displayName, email, password, confirmPassword, onSignUpSuccess]);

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
          <Text style={styles.headline}>Create account.</Text>
          <Text style={styles.subheadline}>Join VARUNA and access real-time marine intelligence.</Text>
        </View>

        {/* Form */}
        <View style={styles.formSection}>
          {/* Display Name */}
          <View style={styles.fieldWrapper}>
            <Text style={styles.fieldLabel}>Display Name</Text>
            <TextInput
              style={styles.textInput}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="e.g. Captain Arjun"
              placeholderTextColor="#94A3B8"
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              editable={!isLoading}
            />
          </View>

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
              placeholder="Minimum 6 characters"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              editable={!isLoading}
            />
          </View>

          {/* Confirm Password */}
          <View style={styles.fieldWrapper}>
            <Text style={styles.fieldLabel}>Confirm Password</Text>
            <TextInput
              style={styles.textInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter your password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleSignUp}
              editable={!isLoading}
            />
          </View>

          {/* Error message */}
          {errorMessage !== null && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Sign Up button */}
          <TouchableOpacity
            style={[styles.primaryButton, isLoading && styles.primaryButtonDisabled]}
            onPress={handleSignUp}
            activeOpacity={0.82}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Create Account</Text>
            )}
          </TouchableOpacity>

          {/* Role note */}
          <Text style={styles.roleNote}>
            Your account will be created with the Fisherman role.
          </Text>
        </View>

        {/* Footer: navigate to login */}
        <View style={styles.footerSection}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={onNavigateToLogin} disabled={isLoading}>
            <Text style={styles.footerLink}>Sign In</Text>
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
    marginBottom: 32,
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
    marginBottom: 24,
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
    marginBottom: 24,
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

  /* Role note */
  roleNote: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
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
