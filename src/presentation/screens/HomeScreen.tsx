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
  Map as MapIcon,
  ArrowRight,
  Wind,
  Eye,
  Gauge,
  Radio,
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
import { PromptQuestionCarousel } from '../components/common/PromptQuestionCarousel';
import { LinearGradient } from 'expo-linear-gradient';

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
  onOpenLogin?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = React.memo(({
  onNavigateTab,
  onAskAi,
  onOpenLogin,
}) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const isCompact = height < 740;
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 4;
  const bottomNavClearance = 88;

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

  return (
    <View style={[styles.rootContainer, Platform.OS === 'web' && ({ height: '100%', width: '100%' } as any)]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Main Single-Screen Fluid Content */}
      <ScrollView
        style={[styles.scrollContainer, Platform.OS === 'web' && ({ flex: 1, width: '100%' } as any)]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: topPadding,
            paddingBottom: bottomNavClearance + 12,
          },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={true}
        bounces={false}
        overScrollMode="never"
      >
        {/* 1. Top Header Bar: Varuna Wordmark (Left) + Bell & User Profile (Right) */}
        <View style={styles.headerBar}>
          <View style={styles.brandLockup}>
            <VarunaWordmark
              variant="typography"
              scale={0.72}
              color="#0E1E38"
              subtextColor="#55708E"
              glow={false}
              showWaveGlyph={true}
            />
          </View>

          <View style={styles.headerRightCol}>
            {/* Frosted Bell Notification Button */}
            <TouchableOpacity
              accessibilityLabel="Notifications"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('alerts');
              }}
              style={styles.frostedHeaderIconButton}
            >
              <DaylightGlassSurface
                borderRadius={20}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <Bell size={18} color="#0E1E38" strokeWidth={1.9} />
            </TouchableOpacity>

            {/* Frosted Profile Button */}
            <TouchableOpacity
              accessibilityLabel="User Profile"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('profile');
              }}
              style={styles.frostedHeaderIconButton}
            >
              <DaylightGlassSurface
                borderRadius={20}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <User size={18} color="#0E1E38" strokeWidth={1.9} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Morning Greeting Section */}
        <View style={[styles.greetingSection, isCompact && { marginTop: 14, marginBottom: 10 }]}>
          <Text style={styles.greetingTitle}>
            Good Morning,{'\n'}
            <Text style={styles.greetingTitleAccent}>Captain.</Text>
          </Text>
          <Text style={styles.greetingSubtitle}>
            Calmer decisions for{'\n'}a safer tomorrow.
          </Text>
        </View>

        {/* 3. Marine Weather & Telemetry Card ("Current at a Glance") */}
        <View style={styles.weatherCard}>
          <DaylightGlassSurface
            borderRadius={24}
            intensity={Platform.OS === 'ios' ? 78 : 55}
            tone="textured-liquid-glass"
            showCaustics={true}
            showSpecular={true}
          />

          {/* Top Bar: Location Dropdown (Left) + Conditions Stable (Right) */}
          <View style={styles.cardHeaderRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setLocationModalVisible(true);
              }}
              style={styles.locationDropdown}
            >
              <DaylightGlassSurface
                borderRadius={14}
                intensity={50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <MapPin size={13} color="#0066FF" strokeWidth={2.4} />
              <Text numberOfLines={1} style={styles.locationDropdownText}>
                {locationName}
              </Text>
              <ChevronDown size={13} color="#55708E" strokeWidth={2.2} />
            </TouchableOpacity>

            <View style={styles.conditionStatusBadge}>
              <View style={styles.conditionGreenDot} />
              <Text style={styles.conditionStatusText}>Conditions Stable</Text>
            </View>
          </View>

          {/* Middle Body: Weather Split (Left Temp & Condition, Right 4 Telemetry Rows) */}
          <View style={styles.cardBodyRow}>
            {/* Left Column: Atmospheric Temperature & Condition */}
            <View style={styles.weatherLeftCol}>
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

            {/* Right Column: Key Ocean Telemetry Parameters */}
            <View style={styles.weatherRightCol}>
              {/* Waves */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLeftPart}>
                  <View style={styles.telemetryIconWell}>
                    <Waves size={13} color="#0066FF" strokeWidth={2.2} />
                  </View>
                  <Text style={styles.telemetryLabel}>Waves</Text>
                </View>
                <Text style={styles.telemetryValue}>{waveHeight} m</Text>
              </View>

              {/* Wind */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLeftPart}>
                  <View style={styles.telemetryIconWell}>
                    <Wind size={13} color="#0066FF" strokeWidth={2.2} />
                  </View>
                  <Text style={styles.telemetryLabel}>Wind</Text>
                </View>
                <Text numberOfLines={1} style={styles.telemetryValue}>{windSpeed}</Text>
              </View>

              {/* Visibility */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLeftPart}>
                  <View style={styles.telemetryIconWell}>
                    <Eye size={13} color="#0066FF" strokeWidth={2.2} />
                  </View>
                  <Text style={styles.telemetryLabel}>Visibility</Text>
                </View>
                <Text style={styles.telemetryValue}>{visibility}</Text>
              </View>

              {/* Pressure */}
              <View style={styles.telemetryItem}>
                <View style={styles.telemetryLeftPart}>
                  <View style={styles.telemetryIconWell}>
                    <Gauge size={13} color="#0066FF" strokeWidth={2.2} />
                  </View>
                  <Text style={styles.telemetryLabel}>Pressure</Text>
                </View>
                <Text style={styles.telemetryValue}>{pressure}</Text>
              </View>
            </View>
          </View>

          {/* Bottom Button: View detailed marine forecast (Seamless Frosted Daylight Glass Pill) */}
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={styles.detailedForecastButton}
          >
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.96)', 'rgba(224, 242, 254, 0.88)']}
              start={{ x: 0.0, y: 0.0 }}
              end={{ x: 1.0, y: 1.0 }}
              style={styles.detailedForecastGradient}
            >
              <View style={styles.detailedForecastLeft}>
                <Radio size={14} color="#0066FF" strokeWidth={2.4} />
                <Text style={styles.detailedForecastText}>View detailed marine forecast</Text>
              </View>
              <ChevronRight size={14} color="#0066FF" strokeWidth={2.4} />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 4. Interactive AI Gateway: "Ask VARUNA" Intelligence Capsule */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onAskAi();
          }}
          style={styles.askVarunaPill}
        >
          <DaylightGlassSurface
            borderRadius={32}
            intensity={Platform.OS === 'ios' ? 78 : 55}
            tone="textured-liquid-glass"
            showCaustics={true}
            showSpecular={true}
          />

          {/* Authentic Live Varuna Orb */}
          <View style={styles.askOrbWrapper}>
            <VarunaOrb size={40} active={true} showGlow={true} speed="normal" />
          </View>

          {/* Center Text Prompt with Smooth Questioning Carousel */}
          <View style={styles.askTextWrapper}>
            <Text style={styles.askTitle}>
              <Text style={styles.askTitlePrefix}>Ask </Text>
              <Text style={styles.askTitleBrand}>VARUNA</Text>
            </Text>
            <PromptQuestionCarousel />
          </View>

          {/* Right Azure Circular Action Button */}
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.askArrowButton}
          >
            <ArrowRight size={18} color="#ffffff" strokeWidth={2.4} />
          </LinearGradient>
        </TouchableOpacity>

        {/* 5. Three Action Cards Row (Plan Voyage, Live Seas, Explore) */}
        <View style={styles.actionCardsRow}>
          {/* Card 1: Plan Voyage */}
          <TouchableOpacity
            accessibilityLabel="Plan Voyage"
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onAskAi('Plan a new maritime voyage');
            }}
            style={styles.threeActionCard}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 76 : 50}
              tone="textured-liquid-glass"
              showCaustics={true}
              showSpecular={true}
            />
            {/* Premium Frosted Glass Icon Lens */}
            <View style={styles.threeActionIconWell}>
              <DaylightGlassSurface
                borderRadius={23}
                intensity={Platform.OS === 'ios' ? 72 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.95)', 'rgba(235, 246, 255, 0.72)']}
                style={StyleSheet.absoluteFill}
              />
              <Compass size={22} color="#0066FF" strokeWidth={2.2} />
            </View>
            <Text style={styles.threeActionTitle}>Plan Voyage</Text>
            <Text style={styles.threeActionSubtitle}>Smart routes</Text>
            <View style={styles.threeActionChevronBtn}>
              <DaylightGlassSurface
                borderRadius={12.5}
                intensity={Platform.OS === 'ios' ? 65 : 45}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <ChevronRight size={13} color="#64748B" strokeWidth={2.4} />
            </View>
          </TouchableOpacity>

          {/* Card 2: Live Seas */}
          <TouchableOpacity
            accessibilityLabel="Live Seas"
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={styles.threeActionCard}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 76 : 50}
              tone="textured-liquid-glass"
              showCaustics={true}
              showSpecular={true}
            />
            {/* Premium Frosted Glass Icon Lens */}
            <View style={styles.threeActionIconWell}>
              <DaylightGlassSurface
                borderRadius={23}
                intensity={Platform.OS === 'ios' ? 72 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.95)', 'rgba(235, 246, 255, 0.72)']}
                style={StyleSheet.absoluteFill}
              />
              <Waves size={22} color="#0066FF" strokeWidth={2.2} />
            </View>
            <Text style={styles.threeActionTitle}>Live Seas</Text>
            <Text style={styles.threeActionSubtitle}>Real-time data</Text>
            <View style={styles.threeActionChevronBtn}>
              <DaylightGlassSurface
                borderRadius={12.5}
                intensity={Platform.OS === 'ios' ? 65 : 45}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <ChevronRight size={13} color="#64748B" strokeWidth={2.4} />
            </View>
          </TouchableOpacity>

          {/* Card 3: Explore */}
          <TouchableOpacity
            accessibilityLabel="Explore"
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={styles.threeActionCard}
          >
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 76 : 50}
              tone="textured-liquid-glass"
              showCaustics={true}
              showSpecular={true}
            />
            {/* Premium Frosted Glass Icon Lens */}
            <View style={styles.threeActionIconWell}>
              <DaylightGlassSurface
                borderRadius={23}
                intensity={Platform.OS === 'ios' ? 72 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.95)', 'rgba(235, 246, 255, 0.72)']}
                style={StyleSheet.absoluteFill}
              />
              <MapIcon size={22} color="#0066FF" strokeWidth={2.2} />
            </View>
            <Text style={styles.threeActionTitle}>Explore</Text>
            <Text style={styles.threeActionSubtitle}>Live charts</Text>
            <View style={styles.threeActionChevronBtn}>
              <DaylightGlassSurface
                borderRadius={12.5}
                intensity={Platform.OS === 'ios' ? 65 : 45}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <ChevronRight size={13} color="#64748B" strokeWidth={2.4} />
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
});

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
    flexGrow: 1,
  },

  /* 1. Header Bar */
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingTop: 4,
    marginBottom: 8,
  },
  brandLockup: {
    paddingTop: 2,
  },
  headerRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  frostedHeaderIconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },

  /* 2. Morning Greeting Section */
  greetingSection: {
    marginTop: 20,
    marginBottom: 16,
  },
  greetingTitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
  },
  greetingTitleAccent: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
  },
  greetingSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    lineHeight: 19,
    color: '#64748B',
    marginTop: 6,
  },

  /* 3. Marine Weather & Telemetry Card */
  weatherCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    zIndex: 2,
  },
  locationDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  locationDropdownText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    maxWidth: 130,
    zIndex: 2,
  },
  conditionStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.70)',
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.90)',
  },
  conditionGreenDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  conditionStatusText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#0E1E38',
  },
  cardBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
    marginBottom: 14,
  },
  weatherLeftCol: {
    flex: 1.15,
    paddingRight: 8,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  tempValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 38,
    lineHeight: 42,
    color: '#0E1E38',
    letterSpacing: -1,
  },
  weatherCondition: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    lineHeight: 17,
    color: '#0E1E38',
    marginBottom: 4,
  },
  feelsLikeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  weatherRightCol: {
    flex: 1.25,
    paddingLeft: 4,
    gap: 6,
  },
  telemetryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  telemetryLeftPart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryIconWell: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  telemetryValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
  },
  detailedForecastButton: {
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        boxShadow: '0 2px 10px rgba(0, 102, 255, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.95)',
      } as any)
      : {}),
  },
  detailedForecastGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: '100%',
  },
  detailedForecastLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
  },
  detailedForecastText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0066FF',
    backgroundColor: 'transparent',
  },

  /* 4. Ask VARUNA Intelligence Capsule */
  askVarunaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 32,
    height: 64,
    paddingHorizontal: 12,
    marginBottom: 14,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  askOrbWrapper: {
    width: 42,
    height: 42,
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
    marginBottom: 2,
  },
  askTitlePrefix: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: '#0E1E38',
    letterSpacing: -0.2,
  },
  askTitleBrand: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#0E1E38',
    letterSpacing: 0.6,
  },
  askSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
  },
  askArrowButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    zIndex: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },

  /* 5. Three Action Cards Row */
  actionCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  threeActionCard: {
    flex: 1,
    height: 138,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
  },
  threeActionIconWell: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 2,
  },
  threeActionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
    textAlign: 'center',
    letterSpacing: -0.2,
    zIndex: 2,
  },
  threeActionSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: -2,
    zIndex: 2,
  },
  threeActionChevronBtn: {
    width: 25,
    height: 25,
    borderRadius: 12.5,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
    zIndex: 2,
  },
});
