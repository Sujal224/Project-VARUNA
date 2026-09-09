/**
 * VARUNA Location Search & Port Selector Modal
 * Styled in the signature VARUNA Daylight Marine Glass discipline.
 * Powered by Open-Meteo Geocoding, Indian Maritime Port Directory, and Live GPS Sync.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  Search,
  X,
  Anchor,
  Compass,
  Crosshair,
  Check,
  Globe,
  ChevronRight,
} from 'lucide-react-native';
import * as Haptics from '../../../utils/haptics';
import { LocationSearchResult } from '../../../domain/models/location';
import { mapRepository } from '../../../data/repositories/mapRepository';
import { Coordinates } from '../../../domain/models/mapIntelligence';
import { DaylightGlassSurface } from './DaylightGlassSurface';

interface LocationSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectLocation: (coords: Coordinates, name: string, region?: string) => void;
  onResetToGps: () => void;
  currentCoords?: Coordinates;
  currentLocationName?: string;
  isCustomLocation?: boolean;
}

const PRESET_CHIPS = [
  { name: 'Visakhapatnam', lat: 17.6868, lon: 83.2185, region: 'Bay of Bengal' },
  { name: 'Mumbai Port', lat: 18.9500, lon: 72.8500, region: 'Arabian Sea' },
  { name: 'Chennai Port', lat: 13.0827, lon: 80.2930, region: 'Coromandel Coast' },
  { name: 'Paradip Port', lat: 20.3167, lon: 86.6167, region: 'Bay of Bengal' },
  { name: 'Cochin Port', lat: 9.9667, lon: 76.2667, region: 'Laccadive Sea' },
  { name: 'Port Blair', lat: 11.6667, lon: 92.7500, region: 'Andaman Sea' },
];

export const LocationSearchModal: React.FC<LocationSearchModalProps> = ({
  visible,
  onClose,
  onSelectLocation,
  onResetToGps,
  currentCoords,
  currentLocationName,
  isCustomLocation,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

  // Load initial port list when modal opens
  useEffect(() => {
    if (visible) {
      loadLocations('');
    } else {
      setQuery('');
    }
  }, [visible]);

  const loadLocations = async (searchQuery: string) => {
    setIsLoading(true);
    try {
      const data = await mapRepository.searchLocations(searchQuery, 10);
      setResults(data);
    } catch (err) {
      console.warn('[LocationSearchModal] search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      loadLocations(text);
    }, 250);
  };

  const handleSelect = (item: LocationSearchResult) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelectLocation(
      { latitude: item.latitude, longitude: item.longitude },
      item.name,
      item.region || item.country || undefined
    );
    onClose();
  };

  const handlePresetSelect = (preset: (typeof PRESET_CHIPS)[0]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelectLocation(
      { latitude: preset.lat, longitude: preset.lon },
      preset.name,
      preset.region
    );
    onClose();
  };

  const handleGpsReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onResetToGps();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.backdropTouchArea} />
        </TouchableWithoutFeedback>

        <View style={styles.modalSheet}>
          <DaylightGlassSurface
            borderRadius={28}
            intensity={Platform.OS === 'ios' ? 85 : 65}
            tone="textured-liquid-glass"
            showSpecular={true}
          />

          {/* Handle Drag Bar */}
          <View style={styles.dragHandleContainer}>
            <View style={styles.dragHandle} />
          </View>

          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Select Location</Text>
              <Text style={styles.headerSubtitle}>
                Search any port, city, or coordinates globally
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeButton}
            >
              <X size={17} color="#0E1E38" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Search Input Bar */}
          <View style={styles.searchBar}>
            <Search size={18} color="#0066FF" strokeWidth={2.2} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search port, city, or '17.38, 83.25'..."
              placeholderTextColor="#8EA4BF"
              value={query}
              onChangeText={handleQueryChange}
              autoFocus
              returnKeyType="search"
            />
            {isLoading ? (
              <ActivityIndicator size="small" color="#0066FF" style={styles.clearButton} />
            ) : query.length > 0 ? (
              <TouchableOpacity
                onPress={() => handleQueryChange('')}
                style={styles.clearButton}
              >
                <X size={16} color="#64748B" strokeWidth={2.2} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Quick Preset Port Chips */}
          <View style={styles.presetSection}>
            <Text style={styles.presetLabel}>Major Ports & Basins</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={PRESET_CHIPS}
              keyExtractor={(item) => item.name}
              contentContainerStyle={styles.presetList}
              renderItem={({ item }) => {
                const isSelected =
                  currentLocationName?.toLowerCase().includes(item.name.toLowerCase()) ||
                  (currentCoords &&
                    Math.abs(currentCoords.latitude - item.lat) < 0.05 &&
                    Math.abs(currentCoords.longitude - item.lon) < 0.05);

                return (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handlePresetSelect(item)}
                    style={[
                      styles.presetChip,
                      isSelected && styles.presetChipSelected,
                    ]}
                  >
                    <Anchor
                      size={12}
                      color={isSelected ? '#0066FF' : '#55708E'}
                      strokeWidth={isSelected ? 2.4 : 1.9}
                    />
                    <Text
                      style={[
                        styles.presetChipText,
                        isSelected && styles.presetChipTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>

          {/* Device GPS Live Fix Option */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleGpsReset}
            style={[
              styles.gpsOptionCard,
              !isCustomLocation && styles.gpsOptionCardActive,
            ]}
          >
            <View
              style={[
                styles.gpsIconCircle,
                !isCustomLocation && styles.gpsIconCircleActive,
              ]}
            >
              <Crosshair
                size={18}
                color={!isCustomLocation ? '#0066FF' : '#55708E'}
                strokeWidth={2.2}
              />
            </View>

            <View style={styles.gpsTextCol}>
              <Text numberOfLines={1} style={styles.gpsTitle}>
                Use Live Vessel GPS
              </Text>
              <Text numberOfLines={1} style={styles.gpsSubtitle}>
                Streams continuous real-time coordinates from onboard hardware
              </Text>
            </View>

            <View
              style={[
                styles.gpsCheckBadge,
                !isCustomLocation && styles.gpsCheckBadgeActive,
              ]}
            >
              {!isCustomLocation ? (
                <Check size={14} color="#0066FF" strokeWidth={2.6} />
              ) : (
                <ChevronRight size={14} color="#64748B" strokeWidth={2.2} />
              )}
            </View>
          </TouchableOpacity>

          {/* Search Results List */}
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsHeading}>
              {query ? 'Matching Locations' : 'Maritime Ports & Coastal Hubs'}
            </Text>

            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.resultsList}
              renderItem={({ item }) => {
                const isSelected =
                  currentLocationName === item.name ||
                  (currentCoords &&
                    Math.abs(currentCoords.latitude - item.latitude) < 0.02 &&
                    Math.abs(currentCoords.longitude - item.longitude) < 0.02);

                return (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => handleSelect(item)}
                    style={[
                      styles.resultCard,
                      isSelected && styles.resultCardSelected,
                    ]}
                  >
                    <View style={styles.resultLeft}>
                      <View
                        style={[
                          styles.resultIconBox,
                          item.is_marine_port && styles.resultIconBoxPort,
                        ]}
                      >
                        {item.is_marine_port ? (
                          <Anchor size={16} color="#0066FF" strokeWidth={2.2} />
                        ) : (
                          <Globe size={16} color="#2563EB" strokeWidth={2.0} />
                        )}
                      </View>
                      <View style={styles.resultTextGroup}>
                        <View style={styles.resultNameRow}>
                          <Text style={styles.resultName}>{item.name}</Text>
                          {item.is_marine_port && (
                            <View style={styles.portBadge}>
                              <Text style={styles.portBadgeText}>PORT</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.resultRegion} numberOfLines={1}>
                          {item.region || item.country || 'Coastal Sector'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.resultRight}>
                      <Text style={styles.resultCoords}>
                        {item.formatted_coordinates}
                      </Text>
                      {isSelected && <Check size={16} color="#0066FF" strokeWidth={2.4} />}
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                !isLoading ? (
                  <View style={styles.emptyContainer}>
                    <Compass size={36} color="rgba(100, 116, 139, 0.35)" strokeWidth={1.8} />
                    <Text style={styles.emptyText}>No matching locations found</Text>
                    <Text style={styles.emptySubtext}>
                      Try searching city names or exact GPS like 17.38, 83.25
                    </Text>
                  </View>
                ) : null
              }
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(14, 30, 56, 0.45)',
    justifyContent: 'flex-end',
  },
  backdropTouchArea: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.98)',
    borderBottomWidth: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '88%',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingBottom: 10,
    zIndex: 2,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(14, 30, 56, 0.18)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    zIndex: 2,
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#0E1E38',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(240, 246, 253, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 250, 255, 0.95)',
    borderWidth: 1.2,
    borderColor: 'rgba(37, 99, 235, 0.22)',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 14,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    zIndex: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#0E1E38',
    paddingVertical: 0,
  },
  clearButton: {
    padding: 6,
  },
  presetSection: {
    marginBottom: 14,
    zIndex: 2,
  },
  presetLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#4A6785',
    marginBottom: 7,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  presetList: {
    gap: 7,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(215, 230, 245, 0.9)',
    borderTopColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 9999,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  presetChipSelected: {
    backgroundColor: 'rgba(0, 102, 255, 0.10)',
    borderColor: '#0066FF',
  },
  presetChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#4A6785',
  },
  presetChipTextSelected: {
    color: '#0066FF',
    fontFamily: 'Inter_600SemiBold',
  },
  gpsOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderWidth: 1.2,
    borderColor: 'rgba(215, 230, 245, 0.9)',
    borderTopColor: '#ffffff',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    zIndex: 2,
  },
  gpsOptionCardActive: {
    backgroundColor: 'rgba(240, 247, 255, 0.98)',
    borderColor: 'rgba(0, 102, 255, 0.35)',
    shadowColor: '#0066FF',
    shadowOpacity: 0.08,
  },
  gpsIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginRight: 10,
  },
  gpsIconCircleActive: {
    backgroundColor: 'rgba(0, 102, 255, 0.14)',
  },
  gpsTextCol: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 8,
  },
  gpsTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    color: '#0E1E38',
    marginBottom: 2,
  },
  gpsSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: '#64748B',
  },
  gpsCheckBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0, 102, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  gpsCheckBadgeActive: {
    backgroundColor: 'rgba(0, 102, 255, 0.12)',
  },
  resultsContainer: {
    flex: 1,
    maxHeight: 280,
    zIndex: 2,
  },
  resultsHeading: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#4A6785',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  resultsList: {
    gap: 8,
    paddingBottom: 10,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(230, 240, 250, 0.95)',
    borderTopColor: '#ffffff',
    borderRadius: 16,
    padding: 11,
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  resultCardSelected: {
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    borderColor: '#0066FF',
  },
  resultLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  resultIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultIconBoxPort: {
    backgroundColor: 'rgba(0, 102, 255, 0.12)',
  },
  resultTextGroup: {
    flex: 1,
  },
  resultNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resultName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    color: '#0E1E38',
  },
  portBadge: {
    backgroundColor: 'rgba(0, 102, 255, 0.10)',
    borderWidth: 0.8,
    borderColor: 'rgba(0, 102, 255, 0.25)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  portBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 7.5,
    color: '#0066FF',
    letterSpacing: 0.5,
  },
  resultRegion: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  resultRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  resultCoords: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#0066FF',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 6,
  },
  emptyText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#0E1E38',
  },
  emptySubtext: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 240,
  },
});
