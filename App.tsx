import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import { Colors } from './src/theme/colors';
import { BottomNavBar, TabType } from './src/presentation/components/navigation/BottomNavBar';
import { AtmosphericBackground } from './src/presentation/components/brand/AtmosphericBackground';
import { HomeScreen } from './src/presentation/screens/HomeScreen';
import { MapScreen } from './src/presentation/screens/MapScreen';
import { VarunaAiScreen } from './src/presentation/screens/VarunaAiScreen';
import { AlertsScreen } from './src/presentation/screens/AlertsScreen';
import { ProfileScreen } from './src/presentation/screens/ProfileScreen';
import { ScreenErrorBoundary } from './src/presentation/components/common/ScreenErrorBoundary';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });

  const [timedOut, setTimedOut] = useState(Platform.OS === 'web');
  const [currentTab, setCurrentTab] = useState<TabType>('home');

  useEffect(() => {
    if (Platform.OS === 'android') {
      RNStatusBar.setTranslucent(true);
      RNStatusBar.setBackgroundColor('transparent');
    }
  }, []);

  useEffect(() => {
    // Safety fallback: Proceed after 600ms even if custom font loading is delayed
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsLoaded && !fontError && !timedOut) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00e5ff" />
      </View>
    );
  }

  const renderCurrentScreen = () => {
    switch (currentTab) {
      case 'home':
        return (
          <HomeScreen
            onNavigateTab={(tab) => setCurrentTab(tab)}
            onAskAi={() => setCurrentTab('ai')}
          />
        );
      case 'map':
        return <MapScreen onNavigateTab={(tab) => setCurrentTab(tab)} />;
      case 'ai':
        return <VarunaAiScreen />;
      case 'alerts':
        return <AlertsScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return (
          <HomeScreen
            onNavigateTab={(tab) => setCurrentTab(tab)}
            onAskAi={() => setCurrentTab('ai')}
          />
        );
    }
  };

  const isDaylight = currentTab === 'home' || currentTab === 'map' || currentTab === 'alerts' || currentTab === 'ai';

  return (
    <SafeAreaProvider style={[styles.container, isDaylight && styles.containerDaylight]}>
      <StatusBar style={isDaylight ? 'dark' : 'light'} />
      <RNStatusBar
        barStyle={isDaylight ? 'dark-content' : 'light-content'}
        translucent={true}
        backgroundColor="transparent"
      />
      
      {/* Persistent Atmospheric Background with Daylight / Nocturnal mode */}
      <AtmosphericBackground mode={isDaylight ? 'daylight' : 'dark'} />

      {/* Screen Content View with Fail-Safe Error Boundary */}
      <View style={styles.screenWrapper}>
        <ScreenErrorBoundary fallbackTitle="VARUNA Interface Shield Active">
          {renderCurrentScreen()}
        </ScreenErrorBoundary>
      </View>

      {/* Floating Glass Bottom Navigation */}
      <BottomNavBar
        currentTab={currentTab}
        onSelectTab={(tab) => setCurrentTab(tab)}
        mode={isDaylight ? 'daylight' : 'dark'}
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EBF5FE',
    ...(Platform.OS === 'web' ? ({ overflow: 'hidden', height: '100vh' } as any) : {}),
  },
  containerDaylight: {
    backgroundColor: '#EBF5FE',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#02060e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenWrapper: {
    flex: 1,
    ...(Platform.OS === 'web' ? ({ overflow: 'hidden' } as any) : {}),
  },
});
