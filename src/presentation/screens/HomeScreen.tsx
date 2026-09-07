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
  User,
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
import { DaylightGlassSurface } from '../components/common/DaylightGlassSurface';

/**
 * Ultra-luxury procedural vector Sun & Cloud weather illustration
 * Matches Apple Weather design aesthetics without using raster images.
 */
const WeatherSunCloud: React.FC<{ size?: number }> = ({ size = 36 }) => {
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
  const { width, height } = useWindowDimensions();

  const isCompact = height < 740;
  const isMicro = height < 580; // extreme small window fallback

  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + (isCompact ? 2 : 4);
  const bottomNavClearance = Platform.OS === 'ios' ? 96 : 88;

  const cardGap = isCompact ? 10 : 12;
  const headerGap = isCompact ? 6 : 8;
  const greetingBottomGap = isCompact ? 22 : 36;
  const bottomLift = isCompact ? 10 : 14;
  const actionCardHeight = isCompact ? 96 : (height >= 800 ? 102 : 98);

  const telemetry = useLiveTelemetry();
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  // Live telemetry fallbacks matching master daylight design reference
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
    { label: 'Plan Voyage', query: 'Plan a voyage' },
    { label: 'Live Seas', query: 'Check sea conditions' },
    { label: 'Routes', query: 'Compare routes' },
  ];

  const handlePromptPress = (prompt: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAskAi(prompt);
  };

  return (
    <View style={[styles.rootContainer, Platform.OS === 'web' && ({ overflow: 'hidden', maxHeight: '100vh' } as any)]}>
      {/* Main Single-Screen Fluid Content */}
      <ScrollView
        style={[styles.scrollContainer, Platform.OS === 'web' && ({ overflow: 'hidden' } as any)]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: topPadding,
            paddingBottom: bottomNavClearance + bottomLift,
          },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={isMicro}
        bounces={false}
        overScrollMode="never"
      >
        {/* 1. Header Bar: Brand Wordmark (Left) + Bell & Avatar (Right) */}
        <View style={styles.headerBar}>
          <View style={styles.brandLockup}>
            <VarunaWordmark
              variant="typography"
              scale={1.0}
              color="#0E1E38"
              subtextColor="#55708E"
              glow={false}
              showWaveGlyph={true}
            />
          </View>

          <View style={styles.headerRightCol}>
            {/* Frosted Bell Notification Pill */}
            <TouchableOpacity
              accessibilityLabel="Notifications"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('alerts');
              }}
              style={styles.frostedIconButton}
            >
              <Bell size={17} color="#0E1E38" strokeWidth={2.0} />
            </TouchableOpacity>

            {/* Frosted Profile Button */}
            <TouchableOpacity
              accessibilityLabel="User Profile"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('profile');
              }}
              style={styles.frostedIconButton}
            >
              <User size={18} color="#0E1E38" strokeWidth={2.0} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dynamic Sky Spacer: Expands to position greeting lower, closer to prompt bar */}
        <View style={styles.skySpacerTop} />

        {/* 2. Morning Caption Greeting: Styled exactly like master "Smarter Seas Ahead." reference */}
        <View style={[styles.morningSection, { marginBottom: greetingBottomGap }]}>
          <View style={styles.morningLeftCol}>
            <Text style={styles.morningEyebrow}>YOUR AI NAVIGATOR</Text>

            <Text style={styles.morningTitle}>
              Good Morning,{'\n'}
              <Text style={styles.morningTitleAccent}>Captain.</Text>
            </Text>

            <Text numberOfLines={1} style={styles.morningSubtitle}>
              Clear skies & calm coastal swell today
            </Text>

            {/* Master Reference 3-Dash Pagination Indicator */}
            <View style={styles.sliderPillsRow}>
              <View style={styles.sliderPillActive} />
              <View style={styles.sliderDot} />
              <View style={styles.sliderDot} />
            </View>
          </View>

          {/* Right Column Spacer for Background Sun & Orbit Art */}
          <View style={styles.heroRightCol} pointerEvents="none" />
        </View>

        {/* Bottom Deck: 4 interactive cards anchored downward close to bottom nav bar */}
        <View style={styles.bottomDeck}>
          {/* 3. Primary Interactive Gateway: Ask VARUNA Pill + Quick Prompts */}
          <View style={[styles.askGroup, { marginBottom: cardGap }]}>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onAskAi();
            }}
            style={styles.askVarunaPill}
          >
            <DaylightGlassSurface borderRadius={34} intensity={55} tone="card" />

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

          {/* Quick Prompt Filter Chips */}
          <View style={styles.promptChipsRow}>
            {quickPrompts.map((item) => (
              <TouchableOpacity
                key={item.label}
                activeOpacity={0.75}
                onPress={() => handlePromptPress(item.query)}
                style={styles.promptChip}
              >
                <DaylightGlassSurface borderRadius={17} intensity={45} tone="chip" showSpecular={true} />
                <Text numberOfLines={1} style={styles.promptChipText}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Plus / Add Custom Prompt Button */}
            <TouchableOpacity
              accessibilityLabel="Add custom prompt"
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onAskAi();
              }}
              style={styles.promptPlusChip}
            >
              <DaylightGlassSurface borderRadius={17} intensity={45} tone="chip" showSpecular={true} />
              <Plus size={15} color="#0E1E38" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. 4-Column Quick Navigation Action Grid */}
        <View style={[styles.actionGridRow, { marginBottom: cardGap }]}>
          {/* Card 1: Plan */}
          <TouchableOpacity
            accessibilityLabel="Plan smart routes"
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onAskAi('Plan a new maritime voyage');
            }}
            style={[styles.actionCard, { height: actionCardHeight }]}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 70 : 45}
              tone="liquid-glass"
            />
            <View style={styles.actionIconCircle}>
              <Compass size={21} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Plan</Text>
            <Text numberOfLines={1} style={styles.actionCardSubtitle}>Smart routes</Text>
          </TouchableOpacity>

          {/* Card 2: Analyze */}
          <TouchableOpacity
            accessibilityLabel="Analyze live conditions"
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onAskAi('Analyze live ocean telemetry and swell');
            }}
            style={[styles.actionCard, { height: actionCardHeight }]}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 70 : 45}
              tone="liquid-glass"
            />
            <View style={styles.actionIconCircle}>
              <Waves size={21} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Analyze</Text>
            <Text numberOfLines={1} style={styles.actionCardSubtitle}>Live seas</Text>
          </TouchableOpacity>

          {/* Card 3: Get Insights */}
          <TouchableOpacity
            accessibilityLabel="Get AI-powered insights"
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('ai');
            }}
            style={[styles.actionCard, { height: actionCardHeight }]}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 70 : 45}
              tone="liquid-glass"
            />
            <View style={styles.actionIconCircle}>
              <Sparkles size={21} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Insights</Text>
            <Text numberOfLines={1} style={styles.actionCardSubtitle}>AI-powered</Text>
          </TouchableOpacity>

          {/* Card 4: Explore */}
          <TouchableOpacity
            accessibilityLabel="Explore interactive maps"
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={[styles.actionCard, { height: actionCardHeight }]}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 70 : 45}
              tone="liquid-glass"
            />
            <View style={styles.actionIconCircle}>
              <MapIcon size={21} color="#2563EB" strokeWidth={2.0} />
            </View>
            <Text style={styles.actionCardTitle}>Explore</Text>
            <Text numberOfLines={1} style={styles.actionCardSubtitle}>Live charts</Text>
          </TouchableOpacity>
        </View>

        {/* 5. "Current at a Glance" Marine Weather & Ocean Intelligence Card */}
        <View style={[styles.glanceCard, { marginBottom: cardGap }]}>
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
              <MapPin size={11.5} color="#1E3A8A" strokeWidth={2.4} />
              <Text numberOfLines={1} style={styles.locationDropdownText}>{locationName}</Text>
              <ChevronDown size={11.5} color="#55708E" strokeWidth={2.2} />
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
              <Text numberOfLines={2} style={styles.weatherCondition}>
                {conditionLabel}
              </Text>
              <Text style={styles.feelsLikeText}>
                Feels like {feelsLikeTemp}°
              </Text>
            </View>

            {/* Vertical Hairline Divider */}
            <View style={styles.glanceDivider} />

            {/* Right Column: Key Ocean Telemetry Parameters */}
            <View style={styles.glanceRightCol}>
              {/* Waves */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Waves size={13.5} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Waves</Text>
                </View>
                <Text style={styles.telemetryValue}>{waveHeight} m</Text>
              </View>

              {/* Wind */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Wind size={13.5} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Wind</Text>
                </View>
                <Text numberOfLines={1} style={styles.telemetryValue}>{windSpeed}</Text>
              </View>

              {/* Visibility */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Eye size={13.5} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Visibility</Text>
                </View>
                <Text style={styles.telemetryValue}>{visibility}</Text>
              </View>

              {/* Pressure */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLabelRow}>
                  <Gauge size={13.5} color="#2563EB" strokeWidth={2.0} />
                  <Text style={styles.telemetryLabel}>Pressure</Text>
                </View>
                <Text style={styles.telemetryValue}>{pressure}</Text>
              </View>
            </View>
          </View>

          {/* Bottom Wave Contour Graphic Accent */}
          <View style={styles.glanceBottomWave} pointerEvents="none">
            <Svg width="100%" height={20} viewBox="0 0 350 20" preserveAspectRatio="none">
              <Path
                d="M 0 12 C 60 6, 120 17, 180 10 C 240 5, 300 14, 350 9 L 350 20 L 0 20 Z"
                fill="rgba(56, 189, 248, 0.12)"
              />
            </Svg>
          </View>
        </View>

        {/* 6. Safety Advisory Banner */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onNavigateTab('alerts');
          }}
          style={styles.advisoryBanner}
        >
          <DaylightGlassSurface borderRadius={22} intensity={55} tone="card" />
          <View style={styles.advisoryIconBadge}>
            <Shield size={16} color="#1D4ED8" strokeWidth={2.2} />
          </View>

          <View style={styles.advisoryTextWrapper}>
            <Text style={styles.advisoryTitle}>All systems normal</Text>
            <Text numberOfLines={1} style={styles.advisorySubtitle}>
              No marine advisories in your area.
            </Text>
          </View>

          <ChevronRight size={16} color="#55708E" strokeWidth={2.2} />

          {/* Bottom Wave Contour Graphic Accent matching master reference */}
          <View style={styles.advisoryBottomWave} pointerEvents="none">
            <Svg width="100%" height={22} viewBox="0 0 350 22" preserveAspectRatio="none">
              <Path
                d="M 0 16 C 80 8, 160 20, 240 10 C 290 5, 320 14, 350 8 L 350 22 L 0 22 Z"
                fill="rgba(56, 189, 248, 0.14)"
              />
            </Svg>
          </View>
        </TouchableOpacity>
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
  width: '100%',
  maxWidth: 440,
  alignSelf: 'center',
  flexGrow: 1,
},
skySpacerTop: {
  flex: 1,
  minHeight: 16,
},
bottomDeck: {
  width: '100%',
},

/* 1. Header Bar */
headerBar: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  width: '100%',
},
  brandLockup: {
    paddingTop: 1,
  },
  headerRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  frostedIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },

  /* 2. Morning Caption Section (Matching Master "Smarter Seas Ahead." Typography) */
  morningSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    position: 'relative',
    width: '100%',
  },
  morningLeftCol: {
    flex: 1,
    paddingRight: 6,
    zIndex: 2,
  },
  morningEyebrow: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    letterSpacing: 2.2,
    color: '#55708E',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  morningTitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
    marginBottom: 4,
  },
  morningTitleAccent: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
  },
  morningSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: '#55708E',
  },
  sliderPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 7,
  },
  sliderPillActive: {
    width: 18,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: '#4B88BA',
  },
  sliderDot: {
    width: 3.5,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: 'rgba(75, 136, 186, 0.38)',
  },
  heroRightCol: {
    width: 95,
    height: 52,
    position: 'relative',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  /* 3. "Ask VARUNA" Gateway Group */
  askGroup: {
    width: '100%',
    gap: 8,
  },
  askVarunaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    borderTopColor: '#ffffff',
    borderRadius: 34,
    height: 68,
    paddingHorizontal: 14,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  askOrbWrapper: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    zIndex: 2,
  },
  askTextWrapper: {
    flex: 1,
    justifyContent: 'center',
    zIndex: 2,
  },
  askTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15.5,
    color: '#0E1E38',
    marginBottom: 2,
  },
  askSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#55708E',
  },
  askArrowButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#4A90E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    zIndex: 2,
  },

  /* 4. Quick Prompt Filter Chips */
  promptChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    width: '100%',
  },
  promptChip: {
    flex: 1,
    height: 32,
    backgroundColor: 'transparent',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderTopColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  promptChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#0E1E38',
    letterSpacing: -0.1,
    zIndex: 2,
    textAlign: 'center',
  },
  promptPlusChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'transparent',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
  },

  /* 5. 4-Column Action Grid */
  actionGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 7,
  },
  actionCard: {
    flex: 1,
    height: 104,
    backgroundColor: 'transparent',
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(238, 246, 255, 0.90)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    zIndex: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  actionCardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 15,
    color: '#0E1E38',
    marginBottom: 2,
    textAlign: 'center',
    letterSpacing: -0.1,
    zIndex: 2,
  },
  actionCardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    lineHeight: 12,
    color: '#55708E',
    textAlign: 'center',
    letterSpacing: 0,
    zIndex: 2,
  },

  /* 6. "Current at a Glance" Card */
  glanceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  glanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 9,
  },
  glanceTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    letterSpacing: 2.0,
    color: '#55708E',
  },
  locationDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  locationDropdownText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0E1E38',
    maxWidth: 125,
  },
  glanceBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  glanceLeftCol: {
    flex: 1.18,
    paddingRight: 6,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 3,
  },
  tempValue: {
    fontFamily: 'Inter_500Medium',
    fontSize: 38,
    lineHeight: 42,
    color: '#0E1E38',
    letterSpacing: -0.8,
  },
  weatherCondition: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 15.5,
    color: '#0E1E38',
    marginTop: 2,
    marginBottom: 2,
  },
  feelsLikeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#55708E',
  },
  glanceDivider: {
    width: 1,
    height: 72,
    backgroundColor: 'rgba(15, 35, 65, 0.09)',
    marginHorizontal: 12,
  },
  glanceRightCol: {
    flex: 1.35,
    paddingLeft: 2,
    gap: 4,
  },
  telemetryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2.5,
  },
  telemetryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#55708E',
  },
  telemetryValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E1E38',
    maxWidth: 120,
  },
  glanceBottomWave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.65,
  },

  /* 7. Safety Advisory Banner */
  advisoryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    borderTopColor: '#ffffff',
    borderRadius: 22,
    marginHorizontal: -4,
    paddingVertical: 13,
    paddingHorizontal: 16,
    shadowColor: '#0E2E52',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  advisoryBottomWave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.75,
  },
  advisoryIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  advisoryTextWrapper: {
    flex: 1,
  },
  advisoryTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
    marginBottom: 1,
    letterSpacing: -0.1,
  },
  advisorySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#55708E',
    letterSpacing: 0,
  },
});
