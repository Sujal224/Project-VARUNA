import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, G } from 'react-native-svg';
import {
  Bell,
  User,
  Camera,
  ChevronRight,
  Clock,
  Bookmark,
  Map as MapIcon,
  FileText,
  Database,
  Settings,
  Globe,
  Box,
  Moon,
  Shield,
  LogOut,
  Plus,
} from 'lucide-react-native';
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { useAuth } from '../context/AuthContext';

const SadFaceIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = '#55708E',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <Circle cx="8.5" cy="9.5" r="1.3" fill={color} />
    <Circle cx="15.5" cy="9.5" r="1.3" fill={color} />
    <Path
      d="M 8 16.5 C 9.5 14.5 14.5 14.5 16 16.5"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </Svg>
);

interface SettingsItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress?: () => void;
  showDivider?: boolean;
}

const SettingsItem: React.FC<SettingsItemProps> = ({
  icon,
  title,
  subtitle,
  onPress,
  showDivider = true,
}) => (
  <View>
    <TouchableOpacity
      style={styles.settingRow}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={styles.settingIconWrapper}>{icon}</View>
      <View style={styles.settingTextCol}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={16} color="#94A3B8" strokeWidth={2.0} />
    </TouchableOpacity>
    {showDivider && <View style={styles.settingDivider} />}
  </View>
);

interface ProfileScreenProps {
  onLogout?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = React.memo(({ onLogout }) => {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0) + 6;

  // Storage meter circular progress metrics (radius = 27, circumference ≈ 169.6)
  const radius = 27;
  const strokeWidth = 5.5;
  const circumference = 2 * Math.PI * radius;
  // ~65% filled as shown in reference design
  const progressPercent = 0.65;
  const strokeDashoffset = circumference * (1 - progressPercent);

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Bar: Varuna Wordmark + Round Action Circles */}
        <View style={styles.topHeaderBar}>
          <VarunaWordmark
            scale={0.72}
            color="#0E1E38"
            subtextColor="#55708E"
            showWaveGlyph={true}
            variant="typography"
          />

          <View style={styles.headerActionsRow}>
            {/* Bell Notification Button */}
            <TouchableOpacity
              style={styles.headerIconButton}
              activeOpacity={0.75}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              <Bell size={19} color="#0E1E38" strokeWidth={1.9} />
            </TouchableOpacity>

            {/* User Profile Button */}
            <TouchableOpacity
              style={styles.headerIconButton}
              activeOpacity={0.75}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              {user?.photoURL ? (
                <Image
                  source={{ uri: user.photoURL }}
                  style={styles.headerAvatarImage}
                  resizeMode="cover"
                />
              ) : (
                <User size={19} color="#0E1E38" strokeWidth={1.9} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Hero Headline Title & Subtitle */}
        <View style={styles.heroTitleBlock}>
          <Text style={styles.heroTitle}>
            {user?.displayName ? `${user.displayName.split(' ')[0]}.` : 'Captain.'}
          </Text>
          <Text style={styles.heroSubtitle}>
            Manage your profile, systems and preferences.
          </Text>
        </View>

        {/* 3. Card 1: Captain Profile & Telemetry Card */}
        <View style={styles.profileCard}>
          {/* Top Row: Avatar + Name/Role + Edit Profile Button */}
          <View style={styles.profileTopRow}>
            {/* User Avatar with Camera Badge */}
            <View style={styles.avatarWrapper}>
              {user?.photoURL ? (
                <Image
                  source={{ uri: user.photoURL }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.defaultAvatarCircle}>
                  <User size={28} color="#2563EB" strokeWidth={1.9} />
                </View>
              )}
              <TouchableOpacity
                style={styles.cameraBadge}
                activeOpacity={0.8}
                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
              >
                <Camera size={11} color="#FFFFFF" strokeWidth={2.4} />
              </TouchableOpacity>
            </View>

            {/* User Info Column */}
            <View style={styles.profileDetailsCol}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.displayName || 'Captain Ramesh V.'}
              </Text>
              <Text style={styles.profileRole} numberOfLines={1}>
                {(() => {
                  const roleStr = user?.role ? user.role.toUpperCase() : 'CAPTAIN';
                  const details: string[] = [roleStr];
                  if (user?.vesselName) details.push(user.vesselName);
                  if (user?.harborHomePort) details.push(user.harborHomePort);
                  if (details.length > 1) return details.join(' • ');
                  return `${roleStr} • Marine Navigator`;
                })()}
              </Text>
            </View>

