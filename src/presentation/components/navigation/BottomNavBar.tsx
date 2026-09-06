import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Platform,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { Home, Map as MapIcon, Compass, User } from 'lucide-react-native';
import * as Haptics from '../../../utils/haptics';
import { VarunaOrb } from '../brand/VarunaOrb';
import { NavContourBackdrop } from './NavContourBackdrop';
import { NavTabButton } from './NavTabButton';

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
  // Aligns seamlessly with the 16px screen padding of the cards above
  const navWidth = Math.min(screenWidth - 32, 420);
  const navHeight = 64; // Calibrated 64px golden ratio luxury height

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

        {/* 2. 4-Tab Symmetrical Layout (Home, Map, Insights, Profile) */}
        <View style={[styles.tabContentBar, { width: navWidth, height: navHeight, paddingHorizontal: 12 }]}>
          {/* Tab 1: Home */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleTabPress('home');
            }}
            style={styles.daylightTabCol}
          >
            <View style={[styles.daylightPill, currentTab === 'home' && styles.daylightPillActive]}>
              <Home
                size={20}
                color={currentTab === 'home' ? '#2563EB' : '#55708E'}
                strokeWidth={currentTab === 'home' ? 2.4 : 1.9}
                fill={currentTab === 'home' ? '#2563EB' : 'transparent'}
              />
            </View>
            <Text
              style={[
                styles.daylightLabel,
                currentTab === 'home' && styles.daylightLabelActive,
              ]}
            >
              Home
            </Text>
          </TouchableOpacity>

          {/* Tab 2: Map */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleTabPress('map');
            }}
            style={styles.daylightTabCol}
          >
            <View style={[styles.daylightPill, currentTab === 'map' && styles.daylightPillActive]}>
              <MapIcon
                size={20}
                color={currentTab === 'map' ? '#2563EB' : '#55708E'}
                strokeWidth={currentTab === 'map' ? 2.4 : 1.9}
              />
            </View>
            <Text
              style={[
                styles.daylightLabel,
                currentTab === 'map' && styles.daylightLabelActive,
              ]}
            >
              Map
            </Text>
          </TouchableOpacity>

          {/* Tab 3: Insights */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleTabPress('ai');
            }}
            style={styles.daylightTabCol}
          >
            <View style={[styles.daylightPill, currentTab === 'ai' && styles.daylightPillActive]}>
              <Compass
                size={20}
                color={currentTab === 'ai' ? '#2563EB' : '#55708E'}
                strokeWidth={currentTab === 'ai' ? 2.4 : 1.9}
              />
            </View>
            <Text
              style={[
                styles.daylightLabel,
                currentTab === 'ai' && styles.daylightLabelActive,
              ]}
            >
              Insights
            </Text>
          </TouchableOpacity>

          {/* Tab 4: Profile */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleTabPress('profile');
            }}
            style={styles.daylightTabCol}
          >
            <View style={[styles.daylightPill, currentTab === 'profile' && styles.daylightPillActive]}>
              <User
                size={20}
                color={currentTab === 'profile' ? '#2563EB' : '#55708E'}
                strokeWidth={currentTab === 'profile' ? 2.4 : 1.9}
              />
            </View>
            <Text
              style={[
                styles.daylightLabel,
                currentTab === 'profile' && styles.daylightLabelActive,
              ]}
            >
              Profile
            </Text>
          </TouchableOpacity>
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
                {
                  transform: [
                    { scale: orbScaleAnim },
                    { scale: orbGlowPulse },
                  ],
                },
              ]}
            >
              <VarunaOrb
                size={48}
                active={true}
                speed={currentTab === 'ai' ? 'fast' : 'normal'}
                intensity={currentTab === 'ai' ? 1.35 : 1.0}
                showGlow={true}
              />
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
    bottom: Platform.OS === 'ios' ? 24 : 18,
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
  daylightTabCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  daylightPill: {
    width: 58,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    backgroundColor: 'transparent',
  },
  daylightPillActive: {
    backgroundColor: '#D6E8FB',
  },
  daylightLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10.5,
    color: '#55708E',
    letterSpacing: 0.1,
  },
  daylightLabelActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0E1E38',
  },
});
