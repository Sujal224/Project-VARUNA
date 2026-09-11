import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Platform,
  useWindowDimensions,
  Modal,
  LayoutAnimation,
  UIManager,
  Image,
} from 'react-native';

const fishImage = require('../../../assets/yellowfin_tuna.jpg');

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LayoutGrid,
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
  EyeOff,
  Gauge,
  Radio,
  Fish,
  Microscope,
  Sailboat,
  Droplets,
  Thermometer,
  Activity,
  Clock,
  CloudUpload,
  Globe,
  Database,
  X,
  Check,
  Sparkles,
  Maximize2,
  Minimize2,
  ArrowUp,
  ArrowDown,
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
import {
  WidgetStudioModal,
  CardWidgetId,
  CardSize,
  CardWidgetConfig,
} from '../components/home/WidgetStudioModal';
import { MarineAdvisoryCard } from '../components/home/MarineAdvisoryCard';
import { TidalDynamicsCard } from '../components/home/TidalDynamicsCard';
import { HoldableWidgetCard } from '../components/home/HoldableWidgetCard';
import { MarineDataUploadModal } from '../components/home/MarineDataUploadModal';
import { useAuth } from '../context/AuthContext';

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
  activeTask?: 'Fishing' | 'Research' | 'Sailing' | 'other';
  onChangeTask?: (task: 'Fishing' | 'Research' | 'Sailing' | 'other') => void;
}

