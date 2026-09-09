import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Defs,
  RadialGradient,
  Stop,
  Circle,
} from 'react-native-svg';

interface NavContourBackdropProps {
  width: number;
  height: number;
  mode?: 'daylight' | 'dark';
}

/**
 * Premium Opaque Floating Capsule Navigation Backdrop
 * 
 * Features:
 * - 100% Opaque porcelain white foundation: zero transparency or see-through bleed
 * - Apple-grade floating capsule elevation with soft ambient depth shadow
 * - Specular top rim light & luminous under-orb socket recess
 * - Lightweight: zero blur overhead, pure GPU gradient & vector rendering
 */
export const NavContourBackdrop: React.FC<NavContourBackdropProps> = React.memo(({
  width,
  height,
  mode = 'daylight',
}) => {
  const borderRadius = height / 2; // 34
  const cx = width / 2;
  const cy = height / 2; // 34

  const isDaylight = mode === 'daylight';

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDaylight ? '#FFFFFF' : '#081426',
          borderColor: isDaylight ? 'rgba(215, 230, 245, 0.95)' : 'rgba(255, 255, 255, 0.12)',
          borderTopColor: isDaylight ? '#FFFFFF' : 'rgba(255, 255, 255, 0.28)',
          shadowColor: isDaylight ? '#0E2442' : '#000000',
          shadowOpacity: isDaylight ? 0.14 : 0.45,
          shadowRadius: isDaylight ? 18 : 18,
          elevation: isDaylight ? 8 : 12,
        },
      ]}
      pointerEvents="none"
    >
      {/* 1. Solid Foundation Layer (100% Opaque Base) */}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius,
            backgroundColor: isDaylight ? '#FFFFFF' : '#081426',
          },
        ]}
      />

      {/* 2. Opaque Premium Capsule Gradient (Zero Transparency) */}
      <LinearGradient
        colors={
          isDaylight
            ? [
                '#FFFFFF',
                '#F8FBFE',
                '#F0F6FD',
              ]
            : [
                '#0E2442',
                '#0A1A32',
                '#061022',
              ]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />

      {/* 3. Upper Specular Liquid Sheen */}
      <LinearGradient
        colors={
          isDaylight
            ? [
                '#FFFFFF',
                'rgba(255, 255, 255, 0.65)',
                'rgba(255, 255, 255, 0)',
              ]
            : [
                'rgba(56, 189, 248, 0.18)',
                'rgba(0, 102, 255, 0.05)',
                'transparent',
              ]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.65 }}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />

      {/* 4. Center Ambient Radial Blue Glow Pool & Glass Socket Under Orb */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient
              id="centerAmbientBlueGlow"
              cx="50%"
              cy="50%"
              r="45%"
              fx="50%"
              fy="50%"
            >
              <Stop
                offset="0%"
                stopColor={isDaylight ? '#38bdf8' : '#00e5ff'}
                stopOpacity={isDaylight ? 0.22 : 0.25}
              />
              <Stop
                offset="40%"
                stopColor={isDaylight ? '#2563eb' : '#0066ff'}
                stopOpacity={isDaylight ? 0.08 : 0.10}
              />
              <Stop
                offset="100%"
                stopColor={isDaylight ? '#ffffff' : '#000000'}
                stopOpacity={0}
              />
            </RadialGradient>
          </Defs>

          {/* Radial Glow */}
          <Circle cx={cx} cy={cy} r={46} fill="url(#centerAmbientBlueGlow)" />

          {/* Glass Socket Recess under the Orb */}
          <Circle
            cx={cx}
            cy={cy}
            r={25}
            fill={isDaylight ? '#EBF5FE' : 'rgba(1, 4, 12, 0.75)'}
          />
          <Circle
            cx={cx}
            cy={cy}
            r={25}
            fill="none"
            stroke={isDaylight ? 'rgba(215, 230, 245, 0.95)' : 'rgba(0, 229, 255, 0.28)'}
            strokeWidth={1}
          />
        </Svg>
      </View>

      {/* 5. Razor-Sharp Top Specular Hairline Grazing Rim */}
      <LinearGradient
        colors={
          isDaylight
            ? [
                'rgba(255, 255, 255, 0)',
                '#FFFFFF',
                'rgba(255, 255, 255, 0)',
              ]
            : [
                'rgba(0, 68, 255, 0.2)',
                'rgba(0, 229, 255, 0.7)',
                'rgba(255, 255, 255, 0.95)',
                'rgba(0, 229, 255, 0.7)',
                'rgba(0, 68, 255, 0.2)',
              ]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topRazorRim}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1.2,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 18,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 8px 30px rgba(14, 36, 66, 0.12), 0 2px 6px rgba(0, 0, 0, 0.04)',
        } as any)
      : {}),
  },
  topRazorRim: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.2,
    opacity: 0.9,
  },
});
