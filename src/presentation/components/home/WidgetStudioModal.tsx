import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import {
  LayoutGrid,
  X,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  RefreshCw,
  Check,
  Plus,
  Clock,
  Compass,
  ShieldCheck,
  Layers,
  Radio,
  Waves,
  Fish,
} from 'lucide-react-native';
import { DaylightGlassSurface } from '../common/DaylightGlassSurface';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../../utils/haptics';

export type CardWidgetId =
  | 'telemetry'
  | 'ask_ai'
  | 'quick_actions'
  | 'marine_advisory'
  | 'tides_celestial';

export type CardSize = 'compact' | 'standard' | 'expanded';

export interface CardWidgetConfig {
  id: CardWidgetId;
  title: string;
  subtitle: string;
  category: string;
  size: CardSize;
  visible: boolean;
  available: boolean;
}

export interface CatalogWidget {
  id: string;
  title: string;
  category: string;
  description: string;
  status: 'available' | 'coming_soon';
  widgetId?: CardWidgetId;
  iconName: 'advisory' | 'tides' | 'radar' | 'buoy' | 'solunar' | 'satellite';
}

export const CATALOG_WIDGETS: CatalogWidget[] = [
  {
    id: 'cat_advisory',
    title: 'Coast Guard Marine Advisory',
    category: 'Safety & Emergency',
    description: 'Official Coast Guard bulletins, gale warnings, VHF Ch. 16 monitoring status',
    status: 'available',
    widgetId: 'marine_advisory',
    iconName: 'advisory',
  },
  {
    id: 'cat_tides',
    title: 'Tidal & Solunar Dynamics',
    category: 'Ocean Dynamics',
    description: 'Real-time tidal height curve, water exchange windows & solunar feeding tables',
    status: 'available',
    widgetId: 'tides_celestial',
    iconName: 'tides',
  },
  {
    id: 'cat_radar',
    title: 'Vessel AIS Radar & Fleet Watch',
    category: 'Navigation & Traffic',
    description: 'Real-time transponder tracking for trawlers, cargo & naval vessels within 25 nm',
    status: 'coming_soon',
    iconName: 'radar',
  },
  {
    id: 'cat_buoy',
    title: 'Moored Buoy Array Telemetry',
    category: 'Oceanographic Sensors',
    description: 'Direct data stream to INCOIS deep-sea buoys with wave directional spectrum & salinity',
    status: 'coming_soon',
    iconName: 'buoy',
  },
  {
    id: 'cat_solunar',
    title: 'Solunar Peak Feeding Forecast',
    category: 'Fishing Intelligence',
    description: 'Lunar transit ratings scoring pelagic bite probability by geographical sector',
    status: 'coming_soon',
    iconName: 'solunar',
  },
  {
    id: 'cat_satellite',
    title: 'Multi-Spectral Chlorophyll Pass',
    category: 'Satellite Imagery',
    description: '250m resolution optical biomass false-color tile refreshed every orbital pass',
    status: 'coming_soon',
    iconName: 'satellite',
  },
];

interface WidgetStudioModalProps {
  visible: boolean;
  onClose: () => void;
  widgetConfigs: Record<CardWidgetId, CardWidgetConfig>;
  cardOrder: CardWidgetId[];
  onToggleVisibility: (id: CardWidgetId) => void;
  onChangeSize: (id: CardWidgetId, size: CardSize) => void;
  onMoveCard: (id: CardWidgetId, direction: 'up' | 'down') => void;
  onResetDefault: () => void;
  showInlineControls: boolean;
  onToggleInlineControls: () => void;
}

