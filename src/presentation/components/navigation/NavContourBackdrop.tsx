import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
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

export const NavContourBackdrop: React.FC<NavContourBackdropProps> = React.memo(({
  width,
  height,
  mode = 'daylight',
}) => {
  const borderRadius = height / 2; // 33
  const cx = width / 2;
  const cy = height / 2; // 33

  const isDaylight = mode === 'daylight';

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          borderRadius,
          borderColor: isDaylight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(255, 255, 255, 0.09)',
          borderTopColor: isDaylight ? '#ffffff' : 'rgba(255, 255, 255, 0.22)',
          shadowColor: isDaylight ? '#0E2442' : '#000000',
          shadowOpacity: isDaylight ? 0.08 : 0.45,
          shadowRadius: isDaylight ? 16 : 18,
          elevation: isDaylight ? 4 : 12,
        },
      ]}
      pointerEvents="none"
    >
      {/* 1. Frosted Liquid Glass Blur Base */}
      <BlurView
        intensity={Platform.OS === 'ios' ? 70 : 40}
        tint={isDaylight ? 'light' : 'dark'}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />

      {/* 2. Glass Fill Layer */}
      <LinearGradient
        colors={
          isDaylight
            ? [
                'rgba(255, 255, 255, 0.88)',
                'rgba(242, 248, 255, 0.80)',
                'rgba(224, 240, 254, 0.84)',
              ]
            : [
                'rgba(10, 26, 52, 0.88)',
                'rgba(5, 14, 30, 0.92)',
                'rgba(2, 6, 16, 0.96)',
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
                'rgba(255, 255, 255, 0.95)',
                'rgba(255, 255, 255, 0.45)',
                'transparent',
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
            fill={isDaylight ? 'rgba(235, 245, 255, 0.65)' : 'rgba(1, 4, 12, 0.75)'}
          />
          <Circle
            cx={cx}
            cy={cy}
            r={25}
            fill="none"
            stroke={isDaylight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 229, 255, 0.28)'}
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
                'rgba(255, 255, 255, 0.95)',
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
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 12,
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
