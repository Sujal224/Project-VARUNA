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

/**
 * Ultra-luxury procedural vector Sun & Cloud weather illustration
 * Matches Apple Weather design aesthetics without using raster images.
 */
const WeatherSunCloud: React.FC<{ size?: number }> = ({ size = 40 }) => {
  return (
    <Svg width={size} height={size * 0.82} viewBox="0 0 46 38">
      <Defs>
        <SvgRadialGradient id="weatherSunGrad" cx="50%" cy="50%" r="50%">
          <SvgStop offset="0%" stopColor="#FFFBEB" />
          <SvgStop offset="45%" stopColor="#FBBF24" />
          <SvgStop offset="100%" stopColor="#F59E0B" />
        </SvgRadialGradient>
        <SvgLinearGradient id="weatherCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <SvgStop offset="0%" stopColor="#FFFFFF" />
          <SvgStop offset="65%" stopColor="#F1F6FD" />
          <SvgStop offset="100%" stopColor="#C7DCF5" />
        </SvgLinearGradient>
      </Defs>
      {/* Sun glow & core peeking from behind the cloud */}
      <Circle cx={17} cy={16} r={10.5} fill="url(#weatherSunGrad)" />
      {/* Sun rays */}
      <Path
        d="M 17 2 L 17 0.5 M 7 6 L 5.8 4.8 M 27 6 L 28.2 4.8 M 3 16 L 1.5 16 M 4 24 L 2.8 25.2"
        stroke="#F59E0B"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      {/* Puffy 3D-styled volumetric cloud in foreground */}
      <Path
        d="M 15 32 L 35 32 C 39.4 32, 43 28.4, 43 24 C 43 19.9, 39.9 16.5, 35.8 16.1 C 35 10.6, 30.3 6.5, 24.5 6.5 C 19.7 6.5, 15.6 9.6, 14.1 14 C 10.1 14.5, 7 17.9, 7 22 C 7 27.5, 11.5 32, 15 32 Z"
        fill="url(#weatherCloudGrad)"
        stroke="rgba(255, 255, 255, 0.95)"
        strokeWidth={1}
      />
    </Svg>
  );
};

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
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 4;

  const telemetry = useLiveTelemetry();
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  // Live telemetry fallbacks matching the daylight design reference
  const currentTemp = telemetry.weather?.current?.temperature_c != null
    ? Math.round(telemetry.weather.current.temperature_c)
    : 29;
  const feelsLikeTemp = currentTemp + 1;
  const conditionLabel = telemetry.weather?.current?.condition_text ?? 'Favorable Coastal Conditions';
  const waveHeight = telemetry.conditions?.wave_height != null
    ? telemetry.conditions.wave_height.toFixed(1)
    : '1.2';
  const windSpeed = telemetry.conditions?.wave_speed != null
    ? `${Math.round(telemetry.conditions.wave_speed)} km/h ESE`
    : '14 km/h ESE';
  const visibility = telemetry.weather?.current?.visibility_km != null
    ? `${telemetry.weather.current.visibility_km} km`
    : '18 km';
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
      {/* Main Single-Screen Fluid Content */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding, paddingBottom: Platform.OS === 'ios' ? 116 : 106 },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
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
              taglineOffsetLeft={8}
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
                <Svg width={38} height={38} viewBox="0 0 34 34">
                  <Defs>
                    <SvgLinearGradient id="avatarOceanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <SvgStop offset="0%" stopColor="#93C5FD" />
                      <SvgStop offset="45%" stopColor="#38BDF8" />
                      <SvgStop offset="55%" stopColor="#0284C7" />
                      <SvgStop offset="100%" stopColor="#0B3056" />
                    </SvgLinearGradient>
                  </Defs>
                  <Circle cx={17} cy={17} r={16} fill="url(#avatarOceanGrad)" />
                  <Circle cx={17} cy={13} r={5.5} fill="#ffffff" opacity={0.65} />
                  <Path
                    d="M 2 19 Q 17 15, 32 19 L 32 34 L 2 34 Z"
                    fill="#034B80"
                    opacity={0.8}
                  />
                  <Path
                    d="M 2 24 Q 17 21, 32 24 L 32 34 L 2 34 Z"
                    fill="#022744"
                  />
                  <Circle cx={17} cy={17} r={16} stroke="rgba(255, 255, 255, 0.9)" strokeWidth={1.4} fill="none" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Ready Status Pill (Directly below bell/avatar) */}
            <View style={styles.readyPill}>
              <View style={styles.readyDot} />
              <Text style={styles.readyText}>Ready</Text>
              <ChevronRight size={12} color="#55708E" strokeWidth={2.2} />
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

          {/* Right Celestial Orbit Graphic */}
          <View style={styles.heroRightCol}>
            <Svg width={130} height={110} viewBox="0 0 130 110" style={styles.orbitSvg}>
              {/* Celestial Compass Orbit Arc framing horizon sun */}
              <Path
                d="M 10 75 A 72 72 0 0 1 122 28"
                stroke="rgba(56, 189, 248, 0.55)"
                strokeWidth={1.4}
                fill="none"
              />
              {/* Orbit Celestial Node Dot */}
              <Circle cx={10} cy={75} r={3.2} fill="#2563EB" />
            </Svg>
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
            <VarunaOrb size={46} active={true} showGlow={true} speed="normal" />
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
              <Plus size={15} color="#0E1E38" strokeWidth={2.2} />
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
              <MapPin size={12} color="#1E3A8A" strokeWidth={2.4} />
              <Text style={styles.locationDropdownText}>{locationName}</Text>
              <ChevronDown size={12} color="#55708E" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* 2-Column Weather & Marine Physics Split */}
          <View style={styles.glanceBody}>
            {/* Left Column: Atmospheric Temperature & Cloud */}
            <View style={styles.glanceLeftCol}>
              <View style={styles.tempRow}>
                <Text style={styles.tempValue}>{currentTemp}°</Text>
                <WeatherSunCloud size={38} />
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
                  <Waves size={14} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Waves</Text>
                </View>
                <Text style={styles.telemetryValue}>{waveHeight} m</Text>
              </View>

              {/* Wind */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Wind size={14} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Wind</Text>
                </View>
                <Text style={styles.telemetryValue}>{windSpeed}</Text>
              </View>

              {/* Visibility */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Eye size={14} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Visibility</Text>
                </View>
                <Text style={styles.telemetryValue}>{visibility}</Text>
              </View>

              {/* Pressure */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Gauge size={14} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Pressure</Text>
                </View>
                <Text style={styles.telemetryValue}>{pressure}</Text>
              </View>
            </View>
          </View>

          {/* Bottom Wave Contour Graphic Accent */}
          <View style={styles.glanceBottomWave} pointerEvents="none">
            <Svg width="100%" height={24} viewBox="0 0 350 24" preserveAspectRatio="none">
              <Path
                d="M 0 16 C 60 10, 120 20, 180 12 C 240 6, 300 16, 350 11 L 350 24 L 0 24 Z"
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
            <Shield size={16} color="#1E3A8A" strokeWidth={2.0} />
          </View>

          <View style={styles.advisoryTextWrapper}>
            <Text style={styles.advisoryTitle}>All systems normal</Text>
            <Text style={styles.advisorySubtitle}>No marine advisories in your area.</Text>
          </View>

          <ChevronRight size={15} color="#55708E" strokeWidth={2.2} />
        </TouchableOpacity>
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
    marginBottom: 12,
  },
  brandLockup: {
    paddingTop: 1,
  },
  headerRightCol: {
    alignItems: 'flex-end',
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  frostedIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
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
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  readyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.76)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    marginTop: 3,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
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
    marginTop: 2,
    marginBottom: 14,
    minHeight: 110,
    position: 'relative',
  },
  heroLeftCol: {
    flex: 1,
    paddingRight: 6,
    zIndex: 2,
  },
  heroEyebrow: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 2.2,
    color: '#55708E',
    marginBottom: 4,
  },
  heroHeadline: {
    fontFamily: 'Inter_700Bold',
    fontSize: 35,
    lineHeight: 39,
    letterSpacing: -0.9,
    color: '#0E1E38',
    marginBottom: 5,
  },
  heroHeadlineAccent: {
    color: '#4A90E2',
  },
  heroSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    lineHeight: 19,
    color: '#55708E',
    marginBottom: 10,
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
    backgroundColor: '#A0B4C8',
  },
  heroRightCol: {
    width: 130,
    height: 110,
    position: 'relative',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  orbitSvg: {
    position: 'absolute',
    top: 0,
    right: -4,
  },

  /* 3. "Ask VARUNA" Pill */
  askVarunaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 35,
    height: 70,
    paddingHorizontal: 12,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
    marginBottom: 14,
  },
  askOrbWrapper: {
    width: 48,
    height: 48,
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
    fontSize: 16,
    color: '#0E1E38',
    marginBottom: 2,
  },
  askSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#55708E',
  },
  askArrowButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#4A90E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  /* 4. Quick Prompt Filter Chips */
  promptChipsRow: {
    marginBottom: 14,
    marginHorizontal: -16,
  },
  promptChipsContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  promptChip: {
    height: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 17,
    paddingHorizontal: 16,
    paddingVertical: 6,
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  promptChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#132847',
  },
  promptPlusChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },

  /* 5. 4-Column Action Grid */
  actionGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  actionCard: {
    flex: 1,
    height: 98,
    minHeight: 98,
    backgroundColor: 'rgba(255, 255, 255, 0.76)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 22,
    paddingVertical: 12,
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
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  actionCardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    marginBottom: 2,
    textAlign: 'center',
  },
  actionCardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#55708E',
    textAlign: 'center',
  },

  /* 6. "Current at a Glance" Card */
  glanceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.80)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
    marginBottom: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  glanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  glanceTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    letterSpacing: 2.0,
    color: '#55708E',
  },
  locationDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.70)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 13,
    paddingHorizontal: 10,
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
    paddingRight: 6,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  tempValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 44,
    lineHeight: 48,
    color: '#0E1E38',
    letterSpacing: -1.2,
  },
  weatherCondition: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    lineHeight: 17,
    color: '#0E1E38',
    marginTop: 4,
    marginBottom: 2,
    maxWidth: 135,
  },
  feelsLikeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#55708E',
  },
  glanceDivider: {
    width: 1,
    height: 82,
    backgroundColor: 'rgba(15, 35, 65, 0.09)',
    marginHorizontal: 14,
  },
  glanceRightCol: {
    flex: 1.4,
    paddingLeft: 2,
    gap: 4,
  },
  telemetryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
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
    fontSize: 12,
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
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 16,
  },
  advisoryIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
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
    color: '#55708E',
  },
});