export const WidgetStudioModal: React.FC<WidgetStudioModalProps> = ({
  visible,
  onClose,
  widgetConfigs,
  cardOrder,
  onToggleVisibility,
  onChangeSize,
  onMoveCard,
  onResetDefault,
  showInlineControls,
  onToggleInlineControls,
}) => {
  const [activeTab, setActiveTab] = useState<'deck' | 'catalog'>('deck');

  const activeCount = cardOrder.filter((id) => widgetConfigs[id]?.visible).length;

  const renderIconForWidget = (id: CardWidgetId) => {
    switch (id) {
      case 'telemetry':
        return <Waves size={16} color="#0066FF" strokeWidth={2.2} />;
      case 'ask_ai':
        return <Radio size={16} color="#0066FF" strokeWidth={2.2} />;
      case 'quick_actions':
        return <Compass size={16} color="#0066FF" strokeWidth={2.2} />;
      case 'marine_advisory':
        return <ShieldCheck size={16} color="#059669" strokeWidth={2.2} />;
      case 'tides_celestial':
        return <Clock size={16} color="#7C3AED" strokeWidth={2.2} />;
      default:
        return <LayoutGrid size={16} color="#0066FF" strokeWidth={2.2} />;
    }
  };

  const renderCatalogIcon = (iconName: CatalogWidget['iconName']) => {
    switch (iconName) {
      case 'advisory':
        return <ShieldCheck size={17} color="#059669" strokeWidth={2.2} />;
      case 'tides':
        return <Clock size={17} color="#7C3AED" strokeWidth={2.2} />;
      case 'radar':
        return <Radio size={17} color="#0066FF" strokeWidth={2.2} />;
      case 'buoy':
        return <Waves size={17} color="#0284C7" strokeWidth={2.2} />;
      case 'solunar':
        return <Fish size={17} color="#D97706" strokeWidth={2.2} />;
      case 'satellite':
        return <Layers size={17} color="#4F46E5" strokeWidth={2.2} />;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.modalCard}>
          <DaylightGlassSurface
            borderRadius={28}
            intensity={Platform.OS === 'ios' ? 88 : 65}
            tone="translucent-glass"
            showSpecular={true}
            showCaustics={true}
          />

          <View style={styles.modalInner}>
            {/* Header Title & Close Button */}
            <View style={styles.headerRow}>
              <View style={styles.titleWrapper}>
                <View style={styles.headerIconDisc}>
                  <LayoutGrid size={18} color="#0066FF" strokeWidth={2.2} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Widgets & Layout</Text>
                  <Text style={styles.modalSubtitle}>
                    Customize, resize & arrange your main deck
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                activeOpacity={0.75}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onClose();
                }}
              >
                <X size={17} color="#0E1E38" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            {/* Studio Navigation Tabs */}
            <View style={styles.tabBar}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  Haptics.selectionAsync();
                  setActiveTab('deck');
                }}
                style={[styles.tabButton, activeTab === 'deck' && styles.tabButtonActive]}
              >
                <SlidersHorizontal
                  size={14}
                  color={activeTab === 'deck' ? '#0066FF' : '#64748B'}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    activeTab === 'deck' && styles.tabButtonTextActive,
                  ]}
                >
                  Active Deck ({activeCount})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  Haptics.selectionAsync();
                  setActiveTab('catalog');
                }}
                style={[styles.tabButton, activeTab === 'catalog' && styles.tabButtonActive]}
              >
                <LayoutGrid
                  size={14}
                  color={activeTab === 'catalog' ? '#0066FF' : '#64748B'}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    activeTab === 'catalog' && styles.tabButtonTextActive,
                  ]}
                >
                  Widget Catalog
                </Text>
                <View style={styles.catalogNewBadge}>
                  <Text style={styles.catalogNewText}>Modular</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Tab 1: Active Deck Content */}
            {activeTab === 'deck' ? (
              <ScrollView
                style={styles.scrollList}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollListContent}
              >
                {/* On-Page Adjust Controls Toggle Bar */}
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onToggleInlineControls();
                  }}
                  style={styles.inlineControlsBar}
                >
                  <View style={styles.inlineControlsLeft}>
                    <View
                      style={[
                        styles.inlineSwitchDisc,
                        showInlineControls && styles.inlineSwitchDiscActive,
                      ]}
                    >
                      {showInlineControls ? (
                        <Check size={11} color="#FFFFFF" strokeWidth={3} />
                      ) : null}
                    </View>
                    <View>
                      <Text style={styles.inlineControlsTitle}>
                        Direct On-Page Adjust Controls
                      </Text>
                      <Text style={styles.inlineControlsSubtitle}>
                        Show resize & reorder handles directly on home cards
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Cards Management List */}
                <View style={styles.cardsList}>
                  {cardOrder.map((cardId, index) => {
                    const config = widgetConfigs[cardId];
                    if (!config) return null;
                    const isFirst = index === 0;
                    const isLast = index === cardOrder.length - 1;

                    return (
                      <View
                        key={cardId}
                        style={[
                          styles.cardItem,
                          !config.visible && styles.cardItemHidden,
                        ]}
                      >
                        {/* Card Header Line */}
                        <View style={styles.cardItemTop}>
                          <View style={styles.cardItemInfo}>
                            <View style={styles.cardItemIconWell}>
                              {renderIconForWidget(cardId)}
                            </View>
                            <View style={styles.cardItemTextCol}>
                              <View style={styles.cardItemTitleRow}>
                                <Text
                                  style={[
                                    styles.cardItemTitle,
                                    !config.visible && styles.cardItemTitleDisabled,
                                  ]}
                                >
                                  {config.title}
                                </Text>
                                <View style={styles.categoryPill}>
                                  <Text style={styles.categoryPillText}>
                                    {config.category}
                                  </Text>
                                </View>
                              </View>
                              <Text
                                numberOfLines={1}
                                style={styles.cardItemSubtitle}
                              >
                                {config.subtitle}
                              </Text>
                            </View>
                          </View>

                          {/* Reorder & Visibility Actions */}
                          <View style={styles.cardItemActions}>
                            {/* Reorder Up */}
                            <TouchableOpacity
                              disabled={isFirst}
                              onPress={() => {
                                Haptics.selectionAsync();
                                onMoveCard(cardId, 'up');
                              }}
                              style={[
                                styles.actionMiniBtn,
                                isFirst && styles.actionMiniBtnDisabled,
                              ]}
                            >
                              <ArrowUp
                                size={13}
                                color={isFirst ? '#CBD5E1' : '#0E1E38'}
                                strokeWidth={2.4}
                              />
                            </TouchableOpacity>

                            {/* Reorder Down */}
                            <TouchableOpacity
                              disabled={isLast}
                              onPress={() => {
                                Haptics.selectionAsync();
                                onMoveCard(cardId, 'down');
                              }}
                              style={[
                                styles.actionMiniBtn,
                                isLast && styles.actionMiniBtnDisabled,
                              ]}
                            >
                              <ArrowDown
                                size={13}
                                color={isLast ? '#CBD5E1' : '#0E1E38'}
                                strokeWidth={2.4}
                              />
                            </TouchableOpacity>

                            {/* Visibility Toggle */}
                            <TouchableOpacity
                              onPress={() => {
                                Haptics.selectionAsync();
                                onToggleVisibility(cardId);
                              }}
                              style={[
                                styles.visibilityBtn,
                                !config.visible && styles.visibilityBtnOff,
                              ]}
                            >
                              {config.visible ? (
                                <Eye size={14} color="#0066FF" strokeWidth={2.2} />
                              ) : (
                                <EyeOff size={14} color="#94A3B8" strokeWidth={2.2} />
                              )}
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Card Size Selector Strip */}
                        {config.visible && (
                          <View style={styles.sizeSelectorRow}>
                            <Text style={styles.sizeLabel}>Card Size:</Text>
                            <View style={styles.sizeChipsRow}>
                              {(['compact', 'standard', 'expanded'] as CardSize[]).map(
                                (sizeOpt) => {
                                  const isSelected = config.size === sizeOpt;
                                  return (
                                    <TouchableOpacity
                                      key={sizeOpt}
                                      activeOpacity={0.75}
                                      onPress={() => {
                                        Haptics.selectionAsync();
                                        onChangeSize(cardId, sizeOpt);
                                      }}
                                      style={[
                                        styles.sizeChip,
                                        isSelected && styles.sizeChipActive,
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.sizeChipText,
                                          isSelected && styles.sizeChipTextActive,
                                        ]}
                                      >
                                        {sizeOpt === 'compact'
                                          ? 'Mini'
                                          : sizeOpt === 'standard'
                                          ? 'Standard'
                                          : 'Deep View'}
                                      </Text>
                                    </TouchableOpacity>
                                  );
                                }
                              )}
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>

                {/* Footer Controls */}
                <View style={styles.deckFooter}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      onResetDefault();
                    }}
                    style={styles.resetButton}
                  >
                    <RefreshCw size={13} color="#64748B" strokeWidth={2.2} />
                    <Text style={styles.resetButtonText}>Reset Deck to Default</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.84}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      onClose();
                    }}
                    style={styles.doneButton}
                  >
                    <LinearGradient
                      colors={['#0066FF', '#0052CC']}
                      style={styles.doneButtonGradient}
                    >
                      <Text style={styles.doneButtonText}>Done</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : (
              /* Tab 2: Widget Catalog (Upcoming & Modular Widgets for future updates) */
              <ScrollView
                style={styles.scrollList}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollListContent}
              >
                <View style={styles.catalogIntroBox}>
                  <Text style={styles.catalogIntroTitle}>Modular Widget Store</Text>
                  <Text style={styles.catalogIntroSubtitle}>
                    Enable optional marine widgets or preview telemetry modules coming in upcoming updates.
                  </Text>
                </View>

                <View style={styles.catalogList}>
                  {CATALOG_WIDGETS.map((catItem) => {
                    const isLinkedWidget = catItem.widgetId != null;
                    const isEnabled = isLinkedWidget
                      ? widgetConfigs[catItem.widgetId!]?.visible
                      : false;

                    return (
                      <View key={catItem.id} style={styles.catalogCard}>
                        <View style={styles.catalogCardTop}>
                          <View style={styles.catalogIconWell}>
                            {renderCatalogIcon(catItem.iconName)}
                          </View>
                          <View style={styles.catalogTextCol}>
                            <View style={styles.catalogTitleRow}>
                              <Text style={styles.catalogTitle}>{catItem.title}</Text>
                              {catItem.status === 'coming_soon' ? (
                                <View style={styles.comingSoonBadge}>
                                  <Text style={styles.comingSoonText}>Coming Soon</Text>
                                </View>
                              ) : (
                                <View style={styles.availableBadge}>
                                  <Text style={styles.availableText}>Available</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.catalogCategory}>
                              {catItem.category}
                            </Text>
                            <Text style={styles.catalogDesc}>
                              {catItem.description}
                            </Text>
                          </View>
                        </View>

                        {/* Action Row */}
                        <View style={styles.catalogActionRow}>
                          {catItem.status === 'available' && isLinkedWidget ? (
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => {
                                Haptics.selectionAsync();
                                onToggleVisibility(catItem.widgetId!);
                              }}
                              style={[
                                styles.catalogToggleBtn,
                                isEnabled && styles.catalogToggleBtnActive,
                              ]}
                            >
                              {isEnabled ? (
                                <>
                                  <Check size={13} color="#FFFFFF" strokeWidth={2.4} />
                                  <Text style={styles.catalogToggleTextActive}>
                                    Added to Home Deck
                                  </Text>
                                </>
                              ) : (
                                <>
                                  <Plus size={13} color="#0066FF" strokeWidth={2.4} />
                                  <Text style={styles.catalogToggleText}>
                                    Add to Home Deck
                                  </Text>
                                </>
                              )}
                            </TouchableOpacity>
                          ) : (
                            <View style={styles.catalogDisabledPill}>
                              <Clock size={12} color="#94A3B8" strokeWidth={2.0} />
                              <Text style={styles.catalogDisabledText}>
                                Included in Next Marine Pack
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 30, 60, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' } as any)
      : {}),
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 30,
    elevation: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  modalInner: {
    flex: 1,
    padding: 18,
    zIndex: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconDisc: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 102, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.16)',
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#0E1E38',
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Tab Bar */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(238, 244, 252, 0.85)',
    borderRadius: 16,
    padding: 3,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(224, 235, 248, 0.8)',
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 13,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  tabButtonText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#64748B',
  },
  tabButtonTextActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0E1E38',
  },
  catalogNewBadge: {
    backgroundColor: 'rgba(0, 102, 255, 0.12)',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 8,
  },
  catalogNewText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    color: '#0066FF',
    textTransform: 'uppercase',
  },

  /* Scroll List */
  scrollList: {
    flex: 1,
  },
  scrollListContent: {
    paddingBottom: 10,
  },

  /* Inline Controls Bar */
  inlineControlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(240, 247, 255, 0.95)',
    borderRadius: 16,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(191, 219, 254, 0.7)',
  },
  inlineControlsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  inlineSwitchDisc: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSwitchDiscActive: {
    backgroundColor: '#0066FF',
  },
  inlineControlsTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#0E1E38',
  },
  inlineControlsSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
  },

  /* Cards Management List */
  cardsList: {
    gap: 9,
  },
  cardItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 18,
    padding: 11,
    borderWidth: 1.2,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    shadowColor: '#0A2540',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  cardItemHidden: {
    opacity: 0.55,
    backgroundColor: 'rgba(248, 250, 252, 0.7)',
  },
  cardItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardItemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  cardItemIconWell: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  cardItemTextCol: {
    flex: 1,
  },
  cardItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardItemTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
  },
  cardItemTitleDisabled: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  categoryPill: {
    backgroundColor: 'rgba(100, 116, 139, 0.1)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  categoryPillText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 9,
    color: '#64748B',
  },
  cardItemSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  cardItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionMiniBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.8,
    borderColor: 'rgba(203, 213, 225, 0.7)',
  },
  actionMiniBtnDisabled: {
    opacity: 0.35,
  },
  visibilityBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 102, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.8,
    borderColor: 'rgba(0, 102, 255, 0.2)',
  },
  visibilityBtnOff: {
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },

  /* Size Selector Row */
  sizeSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 0.8,
    borderTopColor: 'rgba(226, 232, 240, 0.8)',
  },
  sizeLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#64748B',
  },
  sizeChipsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  sizeChip: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 10,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.8)',
  },
  sizeChipActive: {
    backgroundColor: 'rgba(0, 102, 255, 0.12)',
    borderColor: '#0066FF',
  },
  sizeChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#64748B',
  },
  sizeChipTextActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0066FF',
  },

  /* Footer Controls */
  deckFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 10,
    gap: 10,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(241, 245, 249, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.8)',
  },
  resetButtonText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#64748B',
  },
  doneButton: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  doneButtonGradient: {
    paddingHorizontal: 22,
    paddingVertical: 9,
  },
  doneButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#FFFFFF',
  },

  /* Catalog Tab Styles */
  catalogIntroBox: {
    backgroundColor: 'rgba(240, 247, 255, 0.9)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(191, 219, 254, 0.7)',
  },
  catalogIntroTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
  },
  catalogIntroSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  catalogList: {
    gap: 10,
  },
  catalogCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  catalogCardTop: {
    flexDirection: 'row',
    gap: 10,
  },
  catalogIconWell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  catalogTextCol: {
    flex: 1,
  },
  catalogTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  catalogTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
    flex: 1,
  },
  comingSoonBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  comingSoonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#D97706',
  },
  availableBadge: {
    backgroundColor: 'rgba(5, 150, 105, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  availableText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#059669',
  },
  catalogCategory: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  catalogDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#475569',
    marginTop: 4,
    lineHeight: 15,
  },
  catalogActionRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 0.8,
    borderTopColor: 'rgba(226, 232, 240, 0.8)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  catalogToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5.5,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 102, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 102, 255, 0.25)',
  },
  catalogToggleBtnActive: {
    backgroundColor: '#0066FF',
    borderColor: '#0066FF',
  },
  catalogToggleText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#0066FF',
  },
  catalogToggleTextActive: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  catalogDisabledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 10,
    backgroundColor: 'rgba(241, 245, 249, 0.7)',
  },
  catalogDisabledText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#94A3B8',
  },
});
