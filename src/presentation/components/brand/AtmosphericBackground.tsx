import React from 'react';
import { View, StyleSheet, useWindowDimensions, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Stop,
} from 'react-native-svg';
import { LivingOceanWaves } from '../common/LivingOceanWaves';

export interface AtmosphericBackgroundProps {
  mode?: 'daylight' | 'dark';
  showWaves?: boolean;
  animatedWaves?: boolean;
  showSun?: boolean;
  showGulls?: boolean;
}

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
 * Unified Premium Atmospheric Background
 * Provides the signature VARUNA daylight marine aesthetic across all views:
 * rich ocean gradient, celestial sun beacon flare, soaring seagulls, and smooth living waves.
 * Hardware accelerated with 0 JS thread overhead.
 */
export const AtmosphericBackground: React.FC<AtmosphericBackgroundProps> = React.memo(({
  mode = 'daylight',
  showWaves = true,
  animatedWaves = false,
  showSun = true,
  showGulls = true,
}) => {
  const insets = useSafeAreaInsets();
  const windowDims = useWindowDimensions();
  const { width: winWidth } = Dimensions.get('window');
  const { width: screenWidth } = Dimensions.get('screen');
  const width = Math.max(windowDims.width, screenWidth || 0, winWidth || 0, 390);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* 1. Atmospheric Nautical Daylight Ocean Gradient */}
      <LinearGradient
        colors={['#EBF5FE', '#D5ECFE', '#BCE0FD', '#78BEF8', '#3896EE', '#1C6CD9']}
        locations={[0, 0.22, 0.45, 0.72, 0.88, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* 2. Top-Right Celestial Sun Beacon with Downward Radiant Flare */}
      {showSun && (
        <View style={[styles.beaconContainer, { top: insets.top + 28 }]}>
          <SunBeaconAura />
        </View>
      )}

      {/* 3. Soaring Seagulls Silhouette in Sky */}
      {showGulls && (
        <View style={[styles.seagullsContainer, { top: insets.top + 92 }]}>
          <SoaringSeagulls />
        </View>
      )}

      {/* 4. Living Ocean Waves (Smooth 60fps Native Undulation on Login, calm static on main pages) */}
      {showWaves && <LivingOceanWaves width={width} animated={animatedWaves} />}
    </View>
  );
});

const styles = StyleSheet.create({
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
});
