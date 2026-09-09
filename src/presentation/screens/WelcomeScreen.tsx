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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Check,
  Fish,
  Microscope,
  Sailboat,
  Sparkles,
  LucideIcon,
} from 'lucide-react-native';
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { DaylightGlassSurface } from '../components/common/DaylightGlassSurface';

export type TaskOption = 'Fishing' | 'Research' | 'Sailing' | 'other';

interface TaskOptionItem {
  id: TaskOption;
  number: string;
  title: string;
  desc: string;
  icon: LucideIcon;
}

const TASK_OPTIONS: TaskOptionItem[] = [
  {
    id: 'Fishing',
    number: '1',
    title: 'Fishing',
    desc: 'Catch zones, thermoclines & PFZ fronts',
    icon: Fish,
  },
  {
    id: 'Research',
    number: '2',
    title: 'Research',
    desc: 'Oceanography, chlorophyll & survey data',
    icon: Microscope,
  },
  {
    id: 'Sailing',
    number: '3',
    title: 'Sailing',
    desc: 'Wind velocity, swell fronts & passage routes',
    icon: Sailboat,
  },
  {
    id: 'other',
    number: '4',
    title: 'other',
    desc: 'Patrol, cargo, or custom maritime mission',
    icon: Sparkles,
  },
];

