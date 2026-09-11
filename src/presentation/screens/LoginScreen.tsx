import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Check, ChevronLeft, AlertCircle } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Stop,
  G,
  Rect,
} from 'react-native-svg';
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { DaylightGlassSurface } from '../components/common/DaylightGlassSurface';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── SVG ICONS & GRAPHICAL ASSETS ────────────────────────────────────────────

/**
 * VARUNA Signature Dual Wave Logomark
 */
const VarunaWaveLogo: React.FC<{ width?: number; height?: number }> = ({ width = 42, height = 22 }) => (
  <Svg width={width} height={height} viewBox="0 0 42 22" fill="none">
    {/* Upper Wave - Light Marine Cyan */}
    <Path
      d="M 2 7 C 8 2, 14 12, 21 7 C 28 2, 34 12, 40 7"
      stroke="#38BDF8"
      strokeWidth={3}
      strokeLinecap="round"
    />
    {/* Lower Wave - Ocean Royal Blue */}
    <Path
      d="M 2 15 C 8 10, 14 20, 21 15 C 28 10, 34 20, 40 15"
      stroke="#0284C7"
      strokeWidth={3}
      strokeLinecap="round"
    />
  </Svg>
);

/**
 * Top-Right Atmospheric Sun Beacon & Downward Radiant Flare
 */
const SunBeaconAura: React.FC<{ width?: number; height?: number }> = ({ width = 240, height = 280 }) => (
  <Svg width={width} height={height} viewBox="0 0 240 280" fill="none" style={styles.sunBeaconSvg}>
    <Defs>
      {/* Radiant Cone Gradient */}
      <SvgLinearGradient id="beamConeGrad" x1="50%" y1="0%" x2="50%" y2="100%">
        <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.65} />
        <Stop offset="30%" stopColor="#E0F2FE" stopOpacity={0.4} />
        <Stop offset="70%" stopColor="#BAE6FD" stopOpacity={0.15} />
        <Stop offset="100%" stopColor="#7DD3FC" stopOpacity={0} />
      </SvgLinearGradient>

      {/* Sun Core Radial Halo */}
      <SvgRadialGradient id="sunDiscGrad" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
        <Stop offset="55%" stopColor="#FFFFFF" stopOpacity={0.92} />
        <Stop offset="80%" stopColor="#F0F9FF" stopOpacity={0.5} />
        <Stop offset="100%" stopColor="#E0F2FE" stopOpacity={0} />
      </SvgRadialGradient>
    </Defs>

    {/* Downward Spreading Light Flare Cone */}
    <Path
      d="M 120 40 L 40 280 L 200 280 Z"
      fill="url(#beamConeGrad)"
    />

    {/* Concentric Halo Orbital Rings */}
    <Circle cx="120" cy="55" r="70" stroke="rgba(255, 255, 255, 0.35)" strokeWidth={1} />
    <Circle cx="120" cy="55" r="95" stroke="rgba(255, 255, 255, 0.2)" strokeWidth={0.8} />

    {/* Luminous Sun Orb */}
    <Circle cx="120" cy="55" r="38" fill="url(#sunDiscGrad)" />
    <Circle cx="120" cy="55" r="28" fill="#FFFFFF" />
  </Svg>
);

/**
 * Gliding Seagulls Vector Art
 */
const SoaringSeagulls: React.FC<{ width?: number; height?: number }> = ({ width = 70, height = 50 }) => (
  <Svg width={width} height={height} viewBox="0 0 70 50" fill="none">
    {/* Upper Gull */}
    <Path
      d="M 38 12 Q 46 2 54 8 Q 62 2 68 12 Q 60 7 54 11 Q 48 7 38 12 Z"
      fill="#8CB1D4"
    />
    {/* Lower Closer Gull */}
    <Path
      d="M 10 28 Q 19 16 28 23 Q 37 16 45 28 Q 36 22 28 26 Q 20 22 10 28 Z"
      fill="#7E9EC1"
    />
  </Svg>
);


/**
 * Official Google 4-Color Icon
 */
const GoogleIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <Path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <Path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <Path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </Svg>
);

/**
 * Crisp Apple Vector Icon
 */
const AppleIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="#000000">
    <Path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.85c.66-.82 1.11-1.96.99-3.1-.95.04-2.1.64-2.78 1.44-.61.71-1.14 1.87-1 2.98 1.06.08 2.14-.52 2.79-1.32" />
  </Svg>
);

