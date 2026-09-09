import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Svg, { Path, G, Defs, LinearGradient, Stop } from 'react-native-svg';

interface VarunaWordmarkProps {
  scale?: number;
  color?: string;
  subtextColor?: string;
  showTagline?: boolean;
  tagline?: string;
  glow?: boolean;
  taglineOffsetLeft?: number;
  showWaveGlyph?: boolean;
  alignCenter?: boolean;
  variant?: 'typography' | 'vector';
}

/**
 * Premium Bespoke Wordmark for VARUNA.
 * Supports both crisp geometric typography and vector geometry.
 */
export const VarunaWordmark: React.FC<VarunaWordmarkProps> = ({
  scale = 1,
  color = '#ffffff',
  subtextColor = '#8da2be',
  showTagline = true,
  tagline = 'MARINE INTELLIGENCE',
  glow = true,
  taglineOffsetLeft = 24,
  showWaveGlyph = false,
  alignCenter = false,
  variant = 'typography',
}) => {
  // Base SVG dimensions
  const baseWidth = 210;
  const baseHeight = 32;
  const targetWidth = baseWidth * scale;
  const targetHeight = baseHeight * scale;

  return (
    <View style={[styles.container, alignCenter && { alignItems: 'center' }]}>
      {/* Optional Top Marine Wave Glyph */}
      {showWaveGlyph && (
        <View style={styles.waveGlyphWrapper}>
          <Svg width={36 * scale} height={14 * scale} viewBox="0 0 36 14">
            <Defs>
              <LinearGradient id="waveBlueGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#38BDF8" />
                <Stop offset="100%" stopColor="#2563EB" />
              </LinearGradient>
            </Defs>
            {/* Primary wave ribbon */}
            <Path
              d="M 2 6 Q 9 0, 18 5 T 34 4"
              stroke="url(#waveBlueGrad)"
              strokeWidth={2.0}
              strokeLinecap="round"
              fill="none"
            />
            {/* Secondary companion wave ribbon */}
            <Path
              d="M 4 10 Q 11 4, 20 9 T 34 8"
              stroke="#38BDF8"
              strokeOpacity={0.8}
              strokeWidth={1.5}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </View>
      )}

      {variant === 'typography' ? (
        <View style={styles.typographyLockup}>
          <Text
            style={[
              styles.brandText,
              {
                color,
                fontSize: Math.max(13, 18.5 * scale),
                letterSpacing: Math.max(4.5, 7.2 * scale),
              },
            ]}
          >
            VARUNA
          </Text>
          {showTagline && (
            <Text
              style={[
                styles.taglineTextTypo,
                {
                  color: subtextColor,
                  fontSize: Math.max(8.5, 12 * scale),
                  letterSpacing: Math.max(2.0, 3.2 * scale),
                  lineHeight: Math.max(11, 14 * scale),
                },
              ]}
            >
              {tagline}
            </Text>
          )}
        </View>
      ) : (
        <>
          {/* 1. Vector SVG Wordmark for "VARUNA" */}
          <Svg
            width={targetWidth}
            height={targetHeight}
            viewBox={`0 0 ${baseWidth} ${baseHeight}`}
            style={styles.svgWordmark}
          >
            <Defs>
              {glow && (
                <LinearGradient id="varunaGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <Stop offset="50%" stopColor="#eef6ff" stopOpacity="1.0" />
                  <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
                </LinearGradient>
              )}
            </Defs>

            <G
              stroke={glow ? 'url(#varunaGlow)' : color}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <Path d="M 2.2 2 L 13 29.5 L 23.8 2" />
              <Path d="M 39.8 29.5 L 51 2 L 62.2 29.5" />
              <Path
                d="M 44.4 18.2 Q 51 23.6 57.6 18.2"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <Path d="M 78 29.5 L 78 2 L 89 2 C 95.5 2, 95.5 15.5, 89 15.5 L 78 15.5" />
              <Path d="M 87 15.5 Q 91.5 17 97.5 29.5" />
              <Path d="M 114 2 L 114 17.5 C 114 30.5, 134 30.5, 134 17.5 L 134 2" />
              <Path d="M 150 29.5 L 150 2 L 170 29.5 L 170 2" />
              <Path d="M 185.8 29.5 L 197 2 L 208.2 29.5" />
              <Path
                d="M 190.4 18.2 Q 197 23.6 203.6 18.2"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </G>
          </Svg>

          {/* 2. Subline: "MARINE INTELLIGENCE" */}
          {showTagline && (
            <View
              style={[
                styles.taglineContainer,
                {
                  paddingLeft: taglineOffsetLeft * scale,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.taglineText,
                  {
                    color: subtextColor,
                    fontSize: Math.max(8.5, 12 * scale),
                    letterSpacing: Math.max(2.0, 2.8 * scale),
                    lineHeight: Math.max(11, 14 * scale),
                  },
                ]}
              >
                {tagline}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  waveGlyphWrapper: {
    marginBottom: 4,
  },
  typographyLockup: {
    alignItems: 'flex-start',
  },
  brandText: {
    fontFamily: 'Inter_500Medium',
    lineHeight: 22,
    includeFontPadding: false,
  },
  taglineTextTypo: {
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2.5,
    lineHeight: 12,
    opacity: 0.95,
  },
  svgWordmark: {
    overflow: 'visible',
  },
  taglineContainer: {
    marginTop: 2.5,
  },
  taglineText: {
    fontFamily: 'Inter_700Bold',
    lineHeight: 12,
    opacity: 0.92,
    textAlign: 'left',
  },
});
