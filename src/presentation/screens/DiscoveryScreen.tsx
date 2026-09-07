import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  StatusBar as RNStatusBar,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Search,
  X,
  Waves,
  Wind,
  CloudSun,
  Shield,
  Fish,
  Globe,
  Radio,
  Clock,
  Sparkles,
  ChevronRight,
  RefreshCw,
  Thermometer,
  ArrowUpRight,
  Languages,
  Check,
} from 'lucide-react-native';
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { DaylightGlassSurface } from '../components/common/DaylightGlassSurface';
import { useLiveTelemetry } from '../../data/hooks/useLiveTelemetry';
import { TabType } from '../components/navigation/BottomNavBar';
import {
  WeatherNewsArticle,
  MarineDiscoveryItem,
  DiscoveryCategory,
} from '../../domain/models/discovery';
import { discoveryRepository } from '../../data/repositories/discoveryRepository';

interface DiscoveryScreenProps {
  onNavigateTab?: (tab: TabType) => void;
  onAskAi?: (prompt?: string) => void;
  onGoBack?: () => void;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  region: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'EN', name: 'English', nativeName: 'English', region: 'Global Maritime Standard' },
  { code: 'HI', name: 'Hindi', nativeName: 'हिन्दी', region: 'National Coast Guard' },
  { code: 'TA', name: 'Tamil', nativeName: 'தமிழ்', region: 'Coromandel Coast' },
  { code: 'ML', name: 'Malayalam', nativeName: 'മലയാളം', region: 'Malabar Coast' },
  { code: 'BN', name: 'Bengali', nativeName: 'বাংলা', region: 'Bay of Bengal' },
  { code: 'GU', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Arabian Sea' },
  { code: 'TE', name: 'Telugu', nativeName: 'తెలుగు', region: 'Northern Circars' },
];

const CATEGORIES: { id: DiscoveryCategory; label: string; icon: any }[] = [
  { id: 'all', label: 'All Intel', icon: Globe },
  { id: 'meteorology', label: 'Meteorology', icon: CloudSun },
  { id: 'pfz', label: 'PFZ Intel', icon: Fish },
  { id: 'currents', label: 'Ocean Currents', icon: Waves },
  { id: 'warnings', label: 'Storm Watch', icon: Shield },
];

