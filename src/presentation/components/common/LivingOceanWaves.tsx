import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import Svg, {
  Path,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';

interface LivingOceanWavesProps {
  width?: number;
  height?: number;
  animated?: boolean;
}

const { width: DEFAULT_SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Living Ocean Waves Component
 * 
 * Features:
 * - Ultra-smooth 60fps continuous oceanic tidal swell
 * - Powered 100% by React Native's Native Driver (useNativeDriver: true)
 * - Zero JS thread CPU overhead (never stutters during keyboard entry or navigation)
 * - Dual-layer harmonic wave interference (Primary Ocean Swell + Counter Harmonic Tide)
 * - Translucent marine daylight gradients with luminous crest reflection line
 * - Can be paused/static via animated={false} for zero-overhead calm display
 */
export const LivingOceanWaves: React.FC<LivingOceanWavesProps> = ({
  width = DEFAULT_SCREEN_WIDTH,
  height = 125,
  animated = true,
}) => {
  // Wave canvas is 1.6x width to allow seamless horizontal undulation without edge clipping
  const extendedWidth = width * 1.6;
  const maxDrift = width * 0.3;

  // Layer 1: Primary swell horizontal undulation
  const wave1Anim = useRef(new Animated.Value(0)).current;
  // Layer 2: Harmonic tide horizontal counter-drift
  const wave2Anim = useRef(new Animated.Value(0)).current;
  // Subtle vertical tidal swell breathing
  const verticalSwell = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) {
      wave1Anim.setValue(0.5);
      wave2Anim.setValue(0.5);
      verticalSwell.setValue(0);
      return;
    }

    // 1. Primary Swell Motion (Gentle 7-second oceanic tide cycle)
    const primaryCycle = Animated.loop(
      Animated.sequence([
        Animated.timing(wave1Anim, {
          toValue: 1,
          duration: 7200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(wave1Anim, {
          toValue: 0,
          duration: 7200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // 2. Secondary Harmonic Counter-Tide (9.5-second phase cycle)
    const secondaryCycle = Animated.loop(
      Animated.sequence([
        Animated.timing(wave2Anim, {
          toValue: 1,
          duration: 9400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(wave2Anim, {
          toValue: 0,
          duration: 9400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // 3. Vertical Swell Breath (5.5-second subtle rise & fall)
    const swellCycle = Animated.loop(
      Animated.sequence([
        Animated.timing(verticalSwell, {
          toValue: 1,
          duration: 5600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(verticalSwell, {
          toValue: 0,
          duration: 5600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    primaryCycle.start();
    secondaryCycle.start();
    swellCycle.start();

    return () => {
      primaryCycle.stop();
      secondaryCycle.stop();
      swellCycle.stop();
    };
  }, [animated, wave1Anim, wave2Anim, verticalSwell]);

  // Interpolations: Native GPU thread translation
  const wave1TranslateX = wave1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-maxDrift, 0],
  });

  const wave2TranslateX = wave2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -maxDrift * 0.85],
  });

  const wave1TranslateY = verticalSwell.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4.5],
  });

  const wave2TranslateY = verticalSwell.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  return (
    <View style={[styles.container, { height, width }]} pointerEvents="none">
      {/* ── Layer 2: Deep Harmonic Tide Layer (Behind) ── */}
      <Animated.View
        style={[
          styles.waveLayer,
          {
            width: extendedWidth,
            height,
            transform: [
              { translateX: wave2TranslateX },
              { translateY: wave2TranslateY },
            ],
          },
        ]}
      >
        <Svg width={extendedWidth} height={height} viewBox={`0 0 ${extendedWidth} 120`} fill="none">
          <Defs>
            <SvgLinearGradient id="livingWave2Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.24} />
              <Stop offset="50%" stopColor="#D9ECFE" stopOpacity={0.16} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0.06} />
            </SvgLinearGradient>
          </Defs>
          <Path
            d={`M 0 68 C ${extendedWidth * 0.2} 98, ${extendedWidth * 0.45} 25, ${extendedWidth * 0.7} 65 C ${extendedWidth * 0.85} 88, ${extendedWidth * 0.95} 35, ${extendedWidth} 55 L ${extendedWidth} 120 L 0 120 Z`}
            fill="url(#livingWave2Grad)"
          />
        </Svg>
      </Animated.View>

      {/* ── Layer 1: Primary Flowing Oceanic Swell (Front) ── */}
      <Animated.View
        style={[
          styles.waveLayer,
          {
            width: extendedWidth,
            height,
            transform: [
              { translateX: wave1TranslateX },
              { translateY: wave1TranslateY },
            ],
          },
        ]}
      >
        <Svg width={extendedWidth} height={height} viewBox={`0 0 ${extendedWidth} 120`} fill="none">
          <Defs>
            <SvgLinearGradient id="livingWave1Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.42} />
              <Stop offset="40%" stopColor="#E6F2FE" stopOpacity={0.32} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0.16} />
            </SvgLinearGradient>
          </Defs>

          {/* Primary Swell Body */}
          <Path
            d={`M 0 42 C ${extendedWidth * 0.18} 12, ${extendedWidth * 0.42} 82, ${extendedWidth * 0.65} 36 C ${extendedWidth * 0.82} 8, ${extendedWidth * 0.92} 65, ${extendedWidth} 40 L ${extendedWidth} 120 L 0 120 Z`}
            fill="url(#livingWave1Grad)"
          />

          {/* Glowing Specular Crest Contour Line */}
          <Path
            d={`M 0 42 C ${extendedWidth * 0.18} 12, ${extendedWidth * 0.42} 82, ${extendedWidth * 0.65} 36 C ${extendedWidth * 0.82} 8, ${extendedWidth * 0.92} 65, ${extendedWidth} 40`}
            stroke="rgba(255, 255, 255, 0.82)"
            strokeWidth={1.4}
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  waveLayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
});
