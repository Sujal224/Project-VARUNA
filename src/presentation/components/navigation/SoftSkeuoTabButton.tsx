import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableWithoutFeedback,
  Animated,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../../utils/haptics';

export interface SoftSkeuoTabButtonProps {
  id: string;
  label: string;
  isActive: boolean;
  onPress: () => void;
  renderIcon: (color: string, strokeWidth: number) => React.ReactNode;
  showBadge?: boolean;
}

const PAD_HEIGHT = 52;
const PAD_RADIUS = 18;

/**
 * Ultra-Premium Apple-Grade Soft Skeuomorphic Navigation Tab Button
 * 
 * Harmonizes 100% with Varuna's daylight design language:
 * - Symmetrical Squircle Pad (borderRadius: 18) matching feature cards
 * - Luminous frosted liquid glass gradient body with specular rim highlights
 * - Perfect vertical & horizontal optical centering (Icon + Label housed inside pad)
 * - Zero clipping, zero crammed elements, generous breathing room
 * - Tactile spring physics compression on touch with haptic tick
 */
export const SoftSkeuoTabButton: React.FC<SoftSkeuoTabButtonProps> = ({
  id,
  label,
  isActive,
  onPress,
  renderIcon,
  showBadge,
}) => {
  // Tactile touch compression controller (0.92 on press, 1.0 on release)
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Active morph controller (0 = inactive, 1 = active illuminated pad)
  const activeAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(activeAnim, {
      toValue: isActive ? 1 : 0,
      damping: 18,
      stiffness: 260,
      useNativeDriver: true,
    }).start();
  }, [isActive]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.92,
      damping: 12,
      stiffness: 360,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1.0,
      damping: 9,
      stiffness: 240,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const iconColor = isActive ? '#1D4ED8' : '#55708E';
  const iconStrokeWidth = isActive ? 2.2 : 1.85;

  return (
    <TouchableWithoutFeedback
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
    >
      <Animated.View
        style={[
          styles.tabColumn,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Soft Skeuomorphic Illuminated Squircle Pad (Active Hero State) */}
        <Animated.View
          style={[
            styles.activePadWrapper,
            {
              opacity: activeAnim,
              transform: [
                {
                  scale: activeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.94, 1.0],
                  }),
                },
              ],
            },
          ]}
          pointerEvents="none"
        >
          {/* Luminous Frosted Liquid Glass Body Gradient */}
          <LinearGradient
            colors={['#FFFFFF', '#F5F9FE', '#DFEDF8']}
            start={{ x: 0.1, y: 0.0 }}
            end={{ x: 0.9, y: 1.0 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Top Specular Edge Sheen (Apple Glass Grazing Light) */}
          <View style={styles.topSheenHairline} />
        </Animated.View>

        {/* Content Container: Centered Icon + Label on unified baseline */}
        <View style={styles.contentContainer} pointerEvents="none">
          <View style={styles.iconWrapper}>
            {renderIcon(iconColor, iconStrokeWidth)}
            {showBadge && <View style={styles.badgeDot} />}
          </View>
          <Text
            style={[
              styles.label,
              isActive ? styles.labelActive : styles.labelInactive,
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  tabColumn: {
    flex: 1,
    height: PAD_HEIGHT,
    marginHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activePadWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: PAD_RADIUS,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1.2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: 'rgba(180, 208, 235, 0.45)',
    borderBottomColor: 'rgba(160, 195, 228, 0.60)',
    shadowColor: '#1A4876',
    shadowOffset: { width: 0, height: 3.5 },
    shadowOpacity: 0.22,
    shadowRadius: 7,
    elevation: 4,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow:
            '0 4px 14px rgba(28, 70, 120, 0.18), 0 1px 2px rgba(255, 255, 255, 0.95), inset 0 1px 1.5px #FFFFFF',
        } as any)
      : {}),
  },
  topSheenHairline: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 1.2,
    backgroundColor: '#FFFFFF',
    opacity: 0.95,
    borderRadius: 1,
  },
  contentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconWrapper: {
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: -1,
    right: -3,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00D4FF',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  labelInactive: {
    fontFamily: 'Inter_500Medium',
    color: '#55708E',
  },
  labelActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0E2442',
  },
});
