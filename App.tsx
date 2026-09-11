import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform, StatusBar as RNStatusBar, InteractionManager } from 'react-native';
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
import { BottomNavBar, TabType } from './src/presentation/components/navigation/BottomNavBar';
import { AtmosphericBackground } from './src/presentation/components/brand/AtmosphericBackground';
import { HomeScreen } from './src/presentation/screens/HomeScreen';
import { MapScreen } from './src/presentation/screens/MapScreen';
import { VarunaAiScreen } from './src/presentation/screens/VarunaAiScreen';
import { AlertsScreen } from './src/presentation/screens/AlertsScreen';
import { ProfileScreen } from './src/presentation/screens/ProfileScreen';
import { DiscoveryScreen } from './src/presentation/screens/DiscoveryScreen';
import { WelcomeScreen } from './src/presentation/screens/WelcomeScreen';
import { LoginScreen } from './src/presentation/screens/LoginScreen';
import { SignUpScreen } from './src/presentation/screens/SignUpScreen';
import { ScreenErrorBoundary } from './src/presentation/components/common/ScreenErrorBoundary';
import { AuthProvider, useAuth } from './src/presentation/context/AuthContext';

function VarunaMainApp() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });

  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [timedOut, setTimedOut] = useState(Platform.OS === 'web');
  const [authScreen, setAuthScreen] = useState<'welcome' | 'login' | 'signup'>('welcome');
  const [userMissionTask, setUserMissionTask] = useState<string>('Fishing');
  const [currentTab, setCurrentTab] = useState<TabType>('home');

  // Lazy-mount registry: screens are mounted on first visit and persist forever
  const [mountedTabs, setMountedTabs] = useState<Record<TabType, boolean>>({
    home: true,
    map: false,
    ai: false,
    alerts: false,
    profile: false,
    discovery: false,
  });

  const prevTabRef = useRef<TabType>('home');

  // ── Ref-stable tab switch handler ──
  const handleSelectTab = useCallback((tab: TabType) => {
    setCurrentTab((curr) => {
      if (curr !== tab && curr !== 'discovery') {
        prevTabRef.current = curr;
      }
      return tab;
    });
    setMountedTabs(prev => prev[tab] ? prev : { ...prev, [tab]: true });
  }, []);

  const handleGoBackFromDiscovery = useCallback(() => {
    handleSelectTab(prevTabRef.current || 'home');
  }, [handleSelectTab]);

  // Memoized callback for HomeScreen's "Ask AI" action
  const handleAskAi = useCallback((prompt?: string) => {
    handleSelectTab('ai');
  }, [handleSelectTab]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      RNStatusBar.setTranslucent(true);
      RNStatusBar.setBackgroundColor('transparent');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), 600);
    return () => clearTimeout(timer);
  }, []);

  if ((!fontsLoaded && !fontError && !timedOut) || isAuthLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <SafeAreaProvider style={[styles.container, styles.containerDaylight]}>
      <StatusBar style="dark" />
      <RNStatusBar
        barStyle="dark-content"
        translucent={true}
        backgroundColor="transparent"
      />

      {/* Persistent Daylight Marine Atmospheric Background across all views (waves only animate on login screen) */}
      <AtmosphericBackground mode="daylight" animatedWaves={!isAuthenticated} />

      {!isAuthenticated ? (
        authScreen === 'welcome' ? (
          <WelcomeScreen
            onNext={(task) => {
              setUserMissionTask(task);
              setAuthScreen('login');
            }}
            onSkip={() => setAuthScreen('login')}
          />
        ) : authScreen === 'signup' ? (
          <SignUpScreen
            onSignUpSuccess={() => setAuthScreen('login')}
            onNavigateLogin={() => setAuthScreen('login')}
          />
        ) : (
          <LoginScreen
            onLoginSuccess={() => setAuthScreen('welcome')}
            onNavigateSignUp={() => setAuthScreen('signup')}
            onForgotPassword={() => {}}
            onGoBack={() => setAuthScreen('welcome')}
            goBackLabel="Change Task"
          />
        )
      ) : (
        <>
          {/* Persistent Tab Panes — screens stay mounted, hidden via display: 'none' */}
          <View style={styles.screenWrapper}>
            <ScreenErrorBoundary fallbackTitle="VARUNA Interface Shield Active">

              {/* Home Screen (always mounted) */}
              <View
                style={[
                  styles.tabScreenPane,
                  currentTab === 'home' ? styles.tabScreenVisible : styles.tabScreenHidden,
                  { pointerEvents: currentTab === 'home' ? 'auto' : 'none' },
                ]}
              >
                <HomeScreen
                  onNavigateTab={handleSelectTab}
                  onAskAi={handleAskAi}
                  onOpenLogin={() => {
                    setAuthScreen('login');
                  }}
                  activeTask={userMissionTask as any}
                  onChangeTask={(task) => setUserMissionTask(task)}
                />
              </View>

              {/* Map Screen */}
              {mountedTabs.map && (
                <View
                  style={[
                    styles.tabScreenPane,
                    currentTab === 'map' ? styles.tabScreenVisible : styles.tabScreenHidden,
                    { pointerEvents: currentTab === 'map' ? 'auto' : 'none' },
                  ]}
                >
                  <MapScreen onNavigateTab={handleSelectTab} />
                </View>
              )}

              {/* AI Screen */}
              {mountedTabs.ai && (
                <View
                  style={[
                    styles.tabScreenPane,
                    currentTab === 'ai' ? styles.tabScreenVisible : styles.tabScreenHidden,
                    { pointerEvents: currentTab === 'ai' ? 'auto' : 'none' },
                  ]}
                >
                  <VarunaAiScreen />
                </View>
              )}

              {/* Alerts Screen */}
              {mountedTabs.alerts && (
                <View
                  style={[
                    styles.tabScreenPane,
                    currentTab === 'alerts' ? styles.tabScreenVisible : styles.tabScreenHidden,
                    { pointerEvents: currentTab === 'alerts' ? 'auto' : 'none' },
                  ]}
                >
                  <AlertsScreen onNavigateTab={handleSelectTab} />
                </View>
              )}

              {/* Profile Screen */}
              {mountedTabs.profile && (
                <View
                  style={[
                    styles.tabScreenPane,
                    currentTab === 'profile' ? styles.tabScreenVisible : styles.tabScreenHidden,
                    { pointerEvents: currentTab === 'profile' ? 'auto' : 'none' },
                  ]}
                >
                  <ProfileScreen
                    onLogout={() => {
                      setAuthScreen('login');
                    }}
                  />
                </View>
              )}

              {/* Discovery Screen */}
              {mountedTabs.discovery && (
                <View
                  style={[
                    styles.tabScreenPane,
                    currentTab === 'discovery' ? styles.tabScreenVisible : styles.tabScreenHidden,
                    { pointerEvents: currentTab === 'discovery' ? 'auto' : 'none' },
                  ]}
                >
                  <DiscoveryScreen
                    onNavigateTab={handleSelectTab}
                    onAskAi={handleAskAi}
                    onGoBack={handleGoBackFromDiscovery}
                  />
                </View>
              )}

            </ScreenErrorBoundary>
          </View>

          {/* Floating Glass Bottom Navigation */}
          <BottomNavBar
            currentTab={currentTab}
            onSelectTab={handleSelectTab}
            mode="daylight"
          />
        </>
      )}
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <VarunaMainApp />
    </AuthProvider>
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
    backgroundColor: '#EBF5FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenWrapper: {
    flex: 1,
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ overflow: 'hidden' } as any) : {}),
  },
  tabScreenPane: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  tabScreenVisible: {
    opacity: 1,
    zIndex: 2,
  },
  tabScreenHidden: {
    // display: 'none' is the most performant way to hide — it removes the
    // element from layout entirely, preventing paint, composite, and GPU work.
    // On web it also sets visibility: hidden for belt-and-suspenders safety.
    display: 'none',
    ...(Platform.OS === 'web'
      ? ({
          visibility: 'hidden',
        } as any)
      : {}),
  },
});
