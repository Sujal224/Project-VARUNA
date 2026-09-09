import React from 'react';
import { View, StyleSheet, Platform, StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Path,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop as SvgStop,
} from 'react-native-svg';

export type GlassTone =
  | 'default'
  | 'card'
  | 'chip'
  | 'liquid-glass'
  | 'textured-liquid-glass'
  | 'translucent-glass'
  | 'frosted-marine';

interface DaylightGlassSurfaceProps {
  borderRadius?: number;
  intensity?: number;
  showSpecular?: boolean;
  showCaustics?: boolean;
  style?: StyleProp<ViewStyle>;
  tone?: GlassTone;
  backgroundOpacity?: number;
}

/**
 * Ultra-Premium Apple iOS Textured Liquid Glass Surface for Daylight UI
 * Features:
 * - High-opacity or translucent frosted volume body ensuring cards refract light naturally
 * - Native BlurView frosted optical refraction + Web backdrop-filter
 * - Apple iOS specular edge bevel with razor-sharp top highlight
 * - Diagonal caustic light refraction capturing optical glass thickness
 * - Delicate beveled perimeter rim and inner specular refraction line
 */
export const DaylightGlassSurface: React.FC<DaylightGlassSurfaceProps> = ({
  borderRadius = 22,
  intensity = Platform.OS === 'ios' ? 75 : 50,
  showSpecular = true,
  showCaustics = true,
  style,
  tone = 'textured-liquid-glass',
  backgroundOpacity,
}) => {
  const isTranslucent = tone === 'translucent-glass' || tone === 'frosted-marine';
  const isTextured =
    tone === 'textured-liquid-glass' ||
    tone === 'liquid-glass' ||
    isTranslucent;

  // Luminous, frosted glass volume colors
  const gradientColors =
    isTranslucent
      ? [
          'rgba(255, 255, 255, 0.62)',
          'rgba(238, 248, 255, 0.42)',
          'rgba(215, 238, 255, 0.28)',
        ]
      : tone === 'textured-liquid-glass'
      ? [
          'rgba(255, 255, 255, 0.94)',
          'rgba(244, 250, 255, 0.88)',
          'rgba(230, 244, 255, 0.92)',
        ]
      : tone === 'liquid-glass'
      ? [
          'rgba(255, 255, 255, 0.96)',
          'rgba(242, 249, 255, 0.88)',
          'rgba(226, 242, 255, 0.92)',
        ]
      : tone === 'card'
      ? [
          'rgba(255, 255, 255, 0.94)',
          'rgba(246, 251, 255, 0.88)',
          'rgba(232, 245, 255, 0.90)',
        ]
      : tone === 'chip'
      ? [
          'rgba(255, 255, 255, 0.92)',
          'rgba(242, 248, 255, 0.84)',
        ]
      : [
          'rgba(255, 255, 255, 0.94)',
          'rgba(244, 250, 255, 0.88)',
          'rgba(228, 244, 255, 0.90)',
        ];

  const defaultBg = isTranslucent
    ? 'rgba(255, 255, 255, 0.45)'
    : 'rgba(255, 255, 255, 0.90)';

  const surfaceBgColor =
    backgroundOpacity !== undefined
      ? `rgba(255, 255, 255, ${backgroundOpacity})`
      : defaultBg;

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius,
          overflow: 'hidden',
          backgroundColor: surfaceBgColor,
          ...(Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(28px) saturate(190%) contrast(102%)',
                WebkitBackdropFilter: 'blur(28px) saturate(190%) contrast(102%)',
              } as any)
            : {}),
        },
        style,
      ]}
      pointerEvents="none"
    >
      {/* 1. Native Frosted Glass Optical Refraction Base */}
      <BlurView
        intensity={intensity}
        tint="light"
        style={StyleSheet.absoluteFill}
      />

      {/* 2. Liquid Glass Volume Gradient with Translucent Optical Body */}
      <LinearGradient
        colors={gradientColors as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.2, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* 3. Diagonal Caustic Light Gleam for Liquid Glass Thickness */}
      {isTextured && (
        <LinearGradient
          colors={
            isTranslucent
              ? [
                  'rgba(255, 255, 255, 0.45)',
                  'rgba(255, 255, 255, 0.12)',
                  'rgba(186, 230, 253, 0.16)',
                  'transparent',
                ]
              : [
                  'rgba(255, 255, 255, 0.70)',
                  'rgba(255, 255, 255, 0.18)',
                  'rgba(186, 230, 253, 0.24)',
                  'transparent',
                ]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0.9, y: 0.95 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* 4. Apple iOS Top Specular Glass Reflection Sheen */}
      {showSpecular && (
        <LinearGradient
          colors={
            isTranslucent
              ? [
                  'rgba(255, 255, 255, 0.85)',
                  'rgba(255, 255, 255, 0.28)',
                  'rgba(255, 255, 255, 0.04)',
                  'transparent',
                ]
              : [
                  'rgba(255, 255, 255, 0.98)',
                  'rgba(255, 255, 255, 0.40)',
                  'rgba(255, 255, 255, 0.05)',
                  'transparent',
                ]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.55 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* 5. Apple iOS Signature Beveled Rim with Razor Specular Top Grazing */}
      {isTextured && (
        <>
          {/* Perimeter Beveled Border */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius,
                borderWidth: 1.2,
                borderColor: isTranslucent ? 'rgba(255, 255, 255, 0.82)' : 'rgba(255, 255, 255, 0.95)',
                borderTopColor: '#FFFFFF',
                borderLeftColor: isTranslucent ? 'rgba(255, 255, 255, 0.90)' : 'rgba(255, 255, 255, 0.96)',
                borderRightColor: isTranslucent ? 'rgba(255, 255, 255, 0.65)' : 'rgba(255, 255, 255, 0.80)',
                borderBottomColor: isTranslucent ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.65)',
              },
            ]}
          />

          {/* Top Edge Razor Specular Light Grazing Bar */}
          <LinearGradient
            colors={[
              'rgba(255, 255, 255, 0)',
              'rgba(255, 255, 255, 0.98)',
              'rgba(255, 255, 255, 0.98)',
              'rgba(255, 255, 255, 0)',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              position: 'absolute',
              top: 0,
              left: Math.max(borderRadius * 0.4, 12),
              right: Math.max(borderRadius * 0.4, 12),
              height: 1.2,
            }}
          />

          {/* Subtle Inner Glass Refraction Inset Rim */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: Math.max(borderRadius - 1, 0),
                margin: 1,
                borderTopWidth: 1,
                borderTopColor: 'rgba(255, 255, 255, 0.70)',
                borderLeftWidth: 0.8,
                borderLeftColor: 'rgba(255, 255, 255, 0.40)',
                borderRightWidth: 0,
                borderBottomWidth: 0,
              },
            ]}
          />
        </>
      )}
    </View>
  );
};


