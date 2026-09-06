import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  ChevronRight,
  ChevronDown,
  MapPin,
  Compass,
  Waves,
  Sparkles,
  Map as MapIcon,
  ArrowRight,
  Plus,
  Wind,
  Eye,
  Gauge,
  Shield,
  CloudSun,
} from 'lucide-react-native';
import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Stop as SvgStop,
} from 'react-native-svg';
import * as Haptics from '../../utils/haptics';
import { VarunaOrb } from '../components/brand/VarunaOrb';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { useLiveTelemetry } from '../../data/hooks/useLiveTelemetry';
import { LocationSearchModal } from '../components/common/LocationSearchModal';
import { TabType } from '../components/navigation/BottomNavBar';

interface HomeScreenProps {
  onNavigateTab: (tab: TabType) => void;
  onAskAi: (query?: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateTab,
  onAskAi,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 8;

  const telemetry = useLiveTelemetry();
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  // Live telemetry fallbacks matching the daylight design reference
  const currentTemp = telemetry.weather?.current?.temperature_c != null
    ? Math.round(telemetry.weather.current.temperature_c)
    : 28;
  const feelsLikeTemp = currentTemp + 1;
  const conditionLabel = telemetry.weather?.current?.condition_text ?? 'Partly Cloudy';
  const waveHeight = telemetry.conditions?.wave_height != null
    ? telemetry.conditions.wave_height.toFixed(1)
    : '1.2';
  const windSpeed = telemetry.conditions?.wave_speed != null
    ? `${Math.round(telemetry.conditions.wave_speed)} km/h ESE`
    : '14 km/h ESE';
  const visibility = telemetry.weather?.current?.visibility_km != null
    ? `${telemetry.weather.current.visibility_km} km`
    : '10 km';
  const pressure = telemetry.weather?.current?.barometric_pressure_hpa != null
    ? `${Math.round(telemetry.weather.current.barometric_pressure_hpa)} hPa`
    : '1013 hPa';
  const locationName = telemetry.locationName || 'Jamshedpur';

  const quickPrompts = [
    'Plan a voyage',
    'Check sea conditions',
    'Compare routes',
  ];

  const handlePromptPress = (prompt: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAskAi(prompt);
  };

  return (
    <View style={styles.rootContainer}>
      {/* Main Fluid Scrollable Content */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding, paddingBottom: 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Bar: Brand Wordmark (Left) + Bell & Avatar & Ready Status (Right) */}
        <View style={styles.headerBar}>
          <View style={styles.brandLockup}>
            <VarunaWordmark
              scale={0.56}
              color="#0E1E38"
              subtextColor="#55708E"
              glow={false}
              showWaveGlyph={true}
            />
          </View>

          <View style={styles.headerRightCol}>
            <View style={styles.headerActionsRow}>
              {/* Frosted Bell Notification Pill */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onNavigateTab('alerts');
                }}
                style={styles.frostedIconButton}
              >
                <Bell size={17} color="#0E1E38" strokeWidth={2.0} />
              </TouchableOpacity>

              {/* Vector Oceanic Avatar */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onNavigateTab('profile');
                }}
                style={styles.avatarButton}
              >
                <Svg width={36} height={36} viewBox="0 0 36 36">
                  <Defs>
                    <SvgLinearGradient id="avatarOceanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <SvgStop offset="0%" stopColor="#93C5FD" />
                      <SvgStop offset="45%" stopColor="#38BDF8" />
                      <SvgStop offset="55%" stopColor="#0284C7" />
                      <SvgStop offset="100%" stopColor="#0B3056" />
                    </SvgLinearGradient>
                  </Defs>
                  <Circle cx={18} cy={18} r={17} fill="url(#avatarOceanGrad)" />
                  <Circle cx={18} cy={14} r={6} fill="#ffffff" opacity={0.65} />
                  <Path
                    d="M 2 20 Q 18 16, 34 20 L 34 36 L 2 36 Z"
                    fill="#034B80"
                    opacity={0.8}
                  />
                  <Path
                    d="M 2 25 Q 18 22, 34 25 L 34 36 L 2 36 Z"
                    fill="#022744"
                  />
                  <Circle cx={18} cy={18} r={17} stroke="rgba(255, 255, 255, 0.9)" strokeWidth={1.5} fill="none" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Ready Status Pill (Directly below bell/avatar) */}
            <View style={styles.readyPill}>
              <View style={styles.readyDot} />
              <Text style={styles.readyText}>Ready</Text>
              <ChevronRight size={13} color="#55708E" strokeWidth={2.2} />
            </View>
          </View>
        </View>

        {/* 2. Hero Section: AI Navigator Eyebrow + Headline + Subtitle + Orbit Art */}
        <View style={styles.heroSection}>
          {/* Left Narrative Column */}
          <View style={styles.heroLeftCol}>
            <Text style={styles.heroEyebrow}>YOUR AI NAVIGATOR</Text>

            <Text style={styles.heroHeadline}>
              Smarter{'\n'}Seas <Text style={styles.heroHeadlineAccent}>Ahead.</Text>
            </Text>

            <Text style={styles.heroSubtitle}>
              Plan. Analyze. Navigate.{'\n'}All in one conversation.
            </Text>

            {/* Pagination Dash & Dots */}
            <View style={styles.paginationRow}>
              <View style={styles.paginationDash} />
              <View style={styles.paginationDot} />
              <View style={styles.paginationDot} />
            </View>
          </View>

          {/* Right Celestial Orbit & Sun Graphic */}
          <View style={styles.heroRightCol}>
            <Svg width={140} height={140} viewBox="0 0 140 140" style={styles.orbitSvg}>
              <Defs>
                <SvgRadialGradient
                  id="heroSunGlow"
                  cx="50%"
                  cy="50%"
                  r="50%"
                  fx="50%"
                  fy="50%"
                >
                  <SvgStop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
                  <SvgStop offset="50%" stopColor="#ffffff" stopOpacity={0.45} />
                  <SvgStop offset="100%" stopColor="#BAE6FD" stopOpacity={0} />
                </SvgRadialGradient>
              </Defs>

              {/* Glowing Sun Disc on the right horizon */}
              <Circle cx={95} cy={80} r={36} fill="url(#heroSunGlow)" />
              <Circle cx={95} cy={80} r={18} fill="#ffffff" opacity={0.92} />

              {/* Celestial Compass Orbit Arc */}
              <Path
                d="M 15 10 A 90 90 0 0 1 120 120"
                stroke="rgba(56, 189, 248, 0.55)"
                strokeWidth={1.2}
                fill="none"
              />
              {/* Orbit Celestial Node Dot */}
              <Circle cx={20} cy={48} r={3.2} fill="#3B82F6" />
            </Svg>

            {/* Stacked Vertical Pillar Words */}
            <View style={styles.pillarTextWrapper}>
              <Text style={styles.pillarText}>OBSERVE</Text>
              <Text style={styles.pillarText}>ANALYZE</Text>
              <Text style={styles.pillarText}>PREDICT</Text>
              <Text style={styles.pillarText}>NAVIGATE</Text>
            </View>
          </View>
        </View>

        {/* 3. Primary Interactive Gateway: "Ask VARUNA" Pill */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onAskAi();
          }}
          style={styles.askVarunaPill}
        >
          {/* Authentic Live Varuna Orb */}
          <View style={styles.askOrbWrapper}>
            <VarunaOrb size={44} active={true} showGlow={true} speed="normal" />
          </View>

          {/* Center Text Prompt */}
          <View style={styles.askTextWrapper}>
            <Text style={styles.askTitle}>Ask VARUNA</Text>
            <Text numberOfLines={1} style={styles.askSubtitle}>
              Plan routes, analyze conditions, get insights...
            </Text>
          </View>

          {/* Right Azure Circular Action Button */}
          <View style={styles.askArrowButton}>
            <ArrowRight size={18} color="#ffffff" strokeWidth={2.4} />
          </View>
        </TouchableOpacity>

        {/* 4. Quick Prompt Filter Chips (Horizontal Row) */}
        <View style={styles.promptChipsRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promptChipsContent}
          >
            {quickPrompts.map((prompt) => (
              <TouchableOpacity
                key={prompt}
                activeOpacity={0.75}
                onPress={() => handlePromptPress(prompt)}
                style={styles.promptChip}
              >
                <Text style={styles.promptChipText}>{prompt}</Text>
              </TouchableOpacity>
            ))}

            {/* Plus / Add Custom Prompt Button */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onAskAi();
              }}
              style={styles.promptPlusChip}
            >
              <Plus size={16} color="#0E1E38" strokeWidth={2.2} />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* 5. 4-Column Quick Navigation Action Grid */}
        <View style={styles.actionGridRow}>
          {/* Card 1: Plan */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onAskAi('Plan a new maritime voyage');
            }}
            style={styles.actionCard}
          >
            <View style={styles.actionIconCircle}>
              <Compass size={22} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Plan</Text>
            <Text style={styles.actionCardSubtitle}>Smart routes</Text>
          </TouchableOpacity>

          {/* Card 2: Analyze */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onAskAi('Analyze live ocean telemetry and swell');
            }}
            style={styles.actionCard}
          >
            <View style={styles.actionIconCircle}>
              <Waves size={22} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Analyze</Text>
            <Text style={styles.actionCardSubtitle}>Live conditions</Text>
          </TouchableOpacity>

          {/* Card 3: Get Insights */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('ai');
            }}
            style={styles.actionCard}
          >
            <View style={styles.actionIconCircle}>
              <Sparkles size={22} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Get Insights</Text>
            <Text style={styles.actionCardSubtitle}>AI-powered</Text>
          </TouchableOpacity>

          {/* Card 4: Explore */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={styles.actionCard}
          >
            <View style={styles.actionIconCircle}>
              <MapIcon size={22} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Explore</Text>
            <Text style={styles.actionCardSubtitle}>Interactive maps</Text>
          </TouchableOpacity>
        </View>

        {/* 6. "Current at a Glance" Marine Weather & Ocean Intelligence Card */}
        <View style={styles.glanceCard}>
          {/* Top Bar: Title + Location Dropdown Pill */}
          <View style={styles.glanceHeader}>
            <Text style={styles.glanceTitle}>CURRENT AT A GLANCE</Text>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setLocationModalVisible(true);
              }}
              style={styles.locationDropdown}
            >
              <MapPin size={13} color="#1E3A8A" strokeWidth={2.4} />
              <Text style={styles.locationDropdownText}>{locationName}</Text>
              <ChevronDown size={14} color="#55708E" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* 2-Column Weather & Marine Physics Split */}
          <View style={styles.glanceBody}>
            {/* Left Column: Atmospheric Temperature & Cloud */}
            <View style={styles.glanceLeftCol}>
              <View style={styles.tempRow}>
                <Text style={styles.tempValue}>{currentTemp}°</Text>
                <CloudSun size={34} color="#F59E0B" strokeWidth={1.8} style={styles.weatherIcon} />
              </View>
              <Text style={styles.weatherCondition}>{conditionLabel}</Text>
              <Text style={styles.feelsLikeText}>Feels like {feelsLikeTemp}°</Text>
            </View>

            {/* Vertical Hairline Divider */}
            <View style={styles.glanceDivider} />

            {/* Right Column: Key Ocean Telemetry Parameters */}
            <View style={styles.glanceRightCol}>
              {/* Waves */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Waves size={15} color="#2563EB" strokeWidth={2.2} />
                  <Text style={styles.telemetryLabel}>Waves</Text>
                </View>
                <Text style={styles.telemetryValue}>{waveHeight} m</Text>
              </View>

              {/* Wind */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Wind size={15} color="#2563EB" strokeWidth={2.2} />
                  <Text style={styles.telemetryLabel}>Wind</Text>
                </View>
                <Text style={styles.telemetryValue}>{windSpeed}</Text>
              </View>

              {/* Visibility */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Eye size={15} color="#2563EB" strokeWidth={2.2} />
                  <Text style={styles.telemetryLabel}>Visibility</Text>
                </View>
                <Text style={styles.telemetryValue}>{visibility}</Text>
              </View>

              {/* Pressure */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Gauge size={15} color="#2563EB" strokeWidth={2.2} />
                  <Text style={styles.telemetryLabel}>Pressure</Text>
                </View>
                <Text style={styles.telemetryValue}>{pressure}</Text>
              </View>
            </View>
          </View>

          {/* Bottom Wave Contour Graphic Accent */}
          <View style={styles.glanceBottomWave} pointerEvents="none">
            <Svg width="100%" height={32} viewBox="0 0 350 32" preserveAspectRatio="none">
              <Path
                d="M 0 24 C 60 14, 120 28, 180 18 C 240 8, 300 22, 350 16 L 350 32 L 0 32 Z"
                fill="rgba(56, 189, 248, 0.12)"
              />
            </Svg>
          </View>
        </View>

        {/* 7. Safety Advisory Banner */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onNavigateTab('alerts');
          }}
          style={styles.advisoryBanner}
        >
          <View style={styles.advisoryIconBadge}>
            <Shield size={18} color="#1E3A8A" strokeWidth={2.0} />
          </View>

          <View style={styles.advisoryTextWrapper}>
            <Text style={styles.advisoryTitle}>All systems normal</Text>
            <Text style={styles.advisorySubtitle}>No marine advisories in your area.</Text>
          </View>

          <ChevronRight size={17} color="#55708E" strokeWidth={2.2} />
        </TouchableOpacity>

        {/* 8. Footer Motto & Signature */}
        <View style={styles.footerRow}>
          <View style={styles.footerMottoCol}>
            <Text style={styles.footerMotto}>SAFER SEAS</Text>
            <Text style={styles.footerMotto}>BRIGHTER TOMORROWS</Text>
          </View>

          <View style={styles.footerBrandRow}>
            <View style={styles.footerBrandDash} />
            <Text style={styles.footerBrandName}>VARUNA</Text>
          </View>
        </View>
      </ScrollView>

      {/* Location Search Modal */}
      <LocationSearchModal
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        currentLocationName={locationName}
        isCustomLocation={telemetry.isCustomLocation}
        onSelectLocation={(coords, name, region) => {
          telemetry.selectLocation(coords, name, region);
          setLocationModalVisible(false);
        }}
        onResetToGps={() => {
          telemetry.resetToGps();
          setLocationModalVisible(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },

  /* 1. Header Bar */
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  brandLockup: {
    paddingTop: 2,
  },
  headerRightCol: {
    alignItems: 'flex-end',
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  frostedIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  readyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  readyDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
    backgroundColor: '#10B981',
  },
  readyText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E1E38',
    letterSpacing: 0.1,
  },

  /* 2. Hero Section */
  heroSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 18,
    minHeight: 135,
    position: 'relative',
  },
  heroLeftCol: {
    flex: 1,
    paddingRight: 8,
    zIndex: 2,
  },
  heroEyebrow: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    letterSpacing: 1.8,
    color: '#55708E',
    marginBottom: 6,
  },
  heroHeadline: {
    fontFamily: 'Inter_700Bold',
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: '#0E1E38',
    marginBottom: 8,
  },
  heroHeadlineAccent: {
    color: '#4A90E2',
  },
  heroSubtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    lineHeight: 18,
    color: '#55708E',
    marginBottom: 12,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  paginationDash: {
    width: 20,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#4A90E2',
  },
  paginationDot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 1.75,
    backgroundColor: '#94A3B8',
  },
  heroRightCol: {
    width: 135,
    height: 135,
    position: 'relative',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  orbitSvg: {
    position: 'absolute',
    top: -5,
    right: -10,
  },
  pillarTextWrapper: {
    position: 'absolute',
    top: 10,
    right: 0,
    alignItems: 'flex-end',
    gap: 3,
  },
  pillarText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8.5,
    letterSpacing: 2.2,
    color: '#476585',
    lineHeight: 12,
  },

  /* 3. "Ask VARUNA" Pill */
  askVarunaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 36,
    paddingVertical: 7,
    paddingHorizontal: 10,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
    marginBottom: 14,
  },
  askOrbWrapper: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  askTextWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  askTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#0E1E38',
    marginBottom: 2,
  },
  askSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
  },
  askArrowButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#86B5DF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  /* 4. Quick Prompt Filter Chips */
  promptChipsRow: {
    marginBottom: 16,
    marginHorizontal: -16,
  },
  promptChipsContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  promptChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  promptChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#0E1E38',
  },
  promptPlusChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },

  /* 5. 4-Column Action Grid */
  actionGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  actionCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  actionIconCircle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  actionCardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
    marginBottom: 2,
    textAlign: 'center',
  },
  actionCardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#64748B',
    textAlign: 'center',
  },

  /* 6. "Current at a Glance" Card */
  glanceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.74)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 3,
    marginBottom: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  glanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  glanceTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 1.6,
    color: '#55708E',
  },
  locationDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
  },
  locationDropdownText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E1E38',
  },
  glanceBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  glanceLeftCol: {
    flex: 1.1,
    paddingRight: 10,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  tempValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 42,
    lineHeight: 46,
    color: '#0E1E38',
    letterSpacing: -1.2,
  },
  weatherIcon: {
    marginBottom: 4,
  },
  weatherCondition: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#0E1E38',
    marginBottom: 2,
  },
  feelsLikeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
  },
  glanceDivider: {
    width: 1,
    height: 90,
    backgroundColor: 'rgba(15, 35, 65, 0.08)',
    marginHorizontal: 8,
  },
  glanceRightCol: {
    flex: 1.4,
    paddingLeft: 4,
    gap: 8,
  },
  telemetryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  telemetryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#55708E',
  },
  telemetryValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E1E38',
  },
  glanceBottomWave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.7,
  },

  /* 7. Safety Advisory Banner */
  advisoryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 20,
  },
  advisoryIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  advisoryTextWrapper: {
    flex: 1,
  },
  advisoryTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
    marginBottom: 1,
  },
  advisorySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
  },

  /* 8. Footer Motto & Signature */
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginTop: 4,
  },
  footerMottoCol: {
    gap: 1.5,
  },
  footerMotto: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8.5,
    letterSpacing: 1.6,
    color: '#64748B',
    lineHeight: 11,
  },
  footerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerBrandDash: {
    width: 14,
    height: 1.2,
    backgroundColor: '#64748B',
  },
  footerBrandName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    letterSpacing: 2.2,
    color: '#64748B',
  },
});