            {/* Edit Profile Link */}
            <TouchableOpacity
              style={styles.editProfileButton}
              activeOpacity={0.75}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              <Text style={styles.editProfileText}>Edit Profile</Text>
              <ChevronRight size={12} color="#2563EB" strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          {/* Destination Status Shelf */}
          <View style={styles.telemetryDivider} />
          <TouchableOpacity
            style={styles.noDestStrip}
            activeOpacity={0.75}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <View style={styles.noDestLeftGroup}>
              <View style={styles.sadIconCircle}>
                <SadFaceIcon size={16} color="#55708E" />
              </View>
              <Text style={styles.noDestText}>No destination added</Text>
            </View>
            <ChevronRight size={14} color="#94A3B8" strokeWidth={2.0} />
          </TouchableOpacity>
        </View>

        {/* 4. Row 2: 4 Quick Actions Row */}
        <View style={styles.quickActionsRow}>
          {/* Voyage Logs */}
          <TouchableOpacity
            style={styles.quickActionCard}
            activeOpacity={0.8}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <Clock size={20} color="#2563EB" strokeWidth={2.0} />
            <Text style={styles.quickActionLabel}>Voyage Logs</Text>
          </TouchableOpacity>

          {/* Saved Routes */}
          <TouchableOpacity
            style={styles.quickActionCard}
            activeOpacity={0.8}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <Bookmark size={20} color="#2563EB" strokeWidth={2.0} />
            <Text style={styles.quickActionLabel}>Saved Routes</Text>
          </TouchableOpacity>

          {/* Offline Maps */}
          <TouchableOpacity
            style={styles.quickActionCard}
            activeOpacity={0.8}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <MapIcon size={20} color="#2563EB" strokeWidth={2.0} />
            <Text style={styles.quickActionLabel}>Offline Maps</Text>
          </TouchableOpacity>

          {/* Reports */}
          <TouchableOpacity
            style={styles.quickActionCard}
            activeOpacity={0.8}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <FileText size={20} color="#2563EB" strokeWidth={2.0} />
            <Text style={styles.quickActionLabel}>Reports</Text>
          </TouchableOpacity>
        </View>

