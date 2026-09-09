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
  Radio,
  LogIn,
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
  const { width, height } = useWindowDimensions();

  const isCompact = height < 740;
  const isMicro = height < 580; // extreme small window fallback

  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 4;
  const bottomNavClearance = 88;

  const cardGap = isCompact ? 8 : 10;
  const headerGap = 6;
  const greetingBottomGap = isCompact ? 12 : 16;
  const bottomLift = 8;
  const actionCardHeight = isCompact ? 82 : 86;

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
    <View style={[styles.rootContainer, Platform.OS === 'web' && ({ height: '100%', width: '100%' } as any)]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Main Single-Screen Fluid Content - Full Screen Edge-to-Edge */}
      <ScrollView
        style={[styles.scrollContainer, Platform.OS === 'web' && ({ flex: 1, width: '100%' } as any)]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: topPadding,
            paddingBottom: bottomNavClearance + bottomLift,
          },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={true}
        bounces={false}
        overScrollMode="never"
      >
        {/* 1. Header Bar: Brand Wordmark (Left) + Bell & Avatar (Right) */}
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
            {/* Frosted Discovery Hub Button */}
            <TouchableOpacity
              accessibilityLabel="Discovery & Weather News"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('discovery');
              }}
              style={styles.frostedIconButton}
            >
              <DaylightGlassSurface
                borderRadius={19}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <Compass size={18} color="#0066FF" strokeWidth={2.2} />
            </TouchableOpacity>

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
              <DaylightGlassSurface
                borderRadius={19}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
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
              <DaylightGlassSurface
                borderRadius={19}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <User size={18} color="#0E1E38" strokeWidth={2.0} />
            </TouchableOpacity>

            {/* Frosted Login Screen Preview Button */}
            <TouchableOpacity
              accessibilityLabel="Login Page"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                if (onOpenLogin) onOpenLogin();
              }}
              style={styles.frostedIconButton}
            >
              <DaylightGlassSurface
                borderRadius={19}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <LogIn size={17} color="#2563EB" strokeWidth={2.1} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Top spacer below header - harmoniously adjusted for sun and insights alignment */}
        <View style={[styles.skySpacerTop, { height: isCompact ? 44 : 68 }]} />

        {/* 2. Morning Greeting (Lifted up alongside background sun orbit art) */}
        <View style={styles.morningSection}>
          <View style={styles.morningLeftCol}>
            <Text style={styles.morningTitle}>
              Good Morning,{'\n'}
              <Text style={styles.morningTitleAccent}>Captain.</Text>
            </Text>
          </View>

          {/* Right Column Spacer for Background Sun & Orbit Art */}
          <View style={styles.heroRightCol} pointerEvents="none" />
        </View>

        {/* 2b. Three Quick Insights Readout Row (Coastal Signals, Routes Monitored, No Alerts) */}
        <View style={styles.quickInsightsRow}>
          {/* Item 1: 3 Coastal signals updated */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={styles.quickInsightItem}
          >
            <View style={styles.insightIconCircle}>
              <Waves size={17} color="#0066FF" strokeWidth={2.2} />
            </View>
            <View style={styles.insightTextCol}>
              <Text style={styles.insightMainText}>3</Text>
              <Text style={styles.insightSubText}>Coastal signals{'\n'}updated</Text>
            </View>
          </TouchableOpacity>

          {/* Feathered Glass Divider */}
          <LinearGradient
            colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0.05)']}
            style={styles.insightDivider}
          />

          {/* Item 2: 2 Routes monitored */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('map');
            }}
            style={styles.quickInsightItem}
          >
            <View style={styles.insightIconCircle}>
              <Compass size={17} color="#0066FF" strokeWidth={2.2} />
            </View>
            <View style={styles.insightTextCol}>
              <Text style={styles.insightMainText}>2</Text>
              <Text style={styles.insightSubText}>Routes{'\n'}monitored</Text>
            </View>
          </TouchableOpacity>

          {/* Feathered Glass Divider */}
          <LinearGradient
            colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0.05)']}
            style={styles.insightDivider}
          />

          {/* Item 3: No Alerts Conditions stable */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNavigateTab('alerts');
            }}
            style={[styles.quickInsightItem, styles.quickInsightItemWide]}
          >
            <View style={styles.insightIconCircle}>
              <Shield size={17} color="#0066FF" strokeWidth={2.2} />
            </View>
            <View style={styles.insightTextCol}>
              <Text style={[styles.insightMainText, styles.insightAlertText]}>No Alerts</Text>
              <Text style={styles.insightSubText}>Conditions{'\n'}stable</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Dynamic spacer that lowers cards to sit just above the navbar */}
        <View style={styles.skySpacerBottom} />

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
              <DaylightGlassSurface
                borderRadius={28}
                intensity={Platform.OS === 'ios' ? 78 : 55}
                tone="textured-liquid-glass"
                showCaustics={true}
                showSpecular={true}
              />

              {/* Authentic Live Varuna Orb with ambient light halo */}
              <View style={styles.askOrbWrapper}>
                <View style={styles.orbLiquidBackdrop} />
                <VarunaOrb size={36} active={true} showGlow={true} speed="normal" />
              </View>

              {/* Center Text Prompt with Smooth Questioning Carousel */}
              <View style={styles.askTextWrapper}>
                <Text style={styles.askTitle}>
                  <Text style={styles.askTitlePrefix}>Ask </Text>
                  <Text style={styles.askTitleBrand}>VARUNA</Text>
                </Text>
                <PromptQuestionCarousel />
              </View>

              {/* Right Azure Circular Action Button with specular rim */}
              <LinearGradient
                colors={['#3B82F6', '#2563EB', '#1D4ED8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.askArrowButton}
              >
                <ArrowRight size={18} color="#ffffff" strokeWidth={2.4} />
              </LinearGradient>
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
                  <DaylightGlassSurface
                    borderRadius={16}
                    intensity={Platform.OS === 'ios' ? 65 : 45}
                    tone="textured-liquid-glass"
                    showCaustics={false}
                    showSpecular={true}
                  />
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
                <DaylightGlassSurface
                  borderRadius={16}
                  intensity={Platform.OS === 'ios' ? 65 : 45}
                  tone="textured-liquid-glass"
                  showCaustics={false}
                  showSpecular={true}
                />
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
                intensity={Platform.OS === 'ios' ? 76 : 50}
                tone="textured-liquid-glass"
                showCaustics={true}
                showSpecular={true}
              />
              <View style={styles.actionIconCircle}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.95)', 'rgba(238, 246, 255, 0.70)']}
                  style={StyleSheet.absoluteFill}
                />
                <Compass size={21} color="#2563EB" strokeWidth={2.1} />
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
                intensity={Platform.OS === 'ios' ? 76 : 50}
                tone="textured-liquid-glass"
                showCaustics={true}
                showSpecular={true}
              />
              <View style={styles.actionIconCircle}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.95)', 'rgba(238, 246, 255, 0.70)']}
                  style={StyleSheet.absoluteFill}
                />
                <Waves size={21} color="#2563EB" strokeWidth={2.1} />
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
                intensity={Platform.OS === 'ios' ? 76 : 50}
                tone="textured-liquid-glass"
                showCaustics={true}
                showSpecular={true}
              />
              <View style={styles.actionIconCircle}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.95)', 'rgba(238, 246, 255, 0.70)']}
                  style={StyleSheet.absoluteFill}
                />
                <Sparkles size={21} color="#2563EB" strokeWidth={2.1} />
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
                intensity={Platform.OS === 'ios' ? 76 : 50}
                tone="textured-liquid-glass"
                showCaustics={true}
                showSpecular={true}
              />
              <View style={styles.actionIconCircle}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.95)', 'rgba(238, 246, 255, 0.70)']}
                  style={StyleSheet.absoluteFill}
                />
                <MapIcon size={21} color="#2563EB" strokeWidth={2.1} />
              </View>
              <Text style={styles.actionCardTitle}>Explore</Text>
              <Text numberOfLines={1} style={styles.actionCardSubtitle}>Live charts</Text>
            </TouchableOpacity>
          </View>

          {/* 5. "Current at a Glance" Marine Weather & Ocean Intelligence Card */}
          <View style={[styles.glanceCard, { marginBottom: cardGap }]}>
            <DaylightGlassSurface
              borderRadius={24}
              intensity={Platform.OS === 'ios' ? 78 : 55}
              tone="textured-liquid-glass"
              showCaustics={true}
              showSpecular={true}
            />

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
                <DaylightGlassSurface
                  borderRadius={12}
                  intensity={50}
                  tone="chip"
                  showSpecular={true}
                  showCaustics={false}
                />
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

              {/* Vertical Hairline Liquid Glass Divider */}
              <LinearGradient
                colors={['rgba(37, 99, 235, 0.04)', 'rgba(37, 99, 235, 0.22)', 'rgba(37, 99, 235, 0.04)']}
                style={styles.glanceDivider}
              />

              {/* Right Column: Key Ocean Telemetry Parameters */}
              <View style={styles.glanceRightCol}>
                {/* Waves */}
                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLabelRow}>
                    <View style={styles.telemetryIconWell}>
                      <Waves size={12.5} color="#2563EB" strokeWidth={2.1} />
                    </View>
                    <Text style={styles.telemetryLabel}>Waves</Text>
                  </View>
                  <Text style={styles.telemetryValue}>{waveHeight} m</Text>
                </View>

                {/* Wind */}
                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLabelRow}>
                    <View style={styles.telemetryIconWell}>
                      <Wind size={12.5} color="#2563EB" strokeWidth={2.1} />
                    </View>
                    <Text style={styles.telemetryLabel}>Wind</Text>
                  </View>
                  <Text numberOfLines={1} style={styles.telemetryValue}>{windSpeed}</Text>
                </View>

                {/* Visibility */}
                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLabelRow}>
                    <View style={styles.telemetryIconWell}>
                      <Eye size={12.5} color="#2563EB" strokeWidth={2.1} />
                    </View>
                    <Text style={styles.telemetryLabel}>Visibility</Text>
                  </View>
                  <Text style={styles.telemetryValue}>{visibility}</Text>
                </View>

                {/* Pressure */}
                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLabelRow}>
                    <View style={styles.telemetryIconWell}>
                      <Gauge size={12.5} color="#2563EB" strokeWidth={2.1} />
                    </View>
                    <Text style={styles.telemetryLabel}>Pressure</Text>
                  </View>
                  <Text style={styles.telemetryValue}>{pressure}</Text>
                </View>
              </View>
            </View>

            {/* Bottom Wave Contour Graphic Accent */}
            <View style={styles.glanceBottomWave} pointerEvents="none">
              <Svg width="100%" height={24} viewBox="0 0 350 24" preserveAspectRatio="none">
                <Defs>
                  <SvgLinearGradient id="glanceWaveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                    <SvgStop offset="0%" stopColor="#38BDF8" stopOpacity={0.18} />
                    <SvgStop offset="50%" stopColor="#60A5FA" stopOpacity={0.24} />
                    <SvgStop offset="100%" stopColor="#2563EB" stopOpacity={0.14} />
                  </SvgLinearGradient>
                  <SvgLinearGradient id="glanceWaveGrad2" x1="100%" y1="0%" x2="0%" y2="0%">
                    <SvgStop offset="0%" stopColor="#BAE6FD" stopOpacity={0.20} />
                    <SvgStop offset="100%" stopColor="#0284C7" stopOpacity={0.10} />
                  </SvgLinearGradient>
                </Defs>
                <Path
                  d="M 0 14 C 70 8, 140 20, 210 12 C 280 6, 315 16, 350 11 L 350 24 L 0 24 Z"
                  fill="url(#glanceWaveGrad1)"
                />
                <Path
                  d="M 0 18 C 90 12, 170 22, 260 15 C 310 10, 335 18, 350 14 L 350 24 L 0 24 Z"
                  fill="url(#glanceWaveGrad2)"
                />
              </Svg>
            </View>

            {/* Discovery & Live Weather News Hub Trigger */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('discovery');
              }}
              style={styles.glanceDiscoveryRow}
            >
              <View style={styles.glanceDiscoveryLeft}>
                <Radio size={13} color="#0066FF" strokeWidth={2.4} />
                <Text style={styles.glanceDiscoveryText}>Explore Live Weather News & Discovery Hub</Text>
              </View>
              <ChevronRight size={13} color="#0066FF" strokeWidth={2.4} />
            </TouchableOpacity>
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
            <DaylightGlassSurface
              borderRadius={22}
              intensity={Platform.OS === 'ios' ? 76 : 55}
              tone="textured-liquid-glass"
              showCaustics={true}
              showSpecular={true}
            />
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
                  fill="rgba(56, 189, 248, 0.16)"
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
});