/**
 * Crisp Microsoft 4-Tile Vector Icon
 */
const MicrosoftIcon: React.FC<{ size?: number }> = ({ size = 19 }) => (
  <Svg width={size} height={size} viewBox="0 0 21 21">
    <Rect x="1" y="1" width="9" height="9" fill="#F25022" />
    <Rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
    <Rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
    <Rect x="11" y="11" width="9" height="9" fill="#FFB900" />
  </Svg>
);

// ─── COMPONENT PROPS ─────────────────────────────────────────────────────────

interface LoginScreenProps {
  onLoginSuccess?: () => void;
  onNavigateSignUp?: () => void;
  onForgotPassword?: () => void;
  onGoBack?: () => void;
  goBackLabel?: string;
}

// ─── LOGIN SCREEN COMPONENT ──────────────────────────────────────────────────

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onNavigateSignUp,
  onForgotPassword,
  onGoBack,
  goBackLabel = 'Back',
}) => {
  const insets = useSafeAreaInsets();
  const { login, loginWithSocial, isLoading, authError, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);
  const [focusedInput, setFocusedInput] = useState<'email' | 'password' | null>(null);

  const activeErrorMessage = localError || authError;

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setLocalError('Please enter both your email address and password.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setLocalError(null);
    clearError();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await login({ email: email.trim(), password });
      if (onLoginSuccess) {
        onLoginSuccess();
      }
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'apple' | 'microsoft') => {
    setLocalError(null);
    clearError();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await loginWithSocial(provider);
      if (onLoginSuccess) {
        onLoginSuccess();
      }
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setLocalError(err?.message || `Social sign-in with ${provider} failed.`);
    }
  };

  const handleToggleRememberMe = () => {
    Haptics.selectionAsync();
    setRememberMe((prev) => !prev);
  };

  return (
    <View style={styles.root}>
      {/* Scrollable Screen Content with Safe Area Padding */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: Math.max(insets.top, 20) + 12, paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Brand Header Bar matching other VARUNA pages */}
          <View style={styles.headerBar}>
            {/* Left: Standard VARUNA Wordmark with Wave Glyph */}
            <View style={styles.brandLockup}>
              <VarunaWordmark
                variant="typography"
                scale={0.72}
                color="#0E1E38"
                subtextColor="#55708E"
                glow={false}
                showWaveGlyph={true}
              />
            </View>

            {/* Right: Return to App button (when previewed from top nav) or Tagline Badge */}
            {onGoBack ? (
              <TouchableOpacity
                style={styles.returnButtonPill}
                activeOpacity={0.75}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onGoBack();
                }}
              >
                <DaylightGlassSurface
                  borderRadius={16}
                  intensity={Platform.OS === 'ios' ? 70 : 45}
                  tone="chip"
                  showSpecular={true}
                  showCaustics={false}
                />
                <ChevronLeft size={15} color="#1D64F2" strokeWidth={2.4} style={styles.returnButtonIcon} />
                <Text style={styles.returnButtonText}>{goBackLabel}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Hero Welcome Typography (Matching "Good Morning, Captain." style) */}
          <View style={styles.heroSection}>
            <Text style={styles.heroTitle}>
              Ready to Explore,{'\n'}
              <Text style={styles.heroTitleAccent}>Captain.</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
              Sign in to navigate smarter{'\n'}with real-time marine intelligence.
            </Text>
          </View>

          {/* Floating Frosted Glass Sign-In Card */}
          <View style={styles.cardContainer}>
            <DaylightGlassSurface
              borderRadius={32}
              intensity={Platform.OS === 'ios' ? 75 : 50}
              tone="translucent-glass"
              showCaustics={true}
              showSpecular={true}
            />

            {/* Specular Inner Highlight Effect */}
            <View style={styles.glassCardInner}>
              {/* Card Title & Subtitle */}
              <Text style={styles.cardTitle}>Sign In</Text>
              <Text style={styles.cardSubtitle}>Continue to VARUNA</Text>

              {/* Dynamic Error Notification Banner */}
              {activeErrorMessage && (
                <View style={styles.errorBannerContainer}>
                  <AlertCircle size={17} color="#DC2626" strokeWidth={2.2} />
                  <Text style={styles.errorBannerText}>{activeErrorMessage}</Text>
                </View>
              )}


              {/* Input Field: Email */}
              <View
                style={[
                  styles.inputBox,
                  focusedInput === 'email' && styles.inputBoxFocused,
                ]}
              >
                <Mail size={18} color="#45688B" strokeWidth={1.8} style={styles.inputLeftIcon} />
                <TextInput
                  style={styles.textInputField}
                  placeholder="Email address"
                  placeholderTextColor="#8CA8C4"
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (activeErrorMessage) {
                      setLocalError(null);
                      clearError();
                    }
                  }}
                  onFocus={() => setFocusedInput('email')}
                  onBlur={() => setFocusedInput(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  autoComplete="email"
                  editable={!isLoading}
                />
              </View>

              {/* Input Field: Password */}
              <View
                style={[
                  styles.inputBox,
                  styles.inputBoxPassword,
                  focusedInput === 'password' && styles.inputBoxFocused,
                ]}
              >
                <Lock size={18} color="#45688B" strokeWidth={1.8} style={styles.inputLeftIcon} />
                <TextInput
                  style={styles.textInputField}
                  placeholder="Password"
                  placeholderTextColor="#8CA8C4"
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (activeErrorMessage) {
                      setLocalError(null);
                      clearError();
                    }
                  }}
                  onFocus={() => setFocusedInput('password')}
                  onBlur={() => setFocusedInput(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="password"
                  autoComplete="password"
                  editable={!isLoading}
                />
                <TouchableOpacity
                  style={styles.eyeIconButton}
                  activeOpacity={0.7}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setShowPassword((prev) => !prev);
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {showPassword ? (
                    <EyeOff size={18} color="#45688B" strokeWidth={1.8} />
                  ) : (
                    <Eye size={18} color="#45688B" strokeWidth={1.8} />
                  )}
                </TouchableOpacity>
              </View>

              {/* Row: Remember Me & Forgot Password */}
              <View style={styles.optionsRow}>
                <TouchableOpacity
                  style={styles.rememberMeTouchable}
                  activeOpacity={0.8}
                  onPress={handleToggleRememberMe}
                >
                  <View style={[styles.customCheckbox, rememberMe && styles.customCheckboxActive]}>
                    {rememberMe && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                  <Text style={styles.rememberMeText}>Remember me</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    if (onForgotPassword) onForgotPassword();
                  }}
                >
                  <Text style={styles.forgotPasswordText}>Forgot password?</Text>
                </TouchableOpacity>
              </View>

              {/* Primary "Sign In" Button with Embedded Arrow Disc */}
              <TouchableOpacity
                style={[styles.signInButtonTouchable, isLoading && { opacity: 0.75 }]}
                activeOpacity={0.86}
                onPress={handleSignIn}
                disabled={isLoading}
              >
                <LinearGradient
                  colors={['#3B82F6', '#1D64F2']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.signInGradient}
                >
                  <Text style={styles.signInButtonLabel}>
                    {isLoading ? 'Authenticating...' : 'Sign In'}
                  </Text>

                  {/* Circular Translucent Forward Arrow Icon Badge or Spinner */}
                  <View style={styles.arrowIconDisc}>
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.4} />
                    )}
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Divider: "or continue with" */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>or continue with</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* 3-Card Social Login Row */}
              <View style={styles.socialRow}>
                {/* Google Card */}
                <TouchableOpacity
                  style={styles.socialCard}
                  activeOpacity={0.78}
                  onPress={() => handleSocialLogin('google')}
                  disabled={isLoading}
                >
                  <GoogleIcon size={21} />
                  <Text style={styles.socialCardLabel}>Google</Text>
                </TouchableOpacity>

                {/* Apple Card */}
                <TouchableOpacity
                  style={styles.socialCard}
                  activeOpacity={0.78}
                  onPress={() => handleSocialLogin('apple')}
                  disabled={isLoading}
                >
                  <AppleIcon size={21} />
                  <Text style={styles.socialCardLabel}>Apple</Text>
                </TouchableOpacity>

                {/* Microsoft Card */}
                <TouchableOpacity
                  style={styles.socialCard}
                  activeOpacity={0.78}
                  onPress={() => handleSocialLogin('microsoft')}
                  disabled={isLoading}
                >
                  <MicrosoftIcon size={19} />
                  <Text style={styles.socialCardLabel}>Microsoft</Text>
                </TouchableOpacity>
              </View>

              {/* Card Footer: Don't have an account? Sign Up */}
              <View style={styles.cardFooterRow}>
                <Text style={styles.noAccountText}>Don’t have an account? </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    if (onNavigateSignUp) onNavigateSignUp();
                  }}
                >
                  <Text style={styles.signUpLinkText}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