const TASK_CHOICES = [
  {
    id: 'Fishing' as const,
    number: '1',
    title: 'Fishing',
    desc: 'Fish species, PFZ zones & catch probability',
    icon: Fish,
  },
  {
    id: 'Research' as const,
    number: '2',
    title: 'Research',
    desc: 'Marine analytics, chlorophyll & bio-chemical telemetry',
    icon: Microscope,
  },
  {
    id: 'Sailing' as const,
    number: '3',
    title: 'Sailing',
    desc: 'Live marine weather, waves, wind & pressure',
    icon: Sailboat,
  },
  {
    id: 'other' as const,
    number: '4',
    title: 'other',
    desc: 'Custom operational telemetry & alerts',
    icon: Sparkles,
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = React.memo(({
  onNavigateTab,
  onAskAi,
  onOpenLogin,
  activeTask = 'Fishing',
  onChangeTask,
}) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { height } = useWindowDimensions();

  const isCompact = height < 740;
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 4;
  const bottomNavClearance = 88;

  const [selectedMissionTask, setSelectedMissionTask] = useState<'Fishing' | 'Research' | 'Sailing' | 'other'>(activeTask);
  const [taskModalVisible, setTaskModalVisible] = useState(false);

  // Widget & Layout Customization Engine State
  const [widgetStudioVisible, setWidgetStudioVisible] = useState(false);
  const [showInlineControls, setShowInlineControls] = useState(false);
  const [activeEditingCardId, setActiveEditingCardId] = useState<CardWidgetId | null>(null);
  const [isDraggingAnyCard, setIsDraggingAnyCard] = useState(false);

  const [widgetConfigs, setWidgetConfigs] = useState<Record<CardWidgetId, CardWidgetConfig>>({
    telemetry: {
      id: 'telemetry',
      title: 'Mission Telemetry',
      subtitle: 'Primary ocean telemetry adapted to current task',
      category: 'Telemetry',
      size: 'standard',
      visible: true,
      available: true,
    },
    ask_ai: {
      id: 'ask_ai',
      title: 'Ask VARUNA Intelligence',
      subtitle: 'AI copilot query capsule with live ocean orb',
      category: 'Intelligence',
      size: 'standard',
      visible: true,
      available: true,
    },
    quick_actions: {
      id: 'quick_actions',
      title: 'Voyage & Navigation',
      subtitle: 'Direct routing, live sea telemetry & charts',
      category: 'Navigation',
      size: 'standard',
      visible: true,
      available: true,
    },
    marine_advisory: {
      id: 'marine_advisory',
      title: 'Coast Guard Marine Advisory',
      subtitle: 'Official marine bulletins, wave warnings & VHF channels',
      category: 'Safety',
      size: 'standard',
      visible: true,
      available: true,
    },
    tides_celestial: {
      id: 'tides_celestial',
      title: 'Tidal & Solunar Dynamics',
      subtitle: 'High/low tide curve, water exchange & solar window',
      category: 'Ocean Dynamics',
      size: 'standard',
      visible: true,
      available: true,
    },
  });

  const [cardOrder, setCardOrder] = useState<CardWidgetId[]>([
    'telemetry',
    'ask_ai',
    'quick_actions',
    'marine_advisory',
    'tides_celestial',
  ]);

  const triggerSmoothCardLayout = () => {
    LayoutAnimation.configureNext({
      duration: 300,
      create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
      delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    });
  };

  const handleToggleVisibility = (id: CardWidgetId) => {
    triggerSmoothCardLayout();
    setWidgetConfigs((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        visible: !prev[id].visible,
      },
    }));
  };

  const handleChangeSize = (id: CardWidgetId, size: CardSize) => {
    triggerSmoothCardLayout();
    setWidgetConfigs((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        size,
      },
    }));
  };

  const handleCycleSize = (id: CardWidgetId) => {
    const current = widgetConfigs[id]?.size || 'standard';
    const next: CardSize =
      current === 'compact'
        ? 'standard'
        : current === 'standard'
        ? 'expanded'
        : 'compact';
    handleChangeSize(id, next);
  };

  const handleMoveCard = (id: CardWidgetId, direction: 'up' | 'down') => {
    triggerSmoothCardLayout();
    setCardOrder((prev) => {
      const idx = prev.indexOf(id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleResetDefault = () => {
    setWidgetConfigs({
      telemetry: {
        id: 'telemetry',
        title: 'Mission Telemetry',
        subtitle: 'Primary ocean telemetry adapted to current task',
        category: 'Telemetry',
        size: 'standard',
        visible: true,
        available: true,
      },
      ask_ai: {
        id: 'ask_ai',
        title: 'Ask VARUNA Intelligence',
        subtitle: 'AI copilot query capsule with live ocean orb',
        category: 'Intelligence',
        size: 'standard',
        visible: true,
        available: true,
      },
      quick_actions: {
        id: 'quick_actions',
        title: 'Voyage & Navigation',
        subtitle: 'Direct routing, live sea telemetry & charts',
        category: 'Navigation',
        size: 'standard',
        visible: true,
        available: true,
      },
      marine_advisory: {
        id: 'marine_advisory',
        title: 'Coast Guard Marine Advisory',
        subtitle: 'Official marine bulletins, wave warnings & VHF channels',
        category: 'Safety',
        size: 'standard',
        visible: true,
        available: true,
      },
      tides_celestial: {
        id: 'tides_celestial',
        title: 'Tidal & Solunar Dynamics',
        subtitle: 'High/low tide curve, water exchange & solar window',
        category: 'Ocean Dynamics',
        size: 'standard',
        visible: true,
        available: true,
      },
    });
    setCardOrder([
      'telemetry',
      'ask_ai',
      'quick_actions',
      'marine_advisory',
      'tides_celestial',
    ]);
  };

  useEffect(() => {
    if (activeTask) {
      setSelectedMissionTask(activeTask);
    }
  }, [activeTask]);

  const CurrentTaskIcon =
    selectedMissionTask === 'Research'
      ? Microscope
      : selectedMissionTask === 'Sailing'
      ? Sailboat
      : selectedMissionTask === 'other'
      ? Sparkles
      : Fish;

  const telemetry = useLiveTelemetry();
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [activeUploadedDataset, setActiveUploadedDataset] = useState<string | null>(null);
  const [researchDataMode, setResearchDataMode] = useState<'regional' | 'offline'>('regional');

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

  const renderTelemetryCard = (isFirst: boolean, isLast: boolean) => {
    const config = widgetConfigs.telemetry;
    if (!config || !config.visible) return null;
    const size = config.size;

    return (
      <View key="telemetry" style={styles.weatherCard}>
        <DaylightGlassSurface
          borderRadius={24}
          intensity={Platform.OS === 'ios' ? 78 : 55}
          tone="textured-liquid-glass"
          showCaustics={true}
          showSpecular={true}
        />

        {/* Optional Inline Adjust Controls Strip */}
        {showInlineControls && (
          <View style={styles.inlineCardControlBar}>
            <Text style={styles.inlineCardControlLabel}>Mission Telemetry</Text>
            <View style={styles.inlineCardControlActions}>
              <TouchableOpacity
                disabled={isFirst}
                onPress={() => handleMoveCard('telemetry', 'up')}
                style={[styles.inlineMiniBtn, isFirst && styles.inlineMiniBtnDisabled]}
              >
                <ArrowUp size={12} color={isFirst ? '#CBD5E1' : '#0E1E38'} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity
                disabled={isLast}
                onPress={() => handleMoveCard('telemetry', 'down')}
                style={[styles.inlineMiniBtn, isLast && styles.inlineMiniBtnDisabled]}
              >
                <ArrowDown size={12} color={isLast ? '#CBD5E1' : '#0E1E38'} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleToggleVisibility('telemetry')} style={styles.inlineMiniBtn}>
                <EyeOff size={12} color="#94A3B8" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Top Bar: Location Dropdown (Left) + Status Badge (Right) */}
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

          <View style={styles.cardHeaderRightCluster}>
            {selectedMissionTask === 'Fishing' ? (
              <View style={styles.conditionStatusBadge}>
                <View style={styles.conditionBlueDot} />
                <Text style={styles.conditionStatusText}>PFZ Active • 88%</Text>
              </View>
            ) : selectedMissionTask === 'Research' ? (
              <View style={styles.conditionStatusBadge}>
                <Waves size={10} color={researchDataMode === 'offline' ? '#059669' : '#0066FF'} strokeWidth={2.2} />
                <Text style={styles.conditionStatusText}>
                  {researchDataMode === 'offline' ? 'Bay of Bengal • Offline' : 'Bay of Bengal • Auto'}
                </Text>
              </View>
            ) : (
              <View style={styles.conditionStatusBadge}>
                <View style={styles.conditionGreenDot} />
                <Text style={styles.conditionStatusText}>Conditions Stable</Text>
              </View>
            )}
          </View>
        </View>

        {/* Dynamic Card Body based on Size & Task Mode */}
        {size === 'compact' ? (
          /* COMPACT TELEMETRY VIEW */
          <View style={styles.compactTelemetryBody}>
            {selectedMissionTask === 'Fishing' ? (
              <View style={styles.compactFishingRow}>
                <Image
                  source={fishImage}
                  style={styles.compactFishThumb}
                  resizeMode="cover"
                />
                <View style={styles.compactFishTextCol}>
                  <View style={styles.compactFishTitleRow}>
                    <Text style={styles.compactFishTitle}>Yellowfin Tuna</Text>
                    <View style={styles.compactProbPill}>
                      <Text style={styles.compactProbText}>88% Chance</Text>
                    </View>
                  </View>
                  <Text style={styles.compactFishSub}>5:30–9:30 AM • 0.8m Calm • 25–45m Depth</Text>
                </View>
              </View>
            ) : selectedMissionTask === 'Research' ? (
              <View style={styles.compactTelemetryRow}>
                <View style={styles.compactTelemetryMain}>
                  <Microscope size={15} color="#0284C7" strokeWidth={2.2} />
                  <Text style={styles.compactTelemetryTitle}>Bay of Bengal • 2.42 mg/m³</Text>
                </View>
                <View style={styles.compactPillsRow}>
                  <Text style={styles.compactTelemetrySub}>
                    {activeUploadedDataset ? 'In-Situ Synced • 32.4 PSU' : 'Auto-Analysing • 32.4 PSU'}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.compactTelemetryRow}>
                <View style={styles.compactTelemetryMain}>
                  <Text style={styles.compactTempText}>{currentTemp}°</Text>
                  <Text style={styles.compactConditionText}>{conditionLabel}</Text>
                </View>
                <View style={styles.compactPillsRow}>
                  <View style={styles.compactMiniPill}>
                    <Waves size={11} color="#0066FF" strokeWidth={2.2} />
                    <Text style={styles.compactMiniPillText}>{waveHeight}m</Text>
                  </View>
                  <View style={styles.compactMiniPill}>
                    <Wind size={11} color="#0066FF" strokeWidth={2.2} />
                    <Text style={styles.compactMiniPillText}>{windSpeed}</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        ) : selectedMissionTask === 'Fishing' ? (
          /* ─── FISHERMAN-FIRST FISHING CARD (CLEAN, SIMPLE, PRACTICAL) ─── */
          <>
            {/* Hero Fish Image Card with Overlaid Species & Probability */}
            <View style={styles.fisherHeroContainer}>
              <Image
                source={fishImage}
                style={styles.fisherHeroImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['rgba(10, 30, 60, 0.05)', 'rgba(10, 30, 60, 0.88)']}
                style={styles.fisherHeroGradient}
              >
                {/* Top Floating Catch Probability Tag */}
                <View style={styles.fisherTopBadgeRow}>
                  <View style={styles.fisherProbPill}>
                    <View style={styles.fisherProbDot} />
                    <Text style={styles.fisherProbPillText}>88% Chance</Text>
                  </View>
                  <View style={styles.fisherZonePill}>
                    <Text style={styles.fisherZonePillText}>Sector Alpha</Text>
                  </View>
                </View>

                {/* Bottom Fish Species & Depth Details */}
                <View style={styles.fisherHeroInfo}>
                  <Text style={styles.fisherFishTitle}>Yellowfin Tuna</Text>
                  <Text style={styles.fisherFishSubtitle}>
                    Surmai / Kera • High Abundance School • 25–45 m Depth
                  </Text>
                </View>
              </LinearGradient>
            </View>

            {/* Catch Conditions (4 Clean, Practical Tiles for Fishermen) */}
            <View style={styles.fisherConditionsRow}>
              <View style={styles.fisherConditionItem}>
                <Text style={styles.fisherConditionLabel}>BEST TIME</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit={true} minimumFontScale={0.8} style={styles.fisherConditionVal}>
                  5:30 – 9:30
                </Text>
                <Text numberOfLines={1} style={styles.fisherConditionSub}>Morning Peak</Text>
              </View>

              <View style={styles.fisherConditionItem}>
                <Text style={styles.fisherConditionLabel}>SEA SWELL</Text>
                <Text numberOfLines={1} style={styles.fisherConditionVal}>0.8 m</Text>
                <Text numberOfLines={1} style={styles.fisherConditionSub}>Calm & Safe</Text>
              </View>

              <View style={styles.fisherConditionItem}>
                <Text style={styles.fisherConditionLabel}>WATER TEMP</Text>
                <Text numberOfLines={1} style={styles.fisherConditionVal}>28.2°C</Text>
                <Text numberOfLines={1} style={styles.fisherConditionSub}>Thermal Front</Text>
              </View>

              <View style={styles.fisherConditionItem}>
                <Text style={styles.fisherConditionLabel}>BEST BAIT</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit={true} minimumFontScale={0.8} style={styles.fisherConditionVal}>
                  Live Sardine
                </Text>
                <Text numberOfLines={1} style={styles.fisherConditionSub}>Surface Jig</Text>
              </View>
            </View>

            {/* Deep View: Secondary Target Species & Notes */}
            {size === 'expanded' && (
              <View style={styles.fisherExpandedCard}>
                <Text style={styles.fisherExpandedTitle}>OTHER SPECIES IN THIS ZONE</Text>
                <View style={styles.fisherSecondaryRow}>
                  <View style={styles.fisherSecondaryItem}>
                    <Text style={styles.fisherSecondaryName}>Indian Mackerel (Bangda)</Text>
                    <Text style={styles.fisherSecondaryDepth}>15–30 m • 76% Catch Chance</Text>
                  </View>
                  <View style={styles.fisherSecondaryItem}>
                    <Text style={styles.fisherSecondaryName}>Kingfish (Seer)</Text>
                    <Text style={styles.fisherSecondaryDepth}>30–50 m • 64% Catch Chance</Text>
                  </View>
                </View>
              </View>
            )}

            {/* View on Map Button */}
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('map');
              }}
              style={styles.fisherMapButton}
            >
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.96)', 'rgba(224, 242, 254, 0.88)']}
                start={{ x: 0.0, y: 0.0 }}
                end={{ x: 1.0, y: 1.0 }}
                style={styles.fisherMapGradient}
              >
                <View style={styles.fisherMapLeft}>
                  <Fish size={15} color="#0066FF" strokeWidth={2.4} />
                  <Text style={styles.fisherMapText}>View Fishing Zone on Map</Text>
                </View>
                <ChevronRight size={14} color="#0066FF" strokeWidth={2.4} />
              </LinearGradient>
            </TouchableOpacity>
          </>
        ) : selectedMissionTask === 'Research' ? (
          /* ─── RESEARCH TASK WIDGET (STANDARD & EXPANDED) ─── */
          <>
            {/* Top Data Source Selector: Regional vs Offline Data */}
            <View style={styles.researchDataModeContainer}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setResearchDataMode('regional');
                }}
                style={[
                  styles.researchDataModeTab,
                  researchDataMode === 'regional' && styles.researchDataModeTabActive,
                ]}
              >
                <Globe
                  size={12.5}
                  color={researchDataMode === 'regional' ? '#0066FF' : '#64748B'}
                  strokeWidth={researchDataMode === 'regional' ? 2.3 : 1.9}
                />
                <Text
                  style={[
                    styles.researchDataModeText,
                    researchDataMode === 'regional' && styles.researchDataModeTextActive,
                  ]}
                >
                  Regional Data
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setResearchDataMode('offline');
                }}
                style={[
                  styles.researchDataModeTab,
                  researchDataMode === 'offline' && styles.researchDataModeTabActive,
                ]}
              >
                <Database
                  size={12.5}
                  color={researchDataMode === 'offline' ? '#0066FF' : '#64748B'}
                  strokeWidth={researchDataMode === 'offline' ? 2.3 : 1.9}
                />
                <Text
                  style={[
                    styles.researchDataModeText,
                    researchDataMode === 'offline' && styles.researchDataModeTextActive,
                  ]}
                >
                  Offline Data
                </Text>
              </TouchableOpacity>
            </View>

            {/* Auto-analysing Nearest Ocean Capsule: Bay of Bengal */}
            <View style={styles.nearestOceanBanner}>
              <DaylightGlassSurface
                borderRadius={16}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="translucent-glass"
                showSpecular={true}
                showCaustics={true}
              />
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.94)', 'rgba(238, 246, 255, 0.78)']}
                start={{ x: 0.0, y: 0.0 }}
                end={{ x: 1.0, y: 1.0 }}
                style={styles.nearestOceanGradient}
              >
                <View style={styles.nearestOceanLeft}>
                  <View style={styles.nearestOceanIconDisc}>
                    <Waves size={14} color="#0066FF" strokeWidth={2.2} />
                  </View>
                  <View style={styles.nearestOceanTextCol}>
                    <View style={styles.nearestOceanHeaderRow}>
                      <Text style={styles.nearestOceanTag}>AUTO-ANALYSING NEAREST OCEAN</Text>
                    </View>
                    <Text style={styles.nearestOceanTitle}>
                      Bay of Bengal <Text style={styles.nearestOceanShelf}>• Northern Shelf & Delta Plume</Text>
                    </Text>
                  </View>
                </View>
                <View style={styles.nearestOceanDistancePill}>
                  <Compass size={11} color="#0066FF" strokeWidth={2.2} />
                  <Text style={styles.nearestOceanDistanceText}>~185 km SE</Text>
                </View>
              </LinearGradient>
            </View>

            <View style={styles.researchBanner}>
              <View style={styles.researchBannerLeft}>
                <View style={styles.researchTagRow}>
                  <Text style={styles.researchTag}>
                    {researchDataMode === 'offline' ? 'OFFLINE IN-SITU SURVEY CACHE' : 'BAY OF BENGAL BIOMASS CONVERGENCE'}
                  </Text>
                  {activeUploadedDataset && (
                    <View style={styles.researchActiveSyncPill}>
                      <View style={styles.researchSyncDot} />
                      <Text style={styles.researchActiveSyncText}>IN-SITU SYNCED</Text>
                    </View>
                  )}
                </View>
                <View style={styles.researchValueRow}>
                  <Text style={styles.researchMainValue}>
                    {researchDataMode === 'offline' ? '2.38' : '2.42'}
                  </Text>
                  <Text style={styles.researchMainUnit}>mg/m³</Text>
                  <View style={[styles.researchDeltaPill, researchDataMode === 'offline' && styles.researchDeltaPillOffline]}>
                    <Text style={[styles.researchDeltaText, researchDataMode === 'offline' && styles.researchDeltaTextOffline]}>
                      {researchDataMode === 'offline' ? '● Synced 14m ago' : '↑ 0.32 bloom'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.researchSubtitle}>
                  {researchDataMode === 'offline'
                    ? (activeUploadedDataset ? `Local survey cache • ${activeUploadedDataset}` : 'Local survey cache • Station 12 CTD Cast')
                    : 'Gangetic delta plume • Upwelling thermal front • High optical density'}
                </Text>
              </View>
              <View style={[styles.satelliteBadge, researchDataMode === 'offline' && styles.satelliteBadgeOffline]}>
                <Activity size={13} color={researchDataMode === 'offline' ? '#059669' : '#0284C7'} strokeWidth={2.4} />
                <Text style={[styles.satelliteBadgeText, researchDataMode === 'offline' && styles.satelliteBadgeTextOffline]}>
                  {researchDataMode === 'offline' ? 'LOCAL' : 'INCOIS'}
                </Text>
              </View>
            </View>

            <View style={styles.researchMetricsGrid}>
              <View style={styles.researchMetricCard}>
                <View style={styles.researchMetricHeader}>
                  <Droplets size={12} color="#0066FF" strokeWidth={2} />
                  <Text style={styles.researchMetricLabel}>Salinity</Text>
                </View>
                <Text style={styles.researchMetricValue}>
                  {researchDataMode === 'offline' ? '32.6' : '32.4'} <Text style={styles.researchMetricUnit}>PSU</Text>
                </Text>
                <Text style={styles.researchMetricHint}>
                  {researchDataMode === 'offline' ? 'Local Sensor Log' : 'Bengal Marine Front'}
                </Text>
              </View>
              <View style={styles.researchMetricCard}>
                <View style={styles.researchMetricHeader}>
                  <Activity size={12} color="#059669" strokeWidth={2} />
                  <Text style={styles.researchMetricLabel}>Ocean pH</Text>
                </View>
                <Text style={styles.researchMetricValue}>
                  {researchDataMode === 'offline' ? '8.12' : '8.14'} <Text style={styles.researchMetricUnit}>pH</Text>
                </Text>
                <Text style={styles.researchMetricHint}>Alkaline Buffer</Text>
              </View>
              <View style={styles.researchMetricCard}>
                <View style={styles.researchMetricHeader}>
                  <Waves size={12} color="#0284C7" strokeWidth={2} />
                  <Text style={styles.researchMetricLabel}>Dissolved O₂</Text>
                </View>
                <Text style={styles.researchMetricValue}>
                  {researchDataMode === 'offline' ? '6.5' : '6.4'} <Text style={styles.researchMetricUnit}>mg/L</Text>
                </Text>
                <Text style={styles.researchMetricHint}>Normal Saturation</Text>
              </View>
              <View style={styles.researchMetricCard}>
                <View style={styles.researchMetricHeader}>
                  <Thermometer size={12} color="#EA580C" strokeWidth={2} />
                  <Text style={styles.researchMetricLabel}>SST Gradient</Text>
                </View>
                <Text style={styles.researchMetricValue}>
                  {researchDataMode === 'offline' ? '28.6' : '28.8'} <Text style={styles.researchMetricUnit}>°C</Text>
                </Text>
                <Text style={styles.researchMetricHint}>Tropical Warm Pool</Text>
              </View>
              <View style={styles.researchMetricCard}>
                <View style={styles.researchMetricHeader}>
                  <Eye size={12} color="#7C3AED" strokeWidth={2} />
                  <Text style={styles.researchMetricLabel}>Turbidity</Text>
                </View>
                <Text style={styles.researchMetricValue}>
                  {researchDataMode === 'offline' ? '14.8' : '14.2'} <Text style={styles.researchMetricUnit}>m</Text>
                </Text>
                <Text style={styles.researchMetricHint}>Secchi Depth</Text>
              </View>
              <View style={styles.researchMetricCard}>
                <View style={styles.researchMetricHeader}>
                  <Gauge size={12} color="#2563EB" strokeWidth={2} />
                  <Text style={styles.researchMetricLabel}>Thermocline</Text>
                </View>
                <Text style={styles.researchMetricValue}>
                  {researchDataMode === 'offline' ? '36' : '38'} <Text style={styles.researchMetricUnit}>m</Text>
                </Text>
                <Text style={styles.researchMetricHint}>Barrier Layer Onset</Text>
              </View>
            </View>

            {/* In-Situ Marine Data Ingest & Upload Action Card */}
            <TouchableOpacity
              activeOpacity={0.84}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setUploadModalVisible(true);
              }}
              style={styles.researchUploadCard}
            >
              <LinearGradient
                colors={['rgba(240, 247, 255, 0.95)', 'rgba(255, 255, 255, 0.98)']}
                start={{ x: 0.0, y: 0.0 }}
                end={{ x: 1.0, y: 1.0 }}
                style={styles.researchUploadGradient}
              >
                <View style={styles.researchUploadLeft}>
                  <View style={styles.researchUploadIconDisc}>
                    <CloudUpload size={17} color="#0066FF" strokeWidth={2.3} />
                  </View>
                  <View style={styles.researchUploadTextCol}>
                    <Text numberOfLines={1} style={styles.researchUploadTitle}>
                      {activeUploadedDataset ? 'In-Situ Dataset Synced' : 'Upload Marine Data'}
                    </Text>
                    <View style={styles.researchUploadSubRow}>
                      <View style={[styles.researchFormatsPill, activeUploadedDataset ? styles.researchFormatsPillSynced : null]}>
                        <Text style={[styles.researchFormatsText, activeUploadedDataset ? styles.researchFormatsTextSynced : null]}>
                          {activeUploadedDataset ? 'CALIBRATED' : 'CTD • NetCDF • CSV'}
                        </Text>
                      </View>
                      <Text numberOfLines={1} style={styles.researchUploadSubText}>
                        {activeUploadedDataset ? activeUploadedDataset : 'Sensor casts & glider logs'}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.researchUploadButtonPill, activeUploadedDataset ? styles.researchUploadButtonPillSynced : null]}>
                  {activeUploadedDataset && (
                    <Check size={11} color="#059669" strokeWidth={2.8} />
                  )}
                  <Text style={[styles.researchUploadButtonText, activeUploadedDataset ? styles.researchUploadButtonTextSynced : null]}>
                    {activeUploadedDataset ? 'Manage' : 'Upload'}
                  </Text>
                  <ChevronRight size={12} color={activeUploadedDataset ? '#059669' : '#0066FF'} strokeWidth={2.4} />
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {size === 'expanded' && (
              <View style={styles.expandedTelemetryDrawer}>
                <Text style={styles.expandedTelemetryTitle}>EXPANDED ENVIRONMENTAL TRENDS</Text>
                <View style={styles.expandedTrendGrid}>
                  <View style={styles.expandedTrendItem}>
                    <Text style={styles.expandedTrendLabel}>Turbidity Index</Text>
                    <Text style={styles.expandedTrendVal}>0.41 NTU (Clear)</Text>
                  </View>
                  <View style={styles.expandedTrendItem}>
                    <Text style={styles.expandedTrendLabel}>Orbital Overpass</Text>
                    <Text style={styles.expandedTrendVal}>Next in 2h 14m</Text>
                  </View>
                  <View style={styles.expandedTrendItem}>
                    <Text style={styles.expandedTrendLabel}>Dissolved O₂ Sat</Text>
                    <Text style={styles.expandedTrendVal}>102% Normal</Text>
                  </View>
                </View>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                if (onAskAi) {
                  onAskAi(
                    activeUploadedDataset
                      ? `Auto-analysing nearest ocean (Bay of Bengal - Northern Shelf): Correlate active in-situ dataset (${activeUploadedDataset}) with regional satellite chlorophyll-a plume, 32.4 PSU riverine salinity lens, and SST warm pool gradients.`
                      : 'Auto-analysing nearest ocean data (Bay of Bengal - Northern Shelf): Synthesize live biomass convergence index (2.42 mg/m³), Gangetic plume fronts, SST thermal gradients, and coastal safety parameters.'
                  );
                } else {
                  onNavigateTab('discovery');
                }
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
                  <Sparkles size={14} color="#0066FF" strokeWidth={2.4} />
                  <Text style={styles.detailedForecastText}>Tell agents to analyse the data</Text>
                </View>
                <ChevronRight size={14} color="#0066FF" strokeWidth={2.4} />
              </LinearGradient>
            </TouchableOpacity>
          </>
        ) : (
          /* ─── SAILING / DEFAULT WEATHER WIDGET (STANDARD & EXPANDED) ─── */
          <>
            <View style={styles.cardBodyRow}>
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

              <View style={styles.weatherRightCol}>
                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLeftPart}>
                    <View style={styles.telemetryIconWell}>
                      <Waves size={13} color="#0066FF" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.telemetryLabel}>Waves</Text>
                  </View>
                  <Text style={styles.telemetryValue}>{waveHeight} m</Text>
                </View>

                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLeftPart}>
                    <View style={styles.telemetryIconWell}>
                      <Wind size={13} color="#0066FF" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.telemetryLabel}>Wind</Text>
                  </View>
                  <Text numberOfLines={1} style={styles.telemetryValue}>{windSpeed}</Text>
                </View>

                <View style={styles.telemetryItem}>
                  <View style={styles.telemetryLeftPart}>
                    <View style={styles.telemetryIconWell}>
                      <Eye size={13} color="#0066FF" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.telemetryLabel}>Visibility</Text>
                  </View>
                  <Text style={styles.telemetryValue}>{visibility}</Text>
                </View>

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

            {size === 'expanded' && (
              <View style={styles.expandedTelemetryDrawer}>
                <Text style={styles.expandedTelemetryTitle}>EXPANDED SWELL & CURRENT TRENDS</Text>
                <View style={styles.expandedTrendGrid}>
                  <View style={styles.expandedTrendItem}>
                    <Text style={styles.expandedTrendLabel}>Primary Swell</Text>
                    <Text style={styles.expandedTrendVal}>1.2m @ 7.8s (124° SE)</Text>
                  </View>
                  <View style={styles.expandedTrendItem}>
                    <Text style={styles.expandedTrendLabel}>Surface Current</Text>
                    <Text style={styles.expandedTrendVal}>0.8 kn NW</Text>
                  </View>
                  <View style={styles.expandedTrendItem}>
                    <Text style={styles.expandedTrendLabel}>Ocean Salinity</Text>
                    <Text style={styles.expandedTrendVal}>34.8 PSU</Text>
                  </View>
                </View>
              </View>
            )}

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
          </>
        )}
      </View>
    );
  };

  const renderAskAiCard = (isFirst: boolean, isLast: boolean) => {
    const config = widgetConfigs.ask_ai;
    if (!config || !config.visible) return null;
    const size = config.size;

    return (
      <View key="ask_ai" style={styles.askAiCardContainer}>
        {showInlineControls && (
          <View style={styles.inlineCardControlBar}>
            <Text style={styles.inlineCardControlLabel}>AI Intelligence Capsule</Text>
            <View style={styles.inlineCardControlActions}>
              <TouchableOpacity
                disabled={isFirst}
                onPress={() => handleMoveCard('ask_ai', 'up')}
                style={[styles.inlineMiniBtn, isFirst && styles.inlineMiniBtnDisabled]}
              >
                <ArrowUp size={12} color={isFirst ? '#CBD5E1' : '#0E1E38'} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity
                disabled={isLast}
                onPress={() => handleMoveCard('ask_ai', 'down')}
                style={[styles.inlineMiniBtn, isLast && styles.inlineMiniBtnDisabled]}
              >
                <ArrowDown size={12} color={isLast ? '#CBD5E1' : '#0E1E38'} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleToggleVisibility('ask_ai')} style={styles.inlineMiniBtn}>
                <EyeOff size={12} color="#94A3B8" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {size === 'compact' ? (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onAskAi();
            }}
            style={[styles.askVarunaPill, styles.askVarunaPillCompact]}
          >
            <DaylightGlassSurface
              borderRadius={24}
              intensity={Platform.OS === 'ios' ? 78 : 55}
              tone="textured-liquid-glass"
              showCaustics={true}
              showSpecular={true}
            />
            <View style={styles.askOrbWrapperCompact}>
              <VarunaOrb size={26} active={true} showGlow={false} speed="normal" />
            </View>
            <Text numberOfLines={1} style={styles.askCompactPromptText}>Ask VARUNA anything about current seas...</Text>
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.askArrowButtonCompact}
            >
              <ArrowRight size={14} color="#ffffff" strokeWidth={2.4} />
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <>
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

              <View style={styles.askOrbWrapper}>
                <VarunaOrb size={40} active={true} showGlow={true} speed="normal" />
              </View>

              <View style={styles.askTextWrapper}>
                <Text style={styles.askTitle}>
                  <Text style={styles.askTitlePrefix}>Ask </Text>
                  <Text style={styles.askTitleBrand}>VARUNA</Text>
                </Text>
                <PromptQuestionCarousel />
              </View>

              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.askArrowButton}
              >
                <ArrowRight size={18} color="#ffffff" strokeWidth={2.4} />
              </LinearGradient>
            </TouchableOpacity>

            {size === 'expanded' && (
              <View style={styles.askExpandedChipsRow}>
                {['Wave forecast next 6h', 'High PFZ zones nearby', 'VHF Marine weather'].map((chipQuery) => (
                  <TouchableOpacity
                    key={chipQuery}
                    activeOpacity={0.78}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onAskAi(chipQuery);
                    }}
                    style={styles.askExpandedChip}
                  >
                    <Sparkles size={11} color="#0066FF" strokeWidth={2.0} />
                    <Text style={styles.askExpandedChipText}>{chipQuery}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    );
  };

  const renderQuickActionsCard = (isFirst: boolean, isLast: boolean) => {
    const config = widgetConfigs.quick_actions;
    if (!config || !config.visible) return null;
    const size = config.size;

    return (
      <View key="quick_actions" style={styles.quickActionsContainer}>
        {showInlineControls && (
          <View style={styles.inlineCardControlBar}>
            <Text style={styles.inlineCardControlLabel}>Voyage & Navigation Actions</Text>
            <View style={styles.inlineCardControlActions}>
              <TouchableOpacity
                disabled={isFirst}
                onPress={() => handleMoveCard('quick_actions', 'up')}
                style={[styles.inlineMiniBtn, isFirst && styles.inlineMiniBtnDisabled]}
              >
                <ArrowUp size={12} color={isFirst ? '#CBD5E1' : '#0E1E38'} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity
                disabled={isLast}
                onPress={() => handleMoveCard('quick_actions', 'down')}
                style={[styles.inlineMiniBtn, isLast && styles.inlineMiniBtnDisabled]}
              >
                <ArrowDown size={12} color={isLast ? '#CBD5E1' : '#0E1E38'} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleToggleVisibility('quick_actions')} style={styles.inlineMiniBtn}>
                <EyeOff size={12} color="#94A3B8" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {size === 'compact' ? (
          <View style={styles.compactActionsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onAskAi('Plan a new maritime voyage');
              }}
              style={styles.compactActionChip}
            >
              <Compass size={14} color="#0066FF" strokeWidth={2.2} />
              <Text style={styles.compactActionText}>Plan Voyage</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('map');
              }}
              style={styles.compactActionChip}
            >
              <Waves size={14} color="#0066FF" strokeWidth={2.2} />
              <Text style={styles.compactActionText}>Live Seas</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab('map');
              }}
              style={styles.compactActionChip}
            >
              <MapIcon size={14} color="#0066FF" strokeWidth={2.2} />
              <Text style={styles.compactActionText}>Explore</Text>
            </TouchableOpacity>
          </View>
        ) : (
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
              {size === 'expanded' && (
                <View style={styles.actionLiveBadge}>
                  <Text style={styles.actionLiveBadgeText}>Calm Seas</Text>
                </View>
              )}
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
              {size === 'expanded' && (
                <View style={styles.actionLiveBadge}>
                  <Text style={styles.actionLiveBadgeText}>28°C Sea</Text>
                </View>
              )}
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
              {size === 'expanded' && (
                <View style={styles.actionLiveBadge}>
                  <Text style={styles.actionLiveBadgeText}>Bathymetry</Text>
                </View>
              )}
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
        )}
      </View>
    );
  };

  const renderCardById = (id: CardWidgetId, index: number) => {
    const config = widgetConfigs[id];
    if (!config || !config.visible) return null;

    const isFirst = index === 0;
    const isLast = index === cardOrder.length - 1;
    const isEditing = activeEditingCardId === id;

    let cardContent: React.ReactNode = null;

    switch (id) {
      case 'telemetry':
        cardContent = renderTelemetryCard(isFirst, isLast);
        break;
      case 'ask_ai':
        cardContent = renderAskAiCard(isFirst, isLast);
        break;
      case 'quick_actions':
        cardContent = renderQuickActionsCard(isFirst, isLast);
        break;
      case 'marine_advisory':
        cardContent = (
          <MarineAdvisoryCard
            key="marine_advisory"
            size={config.size}
            onNavigateAlerts={() => onNavigateTab('alerts')}
            showInlineControls={false}
            canMoveUp={!isFirst}
            canMoveDown={!isLast}
            onMoveUp={() => handleMoveCard('marine_advisory', 'up')}
            onMoveDown={() => handleMoveCard('marine_advisory', 'down')}
            onHide={() => handleToggleVisibility('marine_advisory')}
            onChangeSize={(s) => handleChangeSize('marine_advisory', s)}
          />
        );
        break;
      case 'tides_celestial':
        cardContent = (
          <TidalDynamicsCard
            key="tides_celestial"
            size={config.size}
            onOpenMap={() => onNavigateTab('map')}
            showInlineControls={false}
            canMoveUp={!isFirst}
            canMoveDown={!isLast}
            onMoveUp={() => handleMoveCard('tides_celestial', 'up')}
            onMoveDown={() => handleMoveCard('tides_celestial', 'down')}
            onHide={() => handleToggleVisibility('tides_celestial')}
            onChangeSize={(s) => handleChangeSize('tides_celestial', s)}
          />
        );
        break;
      default:
        return null;
    }

    const prevId = index > 0 ? cardOrder[index - 1] : null;
    const nextId = index < cardOrder.length - 1 ? cardOrder[index + 1] : null;
    const prevTitle = prevId ? widgetConfigs[prevId]?.title : undefined;
    const nextTitle = nextId ? widgetConfigs[nextId]?.title : undefined;

    return (
      <HoldableWidgetCard
        key={id}
        id={id}
        title={config.title}
        currentSize={config.size}
        isEditing={isEditing}
        canMoveUp={!isFirst}
        canMoveDown={!isLast}
        prevTitle={prevTitle}
        nextTitle={nextTitle}
        onStartEditing={() => setActiveEditingCardId(id)}
        onStopEditing={() => setActiveEditingCardId(null)}
        onMoveUp={() => handleMoveCard(id, 'up')}
        onMoveDown={() => handleMoveCard(id, 'down')}
        onChangeSize={(s) => handleChangeSize(id, s)}
        onDragStateChange={(isDragging) => setIsDraggingAnyCard(isDragging)}
      >
        {cardContent}
      </HoldableWidgetCard>
    );
  };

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
        scrollEnabled={!isDraggingAnyCard}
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
            {/* Header Task Switcher Button */}
            <TouchableOpacity
              accessibilityLabel="Change Mission Task"
              activeOpacity={0.76}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTaskModalVisible(true);
              }}
              style={styles.headerTaskButton}
            >
              <DaylightGlassSurface
                borderRadius={16}
                intensity={Platform.OS === 'ios' ? 70 : 50}
                tone="chip"
                showSpecular={true}
                showCaustics={false}
              />
              <CurrentTaskIcon size={13} color="#0066FF" strokeWidth={2.2} />
              <Text style={styles.headerTaskButtonText}>
                {selectedMissionTask === 'other' ? 'Other' : selectedMissionTask}
              </Text>
              <ChevronDown size={11} color="#55708E" strokeWidth={2.2} />
            </TouchableOpacity>

            {/* Frosted Widgets & Layout Studio Button */}
            <TouchableOpacity
              accessibilityLabel="Widgets and Layout"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setWidgetStudioVisible(true);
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
              <LayoutGrid size={18} color="#0066FF" strokeWidth={2.0} />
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
              {user?.photoURL ? (
                <Image
                  source={{ uri: user.photoURL }}
                  style={styles.headerAvatarImage}
                  resizeMode="cover"
                />
              ) : (
                <User size={18} color="#0E1E38" strokeWidth={1.9} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Morning Greeting Section */}
        <View style={[styles.greetingSection, isCompact && { marginTop: 14, marginBottom: 10 }]}>
              <Text style={styles.greetingTitle}>
            Good Morning,{'\n'}
            <Text style={styles.greetingTitleAccent}>
              {user?.displayName ? `${user.displayName.split(' ')[0]}.` : 'Captain.'}
            </Text>
          </Text>
          <Text style={styles.greetingSubtitle}>
            Calmer decisions for{'\n'}a safer tomorrow.
          </Text>
        </View>

        {/* Dynamic Customizable & Resizable Card Deck */}
        {cardOrder.map((id, index) => renderCardById(id, index))}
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

      {/* Change Mission Task Modal */}
      <Modal
        visible={taskModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setTaskModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setTaskModalVisible(false)}
          />

          <View style={styles.taskModalCard}>
            <DaylightGlassSurface
              borderRadius={28}
              intensity={Platform.OS === 'ios' ? 85 : 60}
              tone="translucent-glass"
              showSpecular={true}
              showCaustics={true}
            />

            <View style={styles.taskModalInner}>
              <View style={styles.taskModalHeaderRow}>
                <View>
                  <Text style={styles.taskModalTitle}>Change Mission Task</Text>
                  <Text style={styles.taskModalSubtitle}>Select operational mode for front-page telemetry</Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  activeOpacity={0.75}
                  onPress={() => setTaskModalVisible(false)}
                >
                  <X size={16} color="#0E1E38" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>

              <View style={styles.taskModalOptionsList}>
                {TASK_CHOICES.map((item) => {
                  const isSelected = selectedMissionTask === item.id;
                  const Icon = item.icon;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.taskModalOptionCard,
                        isSelected && styles.taskModalOptionCardActive,
                      ]}
                      activeOpacity={0.76}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedMissionTask(item.id);
                        if (onChangeTask) {
                          onChangeTask(item.id);
                        }
                        setTaskModalVisible(false);
                      }}
                    >
                      <View style={styles.taskModalOptionLeft}>
                        <View
                          style={[
                            styles.taskModalIconDisc,
                            isSelected && styles.taskModalIconDiscActive,
                          ]}
                        >
                          <Icon
                            size={16}
                            color={isSelected ? '#FFFFFF' : '#0066FF'}
                            strokeWidth={2.2}
                          />
                        </View>
                        <View style={styles.taskModalTextWrapper}>
                          <Text
                            style={[
                              styles.taskModalOptionTitle,
                              isSelected && styles.taskModalOptionTitleActive,
                            ]}
                          >
                            {item.number}. {item.title}
                          </Text>
                          <Text style={styles.taskModalOptionDesc}>{item.desc}</Text>
                        </View>
                      </View>
                      {isSelected && (
                        <View style={styles.taskModalCheckDisc}>
                          <Check size={11} color="#FFFFFF" strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Widgets & Layout Studio Modal */}
      <WidgetStudioModal
        visible={widgetStudioVisible}
        onClose={() => setWidgetStudioVisible(false)}
        widgetConfigs={widgetConfigs}
        cardOrder={cardOrder}
        onToggleVisibility={handleToggleVisibility}
        onChangeSize={handleChangeSize}
        onMoveCard={handleMoveCard}
        onResetDefault={handleResetDefault}
        showInlineControls={showInlineControls}
        onToggleInlineControls={() => setShowInlineControls((prev) => !prev)}
      />

      {/* Marine Data Upload & Ingestion Modal */}
      <MarineDataUploadModal
        visible={uploadModalVisible}
        onClose={() => setUploadModalVisible(false)}
        onUploadSuccess={(datasetName) => {
          setActiveUploadedDataset(datasetName);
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
  headerAvatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 21,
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
  conditionBlueDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: '#0066FF',
  },
  conditionCyanDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: '#0284C7',
  },
  conditionStatusText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#0E1E38',
  },

  /* Header Task Switcher Button */
  headerTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTaskButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    zIndex: 2,
  },

  /* Task Selection Modal Styles */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 30, 60, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as any) : {}),
  },
  taskModalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  taskModalInner: {
    padding: 20,
    zIndex: 2,
  },
  taskModalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  taskModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#0E1E38',
    letterSpacing: -0.3,
  },
  taskModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#5D7C9D',
    marginTop: 2,
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskModalOptionsList: {
    gap: 10,
  },
  taskModalOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', transition: 'all 0.2s ease' } as any) : {}),
  },
  taskModalOptionCardActive: {
    backgroundColor: 'rgba(235, 243, 255, 0.95)',
    borderColor: '#0066FF',
    borderWidth: 1.5,
  },
  taskModalOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  taskModalIconDisc: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskModalIconDiscActive: {
    backgroundColor: '#0066FF',
  },
  taskModalTextWrapper: {
    flex: 1,
  },
  taskModalOptionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#1A3350',
  },
  taskModalOptionTitleActive: {
    color: '#0066FF',
  },
  taskModalOptionDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  taskModalCheckDisc: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0066FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  /* Fisherman-First Fishing Card Styles */
  compactFishingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  compactFishThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#0E1E38',
  },
  compactFishTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  compactFishTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compactFishTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#0E1E38',
    letterSpacing: -0.2,
  },
  compactProbPill: {
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    borderWidth: 0.8,
    borderColor: 'rgba(0, 102, 255, 0.20)',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  compactProbText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9.5,
    color: '#0066FF',
  },
  compactFishSub: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#55708E',
    marginTop: 2,
  },

  /* Standard & Deep View Fishing Card */
  fisherHeroContainer: {
    height: 146,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    position: 'relative',
    backgroundColor: '#0E1E38',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.70)',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 3,
  },
  fisherHeroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  fisherHeroGradient: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 12,
  },
  fisherTopBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fisherProbPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    backgroundColor: '#0066FF',
    paddingHorizontal: 7.5,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
    elevation: 2,
  },
  fisherProbDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#7DD3FC',
  },
  fisherProbPillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9.5,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  fisherZonePill: {
    backgroundColor: 'rgba(10, 30, 60, 0.60)',
    paddingHorizontal: 7.5,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  fisherZonePillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#E0F2FE',
  },
  fisherHeroInfo: {
    marginTop: 'auto',
  },
  fisherFishTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 20,
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.55)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 4,
  },
  fisherFishSubtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#E0F2FE',
    marginTop: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.50)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  fisherConditionsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  fisherConditionItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fisherConditionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8.5,
    color: '#64748B',
    marginBottom: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  fisherConditionVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    color: '#0E1E38',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  fisherConditionSub: {
    fontFamily: 'Inter_500Medium',
    fontSize: 9,
    color: '#0066FF',
    marginTop: 2,
    textAlign: 'center',
  },
  fisherExpandedCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.50)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 12,
  },
  fisherExpandedTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  fisherSecondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  fisherSecondaryItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderRadius: 10,
    padding: 9,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.90)',
  },
  fisherSecondaryName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#1A3350',
  },
  fisherSecondaryDepth: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: '#0066FF',
    marginTop: 2,
  },
  fisherMapButton: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  fisherMapGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  fisherMapLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fisherMapText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0066FF',
  },

  /* Research Analytics Styles */
  nearestOceanBanner: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#FFFFFF',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
    position: 'relative',
    zIndex: 2,
  },
  nearestOceanGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  nearestOceanLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  nearestOceanIconDisc: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearestOceanTextCol: {
    flex: 1,
  },
  nearestOceanHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nearestOceanTag: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8.5,
    color: '#0066FF',
    letterSpacing: 0.6,
  },
  nearestOceanTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
    marginTop: 1.5,
  },
  nearestOceanShelf: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#55708E',
  },
  nearestOceanDistancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 0.8,
    borderColor: 'rgba(0, 102, 255, 0.18)',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  nearestOceanDistanceText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: '#0066FF',
  },
  researchDataModeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(235, 243, 255, 0.75)',
    borderRadius: 12,
    padding: 3,
    marginBottom: 10,
    borderWidth: 0.8,
    borderColor: 'rgba(200, 222, 250, 0.65)',
    zIndex: 2,
  },
  researchDataModeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 5,
    borderRadius: 9,
  },
  researchDataModeTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.10,
    shadowRadius: 3,
    elevation: 2,
  },
  researchDataModeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#64748B',
  },
  researchDataModeTextActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0066FF',
  },
  researchDataModeActiveDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#0066FF',
    marginLeft: 2,
  },
  researchDataModeOfflineDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#059669',
    marginLeft: 2,
  },
  researchDeltaPillOffline: {
    backgroundColor: 'rgba(5, 150, 105, 0.10)',
  },
  researchDeltaTextOffline: {
    color: '#059669',
  },
  satelliteBadgeOffline: {
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    borderColor: 'rgba(5, 150, 105, 0.20)',
  },
  satelliteBadgeTextOffline: {
    color: '#059669',
  },
  researchBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    zIndex: 2,
  },
  researchBannerLeft: {
    flex: 1,
  },
  researchTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  researchTag: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#0066FF',
    letterSpacing: 0.6,
  },
  researchActiveSyncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(5, 150, 105, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
  },
  researchSyncDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#059669',
  },
  researchActiveSyncText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8.5,
    color: '#059669',
    letterSpacing: 0.4,
  },
  researchValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginVertical: 1,
  },
  researchMainValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: '#0284C7',
    letterSpacing: -0.5,
  },
  researchMainUnit: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#55708E',
  },
  researchDeltaPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  researchDeltaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#059669',
  },
  researchSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#55708E',
    marginTop: 2,
  },
  satelliteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.18)',
  },
  satelliteBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: '#0284C7',
  },
  researchMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
    zIndex: 2,
  },
  researchMetricCard: {
    flexBasis: '31%',
    flexGrow: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.50)',
    borderRadius: 12,
    padding: 8,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  researchMetricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  researchMetricLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: '#64748B',
  },
  researchMetricValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#0E1E38',
  },
  researchMetricUnit: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9,
    color: '#64748B',
  },
  researchMetricHint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 8.5,
    color: '#64748B',
    marginTop: 1,
  },

  /* Research Marine Data Ingest & Upload Card */
  researchUploadCard: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 12,
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
    zIndex: 2,
  },
  researchUploadGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  researchUploadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  researchUploadIconDisc: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 102, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  researchUploadTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  researchUploadTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
    marginBottom: 3,
  },
  researchUploadSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  researchFormatsPill: {
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    borderRadius: 5,
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
  },
  researchFormatsPillSynced: {
    backgroundColor: 'rgba(5, 150, 105, 0.12)',
  },
  researchFormatsText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 8.5,
    color: '#0066FF',
    letterSpacing: 0.3,
  },
  researchFormatsTextSynced: {
    color: '#059669',
  },
  researchUploadSubText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#55708E',
  },
  researchUploadButtonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 0.8,
    borderColor: 'rgba(0, 102, 255, 0.20)',
    flexShrink: 0,
  },
  researchUploadButtonPillSynced: {
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    borderColor: 'rgba(5, 150, 105, 0.25)',
  },
  researchUploadButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0066FF',
  },
  researchUploadButtonTextSynced: {
    color: '#059669',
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

  /* Card Size and Controls */
  inlineCardControlBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    marginBottom: 8,
    borderBottomWidth: 0.8,
    borderBottomColor: 'rgba(226, 232, 240, 0.8)',
    zIndex: 4,
  },
  inlineCardControlLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#0066FF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inlineCardControlActions: {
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

  /* Header Cluster & Size Cycle Button */
  cardHeaderRightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardSizeCycleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 10,
    backgroundColor: 'rgba(241, 245, 249, 0.85)',
    borderWidth: 0.8,
    borderColor: 'rgba(203, 213, 225, 0.8)',
  },
  cardSizeCycleText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#64748B',
  },
  cardMiniSizeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    borderWidth: 0.8,
    borderColor: 'rgba(203, 213, 225, 0.8)',
    marginRight: 6,
  },

  /* Compact Telemetry */
  compactTelemetryBody: {
    paddingTop: 4,
  },
  compactTelemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  compactTelemetryMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  compactTempText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: '#0E1E38',
  },
  compactConditionText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#475569',
  },
  compactPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  compactMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(238, 244, 252, 0.8)',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  compactMiniPillText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0066FF',
  },
  compactTelemetryTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
  },
  compactTelemetrySub: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#64748B',
  },

  /* Expanded Telemetry Drawer */
  expandedTelemetryDrawer: {
    backgroundColor: 'rgba(248, 250, 252, 0.85)',
    borderRadius: 14,
    padding: 10,
    marginTop: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  expandedTelemetryTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  expandedTrendGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  expandedTrendItem: {
    flex: 1,
  },
  expandedTrendLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#64748B',
  },
  expandedTrendVal: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0E1E38',
    marginTop: 1,
  },

  /* Ask AI Container & Sizing */
  askAiCardContainer: {
    marginBottom: 14,
  },
  askVarunaPillCompact: {
    height: 48,
    paddingHorizontal: 12,
  },
  askOrbWrapperCompact: {
    marginRight: 8,
  },
  askCompactPromptText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  askArrowButtonCompact: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  askExpandedChipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  askExpandedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  askExpandedChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0066FF',
  },

  /* Quick Actions Container & Sizing */
  quickActionsContainer: {
    marginBottom: 14,
  },
  compactActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  compactActionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  compactActionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E1E38',
  },
  actionLiveBadge: {
    backgroundColor: 'rgba(0, 102, 255, 0.1)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  actionLiveBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    color: '#0066FF',
  },
});
