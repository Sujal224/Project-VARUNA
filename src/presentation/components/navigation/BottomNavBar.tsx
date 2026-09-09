import React, { useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  useWindowDimensions,
  Platform,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { Home, Map as MapIcon, Compass, Bell, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../../utils/haptics';
import { VarunaOrb } from '../brand/VarunaOrb';
import { NavContourBackdrop } from './NavContourBackdrop';
import { SoftSkeuoTabButton } from './SoftSkeuoTabButton';

export type TabType = 'home' | 'map' | 'ai' | 'alerts' | 'profile' | 'discovery';

interface BottomNavBarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  mode?: 'daylight' | 'dark';
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentTab,
  onSelectTab,
  mode = 'daylight',
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const navWidth = Math.min(screenWidth - 24, 430);
  const navHeight = 68;

  const insets = useSafeAreaInsets();
  const navBottomOffset = Platform.OS === 'ios' ? 24 : 16;
  const ambientShelfHeight = navBottomOffset + navHeight + Math.max(insets.bottom, 16);

  // ── Ref-based guard: keeps callbacks 100% stable across re-renders ──
  const currentTabRef = useRef(currentTab);
  currentTabRef.current = currentTab;

  const onSelectTabRef = useRef(onSelectTab);
  onSelectTabRef.current = onSelectTab;

  // Center Orb touch spring controller
  const orbScaleAnim = useRef(new Animated.Value(1)).current;
  const orbGlowPulse = useRef(new Animated.Value(1)).current;

  // ── Tab press: reads from refs, zero deps → never recreated ──
  const onHomePress = useCallback(() => {
    if (currentTabRef.current === 'home') return;
    onSelectTabRef.current('home');
  }, []);

  const onMapPress = useCallback(() => {
    if (currentTabRef.current === 'map') return;
    onSelectTabRef.current('map');
  }, []);

  const onAlertsPress = useCallback(() => {
    if (currentTabRef.current === 'alerts') return;
    onSelectTabRef.current('alerts');
  }, []);

  const onProfilePress = useCallback(() => {
    if (currentTabRef.current === 'profile') return;
    onSelectTabRef.current('profile');
  }, []);

  // ── Icon renderers: stable forever, never cause child re-render ──
  const renderHomeIcon = useCallback((color: string, strokeWidth: number) => (
    <Home size={20} color={color} strokeWidth={strokeWidth} />
  ), []);

  const renderMapIcon = useCallback((color: string, strokeWidth: number) => (
    <MapIcon size={20} color={color} strokeWidth={strokeWidth} />
  ), []);

  const renderAlertsIcon = useCallback((color: string, strokeWidth: number) => (
    <Bell size={20} color={color} strokeWidth={strokeWidth} />
  ), []);

  const renderProfileIcon = useCallback((color: string, strokeWidth: number) => (
    <User size={20} color={color} strokeWidth={strokeWidth} />
  ), []);

  // ── Orb handlers ──
  const handleOrbPressIn = useCallback(() => {
    Animated.spring(orbScaleAnim, {
      toValue: 0.9,
      damping: 14,
      stiffness: 280,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleOrbPressOut = useCallback(() => {
    Animated.spring(orbScaleAnim, {
      toValue: 1.0,
      damping: 8,
      stiffness: 180,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleOrbPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.timing(orbGlowPulse, {
        toValue: 1.2,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.spring(orbGlowPulse, {
        toValue: 1.0,
        friction: 5,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();
    if (currentTabRef.current !== 'ai') {
      onSelectTabRef.current('ai');
    }
  }, []);

  return (
    <>
      {/* 1. Ambient Frosted Blur Shelf (Softly blurs the extra space & gaps around the floating navbar) */}
      <View
        style={[
          styles.ambientBlurShelf,
          { height: ambientShelfHeight },
          Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(22px) saturate(180%)',
                WebkitBackdropFilter: 'blur(22px) saturate(180%)',
                maskImage:
                  'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.35) 28%, rgba(0, 0, 0, 0.90) 65%, black 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.35) 28%, rgba(0, 0, 0, 0.90) 65%, black 100%)',
              } as any)
            : {},
        ]}
        pointerEvents="none"
      >
        <BlurView
          intensity={Platform.OS === 'ios' ? 55 : 40}
          tint={mode === 'daylight' ? 'light' : 'dark'}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={
            mode === 'daylight'
              ? [
                  'rgba(235, 245, 254, 0)',
                  'rgba(235, 245, 254, 0.38)',
                  'rgba(235, 245, 254, 0.80)',
                  'rgba(235, 245, 254, 0.95)',
                ]
              : [
                  'rgba(8, 20, 38, 0)',
                  'rgba(8, 20, 38, 0.38)',
                  'rgba(8, 20, 38, 0.82)',
                  'rgba(8, 20, 38, 0.96)',
                ]
          }
          locations={[0, 0.28, 0.65, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* 2. Floating Circular Capsule Navigation Bar (100% Preserved) */}
      <View style={[styles.floatingWrapper, { width: navWidth, height: navHeight }]}>
        {/* 1. Frosted Liquid Glass Capsule Backdrop */}
        <NavContourBackdrop width={navWidth} height={navHeight} mode="daylight" />

        {/* 2. Soft Skeuomorphic Tactile Tab Buttons */}
        <View style={[styles.tabContentBar, { width: navWidth, height: navHeight, paddingHorizontal: 8 }]}>
          <SoftSkeuoTabButton
            id="home"
            label="Home"
            isActive={currentTab === 'home'}
            onPress={onHomePress}
            renderIcon={renderHomeIcon}
          />

          <SoftSkeuoTabButton
            id="map"
            label="Map"
            isActive={currentTab === 'map'}
            onPress={onMapPress}
            renderIcon={renderMapIcon}
          />

          {/* Center Signature VARUNA Orb */}
          <View style={styles.centerOrbAnchor}>
            <TouchableWithoutFeedback
              onPressIn={handleOrbPressIn}
              onPressOut={handleOrbPressOut}
              onPress={handleOrbPress}
            >
              <Animated.View
                style={[
                  styles.orbTouchContainer,
                  { transform: [{ scale: orbScaleAnim }] },
                ]}
              >
                <Animated.View
                  style={[
                    styles.orbInnerScaleWrapper,
                    { transform: [{ scale: orbGlowPulse }] },
                  ]}
                >
                  <View style={styles.navbarOrbBackdrop} />
                  <VarunaOrb
                    size={46}
                    active={true}
                    speed="normal"
                    intensity={1.0}
                    showGlow={true}
                  />
                </Animated.View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>

          <SoftSkeuoTabButton
            id="alerts"
            label="Alerts"
            isActive={currentTab === 'alerts'}
            onPress={onAlertsPress}
            showBadge={true}
            renderIcon={renderAlertsIcon}
          />

          <SoftSkeuoTabButton
            id="profile"
            label="Profile"
            isActive={currentTab === 'profile'}
            onPress={onProfilePress}
            renderIcon={renderProfileIcon}
          />
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  ambientBlurShelf: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 9998,
    overflow: 'hidden',
  },
  floatingWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  tabContentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    position: 'relative',
    zIndex: 5,
  },
  tabColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOrbAnchor: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  orbTouchContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbInnerScaleWrapper: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  navbarOrbBackdrop: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
    transform: [{ scale: 1.15 }],
  },
});
