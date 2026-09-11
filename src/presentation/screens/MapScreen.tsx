import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
  Image,
  Animated,
  PanResponder,
  LayoutAnimation,
  UIManager,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Search,
  SlidersHorizontal,
  Crosshair,
  Layers,
  ChevronDown,
  ChevronUp,
  Compass,
  Plus,
  Minus,
  Navigation,
  Fish,
  Waves,
  Anchor,
  Ship,
  Globe,
  Bell,
  RefreshCw,
  User,
} from 'lucide-react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import {
  InteractiveOceanMap,
  MapMarkerLocation,
  MapLayerType,
} from '../components/map/InteractiveOceanMap';
import { TabType } from '../components/navigation/BottomNavBar';
import { useLiveTelemetry } from '../../data/hooks/useLiveTelemetry';
import { LocationSearchModal } from '../components/common/LocationSearchModal';
import { mapRepository } from '../../data/repositories/mapRepository';
import { useAuth } from '../context/AuthContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface MapScreenProps {
  onNavigateTab?: (tab: TabType) => void;
}

export const MapScreen: React.FC<MapScreenProps> = React.memo(({ onNavigateTab }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 4;

  const telemetry = useLiveTelemetry();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeLayer, setActiveLayer] = useState<MapLayerType>('nautical');
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [focusTarget, setFocusTarget] = useState<{ lat: number; lng: number } | null>(null);

  const defaultCoordinates = {
    latitude: 22.7958,
    longitude: 86.1761,
  };

  const userLat = telemetry.coordinates?.latitude || defaultCoordinates.latitude;
  const userLng = telemetry.coordinates?.longitude || defaultCoordinates.longitude;

  const pfzTarget = {
    name: 'Thermal Front Sector Alpha',
    coordinates: '22.8458°N, 86.2561°E',
    lat: 22.8458,
    lng: 86.2561,
    matchPercent: 96,
    distanceNm: '5.3 NM',
    bearingDeg: '56°',
    etaMins: 38,
    seaTemp: '28.2°C',
    tempStatus: 'Optimal Gradient',
    depthM: '58 m',
    chlorophyll: 'Chl 2.6 mg/m³',
    targetSpecies: ['Yellowfin Tuna', 'Skipjack', 'Indian Mackerel'],
  };

  // ── GPS Refresh State & Animation ──
  const [isRefreshingGps, setIsRefreshingGps] = useState(false);
  const spinAnim = useRef(new Animated.Value(0)).current;

  // ── Lower Toggle Bar (PFZ Sheet) Collapse & Gestures ──
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  const chevronAnim = useRef(new Animated.Value(0)).current;

  const toggleSheet = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const willCollapse = !isSheetCollapsed;
    setIsSheetCollapsed(willCollapse);
    Animated.timing(chevronAnim, {
      toValue: willCollapse ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  const collapseSheet = () => {
    if (!isSheetCollapsed) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsSheetCollapsed(true);
      Animated.timing(chevronAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  };

  const expandSheet = () => {
    if (isSheetCollapsed) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsSheetCollapsed(false);
      Animated.timing(chevronAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  };

  const chevronRotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 10,
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > 20) {
          collapseSheet();
        } else if (gesture.dy < -20) {
          expandSheet();
        }
      },
    })
  ).current;

  const handleLocateMe = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setFocusTarget({ lat: userLat, lng: userLng });
    setZoomLevel(1.0);
  };

  const handleRefreshGps = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsRefreshingGps(true);
    spinAnim.setValue(0);
    Animated.timing(spinAnim, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
    }).start(() => setIsRefreshingGps(false));

    // Re-lock to GPS hardware telemetry & refocus
    telemetry.resetToGps();
    telemetry.refresh();
    handleLocateMe();
  };

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handleFocusPfz = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setFocusTarget({ lat: pfzTarget.lat, lng: pfzTarget.lng });
    setZoomLevel(1.2);
  };

  const handleZoomIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setZoomLevel((prev) => Math.min(prev + 0.15, 1.8));
  };

  const handleZoomOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setZoomLevel((prev) => Math.max(prev - 0.15, 0.7));
  };

  const handleResetNorth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    handleLocateMe();
  };

  const handleLayerSelect = (layer: MapLayerType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveLayer(layer);
  };

  const cycleLayer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const layers: MapLayerType[] = ['nautical', 'vessels', 'satellite', 'seamarks'];
    const nextIdx = (layers.indexOf(activeLayer) + 1) % layers.length;
    setActiveLayer(layers[nextIdx]);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* 1. Full-Bleed Daylight Marine Map Viewport */}
      <View style={styles.mapCanvas}>
        <InteractiveOceanMap
          activeLayer={activeLayer}
          zoomLevel={zoomLevel}
          userCoordinates={{ latitude: userLat, longitude: userLng }}
          speedKnots={telemetry.gpsState.speedKnots}
          headingDeg={telemetry.gpsState.headingDeg}
          focusTarget={focusTarget}
        />
      </View>

      {/* 2. Top Header Bar (Solid daylight sky canopy - non-transparent with map) */}
      <LinearGradient
        colors={['#EBF5FE', '#D5ECFE', 'rgba(188, 224, 253, 0.96)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.topHeaderBar, { paddingTop: topPadding }]}
      >
        {/* Brand Row + GPS Status + Bell + Avatar */}
        <View style={styles.headerContainer}>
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

          <View style={styles.headerRightActions}>
            {/* Live GPS Refresh Action Pill */}
            <TouchableOpacity
              accessibilityLabel="Refresh GPS"
              activeOpacity={0.75}
              onPress={handleRefreshGps}
              style={styles.gpsStatusPill}
            >
              <Animated.View style={{ transform: [{ rotate: spinInterpolate }] }}>
                <RefreshCw size={12.5} color="#0066FF" strokeWidth={2.4} />
              </Animated.View>
              <Text style={styles.gpsStatusText}>Refresh</Text>
            </TouchableOpacity>

            {/* Bell Notification Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onNavigateTab?.('alerts')}
              style={styles.circleIconButton}
            >
              <Bell size={17} color="#0E1E38" strokeWidth={2.0} />
            </TouchableOpacity>

            {/* User Profile Avatar */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onNavigateTab?.('profile')}
              style={styles.avatarButton}
            >
              {user?.photoURL ? (
                <Image
                  source={{ uri: user.photoURL }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={[
                    styles.avatarImage,
                    {
                      backgroundColor: '#EBF5FE',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  ]}
                >
                  <User size={18} color="#0066FF" strokeWidth={2.0} />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* 3. Floating Search Bar */}
      <View style={styles.searchBarWrapper}>
        <View style={styles.searchBar}>
          <Search size={18} color="#55708E" strokeWidth={2.0} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search location, coordinates..."
            placeholderTextColor="#64748B"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchModalVisible(true)}
          />
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setSearchModalVisible(true)}
            style={styles.filterButton}
          >
            <SlidersHorizontal size={18} color="#0066FF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 4. Sub-Header Status Pills (Coordinates & Active Layer) */}
      <View style={styles.subPillsRow}>
        <View style={styles.coordPill}>
          <Crosshair size={12} color="#0066FF" strokeWidth={2.2} />
          <Text style={styles.coordPillText}>
            {userLat.toFixed(4)}°N, {userLng.toFixed(4)}°E
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={cycleLayer}
          style={styles.layerPill}
        >
          <Layers size={13} color="#0066FF" strokeWidth={2.2} />
          <Text style={styles.layerPillText}>
            {activeLayer === 'nautical'
              ? 'Nautical'
              : activeLayer === 'vessels'
              ? 'AIS Fleet'
              : activeLayer === 'satellite'
              ? 'Satellite'
              : 'Seamarks'}
          </Text>
          <ChevronDown size={14} color="#64748B" strokeWidth={2.0} />
        </TouchableOpacity>
      </View>

      {/* 5. Left Floating Quick Layer Dock (4 Squircles) */}
      <View style={styles.leftQuickDock}>
        {/* Button 1: Nautical */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => handleLayerSelect('nautical')}
          style={[styles.dockButton, activeLayer === 'nautical' && styles.dockButtonActive]}
        >
          {activeLayer === 'nautical' && <View style={styles.dockActiveDot} />}
          <Compass
            size={20}
            color={activeLayer === 'nautical' ? '#0066FF' : '#475569'}
            strokeWidth={2.2}
          />
          <Text
            style={[styles.dockText, activeLayer === 'nautical' && styles.dockTextActive]}
            numberOfLines={1}
          >
            Nautical
          </Text>
        </TouchableOpacity>

        {/* Button 2: AIS Fleet */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => handleLayerSelect('vessels')}
          style={[styles.dockButton, activeLayer === 'vessels' && styles.dockButtonActive]}
        >
          {activeLayer === 'vessels' && <View style={styles.dockActiveDot} />}
          <Ship
            size={19}
            color={activeLayer === 'vessels' ? '#0066FF' : '#475569'}
            strokeWidth={2.0}
          />
          <Text
            style={[styles.dockText, activeLayer === 'vessels' && styles.dockTextActive]}
            numberOfLines={1}
          >
            AIS Fleet
          </Text>
        </TouchableOpacity>

        {/* Button 3: Satellite */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => handleLayerSelect('satellite')}
          style={[styles.dockButton, activeLayer === 'satellite' && styles.dockButtonActive]}
        >
          {activeLayer === 'satellite' && <View style={styles.dockActiveDot} />}
          <Globe
            size={19}
            color={activeLayer === 'satellite' ? '#0066FF' : '#475569'}
            strokeWidth={2.0}
          />
          <Text
            style={[styles.dockText, activeLayer === 'satellite' && styles.dockTextActive]}
            numberOfLines={1}
          >
            Satellite
          </Text>
        </TouchableOpacity>

        {/* Button 4: Seamarks */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => handleLayerSelect('seamarks')}
          style={[styles.dockButton, activeLayer === 'seamarks' && styles.dockButtonActive]}
        >
          {activeLayer === 'seamarks' && <View style={styles.dockActiveDot} />}
          <Anchor
            size={19}
            color={activeLayer === 'seamarks' ? '#0066FF' : '#475569'}
            strokeWidth={2.0}
          />
          <Text
            style={[styles.dockText, activeLayer === 'seamarks' && styles.dockTextActive]}
            numberOfLines={1}
          >
            Seamarks
          </Text>
        </TouchableOpacity>
      </View>

      {/* 6. Right Floating Map Controls (Crosshair, Zoom +/-, Compass Rose) */}
      <View style={styles.rightControlsCol}>
        {/* Recenter / Locate Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleLocateMe}
          style={styles.circleControlButton}
        >
          <Crosshair size={20} color="#0E1E38" strokeWidth={2.0} />
        </TouchableOpacity>

        {/* Zoom In / Out Vertical Capsule */}
        <View style={styles.zoomPill}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleZoomIn}
            style={styles.zoomButtonHalf}
          >
            <Plus size={19} color="#0E1E38" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.zoomDivider} />
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleZoomOut}
            style={styles.zoomButtonHalf}
          >
            <Minus size={19} color="#0E1E38" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        {/* Compass Rose Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleResetNorth}
          style={styles.compassRoseButton}
        >
          <Text style={styles.compassNLabel}>N</Text>
          <Navigation size={18} color="#0066FF" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      {/* 7. Bottom Floating Nearest Potential Fishing Zone (PFZ) Sheet (Scrolldownable & Collapsible) */}
      <View style={styles.bottomSheetContainer}>
        {/* Drag Pill Handle Area */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={toggleSheet}
          style={styles.dragHandleTouchArea}
          {...panResponder.panHandlers}
        >
          <View style={styles.dragHandle} />
        </TouchableOpacity>

        {/* Header Row (Tappable + Gestures to scroll down / collapse or toggle) */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={toggleSheet}
          style={styles.sheetHeaderRow}
          {...panResponder.panHandlers}
        >
          <View style={styles.sheetHeaderLeft}>
            <View style={styles.fishIconCircle}>
              <Fish size={20} color="#0284C7" strokeWidth={2.0} />
            </View>
            <View style={styles.headerTextCol}>
              <Text style={styles.sheetTitle} numberOfLines={1}>Nearest Potential Fishing Zone</Text>
              <Text style={styles.sheetSubtitle} numberOfLines={1}>Live Satellite Upwelling Front</Text>
            </View>
          </View>

          <View style={styles.sheetHeaderRight}>
            <View style={styles.matchBadge}>
              <Text style={styles.matchBadgeText}>{pfzTarget.matchPercent}% Match</Text>
            </View>
            <View style={styles.sheetChevronWell}>
              <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                <ChevronDown size={16} color="#0284C7" strokeWidth={2.4} />
              </Animated.View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Collapsible Body Content: Thermal Card & Species Row (Scrollable on small screens) */}
        {!isSheetCollapsed && (
          <ScrollView
            style={styles.sheetScrollBody}
            contentContainerStyle={styles.sheetScrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
            nestedScrollEnabled={true}
          >
            {/* Inner Thermal Front Card */}
            <View style={styles.thermalCard}>
              {/* Title & Focus on Map Row */}
              <View style={styles.thermalCardTopRow}>
                <View>
                  <Text style={styles.thermalTitle}>{pfzTarget.name}</Text>
                  <Text style={styles.thermalCoords}>{pfzTarget.coordinates}</Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleFocusPfz}
                  style={styles.focusButton}
                >
                  <Navigation size={13} color="#1D4ED8" strokeWidth={2.3} />
                  <Text style={styles.focusButtonText}>Focus on Map</Text>
                </TouchableOpacity>
              </View>

              {/* 3-Column Metrics Readout */}
              <View style={styles.metricsRow}>
                {/* Col 1: Distance / Bearing (Premium Nautical Compass) */}
                <View style={styles.metricItem}>
                  <View style={styles.metricLabelRow}>
                    <View style={styles.metricIconPill}>
                      <Compass size={11} color="#0066FF" strokeWidth={2.3} />
                    </View>
                    <Text style={styles.metricLabelText}>Distance / Bearing</Text>
                  </View>
                  <Text style={styles.metricMainValue}>
                    {pfzTarget.distanceNm} <Text style={styles.metricUnitValue}>({pfzTarget.bearingDeg})</Text>
                  </Text>
                  <Text style={styles.metricSubValue}>~{pfzTarget.etaMins} mins ETA</Text>
                </View>

                <View style={styles.metricDivider} />

                {/* Col 2: Thermal SST Front */}
                <View style={styles.metricItem}>
                  <View style={styles.metricLabelRow}>
                    <View style={styles.metricIconPill}>
                      <Waves size={11} color="#0066FF" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.metricLabelText}>Thermal SST Front</Text>
                  </View>
                  <Text style={styles.metricMainValue}>{pfzTarget.seaTemp}</Text>
                  <Text style={styles.metricSubValue}>{pfzTarget.tempStatus}</Text>
                </View>

                <View style={styles.metricDivider} />

                {/* Col 3: Seabed Depth */}
                <View style={styles.metricItem}>
                  <View style={styles.metricLabelRow}>
                    <View style={styles.metricIconPill}>
                      <Anchor size={11} color="#0066FF" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.metricLabelText}>Seabed Depth</Text>
                  </View>
                  <Text style={styles.metricMainValue}>{pfzTarget.depthM}</Text>
                  <Text style={styles.metricSubValue}>{pfzTarget.chlorophyll}</Text>
                </View>
              </View>
            </View>

            {/* Target Species Pills Row */}
            <View style={styles.speciesRow}>
              <Text style={styles.speciesLabel}>Target Species:</Text>
              <View style={styles.speciesChipsList}>
                {pfzTarget.targetSpecies.map((species, idx) => (
                  <View key={idx} style={styles.speciesChip}>
                    <Text style={styles.speciesChipText}>{species}</Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        )}
      </View>

      {/* Location Search Modal */}
      <LocationSearchModal
        visible={searchModalVisible}
        onClose={() => setSearchModalVisible(false)}
        onSelectLocation={(loc) => {
          setSearchModalVisible(false);
          setFocusTarget({ lat: loc.latitude, lng: loc.longitude });
          setZoomLevel(1.15);
        }}
        onResetToGps={handleLocateMe}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#E2EFF9',
  },
  mapCanvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topHeaderBar: {
    zIndex: 100,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 102, 255, 0.08)',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 4,
    paddingBottom: 8,
  },
  headerContainer: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLockup: {
    paddingTop: 2,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 7,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  gpsStatusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E2442',
  },
  circleIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },

  /* Search Bar */
  searchBarWrapper: {
    marginTop: 10,
    marginHorizontal: 14,
    zIndex: 90,
  },
  searchBar: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#0E2442',
  },
  filterButton: {
    padding: 4,
  },

  /* Sub-Header Pills */
  subPillsRow: {
    marginTop: 10,
    marginHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 80,
  },
  coordPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    borderRadius: 18,
    height: 34,
    paddingHorizontal: 12,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  coordPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E2442',
  },
  layerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    borderRadius: 18,
    height: 34,
    paddingHorizontal: 12,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  layerPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E2442',
  },

  /* Left Floating Quick Layer Dock */
  leftQuickDock: {
    position: 'absolute',
    left: 14,
    top: 238,
    gap: 10,
    zIndex: 70,
  },
  dockButton: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  dockButtonActive: {
    backgroundColor: '#EDF5FE',
    borderColor: '#3B82F6',
    borderWidth: 1.5,
  },
  dockActiveDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#2563EB',
  },
  dockText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 9.5,
    color: '#475569',
    marginTop: 2,
  },
  dockTextActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#2563EB',
  },

  /* Right Floating Controls */
  rightControlsCol: {
    position: 'absolute',
    right: 14,
    top: 250,
    gap: 12,
    alignItems: 'center',
    zIndex: 70,
  },
  circleControlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 3,
  },
  zoomPill: {
    width: 44,
    height: 86,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 3,
  },
  zoomButtonHalf: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomDivider: {
    width: 26,
    height: 1,
    backgroundColor: 'rgba(203, 213, 225, 0.7)',
  },
  compassRoseButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 3,
  },
  compassNLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#0E2442',
    marginBottom: -2,
  },

  /* Bottom Floating PFZ Sheet */
  bottomSheetContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: Platform.OS === 'ios' ? 98 : 88,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
    zIndex: 85,
    overflow: 'hidden',
  },
  dragHandleTouchArea: {
    width: '100%',
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  sheetHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    marginRight: 8,
  },
  fishIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  sheetTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13.5,
    color: '#0E1E38',
  },
  sheetSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  sheetHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sheetChevronWell: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  matchBadge: {
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  matchBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#15803D',
  },
  sheetScrollBody: {
    maxHeight: 280,
    marginTop: 8,
  },
  sheetScrollContent: {
    paddingBottom: 2,
  },

  /* Inner Thermal Card */
  thermalCard: {
    backgroundColor: 'rgba(240, 248, 255, 0.70)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCEBFA',
    padding: 12,
  },
  thermalCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  thermalTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#0E1E38',
  },
  thermalCoords: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#2563EB',
    marginTop: 2,
  },
  focusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#D6EBFE',
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  focusButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#1D4ED8',
  },

  /* 3-Column Metrics */
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(219, 234, 254, 0.8)',
  },
  metricItem: {
    flex: 1,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    marginBottom: 3,
  },
  metricIconPill: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricLabelText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 9.5,
    color: '#64748B',
  },
  metricMainValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#0E1E38',
  },
  metricUnitValue: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
  },
  metricSubValue: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },

  /* Target Species */
  speciesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  speciesLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#475569',
  },
  speciesChipsList: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  speciesChip: {
    backgroundColor: '#E0F2FE',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  speciesChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0369A1',
  },
});