export const DiscoveryScreen: React.FC<DiscoveryScreenProps> = React.memo(({
  onNavigateTab,
  onAskAi,
  onGoBack,
}) => {
  const insets = useSafeAreaInsets();
  const telemetry = useLiveTelemetry();

  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0) + 4;
  const bottomPadding = 92;

  const [activeCategory, setActiveCategory] = useState<DiscoveryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [articles, setArticles] = useState<WeatherNewsArticle[]>([]);
  const [discoveries, setDiscoveries] = useState<MarineDiscoveryItem[]>([]);
  const [featuredArticle, setFeaturedArticle] = useState<WeatherNewsArticle | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<WeatherNewsArticle | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLangModalVisible, setIsLangModalVisible] = useState(false);
  const [selectedLang, setSelectedLang] = useState<LanguageOption>(SUPPORTED_LANGUAGES[0]);

  // Load articles & discoveries
  const loadData = useCallback(async () => {
    const fetchedArticles = await discoveryRepository.getArticles(activeCategory, searchQuery);
    const fetchedDiscoveries = await discoveryRepository.getMarineDiscoveries();
    const featured = await discoveryRepository.getFeaturedArticle();

    setArticles(fetchedArticles);
    setDiscoveries(fetchedDiscoveries);
    setFeaturedArticle(featured);
  }, [activeCategory, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsRefreshing(true);
    await telemetry.refresh();
    await loadData();
    setIsRefreshing(false);
  };

  const handleCategoryPress = (category: DiscoveryCategory) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveCategory(category);
  };

  const handleArticlePress = (article: WeatherNewsArticle) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedArticle(article);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onGoBack) {
      onGoBack();
    } else if (onNavigateTab) {
      onNavigateTab('home');
    }
  };

  // Forecast values
  const currentTemp = telemetry.weather?.current?.temperature_c ?? 28.4;
  const windSpeed = telemetry.conditions?.wave_speed ?? telemetry.weather?.current?.wind_speed_kmh ?? 14;
  const waveHeight = telemetry.conditions?.wave_height ?? 1.1;

  // 7-day extended forecasts
  const forecastDays = useMemo(() => [
    { day: 'Today', temp: `${Math.round(currentTemp)}°`, wave: `${waveHeight}m`, wind: `${Math.round(windSpeed)} km/h`, status: 'Optimal', color: '#16A34A' },
    { day: 'Tomorrow', temp: '29°', wave: '1.2m', wind: '15 km/h', status: 'Optimal', color: '#16A34A' },
    { day: 'Wednesday', temp: '29°', wave: '1.4m', wind: '17 km/h', status: 'Moderate', color: '#2563EB' },
    { day: 'Thursday', temp: '28°', wave: '1.8m', wind: '22 km/h', status: 'Caution', color: '#F59E0B' },
    { day: 'Friday', temp: '27°', wave: '1.6m', wind: '19 km/h', status: 'Moderate', color: '#2563EB' },
    { day: 'Saturday', temp: '28°', wave: '1.0m', wind: '13 km/h', status: 'Optimal', color: '#16A34A' },
    { day: 'Sunday', temp: '28°', wave: '0.9m', wind: '12 km/h', status: 'Optimal', color: '#16A34A' },
  ], [currentTemp, waveHeight, windSpeed]);

  return (
    <View style={styles.rootContainer}>
      <RNStatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding, paddingBottom: bottomPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Bar: Back Button + Wordmark + Live Sync Pill */}
        <View style={styles.headerBar}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              accessibilityLabel="Go back"
              activeOpacity={0.7}
              onPress={handleBack}
              style={styles.backButton}
            >
              <DaylightGlassSurface
                borderRadius={18}
                intensity={50}
                tone="chip"
                showSpecular={true}
              />
              <ArrowLeft size={18} color="#0E1E38" strokeWidth={2.4} />
            </TouchableOpacity>

            <VarunaWordmark
              variant="typography"
              scale={0.70}
              color="#0E1E38"
              subtextColor="#55708E"
              showWaveGlyph={true}
            />
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              accessibilityLabel="Change language"
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsLangModalVisible(true);
              }}
              style={styles.langButton}
            >
              <DaylightGlassSurface
                borderRadius={16}
                intensity={50}
                tone="chip"
                showSpecular={true}
              />
              <Languages size={15} color="#0066FF" strokeWidth={2.1} />
              <Text style={styles.langButtonText}>{selectedLang.code}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleRefresh}
              style={styles.syncPill}
            >
              <View style={styles.pulseDot} />
              <Text style={styles.syncText}>Refresh</Text>
              <RefreshCw
                size={12}
                color="#0066FF"
                style={[styles.syncIcon, isRefreshing && styles.syncIconSpin]}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Hero Headline Title & Intro */}
        <View style={styles.heroSection}>
          <Text style={styles.heroPreTitle}>DISCOVERY & METEOROLOGY HUB</Text>
          <Text style={styles.heroMainTitle}>
            Ocean News &{'\n'}
            <Text style={styles.heroMainTitleAccent}>Live Atmosphere.</Text>
          </Text>
        </View>

        {/* 3. Search Bar */}
        <View style={styles.searchBarWrapper}>
          <DaylightGlassSurface
            borderRadius={20}
            intensity={50}
            tone="textured-liquid-glass"
            showSpecular={true}
          />
          <Search size={16} color="#64748B" strokeWidth={2.2} style={styles.searchIcon} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search bulletins, thermal fronts, cyclones..."
            placeholderTextColor="#8DA2BE"
            style={styles.searchInput}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.searchClearButton}
            >
              <X size={14} color="#64748B" strokeWidth={2.2} />
            </TouchableOpacity>
          )}
        </View>

        {/* 4. Category Filter Chips (All 5 visible in single screen) */}
        <View style={styles.categoriesDeck}>
          <View style={styles.categoriesRow}>
            {CATEGORIES.slice(0, 3).map((cat) => {
              const IconComponent = cat.icon;
              const isActive = activeCategory === cat.id;

              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.8}
                  onPress={() => handleCategoryPress(cat.id)}
                  style={[
                    styles.categoryChip,
                    isActive && styles.categoryChipActive,
                  ]}
                >
                  <DaylightGlassSurface
                    borderRadius={17}
                    intensity={isActive ? 80 : 45}
                    tone="chip"
                    showSpecular={true}
                  />
                  <IconComponent
                    size={14}
                    color={isActive ? '#0066FF' : '#475569'}
                    strokeWidth={isActive ? 2.4 : 2.0}
                  />
                  <Text
                    style={[
                      styles.categoryText,
                      isActive && styles.categoryTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.categoriesRow}>
            {CATEGORIES.slice(3).map((cat) => {
              const IconComponent = cat.icon;
              const isActive = activeCategory === cat.id;

              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.8}
                  onPress={() => handleCategoryPress(cat.id)}
                  style={[
                    styles.categoryChip,
                    isActive && styles.categoryChipActive,
                  ]}
                >
                  <DaylightGlassSurface
                    borderRadius={17}
                    intensity={isActive ? 80 : 45}
                    tone="chip"
                    showSpecular={true}
                  />
                  <IconComponent
                    size={14}
                    color={isActive ? '#0066FF' : '#475569'}
                    strokeWidth={isActive ? 2.4 : 2.0}
                  />
                  <Text
                    style={[
                      styles.categoryText,
                      isActive && styles.categoryTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Featured Maritime Weather Bulletin */}
        {featuredArticle && (
          <View style={styles.featuredSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeaderTitle}>FEATURED METEOROLOGY BULLETIN</Text>
              <View style={styles.urgentBadge}>
                <View style={styles.pulseDotAlert} />
                <Text style={styles.urgentBadgeText}>ACTIVE ALERT</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => handleArticlePress(featuredArticle)}
              style={styles.featuredCard}
            >
              <DaylightGlassSurface
                borderRadius={24}
                intensity={60}
                tone="textured-liquid-glass"
                showSpecular={true}
              />

              <View style={styles.featuredTopRow}>
                <View style={styles.sourceTag}>
                  <Radio size={11} color="#0066FF" strokeWidth={2.4} />
                  <Text style={styles.sourceTagText}>{featuredArticle.sourceBadge}</Text>
                </View>
                <Text style={styles.featuredTimeText}>{featuredArticle.timestamp}</Text>
              </View>

              <Text style={styles.featuredTitle}>
                {featuredArticle.title}
              </Text>

              <Text style={styles.featuredSummary} numberOfLines={3}>
                {featuredArticle.summary}
              </Text>

              {/* Telemetry Snapshot Chips */}
              {featuredArticle.telemetrySnapshot && (
                <View style={styles.snapshotChipsRow}>
                  {featuredArticle.telemetrySnapshot.windSpeedKmh && (
                    <View style={styles.snapshotChip}>
                      <Wind size={11} color="#0284C7" strokeWidth={2.2} />
                      <Text style={styles.snapshotChipText}>
                        {featuredArticle.telemetrySnapshot.windSpeedKmh} km/h
                      </Text>
                    </View>
                  )}
                  {featuredArticle.telemetrySnapshot.swellHeightM && (
                    <View style={styles.snapshotChip}>
                      <Waves size={11} color="#0284C7" strokeWidth={2.2} />
                      <Text style={styles.snapshotChipText}>
                        {featuredArticle.telemetrySnapshot.swellHeightM}m Swell
                      </Text>
                    </View>
                  )}
                  {featuredArticle.telemetrySnapshot.seaTemperatureC && (
                    <View style={styles.snapshotChip}>
                      <Thermometer size={11} color="#0284C7" strokeWidth={2.2} />
                      <Text style={styles.snapshotChipText}>
                        {featuredArticle.telemetrySnapshot.seaTemperatureC}°C SST
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Footer Row */}
              <View style={styles.featuredFooterRow}>
                <View style={styles.readTimeBox}>
                  <Clock size={12} color="#64748B" strokeWidth={2.0} />
                  <Text style={styles.readTimeText}>{featuredArticle.readTimeMinutes} min read</Text>
                </View>

                <View style={styles.readFullButton}>
                  <Text style={styles.readFullButtonText}>Read Bulletin</Text>
                  <ChevronRight size={13} color="#0066FF" strokeWidth={2.4} />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* 7. Curated Real-Time Maritime News Feed */}
        <View style={styles.newsSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>REAL-TIME MARITIME NEWS ({articles.length})</Text>
          </View>

          {articles.map((item) => {
            const isHotspot = item.severity === 'hotspot';
            const isWarning = item.severity === 'warning';

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.85}
                onPress={() => handleArticlePress(item)}
                style={styles.newsCard}
              >
                <DaylightGlassSurface
                  borderRadius={22}
                  intensity={55}
                  tone="textured-liquid-glass"
                  showSpecular={true}
                />

                <View style={styles.newsCardContent}>
                  {/* Category & Badge Header */}
                  <View style={styles.newsHeaderRow}>
                    <View
                      style={[
                        styles.severityTag,
                        isHotspot && styles.severityTagHotspot,
                        isWarning && styles.severityTagWarning,
                      ]}
                    >
                      <Text
                        style={[
                          styles.severityTagText,
                          isHotspot && styles.severityTagTextHotspot,
                          isWarning && styles.severityTagTextWarning,
                        ]}
                      >
                        {item.sourceBadge}
                      </Text>
                    </View>

                    <Text style={styles.newsTimestamp}>{item.timestamp}</Text>
                  </View>

                  {/* Headline */}
                  <Text style={styles.newsHeadline}>{item.title}</Text>

                  {/* Synopsis */}
                  <Text style={styles.newsSynopsis} numberOfLines={2}>
                    {item.summary}
                  </Text>

                  {/* Footer Meta & Read Action */}
                  <View style={styles.newsFooterRow}>
                    <Text style={styles.newsSourceAuthor}>
                      {item.source} • {item.readTimeMinutes} min read
                    </Text>

                    <View style={styles.openArticlePill}>
                      <ArrowUpRight size={14} color="#0066FF" strokeWidth={2.4} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 8. 7-Day Marine Forecast Deck */}
        <View style={styles.forecastSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>7-DAY OCEANIC METEOROLOGY OUTLOOK</Text>
          </View>

          <View style={styles.forecastTableCard}>
            <DaylightGlassSurface
              borderRadius={24}
              intensity={60}
              tone="textured-liquid-glass"
              showSpecular={true}
            />

            {forecastDays.map((f, idx) => (
              <View
                key={f.day}
                style={[
                  styles.forecastTableRow,
                  idx !== forecastDays.length - 1 && styles.forecastTableRowBorder,
                ]}
              >
                <Text style={styles.forecastDayText}>{f.day}</Text>

                <View style={styles.forecastMetricsGroup}>
                  <Text style={styles.forecastTempText}>{f.temp}</Text>
                  <Text style={styles.forecastWaveText}>{f.wave}</Text>
                  <Text style={styles.forecastWindText}>{f.wind}</Text>
                </View>

                <View style={[styles.forecastStatusPill, { backgroundColor: `${f.color}15` }]}>
                  <Text style={[styles.forecastStatusText, { color: f.color }]}>{f.status}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* 9. Marine Oceanographic Discoveries Deck */}
        <View style={styles.discoveriesSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>DEEP OCEAN SATELLITE DISCOVERIES</Text>
          </View>

          <View style={styles.discoveriesRow}>
            {discoveries.map((disc) => (
              <View key={disc.id} style={styles.discoveryCard}>
                <DaylightGlassSurface
                  borderRadius={20}
                  intensity={55}
                  tone="textured-liquid-glass"
                  showSpecular={true}
                />

                <View style={styles.discIconCircle}>
                  <Sparkles size={16} color="#0066FF" strokeWidth={2.2} />
                </View>

                <Text style={styles.discTitle}>{disc.title}</Text>
                <Text style={styles.discMetricValue}>{disc.metricValue}</Text>
                <Text style={styles.discDesc} numberOfLines={2}>{disc.description}</Text>

                <View style={styles.discConfidenceRow}>
                  <Text style={styles.discZoneName}>{disc.zoneName}</Text>
                  <Text style={styles.discConfidence}>{disc.confidencePercent}% Match</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* 10. Article Reader Modal */}
      <Modal
        visible={!!selectedArticle}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedArticle(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <DaylightGlassSurface
              borderRadius={28}
              intensity={85}
              tone="card"
              showSpecular={true}
            />

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalSourceBadge}>
                  <Radio size={11} color="#0066FF" strokeWidth={2.4} />
                  <Text style={styles.modalSourceText}>{selectedArticle?.sourceBadge}</Text>
                </View>
                <Text style={styles.modalTimeText}>{selectedArticle?.timestamp}</Text>
              </View>

              <TouchableOpacity
                onPress={() => setSelectedArticle(null)}
                style={styles.modalCloseButton}
              >
                <X size={18} color="#0E1E38" strokeWidth={2.4} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll}>
              <Text style={styles.modalTitle}>{selectedArticle?.title}</Text>
              <Text style={styles.modalAuthorText}>
                {selectedArticle?.author} • {selectedArticle?.source}
              </Text>

              {/* Telemetry Readout Box */}
              {selectedArticle?.telemetrySnapshot && (
                <View style={styles.modalTelemetryBox}>
                  <DaylightGlassSurface borderRadius={16} intensity={45} tone="chip" />
                  <Text style={styles.modalTelemetryTitle}>METEOROLOGICAL TELEMETRY AT TIME OF DISPATCH</Text>
                  <View style={styles.modalTelemetryRow}>
                    {selectedArticle.telemetrySnapshot.windSpeedKmh && (
                      <View style={styles.modalTelemetryItem}>
                        <Text style={styles.modalTelLabel}>WIND</Text>
                        <Text style={styles.modalTelValue}>{selectedArticle.telemetrySnapshot.windSpeedKmh} km/h</Text>
                      </View>
                    )}
                    {selectedArticle.telemetrySnapshot.swellHeightM && (
                      <View style={styles.modalTelemetryItem}>
                        <Text style={styles.modalTelLabel}>SWELL</Text>
                        <Text style={styles.modalTelValue}>{selectedArticle.telemetrySnapshot.swellHeightM} m</Text>
                      </View>
                    )}
                    {selectedArticle.telemetrySnapshot.seaTemperatureC && (
                      <View style={styles.modalTelemetryItem}>
                        <Text style={styles.modalTelLabel}>SST</Text>
                        <Text style={styles.modalTelValue}>{selectedArticle.telemetrySnapshot.seaTemperatureC} °C</Text>
                      </View>
                    )}
                    {selectedArticle.telemetrySnapshot.barometricPressureHpa && (
                      <View style={styles.modalTelemetryItem}>
                        <Text style={styles.modalTelLabel}>BARO</Text>
                        <Text style={styles.modalTelValue}>{selectedArticle.telemetrySnapshot.barometricPressureHpa} hPa</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Full Article Content */}
              <Text style={styles.modalBodyContent}>{selectedArticle?.content}</Text>

              {/* Captain's Takeaway Card */}
              <View style={styles.takeawayCard}>
                <LinearGradient
                  colors={['rgba(0, 102, 255, 0.08)', 'rgba(37, 99, 235, 0.03)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.takeawayHeader}>
                  <Sparkles size={15} color="#0066FF" strokeWidth={2.4} />
                  <Text style={styles.takeawayTitle}>CAPTAIN'S TACTICAL TAKEAWAY</Text>
                </View>
                <Text style={styles.takeawayText}>{selectedArticle?.recommendedAction}</Text>
              </View>

              {/* Ask VARUNA AI CTA */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  const query = `Analyze the bulletin: ${selectedArticle?.title}`;
                  setSelectedArticle(null);
                  if (onAskAi) {
                    onAskAi(query);
                  }
                }}
                style={styles.modalAiButton}
              >
                <LinearGradient
                  colors={['#3B82F6', '#2563EB', '#1D4ED8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.modalAiGradient}
                >
                  <Sparkles size={16} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.modalAiButtonText}>Ask VARUNA AI about this event</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Language Selection Modal */}
      <Modal
        visible={isLangModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsLangModalVisible(false)}
      >
        <View style={styles.langModalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setIsLangModalVisible(false)}
          />
          <View style={styles.langModalSheet}>
            <DaylightGlassSurface
              borderRadius={26}
              intensity={85}
              tone="card"
              showSpecular={true}
            />

            <View style={styles.langModalHeader}>
              <View style={styles.langModalHeaderLeft}>
                <Languages size={18} color="#0066FF" strokeWidth={2.2} />
                <Text style={styles.langModalTitle}>MARITIME LANGUAGE</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsLangModalVisible(false)}
                style={styles.langModalCloseBtn}
              >
                <X size={16} color="#0E1E38" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            <Text style={styles.langModalSubtitle}>
              Select your operating dialect for bulletins, voice alerts, and marine telemetry.
            </Text>

            <View style={styles.langList}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = selectedLang.code === lang.code;

                return (
                  <TouchableOpacity
                    key={lang.code}
                    activeOpacity={0.75}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedLang(lang);
                      setIsLangModalVisible(false);
                    }}
                    style={[
                      styles.langItem,
                      isSelected && styles.langItemActive,
                    ]}
                  >
                    <View style={styles.langItemLeft}>
                      <View style={[styles.langCodeBadge, isSelected && styles.langCodeBadgeActive]}>
                        <Text style={[styles.langCodeBadgeText, isSelected && styles.langCodeBadgeTextActive]}>
                          {lang.code}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.langNativeName, isSelected && styles.langNativeNameActive]}>
                          {lang.nativeName} {lang.name !== lang.nativeName ? `(${lang.name})` : ''}
                        </Text>
                        <Text style={styles.langRegionText}>{lang.region}</Text>
                      </View>
                    </View>

                    {isSelected && (
                      <View style={styles.langCheckCircle}>
                        <Check size={14} color="#0066FF" strokeWidth={2.4} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: 'transparent',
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  langButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
    overflow: 'hidden',
  },
  langButtonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: '#0E1E38',
    letterSpacing: 0.5,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  pulseDotAlert: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F43F5E',
    shadowColor: '#F43F5E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
  },
  syncText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: '#0E1E38',
  },
  syncIcon: {
    marginLeft: 2,
  },
  syncIconSpin: {
    transform: [{ rotate: '180deg' }],
  },

  /* 2. Hero Section */
  heroSection: {
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  heroPreTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: '#0066FF',
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  heroMainTitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
  },
  heroMainTitleAccent: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
  },

  /* 3. Search Bar */
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 20,
    paddingHorizontal: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    color: '#0E1E38',
    paddingVertical: 0,
  },
  searchClearButton: {
    padding: 4,
  },

  /* 4. Quick Insights Deck */
  categoriesDeck: {
    gap: 7,
    marginBottom: 16,
    width: '100%',
  },
  categoriesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    width: '100%',
  },
  categoryChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 35,
    paddingHorizontal: 8,
    borderRadius: 17.5,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.22)',
    overflow: 'hidden',
  },
  categoryChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: 'rgba(0, 102, 255, 0.50)',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#334E68',
  },
  categoryTextActive: {
    fontFamily: 'Inter_700Bold',
    color: '#0066FF',
  },

  /* Featured Bulletin */
  featuredSection: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionHeaderTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    color: '#0E1E38',
    letterSpacing: 0.9,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.24)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
  },
  urgentBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#E11D48',
    letterSpacing: 0.6,
  },
  featuredCard: {
    borderRadius: 24,
    padding: 16,
    overflow: 'hidden',
  },
  featuredTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sourceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  sourceTagText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#0066FF',
    letterSpacing: 0.4,
  },
  featuredTimeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
  },
  featuredTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15.5,
    lineHeight: 20,
    color: '#0E1E38',
    marginBottom: 6,
  },
  featuredSummary: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 17,
    color: '#475569',
    marginBottom: 10,
  },
  snapshotChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  snapshotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  snapshotChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: '#0284C7',
  },
  featuredFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.18)',
    paddingTop: 8,
  },
  readTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readTimeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
  },
  readFullButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  readFullButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0066FF',
  },

  /* 7. Real-Time News Feed */
  newsSection: {
    marginBottom: 20,
  },
  newsCard: {
    borderRadius: 22,
    marginBottom: 10,
    overflow: 'hidden',
  },
  newsCardContent: {
    padding: 14,
  },
  newsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  severityTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  severityTagHotspot: {
    backgroundColor: '#ECFDF5',
  },
  severityTagWarning: {
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.20)',
  },
  severityTagText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8.5,
    color: '#0066FF',
    letterSpacing: 0.4,
  },
  severityTagTextHotspot: {
    color: '#059669',
  },
  severityTagTextWarning: {
    color: '#E11D48',
  },
  newsTimestamp: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#64748B',
  },
  newsHeadline: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    lineHeight: 18,
    color: '#0E1E38',
    marginBottom: 4,
  },
  newsSynopsis: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: '#334E68',
    marginBottom: 8,
  },
  newsFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  newsSourceAuthor: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#64748B',
  },
  openArticlePill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* 8. 7-Day Forecast Table */
  forecastSection: {
    marginBottom: 20,
  },
  forecastTableCard: {
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  forecastTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  forecastTableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.15)',
  },
  forecastDayText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    width: 82,
  },
  forecastMetricsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  forecastTempText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
    width: 30,
  },
  forecastWaveText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#0284C7',
    width: 38,
  },
  forecastWindText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
    width: 58,
  },
  forecastStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  forecastStatusText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9.5,
  },

  /* 9. Discoveries Section */
  discoveriesSection: {
    marginBottom: 16,
  },
  discoveriesRow: {
    gap: 10,
  },
  discoveryCard: {
    borderRadius: 20,
    padding: 14,
    overflow: 'hidden',
  },
  discIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  discTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
    marginBottom: 2,
  },
  discMetricValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#0066FF',
    marginBottom: 4,
  },
  discDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: '#334E68',
    marginBottom: 8,
  },
  discConfidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
    paddingTop: 6,
  },
  discZoneName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: '#64748B',
  },
  discConfidence: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: '#16A34A',
  },

  /* 10. Article Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(14, 30, 56, 0.40)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: '88%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalSourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  modalSourceText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9.5,
    color: '#0066FF',
  },
  modalTimeText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flex: 1,
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    lineHeight: 25,
    color: '#0E1E38',
    marginBottom: 6,
  },
  modalAuthorText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 14,
  },
  modalTelemetryBox: {
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  modalTelemetryTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#0066FF',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  modalTelemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTelemetryItem: {
    alignItems: 'center',
  },
  modalTelLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#64748B',
  },
  modalTelValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#0E1E38',
    marginTop: 2,
  },
  modalBodyContent: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    lineHeight: 21,
    color: '#1E293B',
    marginBottom: 18,
  },
  takeawayCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.25)',
    marginBottom: 20,
    overflow: 'hidden',
  },
  takeawayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  takeawayTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: '#0066FF',
    letterSpacing: 0.6,
  },
  takeawayText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 17,
    color: '#0E1E38',
  },
  modalAiButton: {
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 28,
  },
  modalAiGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
  },
  modalAiButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },

  /* 11. Language Selection Modal */
  langModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(14, 30, 56, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  langModalSheet: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    padding: 20,
    overflow: 'hidden',
    shadowColor: '#0E1E38',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  langModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  langModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    color: '#0066FF',
    letterSpacing: 1.0,
  },
  langModalCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: '#55708E',
    marginBottom: 16,
  },
  langList: {
    gap: 8,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.20)',
    backgroundColor: 'rgba(248, 250, 252, 0.60)',
  },
  langItemActive: {
    borderColor: 'rgba(0, 102, 255, 0.45)',
    backgroundColor: '#EFF6FF',
  },
  langItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  langCodeBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langCodeBadgeActive: {
    backgroundColor: '#0066FF',
  },
  langCodeBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: '#475569',
  },
  langCodeBadgeTextActive: {
    color: '#FFFFFF',
  },
  langNativeName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    color: '#0E1E38',
  },
  langNativeNameActive: {
    color: '#0066FF',
  },
  langRegionText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  langCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
