import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  Clock,
  Waves,
  ChevronRight,
  Maximize2,
  Minimize2,
  ArrowUp,
  ArrowDown,
  EyeOff,
  Sun,
  Fish,
} from 'lucide-react-native';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop as SvgStop, Circle } from 'react-native-svg';
import { DaylightGlassSurface } from '../common/DaylightGlassSurface';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../../utils/haptics';
import { CardSize } from './WidgetStudioModal';

interface TidalDynamicsCardProps {
  size: CardSize;
  onOpenMap?: () => void;
  showInlineControls?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onHide?: () => void;
  onChangeSize?: (size: CardSize) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const TidalDynamicsCard: React.FC<TidalDynamicsCardProps> = ({
  size,
  onOpenMap,
  showInlineControls,
  onMoveUp,
  onMoveDown,
  onHide,
  onChangeSize,
  canMoveUp,
  canMoveDown,
}) => {
  return (
    <View style={styles.cardContainer}>
      <DaylightGlassSurface
        borderRadius={24}
        intensity={Platform.OS === 'ios' ? 78 : 55}
        tone="textured-liquid-glass"
        showCaustics={true}
        showSpecular={true}
      />

      {/* Optional Inline Adjust Controls Strip */}
      {showInlineControls && (
        <View style={styles.inlineControlsBar}>
          <Text style={styles.inlineControlsLabel}>Tidal Dynamics Widget</Text>
          <View style={styles.inlineControlsActions}>
            {onMoveUp && (
              <TouchableOpacity
                disabled={!canMoveUp}
                onPress={onMoveUp}
                style={[styles.inlineMiniBtn, !canMoveUp && styles.inlineMiniBtnDisabled]}
              >
                <ArrowUp size={12} color={canMoveUp ? '#0E1E38' : '#CBD5E1'} strokeWidth={2.4} />
              </TouchableOpacity>
            )}
            {onMoveDown && (
              <TouchableOpacity
                disabled={!canMoveDown}
                onPress={onMoveDown}
                style={[styles.inlineMiniBtn, !canMoveDown && styles.inlineMiniBtnDisabled]}
              >
                <ArrowDown size={12} color={canMoveDown ? '#0E1E38' : '#CBD5E1'} strokeWidth={2.4} />
              </TouchableOpacity>
            )}
            {onHide && (
              <TouchableOpacity onPress={onHide} style={styles.inlineMiniBtn}>
                <EyeOff size={12} color="#94A3B8" strokeWidth={2.2} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Card Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={styles.badge}>
            <Waves size={12} color="#7C3AED" strokeWidth={2.2} />
            <Text style={styles.badgeText}>TIDAL & SOLUNAR RHYTHM</Text>
          </View>
          <View style={styles.stateBadge}>
            <Text style={styles.stateBadgeText}>Incoming (+1.4m)</Text>
          </View>
        </View>
      </View>

      {/* Card Body depending on size */}
      {size === 'compact' ? (
        /* ── COMPACT VIEW ── */
        <View style={styles.compactRow}>
          <View style={styles.compactLeft}>
            <Clock size={15} color="#7C3AED" strokeWidth={2.2} />
            <Text style={styles.compactTitle}>High Tide 14:20 (+1.8m)</Text>
            <Text style={styles.compactSub}>• Low Tide 20:45 (+0.4m)</Text>
          </View>
        </View>
      ) : (
        /* ── STANDARD & EXPANDED VIEW ── */
        <>
          <View style={styles.contentBox}>
            <View style={styles.mainTideRow}>
              <View>
                <Text style={styles.tideMainValue}>+1.42 <Text style={styles.tideMainUnit}>meters</Text></Text>
                <Text style={styles.tideMainStatus}>Flood Tide • Water Exchange Active</Text>
              </View>
              <View style={styles.solunarTag}>
                <Fish size={12} color="#7C3AED" strokeWidth={2.2} />
                <Text style={styles.solunarTagText}>Peak Solunar 13:30</Text>
              </View>
            </View>

            {/* 3 Tidal Metrics Grid */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Next High</Text>
                <Text style={styles.metricVal}>14:20</Text>
                <Text style={styles.metricSub}>+1.82 m</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Next Low</Text>
                <Text style={styles.metricVal}>20:45</Text>
                <Text style={styles.metricSub}>+0.41 m</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Sun & Twilight</Text>
                <Text style={styles.metricVal}>18:42</Text>
                <Text style={styles.metricSub}>Sunset</Text>
              </View>
            </View>

            {/* EXPANDED TIDAL GRAPH CURVE */}
            {size === 'expanded' && (
              <View style={styles.expandedGraphContainer}>
                <Text style={styles.expandedGraphTitle}>24-HOUR TIDAL HARMONIC CURVE</Text>
                <View style={styles.svgWrapper}>
                  <Svg width="100%" height={56} viewBox="0 0 300 56">
                    <Defs>
                      <SvgLinearGradient id="tideWaveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <SvgStop offset="0%" stopColor="#7C3AED" stopOpacity={0.25} />
                        <SvgStop offset="100%" stopColor="#7C3AED" stopOpacity={0.0} />
                      </SvgLinearGradient>
                    </Defs>
                    {/* Tidal Sine Wave Curve */}
                    <Path
                      d="M 0 38 Q 40 8, 80 26 T 160 26 T 240 18 T 300 36 L 300 56 L 0 56 Z"
                      fill="url(#tideWaveGrad)"
                    />
                    <Path
                      d="M 0 38 Q 40 8, 80 26 T 160 26 T 240 18 T 300 36"
                      stroke="#7C3AED"
                      strokeWidth={2.2}
                      fill="none"
                    />
                    {/* Current Time Indicator Marker */}
                    <Circle cx={120} cy={22} r={4.5} fill="#7C3AED" />
                    <Circle cx={120} cy={22} r={7.5} stroke="#7C3AED" strokeWidth={1.2} fill="none" opacity={0.6} />
                  </Svg>
                  <View style={styles.graphTimeline}>
                    <Text style={styles.timelineLabel}>06:00</Text>
                    <Text style={[styles.timelineLabel, { color: '#7C3AED', fontWeight: 'bold' }]}>Now (14:00)</Text>
                    <Text style={styles.timelineLabel}>18:00</Text>
                    <Text style={styles.timelineLabel}>00:00</Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Action Button */}
          {onOpenMap && (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onOpenMap();
              }}
              style={styles.actionButton}
            >
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.96)', 'rgba(245, 243, 255, 0.88)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionGradient}
              >
                <View style={styles.actionLeft}>
                  <Sun size={14} color="#7C3AED" strokeWidth={2.4} />
                  <Text style={styles.actionText}>View Marine Bathymetry & Solunar Tables</Text>
                </View>
                <ChevronRight size={14} color="#7C3AED" strokeWidth={2.4} />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 24,
    padding: 15,
    marginBottom: 14,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  inlineControlsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    marginBottom: 8,
    borderBottomWidth: 0.8,
    borderBottomColor: 'rgba(226, 232, 240, 0.8)',
    zIndex: 3,
  },
  inlineControlsLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#7C3AED',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inlineControlsActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineMiniBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineMiniBtnDisabled: {
    opacity: 0.35,
  },
  inlineSizePillGroup: {
    flexDirection: 'row',
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    borderRadius: 8,
    padding: 1.5,
    gap: 2,
  },
  inlineSizePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  inlineSizePillActive: {
    backgroundColor: '#7C3AED',
  },
  inlineSizePillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#64748B',
  },
  inlineSizePillTextActive: {
    color: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    zIndex: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 243, 255, 0.85)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 0.8,
    borderColor: 'rgba(221, 214, 254, 0.9)',
  },
  badgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#7C3AED',
  },
  stateBadge: {
    backgroundColor: 'rgba(238, 244, 252, 0.8)',
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderWidth: 0.8,
    borderColor: 'rgba(203, 213, 225, 0.8)',
  },
  stateBadgeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: '#0066FF',
  },
  sizeCycleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(241, 245, 249, 0.8)',
    borderWidth: 0.8,
    borderColor: 'rgba(203, 213, 225, 0.8)',
  },
  sizeCycleText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#64748B',
  },
  compactRow: {
    paddingVertical: 4,
  },
  compactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
  },
  compactSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  contentBox: {
    zIndex: 2,
    marginBottom: 10,
  },
  mainTideRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  tideMainValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: '#0E1E38',
    letterSpacing: -0.5,
  },
  tideMainUnit: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#64748B',
  },
  tideMainStatus: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  solunarTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
  },
  solunarTagText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#7C3AED',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(241, 245, 249, 0.9)',
  },
  metricLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: '#64748B',
  },
  metricVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#0E1E38',
    marginTop: 2,
  },
  metricSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#7C3AED',
    marginTop: 1,
  },
  expandedGraphContainer: {
    backgroundColor: 'rgba(248, 250, 252, 0.85)',
    borderRadius: 14,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  expandedGraphTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  svgWrapper: {
    width: '100%',
  },
  graphTimeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  timelineLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9,
    color: '#94A3B8',
  },
  actionButton: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(221, 214, 254, 0.9)',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 1,
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#7C3AED',
  },
});
