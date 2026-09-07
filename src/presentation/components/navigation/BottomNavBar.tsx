import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  useWindowDimensions,
  Platform,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { Home, Map as MapIcon, Compass, Bell, User } from 'lucide-react-native';
import * as Haptics from '../../../utils/haptics';
import { VarunaOrb } from '../brand/VarunaOrb';
import { NavContourBackdrop } from './NavContourBackdrop';
import { NavTabButton } from './NavTabButton';
import { SoftSkeuoTabButton } from './SoftSkeuoTabButton';

export type TabType = 'home' | 'map' | 'ai' | 'alerts' | 'profile';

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
  // Fluid responsive width matching the original Varuna project design
  const navWidth = Math.min(screenWidth - 24, 430);
  const navHeight = 68; // Sleek luxury capsule height

  // Center Orb touch spring controller
  const orbScaleAnim = useRef(new Animated.Value(1)).current;
  const orbGlowPulse = useRef(new Animated.Value(1)).current;

  const handleTabPress = (tab: TabType) => {
    onSelectTab(tab);
  };

  const handleOrbPressIn = () => {
    Animated.spring(orbScaleAnim, {
      toValue: 0.9,
      damping: 14,
      stiffness: 280,
      useNativeDriver: true,
    }).start();
  };

  const handleOrbPressOut = () => {
    Animated.spring(orbScaleAnim, {
      toValue: 1.0,
      damping: 8,
      stiffness: 180,
      useNativeDriver: true,
    }).start();
  };

  const handleOrbPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Cosmic pulse burst animation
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

    onSelectTab('ai');
  };

  if (mode === 'daylight') {
    return (
      <View style={[styles.floatingWrapper, { width: navWidth, height: navHeight }]}>
        {/* 1. Frosted Liquid Glass Capsule Backdrop */}
        <NavContourBackdrop width={navWidth} height={navHeight} mode="daylight" />

        {/* 2. Soft Skeuomorphic Tactile Tab Buttons (Apple Clay/Neumorphic Style) */}
        <View style={[styles.tabContentBar, { width: navWidth, height: navHeight, paddingHorizontal: 8 }]}>
          {/* Tab 1: Home */}
          <SoftSkeuoTabButton
            id="home"
            label="Home"
            isActive={currentTab === 'home'}
            onPress={() => handleTabPress('home')}
            renderIcon={(color, strokeWidth) => (
              <Home
                size={20}
                color={color}
                strokeWidth={strokeWidth}
              />
            )}
          />

          {/* Tab 2: Map */}
          <SoftSkeuoTabButton
            id="map"
            label="Map"
            isActive={currentTab === 'map'}
            onPress={() => handleTabPress('map')}
            renderIcon={(color, strokeWidth) => (
              <MapIcon
                size={20}
                color={color}
                strokeWidth={strokeWidth}
              />
            )}
          />

          {/* Center Signature VARUNA Orb (Replaced Insight button with Varuna Orb) */}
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

          {/* Tab 3: Alerts */}
          <SoftSkeuoTabButton
            id="alerts"
            label="Alerts"
            isActive={currentTab === 'alerts'}
            onPress={() => handleTabPress('alerts')}
            showBadge={true}
            renderIcon={(color, strokeWidth) => (
              <Bell
                size={20}
                color={color}
                strokeWidth={strokeWidth}
              />
            )}
          />

          {/* Tab 4: Profile */}
          <SoftSkeuoTabButton
            id="profile"
            label="Profile"
            isActive={currentTab === 'profile'}
            onPress={() => handleTabPress('profile')}
            renderIcon={(color, strokeWidth) => (
              <User
                size={20}
                color={color}
                strokeWidth={strokeWidth}
              />
            )}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.floatingWrapper, { width: navWidth, height: navHeight }]}>
      {/* 1. Precision Uniform Glass Capsule Backdrop (Absolute Fill) */}
      <NavContourBackdrop width={navWidth} height={navHeight} />

      {/* 2. Symmetrically Centered Navigation Items Container (Directly on the backdrop) */}
      <View style={[styles.tabContentBar, { width: navWidth, height: navHeight }]}>
        {/* Left Tab 1: Home */}
        <View style={styles.tabColumn}>
          <NavTabButton
            id="home"
            label="Home"
            isActive={currentTab === 'home'}
            onPress={() => handleTabPress('home')}
          />
        </View>

        {/* Left Tab 2: Map */}
        <View style={styles.tabColumn}>
          <NavTabButton
            id="map"
            label="Map"
            isActive={currentTab === 'map'}
            onPress={() => handleTabPress('map')}
          />
        </View>

        {/* Center Signature VARUNA Orb (Elegantly Nested in Uniform Pill Center) */}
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
                  size={48}
                  active={true}
                  speed="normal"
                  intensity={1.0}
                  showGlow={true}
                />
              </Animated.View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>

        {/* Right Tab 3: Alerts */}
        <View style={styles.tabColumn}>
          <NavTabButton
            id="alerts"
            label="Alerts"
            isActive={currentTab === 'alerts'}
            hasBadge={true}
            onPress={() => handleTabPress('alerts')}
          />
        </View>

        {/* Right Tab 4: Profile */}
        <View style={styles.tabColumn}>
          <NavTabButton
            id="profile"
            label="Profile"
            isActive={currentTab === 'profile'}
            onPress={() => handleTabPress('profile')}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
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
