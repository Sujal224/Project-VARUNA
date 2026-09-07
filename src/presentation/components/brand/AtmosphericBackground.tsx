import React from 'react';
import { View, StyleSheet, useWindowDimensions, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Defs, RadialGradient as SvgRadialGradient, LinearGradient as SvgLinearGradient, Stop as SvgStop } from 'react-native-svg';

interface AtmosphericBackgroundProps {
  mode?: 'daylight' | 'dark';
}

export const AtmosphericBackground: React.FC<AtmosphericBackgroundProps> = React.memo(({
  mode = 'daylight',
}) => {
  const windowDims = useWindowDimensions();
  const { width: winWidth, height: winHeight } = Dimensions.get('window');
  const { width: screenWidth, height: screenHeight } = Dimensions.get('screen');
  const width = Math.max(windowDims.width, screenWidth || 0, winWidth || 0, 390);
  const height = Math.max(windowDims.height, screenHeight || 0, winHeight || 0, 844);

  const horizonY = Math.min(Math.max(height * 0.175, 130), 162);
  const sunCenterX = width * 0.76;
  const sunCenterY = horizonY - 12;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* 1. Atmospheric Daylight Sky to Ocean Deep Gradient (Lifted Horizon) */}
      <LinearGradient
        colors={['#EBF5FE', '#D4EAFC', '#BCDFF8', '#7EB5DE', '#4E90C0', '#2E73A3']}
        locations={[0, 0.15, 0.22, 0.30, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* 2. Procedural Sun, Horizon Caustics & Water Ripples */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          {/* Luminous Sun Radial Glow */}
          <SvgRadialGradient
            id="sunGlowGrad"
            cx="50%"
            cy="50%"
            r="50%"
            fx="50%"
            fy="50%"
          >
            <SvgStop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
            <SvgStop offset="35%" stopColor="#ffffff" stopOpacity={0.65} />
            <SvgStop offset="70%" stopColor="#E0F2FE" stopOpacity={0.25} />
            <SvgStop offset="100%" stopColor="#BAE6FD" stopOpacity={0} />
          </SvgRadialGradient>

          {/* Sun Water Column Reflection */}
          <SvgLinearGradient id="sunWaterReflect" x1="50%" y1="0%" x2="50%" y2="100%">
            <SvgStop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
            <SvgStop offset="40%" stopColor="#E0F2FE" stopOpacity={0.28} />
            <SvgStop offset="100%" stopColor="#7DD3FC" stopOpacity={0} />
          </SvgLinearGradient>

          {/* Soft Ocean Caustic Waves */}
          <SvgLinearGradient id="causticGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <SvgStop offset="0%" stopColor="#ffffff" stopOpacity={0.32} />
            <SvgStop offset="50%" stopColor="#7DD3FC" stopOpacity={0.18} />
            <SvgStop offset="100%" stopColor="#0284C7" stopOpacity={0} />
          </SvgLinearGradient>

          <SvgLinearGradient id="causticGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
            <SvgStop offset="0%" stopColor="#BAE6FD" stopOpacity={0.25} />
            <SvgStop offset="50%" stopColor="#38BDF8" stopOpacity={0.14} />
            <SvgStop offset="100%" stopColor="#0369A1" stopOpacity={0} />
          </SvgLinearGradient>
        </Defs>

        {/* Sun Halo and Disk right at the horizon */}
        <Circle cx={sunCenterX} cy={sunCenterY} r={65} fill="url(#sunGlowGrad)" />
        <Circle cx={sunCenterX} cy={sunCenterY} r={28} fill="#ffffff" opacity={0.88} />

        {/* Shimmering Sun Reflection on Water Surface */}
        <Path
          d={`M ${sunCenterX - 36} ${horizonY} Q ${sunCenterX} ${horizonY + 40}, ${sunCenterX - 18} ${horizonY + 110} Q ${sunCenterX} ${horizonY + 150}, ${sunCenterX + 22} ${horizonY + 110} Q ${sunCenterX} ${horizonY + 40}, ${sunCenterX + 36} ${horizonY} Z`}
          fill="url(#sunWaterReflect)"
        />

        {/* Horizon Line Specular Glow */}
        <Path
          d={`M 0 ${horizonY} L ${width} ${horizonY}`}
          stroke="rgba(255, 255, 255, 0.45)"
          strokeWidth={1.2}
        />

        {/* Surface Ripples across water horizon */}
        <Path
          d={`M 0 ${horizonY + 8} Q ${width * 0.25} ${horizonY + 5}, ${width * 0.5} ${horizonY + 9} T ${width} ${horizonY + 7}`}
          stroke="rgba(255, 255, 255, 0.35)"
          strokeWidth={1.2}
          fill="none"
        />
        <Path
          d={`M 0 ${horizonY + 18} Q ${width * 0.3} ${horizonY + 22}, ${width * 0.65} ${horizonY + 16} T ${width} ${horizonY + 20}`}
          stroke="rgba(255, 255, 255, 0.22)"
          strokeWidth={1.5}
          fill="none"
        />
        <Path
          d={`M 0 ${horizonY + 34} Q ${width * 0.2} ${horizonY + 30}, ${width * 0.55} ${horizonY + 38} T ${width} ${horizonY + 33}`}
          stroke="rgba(255, 255, 255, 0.18)"
          strokeWidth={1.8}
          fill="none"
        />

        {/* Organic Caustic Swell Ribbons sweeping gracefully below */}
        <Path
          d={`M -40 ${horizonY + 90} C ${width * 0.3} ${horizonY + 40}, ${width * 0.6} ${horizonY + 140}, ${width + 40} ${horizonY + 95} L ${width + 40} ${height} L -40 ${height} Z`}
          fill="url(#causticGrad1)"
        />
        <Path
          d={`M -30 ${horizonY + 260} C ${width * 0.35} ${horizonY + 320}, ${width * 0.75} ${horizonY + 220}, ${width + 50} ${horizonY + 280} L ${width + 50} ${height} L -30 ${height} Z`}
          fill="url(#causticGrad2)"
        />
        <Path
          d={`M -20 ${horizonY + 450} C ${width * 0.4} ${horizonY + 390}, ${width * 0.7} ${horizonY + 480}, ${width + 40} ${horizonY + 430} L ${width + 40} ${height} L -20 ${height} Z`}
          fill="url(#causticGrad1)"
        />
      </Svg>
    </View>
  );
});
