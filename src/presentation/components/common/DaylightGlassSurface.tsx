import React from 'react';
import { View, StyleSheet, Platform, StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface DaylightGlassSurfaceProps {
  borderRadius?: number;
  intensity?: number;
  showSpecular?: boolean;
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'card' | 'chip' | 'liquid-glass';
}

/**
 * Premium Liquid Glass Surface for Daylight UI
 * Features:
 * - Native BlurView frosted optical refraction
 * - Specular daylight reflection sheen
 * - Translucent liquid glass volume gradient
 * - Optional diagonal caustic light refraction for liquid glass feel
 */
export const DaylightGlassSurface: React.FC<DaylightGlassSurfaceProps> = ({
  borderRadius = 22,
  intensity = Platform.OS === 'ios' ? 65 : 40,
  showSpecular = true,
  style,
  tone = 'default',
}) => {
  const gradientColors =
    tone === 'liquid-glass'
      ? ['rgba(255, 255, 255, 0.96)', 'rgba(242, 249, 255, 0.78)', 'rgba(222, 240, 255, 0.85)']
      : tone === 'card'
      ? ['rgba(255, 255, 255, 0.94)', 'rgba(244, 250, 255, 0.82)', 'rgba(228, 242, 255, 0.86)']
      : tone === 'chip'
      ? ['rgba(255, 255, 255, 0.86)', 'rgba(240, 248, 255, 0.70)']
      : ['rgba(255, 255, 255, 0.90)', 'rgba(242, 248, 255, 0.78)', 'rgba(224, 240, 254, 0.82)'];

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { borderRadius, overflow: 'hidden' },
        style,
      ]}
      pointerEvents="none"
    >
      {/* 1. Native Frosted Glass Refraction Base */}
      <BlurView
        intensity={intensity}
        tint="light"
        style={StyleSheet.absoluteFill}
      />

      {/* 2. Liquid Glass Volume Gradient */}
      <LinearGradient
        colors={gradientColors as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.15, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* 3. Diagonal Caustic Light Gleam for Liquid Glass Texture */}
      {tone === 'liquid-glass' && (
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.72)',
            'rgba(255, 255, 255, 0.18)',
            'rgba(225, 242, 255, 0.35)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.95 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* 4. Top Specular Glass Reflection Sheen */}
      {showSpecular && (
        <LinearGradient
          colors={
            tone === 'liquid-glass'
              ? ['rgba(255, 255, 255, 0.98)', 'rgba(255, 255, 255, 0.42)', 'transparent']
              : ['rgba(255, 255, 255, 0.96)', 'rgba(255, 255, 255, 0.35)', 'transparent']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.52 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* 5. Delicate Beveled Rim for Liquid Glass Effect */}
      {tone === 'liquid-glass' && (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius,
              borderWidth: 1.2,
              borderColor: 'rgba(255, 255, 255, 0.95)',
              borderTopColor: '#ffffff',
              borderBottomColor: 'rgba(255, 255, 255, 0.85)',
            },
          ]}
        />
      )}
    </View>
  );
};
