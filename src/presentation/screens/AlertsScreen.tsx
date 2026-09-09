import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Search,
  SlidersHorizontal,
  Compass,
  ChevronRight,
  AlertCircle,
  Info,
  ShieldCheck,
  MapPin,
  Clock,
  ChevronDown,
  Bell,
  User,
} from 'lucide-react-native';
import Svg, { Path, G, Defs, LinearGradient as SvgLinearGradient, Stop as SvgStop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { ShinyText } from '../components/common/ShinyText';
import { telemetryService } from '../../data/services/telemetryService';
import { MarineAlert } from '../../domain/models/types';
import { TabType } from '../components/navigation/BottomNavBar';

/**
 * Procedural Vector Manta Ray Silhouette for Ocean Banner
 */
const MantaRaySvg: React.FC<{ width?: number; height?: number }> = ({ width = 95, height = 40 }) => (
  <Svg width={width} height={height} viewBox="0 0 110 48" style={styles.mantaRaySvg}>
    <Defs>
      <SvgLinearGradient id="mantaGradApple" x1="0%" y1="0%" x2="100%" y2="100%">
        <SvgStop offset="0%" stopColor="#1C3D6E" stopOpacity={0.75} />
        <SvgStop offset="60%" stopColor="#0B2040" stopOpacity={0.90} />
        <SvgStop offset="100%" stopColor="#051224" stopOpacity={0.80} />
      </SvgLinearGradient>
    </Defs>
    <G fill="url(#mantaGradApple)">
      {/* Wing body */}
      <Path d="M 55 10 C 68 8, 92 18, 108 14 C 95 24, 76 28, 62 26 C 60 38, 57 46, 55 48 C 53 46, 50 38, 48 26 C 34 28, 15 24, 2 14 C 18 18, 42 8, 55 10 Z" />
      {/* Cephalic fins / horn tips */}
      <Path d="M 52 10 C 50 4, 46 2, 45 4 C 47 7, 50 9, 52 10 Z" />
      <Path d="M 58 10 C 60 4, 64 2, 65 4 C 63 7, 60 9, 58 10 Z" />
    </G>
  </Svg>
);

// High-fidelity image thumbnails with fallback ocean graphics
const ALERT_THUMBNAILS: Record<string, string> = {
  'alert-01': 'https://images.unsplash.com/photo-1527482797697-8795b05a13fe?w=400&auto=format&fit=crop&q=80',
  'alert-02': 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop&q=80',
  'alert-03': 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=400&auto=format&fit=crop&q=80',
};

interface AlertsScreenProps {
  onNavigateTab?: (tab: TabType) => void;
}

export const AlertsScreen: React.FC<AlertsScreenProps> = React.memo(({ onNavigateTab }) => {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0) + 6;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion] = useState('All Regions');

  const alerts = telemetryService.getAlerts();

  const handleActionPress = (alert: MarineAlert) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const renderAlertCard = (alert: MarineAlert) => {
    const isAdvisory = alert.severity === 'Advisory';
    const isCritical = alert.severity === 'Critical' || alert.severity === 'Warning';
    const imageUrl = ALERT_THUMBNAILS[alert.id] || ALERT_THUMBNAILS['alert-01'];

    return (
      <View key={alert.id} style={styles.alertCard}>
        {/* Top Details Row */}
        <View style={styles.cardTopRow}>
          {/* Left Thumbnail with Corner Alert Badge */}
          <View style={styles.thumbnailWrapper}>
            <Image
              source={{ uri: imageUrl }}
              style={styles.thumbnailImage}
              resizeMode="cover"
            />
            {/* Corner Alert Badge */}
            <View
              style={[
                styles.thumbnailBadge,
                isCritical || isAdvisory
                  ? styles.thumbnailBadgeWarning
                  : styles.thumbnailBadgeInfo,
              ]}
            >
              {isCritical || isAdvisory ? (
                <AlertCircle size={13} color="#FFFFFF" strokeWidth={2.8} />
              ) : (
                <Info size={13} color="#FFFFFF" strokeWidth={2.8} />
              )}
            </View>
          </View>

          {/* Right Meta Column */}
          <View style={styles.cardMetaColumn}>
            {/* Title & Badge */}
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {alert.title}
              </Text>
              <View
                style={[
                  styles.severityBadge,
                  isAdvisory
                    ? styles.severityBadgeAdvisory
                    : isCritical
                      ? styles.severityBadgeCritical
                      : styles.severityBadgeInfo,
                ]}
              >
                <Text
                  style={[
                    styles.severityText,
                    isAdvisory
                      ? styles.severityTextAdvisory
                      : isCritical
                        ? styles.severityTextCritical
                        : styles.severityTextInfo,
                  ]}
                >
                  {isAdvisory ? 'ADVISORY' : isCritical ? 'CRITICAL' : 'INFO'}
                </Text>
              </View>
            </View>

            {/* Location & Timestamp */}
            <View style={styles.subMetaRow}>
              <View style={styles.metaItem}>
                <MapPin size={11} color="#64748B" strokeWidth={2.0} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {alert.location}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Clock size={11} color="#64748B" strokeWidth={2.0} />
                <Text style={styles.metaText}>{alert.timestamp}</Text>
              </View>
            </View>

            {/* Description Text */}
            <Text style={styles.cardDescription} numberOfLines={2}>
              {alert.description}
            </Text>
          </View>
        </View>

        {/* Recommended Action Capsule */}
        <TouchableOpacity
          style={styles.actionCapsule}
          activeOpacity={0.78}
          onPress={() => handleActionPress(alert)}
        >
          <View style={styles.actionTextContainer}>
            <Text style={styles.actionLabel}>RECOMMENDED ACTION:</Text>
            <Text style={styles.actionText} numberOfLines={1}>
              {alert.recommendedAction}
            </Text>
          </View>
          <ChevronRight size={15} color="#2563EB" strokeWidth={2.4} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {/* 
        Apple-Grade Layout with Natural Breathable Spacing:
        Combines generous typography, full descriptions, rich thumbnails,
        and smooth scrolling that settles cleanly above the floating navbar.
      */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* 1. Top Header Bar: Varuna Wordmark + Round Action Circles */}
        <View style={styles.topHeaderBar}>
          <VarunaWordmark
            scale={0.72}
            color="#0E1E38"
            subtextColor="#64748B"
            showWaveGlyph={true}
            variant="typography"
          />

          <View style={styles.headerActionsRow}>
            {/* Bell Notification Button */}
            <TouchableOpacity
              style={styles.headerIconButton}
              activeOpacity={0.75}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              <Bell size={19} color="#0E1E38" strokeWidth={1.9} />
            </TouchableOpacity>

            {/* User Profile Button */}
            <TouchableOpacity
              style={styles.headerIconButton}
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab?.('profile');
              }}
            >
              <User size={19} color="#0E1E38" strokeWidth={1.9} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Hero Headline Title (Matching Good Morning Captain Typography) */}
        <View style={styles.heroTitleBlock}>
          <Text style={styles.heroTitleDark}>
            Maritime{'\n'}
            <Text style={styles.heroTitleBlue}>Alert Center.</Text>
          </Text>
        </View>

        {/* 3. Search & Action Row */}
        <View style={styles.searchRow}>
          {/* Search Capsule */}
          <View style={styles.searchCapsule}>
            <Search size={17} color="#6B7F9E" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search alerts or regions..."
              placeholderTextColor="#7B8FA8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              <SlidersHorizontal size={17} color="#2563EB" />
            </TouchableOpacity>
          </View>

          {/* Discover Pill Button (Frosted Daylight Marine Glass) */}
          <TouchableOpacity
            style={styles.discoverButton}
            activeOpacity={0.82}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onNavigateTab?.('discovery');
            }}
          >
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.96)', 'rgba(224, 242, 254, 0.88)']}
              start={{ x: 0.0, y: 0.0 }}
              end={{ x: 1.0, y: 1.0 }}
              style={styles.discoverGlassGradient}
            >
              <View style={styles.discoverIconCircle}>
                <Compass size={14} color="#0066FF" strokeWidth={2.3} />
              </View>
              <Text style={styles.discoverButtonText}>Discover</Text>
              <ChevronRight size={13} color="#0066FF" strokeWidth={2.4} />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 4. 4-Column Stat Summary Card */}
        <View style={styles.statSummaryCard}>
          {/* Stat 1: Critical */}
          <View style={styles.statItem}>
            <AlertCircle size={20} color="#EF4444" strokeWidth={2.0} />
            <View style={styles.statTextGroup}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Critical</Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          {/* Stat 2: Advisory */}
          <View style={styles.statItem}>
            <AlertCircle size={20} color="#F59E0B" strokeWidth={2.0} />
            <View style={styles.statTextGroup}>
              <Text style={styles.statNumber}>1</Text>
              <Text style={styles.statLabel}>Advisory</Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          {/* Stat 3: Information */}
          <View style={styles.statItem}>
            <Info size={20} color="#3B82F6" strokeWidth={2.0} />
            <View style={styles.statTextGroup}>
              <Text style={styles.statNumber}>2</Text>
              <Text style={styles.statLabel}>Information</Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          {/* Stat 4: Safe Seas */}
          <View style={styles.statItemSafe}>
            <ShieldCheck size={21} color="#10B981" strokeWidth={2.0} />
            <View style={styles.statTextGroup}>
              <Text style={styles.statSafeTitle}>Safe Seas</Text>
              <Text style={styles.statSafeSubtitle}>No major threats</Text>
            </View>
          </View>
        </View>

        {/* 5. Section Header: Specular Shiny "Live Alerts" & "All Regions ⌄" */}
        <View style={styles.sectionHeaderRow}>
          <ShinyText
            text="Live"
            accentText="Alerts"
            fontSize={16}
            fontFamily="Inter_400Regular"
            letterSpacing={-0.4}
            baseColor="#0E1E38"
            accentTextColor="#0E1E38"
            shinyColor="#FFFFFF"
            accentColor="#38BDF8"
            duration={3200}
            pauseDuration={1600}
            style={styles.sectionShinyText}
          />

          <TouchableOpacity
            style={styles.regionFilterPill}
            activeOpacity={0.75}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <MapPin size={11} color="#0E1E38" strokeWidth={2.2} />
            <Text style={styles.regionFilterText}>{selectedRegion}</Text>
            <ChevronDown size={12} color="#64748B" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        {/* 6. List of 3 Rich Live Alert Cards */}
        <View style={styles.cardsContainer}>
          {alerts.map((alert) => renderAlertCard(alert))}
        </View>

        {/* 7. Ocean Discovery Banner ("Explore the Ocean") */}
        <TouchableOpacity
          style={styles.discoveryBannerWrapper}
          activeOpacity={0.92}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onNavigateTab?.('discovery');
          }}
        >
          <LinearGradient
            colors={['#17487C', '#0E6092', '#037FA6']}
            start={{ x: 0.0, y: 0.0 }}
            end={{ x: 1.0, y: 1.0 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Procedural swimming Manta Ray */}
          <View style={styles.bannerArtPositioner} pointerEvents="none">
            <MantaRaySvg width={90} height={38} />
          </View>

          {/* Banner Contents */}
          <View style={styles.bannerContentRow}>
            {/* Frosted Glass Compass Circle */}
            <View style={styles.bannerCompassCircle}>
              <Compass size={20} color="#FFFFFF" strokeWidth={2.0} />
            </View>

            {/* Banner Text */}
            <View style={styles.bannerTextGroup}>
              <Text style={styles.bannerTitle}>Explore the Ocean</Text>
              <Text style={styles.bannerSubtitle}>
                Discover live layers, fishing zones, weather systems and more.
              </Text>
            </View>

            {/* Frosted Glass Pill Button */}
            <TouchableOpacity
              style={styles.bannerPillButton}
              activeOpacity={0.85}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onNavigateTab?.('discovery');
              }}
            >
              <Text style={styles.bannerPillText}>Discover</Text>
              <ChevronRight size={12} color="#0066FF" strokeWidth={2.6} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 96, // Clears the floating bottom navbar with comfortable clearance
  },

  /* 1. Header Bar */
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: 4,
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.75)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 2px 8px rgba(26, 64, 112, 0.08), 0 1px 2px rgba(255, 255, 255, 0.9)',
      } as any)
      : {}),
  },

  /* 2. Hero Headline */
  heroTitleBlock: {
    marginTop: 8,
    marginBottom: 8,
  },
  heroTitleDark: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
    marginBottom: 0,
  },
  heroTitleBlue: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
  },

  /* 3. Search & Action Row */
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  searchCapsule: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginRight: 9,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.75)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 2px 10px rgba(26, 64, 112, 0.06), 0 1px 2px rgba(255, 255, 255, 0.95)',
      } as any)
      : {}),
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#0E1E38',
    marginLeft: 8,
    marginRight: 6,
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  discoverButton: {
    height: 44,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 3px 12px rgba(0, 102, 255, 0.12), 0 1px 2px rgba(255, 255, 255, 0.95)',
      } as any)
      : {}),
  },
  discoverGlassGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    gap: 6,
  },
  discoverIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0, 102, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discoverButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E2442',
  },

  /* 4. 4-Column Stat Summary Card */
  statSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 10,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 2px 10px rgba(26, 64, 112, 0.06), 0 1px 2px rgba(255, 255, 255, 0.95)',
      } as any)
      : {}),
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statItemSafe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statTextGroup: {
    justifyContent: 'center',
  },
  statNumber: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14.5,
    lineHeight: 17,
    color: '#0E1E38',
  },
  statLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#64748B',
  },
  statSafeTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    lineHeight: 14,
    color: '#0E1E38',
  },
  statSafeSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 8.5,
    color: '#64748B',
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#E2E8F0',
  },

  /* 5. Section Header */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 10,
  },
  sectionShinyText: {
    marginLeft: 6,
  },
  sectionTitleText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    letterSpacing: 1.4,
    color: '#557297',
  },
  regionFilterPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 1px 4px rgba(26, 64, 112, 0.05)',
      } as any)
      : {}),
  },
  regionFilterText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0E1E38',
  },

  /* 6. Live Alert Cards */
  cardsContainer: {
    gap: 10,
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(220, 232, 245, 0.9)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 3px 12px rgba(26, 64, 112, 0.06), 0 1px 2px rgba(255, 255, 255, 0.95)',
      } as any)
      : {}),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  thumbnailWrapper: {
    width: 72,
    height: 72,
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0E243E',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 2,
  },
  thumbnailBadgeWarning: {
    backgroundColor: '#EF4444',
  },
  thumbnailBadgeInfo: {
    backgroundColor: '#2563EB',
  },
  cardMetaColumn: {
    flex: 1,
    marginLeft: 11,
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardTitle: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    lineHeight: 17,
    color: '#0E1E38',
    marginRight: 6,
  },
  severityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  severityBadgeAdvisory: {
    backgroundColor: '#FEF3C7',
  },
  severityBadgeCritical: {
    backgroundColor: '#FEE2E2',
  },
  severityBadgeInfo: {
    backgroundColor: '#EFF6FF',
  },
  severityText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.4,
  },
  severityTextAdvisory: {
    color: '#D97706',
  },
  severityTextCritical: {
    color: '#DC2626',
  },
  severityTextInfo: {
    color: '#2563EB',
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    marginBottom: 3,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    marginRight: 9,
  },
  metaText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#64748B',
  },
  cardDescription: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: '#475569',
  },
  actionCapsule: {
    marginTop: 9,
    backgroundColor: '#F0F6FD',
    borderRadius: 9,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 0.8,
    borderColor: 'rgba(215, 230, 245, 0.7)',
  },
  actionTextContainer: {
    flex: 1,
    paddingRight: 6,
  },
  actionLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#2563EB',
    letterSpacing: 0.4,
    marginBottom: 1,
  },
  actionText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    lineHeight: 14,
    color: '#0E1E38',
  },

  /* 7. Ocean Discovery Banner */
  discoveryBannerWrapper: {
    height: 64,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    marginTop: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow: '0 4px 14px rgba(23, 72, 124, 0.20)',
      } as any)
      : {}),
  },
  bannerArtPositioner: {
    position: 'absolute',
    right: 75,
    top: 10,
    opacity: 0.45,
  },
  mantaRaySvg: {
    overflow: 'visible',
  },
  bannerContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    height: '100%',
    zIndex: 2,
  },
  bannerCompassCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextGroup: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },
  bannerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    lineHeight: 16,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  bannerSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    lineHeight: 13,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  bannerPillButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 6,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  bannerPillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    color: '#0066FF',
  },
});
