import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  ShieldCheck,
  Radio,
  ChevronRight,
  Maximize2,
  Minimize2,
  ArrowUp,
  ArrowDown,
  EyeOff,
  AlertCircle,
  Wind,
} from 'lucide-react-native';
import { DaylightGlassSurface } from '../common/DaylightGlassSurface';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../../utils/haptics';
import { CardSize } from './WidgetStudioModal';

interface MarineAdvisoryCardProps {
  size: CardSize;
  onNavigateAlerts: () => void;
  showInlineControls?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onHide?: () => void;
  onChangeSize?: (size: CardSize) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

export const MarineAdvisoryCard: React.FC<MarineAdvisoryCardProps> = ({
  size,
  onNavigateAlerts,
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
          <Text style={styles.inlineControlsLabel}>Marine Advisory Widget</Text>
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
            <View style={styles.greenPulseDot} />
            <Text style={styles.badgeText}>COAST GUARD BULLETIN</Text>
          </View>
          <View style={styles.vhfBadge}>
            <Radio size={11} color="#0066FF" strokeWidth={2.2} />
            <Text style={styles.vhfBadgeText}>VHF Ch. 16</Text>
          </View>
        </View>
      </View>

      {/* Card Body depending on size */}
      {size === 'compact' ? (
        /* ── COMPACT VIEW ── */
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onNavigateAlerts();
          }}
          style={styles.compactRow}
        >
          <View style={styles.compactLeft}>
            <ShieldCheck size={16} color="#059669" strokeWidth={2.2} />
            <Text style={styles.compactTitle}>Advisory Level Green</Text>
            <Text style={styles.compactSub}>• Calm Coastal Waters</Text>
          </View>
          <ChevronRight size={14} color="#0066FF" strokeWidth={2.2} />
        </TouchableOpacity>
      ) : (
        /* ── STANDARD & EXPANDED VIEW ── */
        <>
          <View style={styles.contentBox}>
            <View style={styles.statusBanner}>
              <View style={styles.statusIconDisc}>
                <ShieldCheck size={20} color="#059669" strokeWidth={2.2} />
              </View>
              <View style={styles.statusTextCol}>
                <Text style={styles.statusMainText}>
                  Advisory Level: Normal — Green
                </Text>
                <Text style={styles.statusSubText}>
                  Safe navigation conditions across all regional coastal sectors. Winds steady at 14 km/h with favorable visibility.
                </Text>
              </View>
            </View>

            {/* Telemetry Indicator Row */}
            <View style={styles.telemetryRow}>
              <View style={styles.telemetryChip}>
                <Radio size={12} color="#0066FF" strokeWidth={2.2} />
                <Text style={styles.telemetryChipText}>Ch. 16 Watch Active</Text>
              </View>
              <View style={styles.telemetryChip}>
                <Wind size={12} color="#059669" strokeWidth={2.2} />
                <Text style={styles.telemetryChipText}>Wind Steady 14 km/h</Text>
              </View>
              <View style={styles.telemetryChip}>
                <AlertCircle size={12} color="#64748B" strokeWidth={2.2} />
                <Text style={styles.telemetryChipText}>Zero Gale Warnings</Text>
              </View>
            </View>

            {/* EXPANDED ADDITIONAL CONTENT */}
            {size === 'expanded' && (
              <View style={styles.expandedDrawer}>
                <Text style={styles.expandedSectionTitle}>REGIONAL SECTOR BREAKDOWN</Text>
                <View style={styles.sectorList}>
                  <View style={styles.sectorItem}>
                    <Text style={styles.sectorName}>Sector Alpha (Swatch Deep)</Text>
                    <Text style={styles.sectorCondition}>Favorable • Swell 1.2m</Text>
                  </View>
                  <View style={styles.sectorItem}>
                    <Text style={styles.sectorName}>Harbor Approach Channel</Text>
                    <Text style={styles.sectorCondition}>Clear • Speed 8 kn max</Text>
                  </View>
                  <View style={styles.sectorItem}>
                    <Text style={styles.sectorName}>Outer Shelf Banks</Text>
                    <Text style={styles.sectorCondition}>Moderate drift • 0.8 kn NW</Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Action Button */}
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateAlerts();
            }}
            style={styles.actionButton}
          >
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.96)', 'rgba(240, 253, 244, 0.88)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionGradient}
            >
              <View style={styles.actionLeft}>
                <ShieldCheck size={14} color="#059669" strokeWidth={2.4} />
                <Text style={styles.actionText}>Open Full Coastal Safety Advisories</Text>
              </View>
              <ChevronRight size={14} color="#059669" strokeWidth={2.4} />
            </LinearGradient>
          </TouchableOpacity>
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
    color: '#0066FF',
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
    backgroundColor: '#0066FF',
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
    backgroundColor: 'rgba(240, 253, 244, 0.85)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 0.8,
    borderColor: 'rgba(187, 247, 208, 0.9)',
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  badgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#059669',
  },
  vhfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(238, 244, 252, 0.8)',
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderWidth: 0.8,
    borderColor: 'rgba(203, 213, 225, 0.8)',
  },
  vhfBadgeText: {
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  compactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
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
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(241, 245, 249, 0.9)',
  },
  statusIconDisc: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(5, 150, 105, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTextCol: {
    flex: 1,
  },
  statusMainText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
  },
  statusSubText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 15,
  },
  telemetryRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  telemetryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(241, 245, 249, 0.8)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 0.8,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  telemetryChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0E1E38',
  },
  expandedDrawer: {
    backgroundColor: 'rgba(248, 250, 252, 0.8)',
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  expandedSectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  sectorList: {
    gap: 4,
  },
  sectorItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  sectorName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#0E1E38',
  },
  sectorCondition: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#059669',
  },
  actionButton: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(187, 247, 208, 0.9)',
    shadowColor: '#059669',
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
    color: '#059669',
  },
});