        {/* 5. Card 3: Offline Data & Systems Card */}
        <View style={styles.offlineCard}>
          {/* Header Row */}
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Database size={18} color="#2563EB" strokeWidth={2.2} />
              <Text style={styles.cardHeaderTitle}>Offline Data & Systems</Text>
            </View>
            <TouchableOpacity
              style={styles.cardHeaderLink}
              activeOpacity={0.75}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              <Text style={styles.cardHeaderLinkText}>Manage</Text>
              <ChevronRight size={13} color="#2563EB" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Body Content Row: Empty State */}
          <View style={styles.offlineContentRow}>
            {/* Storage Meter Ring (Empty 0 MB state) */}
            <View style={styles.storageMeterWrapper}>
              <Svg width={68} height={68} viewBox="0 0 68 68">
                {/* Empty Background Ring Track */}
                <Circle
                  cx="34"
                  cy="34"
                  r={radius}
                  stroke="#E2E8F0"
                  strokeWidth={strokeWidth}
                  fill="none"
                />
              </Svg>
              <View style={styles.storageMeterTextContainer} pointerEvents="none">
                <Text style={styles.storageMeterEmptyNumber}>0 MB</Text>
                <Text style={styles.storageMeterEmptyLabel}>Used</Text>
              </View>
            </View>

            {/* Empty State Text Block */}
            <View style={styles.emptyOfflineTextCol}>
              <Text style={styles.emptyOfflineTitle}>No data available currently</Text>
              <Text style={styles.emptyOfflineSubtitle}>
                Sync bathymetric tiles, PFZ sectors, and weather caches for offline navigation.
              </Text>
            </View>
          </View>

          {/* Action Row: Add Data to be Synced */}
          <View style={styles.offlineActionDivider} />
          <TouchableOpacity
            style={styles.addDataSyncRow}
            activeOpacity={0.78}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <View style={styles.addPlusCircle}>
              <Plus size={13} color="#2563EB" strokeWidth={2.6} />
            </View>
            <Text style={styles.addDataSyncText}>Add your data to be synced here</Text>
            <ChevronRight size={13} color="#2563EB" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        {/* 6. Card 4: Settings Menu Card */}
        <View style={styles.settingsCard}>
          {/* Header */}
          <View style={styles.settingsCardHeader}>
            <Settings size={18} color="#2563EB" strokeWidth={2.2} />
            <Text style={styles.cardHeaderTitle}>Settings</Text>
          </View>

          {/* 7 Settings Navigation Rows */}
          <SettingsItem
            icon={<User size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="Account"
            subtitle="Personal information, credentials"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
          <SettingsItem
            icon={<Globe size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="Change Language"
            subtitle="English, Hindi, regional dialects"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
          <SettingsItem
            icon={<Database size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="Data & Offline"
            subtitle="Manage downloads, storage, sync"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
          <SettingsItem
            icon={<Box size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="AI & Models"
            subtitle="Cloud and local model preferences"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
          <SettingsItem
            icon={<Bell size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="Notifications"
            subtitle="Alerts, advisories, system updates"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
          <SettingsItem
            icon={<Moon size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="Appearance"
            subtitle="Theme, interface, display"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
          <SettingsItem
            icon={<Shield size={19} color="#0E1E38" strokeWidth={1.8} />}
            title="Privacy & Security"
            subtitle="Data control, device access"
            showDivider={false}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          />
        </View>

        {/* 7. Card 5: Log Out Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.82}
          onPress={async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            try {
              await logout();
            } finally {
              if (onLogout) onLogout();
            }
          }}
        >
          <View style={styles.logoutLeftGroup}>
            <LogOut size={18} color="#EF4444" strokeWidth={2.2} />
            <Text style={styles.logoutText}>Log Out</Text>
          </View>
          <ChevronRight size={16} color="#EF4444" strokeWidth={2.4} />
        </TouchableOpacity>

        {/* 8. App Version Subtext */}
        <Text style={styles.versionFooterText}>Version 1.0.0</Text>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 110, // Clears floating bottom navbar comfortably
  },

  /* 1. Header Bar */
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    marginBottom: 6,
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.75)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 8px rgba(26, 64, 112, 0.08), 0 1px 2px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },

  /* 2. Hero Headline */
  heroTitleBlock: {
    marginTop: 4,
    marginBottom: 12,
  },
  heroTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
  },
  heroSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    lineHeight: 18,
    color: '#55708E',
    marginTop: 4,
  },

  /* 3. Card 1: Captain Profile Card */
  profileCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: 16,
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 10,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 4px 16px rgba(26, 64, 112, 0.07), 0 1px 2px rgba(255, 255, 255, 0.95)',
        } as any)
      : {}),
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    position: 'relative',
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EBF5FE',
    borderWidth: 1.5,
    borderColor: 'rgba(215, 230, 245, 0.95)',
  },
  headerAvatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  defaultAvatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EBF5FE',
    borderWidth: 1.5,
    borderColor: 'rgba(215, 230, 245, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0E1E38',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  profileDetailsCol: {
    flex: 1,
    paddingLeft: 12,
  },
  profileName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#0E1E38',
    letterSpacing: -0.3,
  },
  profileRole: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  editProfileText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#2563EB',
  },

  /* Destination Status Shelf */
  telemetryDivider: {
    height: 1,
    backgroundColor: 'rgba(226, 232, 240, 0.75)',
    marginTop: 14,
    marginBottom: 10,
  },
  noDestStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  noDestLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sadIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  noDestText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
    letterSpacing: -0.2,
  },

  /* 4. Row 2: 4 Quick Actions Row */
  quickActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 6px rgba(26, 64, 112, 0.05)',
        } as any)
      : {}),
  },
  quickActionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: '#0E1E38',
    textAlign: 'center',
  },

  /* 5. Card 3: Offline Data & Systems */
  offlineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 3px 12px rgba(26, 64, 112, 0.06)',
        } as any)
      : {}),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14.5,
    color: '#0E1E38',
    letterSpacing: -0.2,
  },
  cardHeaderLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardHeaderLinkText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#2563EB',
  },
  offlineContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  storageMeterWrapper: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  storageMeterTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storageMeterEmptyNumber: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: '#64748B',
  },
  storageMeterEmptyLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9,
    color: '#94A3B8',
    marginTop: -1,
  },
  emptyOfflineTextCol: {
    flex: 1,
    paddingLeft: 10,
    justifyContent: 'center',
  },
  emptyOfflineTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
    letterSpacing: -0.2,
  },
  emptyOfflineSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: '#64748B',
    marginTop: 3,
  },
  offlineActionDivider: {
    height: 1,
    backgroundColor: 'rgba(226, 232, 240, 0.75)',
    marginTop: 14,
    marginBottom: 10,
  },
  addDataSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(238, 246, 255, 0.65)',
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: 'rgba(191, 219, 254, 0.6)',
    gap: 8,
  },
  addPlusCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(191, 219, 254, 0.8)',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  addDataSyncText: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    color: '#1D4ED8',
    letterSpacing: -0.1,
  },

  /* 6. Card 4: Settings Card */
  settingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 3px 12px rgba(26, 64, 112, 0.06)',
        } as any)
      : {}),
  },
  settingsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  settingIconWrapper: {
    width: 28,
    alignItems: 'flex-start',
  },
  settingTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  settingTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0E1E38',
  },
  settingSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  settingDivider: {
    height: 1,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    marginLeft: 28,
  },

  /* 7. Card 5: Log Out Button */
  logoutButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 6px rgba(26, 64, 112, 0.05)',
        } as any)
      : {}),
  },
  logoutLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoutText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    color: '#EF4444',
  },

  /* 8. Version Subtext */
  versionFooterText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#94A3B8',
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 12,
  },
});