const styles = StyleSheet.create({
rootContainer: {
  flex: 1,
},
scrollContainer: {
  flex: 1,
},
  scrollContent: {
    paddingHorizontal: 14,
    width: '100%',
    flexGrow: 1,
  },
skySpacerTop: {
  width: '100%',
},
skySpacerBottom: {
  width: '100%',
  flex: 1,
  minHeight: 14,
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
  morningTitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
    marginBottom: 0,
  },
  morningTitleAccent: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
  },
  heroRightCol: {
    width: 95,
    height: 52,
    position: 'relative',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  /* 2b. Three Quick Insights Row */
  quickInsightsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 14,
    paddingVertical: 2,
  },
  quickInsightItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  quickInsightItemWide: {
    flex: 1.15,
  },
  insightIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  insightTextCol: {
    flexDirection: 'column',
    justifyContent: 'center',
    flexShrink: 1,
  },
  insightMainText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: '#0E1E38',
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  insightAlertText: {
    fontSize: 13.5,
  },
  insightSubText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#55708E',
    lineHeight: 13.5,
    marginTop: 1,
  },
  insightDivider: {
    width: 1.2,
    height: 30,
    marginHorizontal: 5,
    flexShrink: 0,
  },

  /* 3. "Ask VARUNA" Gateway Group */
  askGroup: {
    width: '100%',
    gap: 6,
  },
  askVarunaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 28,
    height: 56,
    paddingHorizontal: 12,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  askOrbWrapper: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    zIndex: 2,
    position: 'relative',
  },
  orbLiquidBackdrop: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
    transform: [{ scale: 1.15 }],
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
    fontSize: 14.5,
    color: '#0E2442',
    letterSpacing: -0.2,
  },
  askTitleBrand: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#0E2442',
    letterSpacing: 0.6,
  },
  askArrowButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    zIndex: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    borderTopColor: '#FFFFFF',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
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
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 15,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  promptChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0E1E38',
    letterSpacing: -0.1,
    zIndex: 2,
    textAlign: 'center',
  },
  promptPlusChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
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
    height: 88,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
  },
  actionIconCircle: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: 'rgba(238, 246, 255, 0.90)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    zIndex: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 4,
    elevation: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  actionCardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    lineHeight: 14,
    color: '#0E1E38',
    marginBottom: 1,
    textAlign: 'center',
    letterSpacing: -0.1,
    zIndex: 2,
  },
  actionCardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9,
    lineHeight: 11,
    color: '#4A6785',
    textAlign: 'center',
    letterSpacing: 0,
    zIndex: 2,
  },

  /* 6. "Current at a Glance" Card */
  glanceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  glanceDiscoveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 102, 255, 0.06)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.16)',
  },
  glanceDiscoveryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  glanceDiscoveryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0066FF',
  },
  glanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    zIndex: 2,
  },
  glanceTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    letterSpacing: 2.0,
    color: '#4A6785',
  },
  locationDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  locationDropdownText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#0E1E38',
    maxWidth: 125,
    zIndex: 2,
  },
  glanceBody: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  glanceLeftCol: {
    flex: 1.18,
    paddingRight: 6,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  tempValue: {
    fontFamily: 'Inter_500Medium',
    fontSize: 32,
    lineHeight: 36,
    color: '#0E1E38',
    letterSpacing: -0.8,
  },
  weatherCondition: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    lineHeight: 14,
    color: '#0E1E38',
    marginTop: 1,
    marginBottom: 1,
  },
  feelsLikeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#4A6785',
  },
  glanceDivider: {
    width: 1.2,
    height: 56,
    marginHorizontal: 8,
    borderRadius: 0.6,
  },
  glanceRightCol: {
    flex: 1.35,
    paddingLeft: 2,
    gap: 2,
  },
  telemetryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 1.5,
  },
  telemetryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  telemetryIconWell: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#4A6785',
  },
  telemetryValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0E1E38',
    maxWidth: 120,
  },
  glanceBottomWave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.75,
  },

  /* 7. Safety Advisory Banner */
  advisoryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  advisoryBottomWave: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.8,
  },
  advisoryIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    zIndex: 2,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 2,
  },
  advisoryTextWrapper: {
    flex: 1,
    zIndex: 2,
  },
  advisoryTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    marginBottom: 1,
    letterSpacing: -0.1,
  },
  advisorySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#4A6785',
    letterSpacing: 0,
  },
});