export interface WelcomeScreenProps {
  onNext: (selectedTask: string) => void;
  onSkip?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onNext,
  onSkip,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedTask, setSelectedTask] = useState<TaskOption>('Fishing');
  const [customTask, setCustomTask] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const resolvedTask =
      selectedTask === 'other'
        ? customTask.trim() || 'other'
        : selectedTask;
    onNext(resolvedTask);
  };

  const handleSelectOption = (id: TaskOption) => {
    Haptics.selectionAsync();
    setSelectedTask(id);
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, 20) + 12,
              paddingBottom: Math.max(insets.bottom, 20) + 20,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Brand Header Bar */}
          <View style={styles.headerBar}>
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
          </View>

          {/* Hero Welcome Typography */}
          <View style={styles.heroSection}>
            <Text style={styles.heroTitle}>
              Welcome to{'\n'}
              <Text style={styles.heroTitleAccent}>VARUNA.</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
              Real-time marine intelligence tailored to your operational mission.
            </Text>
          </View>

          {/* Frosted Glass Welcome Card */}
          <View style={styles.cardContainer}>
            <DaylightGlassSurface
              borderRadius={32}
              intensity={Platform.OS === 'ios' ? 75 : 50}
              tone="translucent-glass"
              showCaustics={true}
              showSpecular={true}
            />

            <View style={styles.glassCardInner}>
              <Text style={styles.cardTitle}>Select your task</Text>
              <Text style={styles.cardSubtitle}>
                Choose your primary operation to calibrate telemetry and maritime alerts.
              </Text>

              {/* 4 Task Option Cards */}
              <View style={styles.optionsList}>
                {TASK_OPTIONS.map((item) => {
                  const isSelected = selectedTask === item.id;
                  const IconComponent = item.icon;

                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.taskCard,
                        isSelected && styles.taskCardActive,
                      ]}
                      activeOpacity={0.76}
                      onPress={() => handleSelectOption(item.id)}
                    >
                      <View style={styles.taskCardContentRow}>
                        {/* Number Badge */}
                        <View
                          style={[
                            styles.taskNumberBadge,
                            isSelected && styles.taskNumberBadgeActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.taskNumberText,
                              isSelected && styles.taskNumberTextActive,
                            ]}
                          >
                            {item.number}
                          </Text>
                        </View>

                        {/* Icon + Titles */}
                        <View style={styles.taskTextCol}>
                          <View style={styles.taskTitleRow}>
                            <IconComponent
                              size={17}
                              color={isSelected ? '#1D64F2' : '#5D7C9D'}
                              strokeWidth={isSelected ? 2.2 : 1.8}
                              style={styles.taskIcon}
                            />
                            <Text
                              style={[
                                styles.taskTitle,
                                isSelected && styles.taskTitleActive,
                              ]}
                            >
                              {item.title}
                            </Text>
                          </View>
                          <Text style={styles.taskDesc} numberOfLines={1}>
                            {item.desc}
                          </Text>
                        </View>

                        {/* Selection Check Indicator */}
                        <View
                          style={[
                            styles.radioCircle,
                            isSelected && styles.radioCircleActive,
                          ]}
                        >
                          {isSelected && (
                            <Check size={11} color="#FFFFFF" strokeWidth={3} />
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Expandable Custom Input for "other" */}
              {selectedTask === 'other' && (
                <View
                  style={[
                    styles.customInputBox,
                    isInputFocused && styles.customInputBoxFocused,
                  ]}
                >
                  <Sparkles
                    size={16}
                    color="#1D64F2"
                    strokeWidth={1.8}
                    style={styles.customInputIcon}
                  />
                  <TextInput
                    style={styles.customTextInput}
                    placeholder="Specify your task (e.g. Patrol, Cargo...)"
                    placeholderTextColor="#8CA8C4"
                    value={customTask}
                    onChangeText={setCustomTask}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    autoCapitalize="sentences"
                    autoCorrect={false}
                  />
                </View>
              )}

              {/* Primary Next Action Button */}
              <TouchableOpacity
                style={styles.nextButtonTouchable}
                activeOpacity={0.86}
                onPress={handleNext}
              >
                <LinearGradient
                  colors={['#3B82F6', '#1D64F2']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.nextGradient}
                >
                  <Text style={styles.nextButtonLabel}>Next</Text>

                  <View style={styles.arrowIconDisc}>
                    <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.4} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Card Footer: Direct Sign In link */}
              {onSkip && (
                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>Already have an account? </Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onSkip();
                    }}
                  >
                    <Text style={styles.signInLinkText}>Sign In</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({ minHeight: '100vh', overflow: 'hidden' } as any)
      : {}),
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: 'flex-start',
  },

  /* Header Bar */
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    zIndex: 2,
  },
  brandLockup: {
    justifyContent: 'center',
  },

  /* Tagline Badge */
  /* Hero Section */
  heroSection: {
    marginBottom: 20,
    zIndex: 2,
  },
  heroTitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 32,
    lineHeight: 38,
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
    fontSize: 14.5,
    lineHeight: 21,
    color: '#537190',
  },

  /* Frosted Glass Card */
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
          boxShadow:
            '0 16px 36px rgba(16, 64, 117, 0.12), inset 0 1px 2px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },
  glassCardInner: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 22,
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
    fontSize: 13,
    lineHeight: 18,
    color: '#5D7C9D',
    marginTop: 3,
    marginBottom: 16,
  },

  /* Task Options List */
  optionsList: {
    gap: 10,
    marginBottom: 16,
  },
  taskCard: {
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.48)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.80)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...(Platform.OS === 'web'
      ? ({
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          boxShadow: '0 2px 6px rgba(16, 64, 117, 0.04)',
        } as any)
      : {}),
  },
  taskCardActive: {
    backgroundColor: 'rgba(235, 243, 255, 0.90)',
    borderColor: '#1D64F2',
    borderWidth: 1.5,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow:
            '0 4px 14px rgba(29, 100, 242, 0.16), inset 0 1px 1px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },
  taskCardContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  taskNumberBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(93, 124, 157, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskNumberBadgeActive: {
    backgroundColor: '#1D64F2',
  },
  taskNumberText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#45688B',
  },
  taskNumberTextActive: {
    color: '#FFFFFF',
  },
  taskTextCol: {
    flex: 1,
  },
  taskTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taskIcon: {
    marginRight: 2,
  },
  taskTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    color: '#1A3350',
    letterSpacing: -0.1,
  },
  taskTitleActive: {
    color: '#0A2540',
  },
  taskDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#65829F',
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(140, 168, 196, 0.85)',
    backgroundColor: 'rgba(255, 255, 255, 0.70)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    backgroundColor: '#1D64F2',
    borderColor: '#1D64F2',
  },

  /* Custom "Other" Task Input */
  customInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  customInputBoxFocused: {
    borderColor: '#2563EB',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 0 0 3px rgba(37, 99, 235, 0.14)',
        } as any)
      : {}),
  },
  customInputIcon: {
    marginRight: 8,
  },
  customTextInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#0A1E3B',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },

  /* Primary Next Button */
  nextButtonTouchable: {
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
  nextGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 20,
  },
  nextButtonLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  arrowIconDisc: {
    position: 'absolute',
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Footer */
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  footerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#557392',
  },
  signInLinkText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#1D64F2',
  },
});