// ─── STYLES ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ minHeight: '100vh', overflow: 'hidden' } as any) : {}),
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: 'flex-start',
  },

  /* Background Sun Beacon Flare */
  beaconContainer: {
    position: 'absolute',
    right: -25,
    zIndex: 0,
    pointerEvents: 'none',
  },
  sunBeaconSvg: {
    overflow: 'visible',
  },
  seagullsContainer: {
    position: 'absolute',
    right: 48,
    zIndex: 1,
    pointerEvents: 'none',
  },
  bottomWavesWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    pointerEvents: 'none',
  },
  bottomWaveSvg: {
    overflow: 'visible',
  },

  /* Top Header Bar */
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
    zIndex: 2,
  },
  brandLockup: {
    justifyContent: 'center',
  },

  /* Header Tagline Right */
  taglineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taglineTextCol: {
    alignItems: 'flex-end',
  },
  taglineWord: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 7.5,
    letterSpacing: 1.6,
    color: '#65829F',
    lineHeight: 10.5,
  },
  taglineTrailLine: {
    width: 22,
    height: 1.2,
    backgroundColor: '#95B8D8',
    borderRadius: 1,
  },
  returnButtonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 8px rgba(26, 64, 112, 0.06)',
        } as any)
      : {}),
  },
  returnButtonIcon: {
    zIndex: 2,
  },
  returnButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#1D64F2',
    zIndex: 2,
  },

  /* Hero Section */
  heroSection: {
    marginBottom: 24,
    zIndex: 2,
  },
  heroTitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 39,
    letterSpacing: -0.7,
    color: '#0E1E38',
    marginBottom: 6,
  },
  heroTitleAccent: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
  },
  heroSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: '#537190',
  },

  /* Floating Frosted Glass Card */
  cardContainer: {
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    shadowColor: '#104075',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 6,
    zIndex: 3,
    marginBottom: 26,
    overflow: 'hidden',
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 16px 36px rgba(16, 64, 117, 0.12), inset 0 1px 2px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },
  glassCardInner: {
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 24,
    zIndex: 2,
  },
  cardTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: '#0A1E3B',
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#5D7C9D',
    marginTop: 3,
    marginBottom: 20,
  },

  /* Input Fields */
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.70)',
    paddingHorizontal: 15,
  },
  inputBoxPassword: {
    marginTop: 12,
  },
  inputBoxFocused: {
    borderColor: '#2563EB',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 0 0 3px rgba(37, 99, 235, 0.14)',
        } as any)
      : {}),
  },
  inputLeftIcon: {
    marginRight: 10,
  },
  textInputField: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14.5,
    color: '#0A1E3B',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  eyeIconButton: {
    padding: 6,
  },

  /* Options Row (Remember Me & Forgot Password) */
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 20,
  },
  rememberMeTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customCheckbox: {
    width: 19,
    height: 19,
    borderRadius: 5.5,
    borderWidth: 1.5,
    borderColor: 'rgba(140, 168, 196, 0.85)',
    backgroundColor: 'rgba(255, 255, 255, 0.70)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customCheckboxActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  rememberMeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#344E68',
  },
  forgotPasswordText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#2563EB',
  },

  /* Primary Action Button */
  signInButtonTouchable: {
    borderRadius: 27,
    overflow: 'hidden',
    shadowColor: '#1D64F2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 5,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 8px 18px rgba(29, 100, 242, 0.32)',
        } as any)
      : {}),
  },
  signInGradient: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 20,
  },
  signInButtonLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  arrowIconDisc: {
    position: 'absolute',
    right: 8,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Divider */
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  dividerLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#6584A2',
  },

  /* Social Auth 3-Card Row */
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  socialCard: {
    flex: 1,
    height: 68,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.46)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    borderTopColor: '#FFFFFF',
    borderLeftColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 3px 8px rgba(26, 64, 112, 0.05), inset 0 1px 1px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },
  socialCardLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#1A3350',
  },

  /* Card Footer (Sign Up Link) */
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  noAccountText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#557392',
  },
  signUpLinkText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#1D64F2',
  },

  /* Error & Dev Notification Banners */
  errorBannerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(254, 242, 242, 0.95)',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    color: '#B91C1C',
    lineHeight: 17,
  },
});

