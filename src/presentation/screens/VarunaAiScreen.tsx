import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  StatusBar as RNStatusBar,
  KeyboardAvoidingView,
  Animated,
  Easing,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Plus,
  Sparkles,
  ChevronDown,
  Navigation,
  Send,
  ArrowUp,
  Compass,
  Wifi,
  WifiOff,
  Cloud,
  Laptop,
  Waves,
  Fish,
  ChevronRight,
  Clock,
  MessageSquare,
  MessageSquareDashed,
  LayoutGrid,
  Globe,
  FileText,
  BarChart3,
  Zap,
  Bell,
  User,
  ArrowLeft,
} from 'lucide-react-native';
import * as Haptics from '../../utils/haptics';
import { VarunaWordmark } from '../components/brand/VarunaWordmark';
import { VarunaOrb } from '../components/brand/VarunaOrb';
import { aiService } from '../../data/ai/aiService';
import { ChatMessage } from '../../domain/models/types';
import { useAuth } from '../context/AuthContext';

interface RecentChat {
  id: string;
  title: string;
  timestamp: string;
}

const RECENT_CHATS: RecentChat[] = [];

interface ToolItem {
  id: string;
  title: string;
  subtitle: string;
  icon: (color: string) => React.ReactNode;
}

const TOOLS: ToolItem[] = [
  {
    id: 'tool-web',
    title: 'Web Search',
    subtitle: 'Live information',
    icon: (c) => <Globe size={20} color={c} strokeWidth={2.0} />,
  },
  {
    id: 'tool-report',
    title: 'Generate Report',
    subtitle: 'Detailed insights',
    icon: (c) => <FileText size={20} color={c} strokeWidth={2.0} />,
  },
  {
    id: 'tool-analysis',
    title: 'Data Analysis',
    subtitle: 'Analyze & visualize',
    icon: (c) => <BarChart3 size={20} color={c} strokeWidth={2.0} />,
  },
  {
    id: 'tool-automation',
    title: 'Automation',
    subtitle: 'Get things done',
    icon: (c) => <Zap size={20} color={c} strokeWidth={2.0} />,
  },
];

const SUBTITLE_PROMPTS = [
  'What would you like to explore today?',
  'Ask about sea routes, swell, or live telemetry...',
  'Ready to plan your next coastal voyage?',
  'Check real-time weather and tidal currents...',
  'Looking for optimal fishing zones nearby?',
  'Ask VARUNA anything about your journey...',
];

interface AnimatedAppleSubtitleProps {
  onSelectPrompt?: (text: string) => void;
}

const AnimatedAppleSubtitle: React.FC<AnimatedAppleSubtitleProps> = ({ onSelectPrompt }) => {
  const [index, setIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Apple-style exit: subtle glide upward & fade out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 260,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
        Animated.timing(translateYAnim, {
          toValue: -8,
          duration: 260,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIndex((prev) => (prev + 1) % SUBTITLE_PROMPTS.length);
        translateYAnim.setValue(8);

        // 2. Apple-style entrance: slide up into place & fade in
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(translateYAnim, {
            toValue: 0,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 3600);

    return () => clearInterval(timer);
  }, [fadeAnim, translateYAnim]);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onSelectPrompt?.(SUBTITLE_PROMPTS[index])}
      style={styles.heroSubtitleContainer}
    >
      <Animated.Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[
          styles.heroSubtitle,
          {
            opacity: fadeAnim,
            transform: [{ translateY: translateYAnim }],
          },
        ]}
      >
        {SUBTITLE_PROMPTS[index]}
      </Animated.Text>
    </TouchableOpacity>
  );
};

interface VarunaAiScreenProps {
  onNavigateTab?: (tab: string) => void;
}

export const VarunaAiScreen: React.FC<VarunaAiScreenProps> = React.memo(({ onNavigateTab }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0) + 6;

  // Active state
  const [selectedModelType, setSelectedModelType] = useState<'cloud' | 'local'>('cloud');
  const [selectedModelName, setSelectedModelName] = useState('Gemini 2.5');
  const [inputText, setInputText] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatTitle, setActiveChatTitle] = useState('VARUNA AI Intelligence');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentChats, setRecentChats] = useState<RecentChat[]>(RECENT_CHATS);

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || inputText;
    if (!textToSend.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: 'Just now',
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsChatOpen(true);
    setIsProcessing(true);

    // Record in recent chats
    setRecentChats((prev) => [
      {
        id: `chat-${Date.now()}`,
        title: textToSend.length > 36 ? `${textToSend.slice(0, 36)}...` : textToSend,
        timestamp: 'Just now',
      },
      ...prev.filter((c) => c.title !== textToSend).slice(0, 3),
    ]);

    setTimeout(async () => {
      const response = await aiService.processQuery(textToSend);
      setMessages((prev) => [...prev, response]);
      setIsProcessing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 650);
  };

  const handleRecentChatPress = (chat: RecentChat) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveChatTitle(chat.title);
    setMessages([
      {
        id: `prev-user-${chat.id}`,
        sender: 'user',
        text: chat.title,
        timestamp: chat.timestamp,
      },
      {
        id: `prev-ai-${chat.id}`,
        sender: 'varuna',
        text: `Loaded telemetry and session state for "${chat.title}". Swell, current, and meteorological telemetry are synchronized.`,
        timestamp: chat.timestamp,
      },
    ]);
    setIsChatOpen(true);
  };

  const handleToolPress = (tool: ToolItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    handleSend(`Execute tool: ${tool.title} (${tool.subtitle})`);
  };

  const handlePromptPress = (promptText: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    handleSend(promptText);
  };

  // ----------------------------------------------------
  // 1. ACTIVE CONVERSATIONAL THREAD VIEW
  // ----------------------------------------------------
  if (isChatOpen) {
    return (
      <View style={styles.root}>
        {/* Top Header Bar with Back Arrow */}
        <View style={[styles.chatTopBar, { paddingTop: topPadding }]}>
          <TouchableOpacity
            style={styles.chatBackButton}
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setIsChatOpen(false);
            }}
          >
            <ArrowLeft size={18} color="#0E1E38" strokeWidth={2.2} />
          </TouchableOpacity>

          <View style={styles.chatTitleContainer}>
            <Text style={styles.chatTitleText} numberOfLines={1}>
              {activeChatTitle}
            </Text>
            <View style={styles.chatStatusRow}>
              <View style={styles.chatOnlineDot} />
              <Text style={styles.chatStatusText}>
                {selectedModelType === 'cloud' ? 'Online Mode • Gemini 2.5' : 'Offline Mode • Local LLM'}
              </Text>
            </View>
          </View>

          <View style={styles.chatOrbAnchor}>
            <VarunaOrb size={32} active={true} speed={isProcessing ? 'fast' : 'normal'} />
          </View>
        </View>

        {/* Message Stream */}
        <ScrollView
          style={styles.chatScrollView}
          contentContainerStyle={styles.chatScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <View
                key={msg.id}
                style={[
                  styles.chatMessageRow,
                  isUser ? styles.chatMessageRowUser : styles.chatMessageRowVaruna,
                ]}
              >
                {!isUser && (
                  <View style={styles.chatVarunaAvatarWrapper}>
                    <VarunaOrb size={26} />
                  </View>
                )}

                <View
                  style={[
                    styles.chatBubble,
                    isUser ? styles.chatUserBubble : styles.chatVarunaBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.chatBubbleText,
                      isUser ? styles.chatUserBubbleText : styles.chatVarunaBubbleText,
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text
                    style={[
                      styles.chatTimestampText,
                      isUser ? styles.chatUserTimestamp : styles.chatVarunaTimestamp,
                    ]}
                  >
                    {msg.timestamp}
                  </Text>
                </View>
              </View>
            );
          })}

          {isProcessing && (
            <View style={styles.chatProcessingRow}>
              <VarunaOrb size={26} speed="fast" intensity={1.3} />
              <Text style={styles.chatProcessingText}>
                Synthesizing marine intelligence...
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Bottom Chat Input Bar */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <View style={styles.chatInputCapsuleContainer}>
            <View style={styles.chatInputCapsule}>
              <TextInput
                style={styles.chatInputField}
                placeholder="Message VARUNA..."
                placeholderTextColor="#7B8FA8"
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => handleSend()}
                returnKeyType="send"
              />
              <TouchableOpacity
                style={[
                  styles.chatSendCircle,
                  inputText.trim().length > 0 && styles.chatSendCircleActive,
                ]}
                activeOpacity={0.8}
                onPress={() => handleSend()}
              >
                <ArrowUp size={16} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ----------------------------------------------------
  // 2. PRIMARY AI HUB INTERFACE (MATCHES REFERENCE IMAGE)
  // ----------------------------------------------------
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
            subtextColor="#64748B"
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
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onNavigateTab?.('profile');
              }}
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
          <Text style={styles.heroTitleDark}>
            Ready when you're,{'\n'}
            <Text style={styles.heroTitleBlue}>
              {user?.displayName ? `${user.displayName.split(' ')[0]}.` : 'Captain.'}
            </Text>
          </Text>
          <AnimatedAppleSubtitle onSelectPrompt={(prompt) => handlePromptPress(prompt)} />
        </View>

        {/* 3. Ask VARUNA Input Capsule */}
        <View style={styles.askVarunaCapsule}>
          {/* Plus Action Button */}
          <TouchableOpacity
            style={styles.plusButton}
            activeOpacity={0.7}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <Plus size={20} color="#64748B" strokeWidth={2.2} />
          </TouchableOpacity>

          {/* Text Input */}
          <TextInput
            style={styles.askVarunaInput}
            placeholder="Ask VARUNA anything..."
            placeholderTextColor="#64748B"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
          />

          {/* Model Selector Pill */}
          <TouchableOpacity
            style={styles.modelSelectorPill}
            activeOpacity={0.75}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedModelName(
                selectedModelName === 'Gemini 2.5' ? 'Claude 3.7' : 'Gemini 2.5'
              );
            }}
          >
            <Sparkles size={12} color="#2563EB" strokeWidth={2.2} />
            <Text style={styles.modelSelectorText}>{selectedModelName}</Text>
            <ChevronDown size={12} color="#64748B" strokeWidth={2.2} />
          </TouchableOpacity>

          {/* Send Button with Modern ArrowUp Icon */}
          <TouchableOpacity
            style={styles.sendActionButton}
            activeOpacity={0.82}
            onPress={() => handleSend()}
          >
            <ArrowUp size={17} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* 4. LLM Mode Toggle Cards (Cloud vs Local LLMs) */}
        <View style={styles.llmToggleRow}>
          {/* Online Mode Card */}
          <TouchableOpacity
            style={[
              styles.llmCard,
              selectedModelType === 'cloud'
                ? styles.llmCardActiveCloud
                : styles.llmCardInactive,
            ]}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedModelType('cloud');
            }}
          >
            <Wifi
              size={21}
              color={selectedModelType === 'cloud' ? '#2563EB' : '#64748B'}
              strokeWidth={2.0}
            />
            <View style={styles.llmTextGroup}>
              <Text style={styles.llmTitle}>Online Mode</Text>
              <Text style={styles.llmSubtitle}>Advanced • Online</Text>
            </View>
          </TouchableOpacity>

          {/* Offline Mode Card */}
          <TouchableOpacity
            style={[
              styles.llmCard,
              selectedModelType === 'local'
                ? styles.llmCardActiveLocal
                : styles.llmCardInactive,
            ]}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedModelType('local');
            }}
          >
            <WifiOff
              size={21}
              color={selectedModelType === 'local' ? '#2563EB' : '#0E1E38'}
              strokeWidth={2.0}
            />
            <View style={styles.llmTextGroup}>
              <Text style={styles.llmTitle}>Offline Mode</Text>
              <Text style={styles.llmSubtitle}>Private • Offline</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 5. Quick Suggestion Prompt Pills Row (Single View, All 3 Visible) */}
        <View style={styles.quickPromptsRow}>
          {/* Pill 1: Plan a voyage with Nautical Compass Icon */}
          <TouchableOpacity
            style={styles.promptPill}
            activeOpacity={0.78}
            onPress={() => handlePromptPress('Plan a voyage across the Bay of Bengal')}
          >
            <Compass size={12} color="#2563EB" strokeWidth={2.0} />
            <Text
              style={styles.promptPillText}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.75}
            >
              Plan a voyage
            </Text>
            <ChevronRight size={10} color="#2563EB" strokeWidth={2.0} />
          </TouchableOpacity>

          {/* Pill 2: Check sea condition */}
          <TouchableOpacity
            style={styles.promptPill}
            activeOpacity={0.78}
            onPress={() => handlePromptPress('Check real-time sea conditions and wave swell')}
          >
            <Waves size={12} color="#2563EB" strokeWidth={2.0} />
            <Text
              style={styles.promptPillText}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.72}
            >
              Check sea condition
            </Text>
            <ChevronRight size={10} color="#2563EB" strokeWidth={2.0} />
          </TouchableOpacity>

          {/* Pill 3: Find fishing zones */}
          <TouchableOpacity
            style={styles.promptPill}
            activeOpacity={0.78}
            onPress={() => handlePromptPress('Find nearest high-confidence PFZ fishing zones')}
          >
            <Fish size={12} color="#2563EB" strokeWidth={2.0} />
            <Text
              style={styles.promptPillText}
              numberOfLines={1}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.75}
            >
              Find fishing zones
            </Text>
            <ChevronRight size={10} color="#2563EB" strokeWidth={2.0} />
          </TouchableOpacity>
        </View>

        {/* 6. Recent Chats Card Container */}
        <View style={styles.recentChatsCard}>
          {/* Header */}
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeaderLeft}>
              <Clock size={17} color="#0E1E38" strokeWidth={2.0} />
              <Text style={styles.sectionHeaderText}>Recent Chats</Text>
            </View>
            {recentChats.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
              >
                <Text style={styles.viewAllText}>View all {'>'}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* List of Recent Chats or Empty State */}
          {recentChats.length > 0 ? (
            <View style={styles.recentChatsList}>
              {recentChats.map((chat, idx) => (
                <TouchableOpacity
                  key={chat.id}
                  style={[
                    styles.recentChatItem,
                    idx < recentChats.length - 1 && styles.recentChatItemBorder,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => handleRecentChatPress(chat)}
                >
                  <MessageSquare size={16} color="#64748B" strokeWidth={1.9} />
                  <Text style={styles.recentChatTitle} numberOfLines={1}>
                    {chat.title}
                  </Text>
                  <Text style={styles.recentChatTime}>{chat.timestamp}</Text>
                  <ChevronRight size={14} color="#94A3B8" strokeWidth={2.2} />
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyRecentChatsContainer}>
              <MessageSquareDashed size={24} color="#8FA2B8" strokeWidth={1.7} />
              <Text style={styles.emptyRecentChatsText}>No recent chats available</Text>
              <Text style={styles.emptyRecentChatsSubtext}>
                Your queries and conversation history will appear here
              </Text>
            </View>
          )}
        </View>

        {/* 7. Tools Card Container (Houses Header and Tool Cards) */}
        <View style={styles.toolsCardContainer}>
          {/* Header inside the container */}
          <View style={styles.toolsHeaderRow}>
            <View style={styles.sectionHeaderLeft}>
              <LayoutGrid size={17} color="#0E1E38" strokeWidth={2.0} />
              <Text style={styles.toolsHeaderText}>Tools</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            >
              <Text style={styles.toolsViewAllText}>View all {'>'}</Text>
            </TouchableOpacity>
          </View>

          {/* 4 Tool Cards in a Row */}
          <View style={styles.toolsGridRow}>
            {TOOLS.map((tool) => (
              <TouchableOpacity
                key={tool.id}
                style={styles.toolCard}
                activeOpacity={0.75}
                onPress={() => handleToolPress(tool)}
              >
                <View style={styles.toolIconWrapper}>
                  {tool.icon('#2563EB')}
                </View>
                <Text
                  style={styles.toolTitle}
                  numberOfLines={1}
                  adjustsFontSizeToFit={true}
                  minimumFontScale={0.8}
                >
                  {tool.title}
                </Text>
                <Text
                  style={styles.toolSubtitle}
                  numberOfLines={1}
                  adjustsFontSizeToFit={true}
                  minimumFontScale={0.8}
                >
                  {tool.subtitle}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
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
    paddingBottom: 88, // Clears daylight bottom navigation bar cleanly
  },

  /* 1. Header Bar */
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
    marginBottom: 4,
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 8px rgba(26, 64, 112, 0.06), 0 1px 2px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },
  headerAvatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },

  /* 2. Hero Headline (Matching Front Page "Good Morning, Captain." Typography) */
  heroTitleBlock: {
    marginTop: 6,
    marginBottom: 10,
  },
  heroTitleDark: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.7,
    color: '#0E1E38',
    marginBottom: 0,
  },
  heroTitleBlue: {
    fontFamily: 'Inter_400Regular',
    color: '#4B88BA',
    letterSpacing: -0.7,
  },
  heroSubtitleContainer: {
    height: 22,
    justifyContent: 'center',
    marginTop: 4,
    overflow: 'hidden',
  },
  heroSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    lineHeight: 19,
    letterSpacing: -0.15,
    color: '#475569',
  },

  /* 3. Ask VARUNA Input Capsule */
  askVarunaCapsule: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 13,
    paddingRight: 7,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 3px 10px rgba(26, 64, 112, 0.06), 0 1px 2px rgba(255, 255, 255, 0.95)',
        } as any)
      : {}),
  },
  plusButton: {
    padding: 3,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  askVarunaInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#0E1E38',
    paddingVertical: 0,
    marginRight: 6,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  modelSelectorPill: {
    backgroundColor: '#EEF6FF',
    borderRadius: 14,
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 6,
    borderWidth: 0.8,
    borderColor: 'rgba(191, 219, 254, 0.7)',
  },
  modelSelectorText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#0E1E38',
  },
  sendActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E60F2',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E60F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
  sendIconRotate: {
    transform: [{ rotate: '45deg' }],
  },

  /* 4. LLM Mode Toggle Cards */
  llmToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  llmCard: {
    flex: 1,
    height: 58,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  llmCardActiveCloud: {
    backgroundColor: '#E0F0FE',
    borderWidth: 1.5,
    borderColor: '#90C2F9',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  llmCardActiveLocal: {
    backgroundColor: '#E0F0FE',
    borderWidth: 1.5,
    borderColor: '#90C2F9',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  llmCardInactive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  llmTextGroup: {
    marginLeft: 9,
    justifyContent: 'center',
  },
  llmTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12.5,
    color: '#0E1E38',
  },
  llmSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    color: '#5A7394',
    marginTop: 1,
  },

  /* 5. Quick Prompt Pills Row (Single View across entire width) */
  quickPromptsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 10,
  },
  promptPill: {
    flex: 1,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    gap: 2.5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 1.5px 6px rgba(26, 64, 112, 0.04), 0 1px 2px rgba(255, 255, 255, 0.9)',
        } as any)
      : {}),
  },
  promptPillText: {
    flexShrink: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.2,
    letterSpacing: -0.2,
    color: '#0E1E38',
    textAlign: 'center',
  },

  /* 6. Recent Chats Card Container */
  recentChatsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 3px 12px rgba(26, 64, 112, 0.05), 0 1px 2px rgba(255, 255, 255, 0.95)',
        } as any)
      : {}),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionHeaderText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13.5,
    color: '#0E1E38',
  },
  viewAllText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#2563EB',
  },
  recentChatsList: {
    marginTop: 1,
  },
  recentChatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8.5,
  },
  recentChatItemBorder: {
    borderBottomWidth: 0.6,
    borderBottomColor: 'rgba(226, 232, 240, 0.65)',
  },
  recentChatTitle: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#0E1E38',
    marginLeft: 9,
    marginRight: 6,
  },
  recentChatTime: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#64748B',
    marginRight: 3,
  },
  emptyRecentChatsContainer: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  emptyRecentChatsText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    color: '#4B6584',
    textAlign: 'center',
    marginTop: 4,
  },
  emptyRecentChatsSubtext: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10.5,
    color: '#8A9DB5',
    textAlign: 'center',
  },

  /* 7. Tools Card Container (Matches tools full crop image) */
  toolsCardContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: 22,
    paddingHorizontal: 11,
    paddingTop: 12,
    paddingBottom: 11,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 3px 12px rgba(26, 64, 112, 0.05), 0 1px 2px rgba(255, 255, 255, 0.95)',
        } as any)
      : {}),
  },
  toolsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  toolsHeaderText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: '#0E1E38',
  },
  toolsViewAllText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    color: '#2563EB',
  },
  toolsGridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  toolCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 2px 6px rgba(26, 64, 112, 0.04), 0 1px 2px rgba(255, 255, 255, 0.95)',
        } as any)
      : {}),
  },
  toolIconWrapper: {
    marginBottom: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: -0.2,
    color: '#0E1E38',
    textAlign: 'center',
  },
  toolSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 8.5,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
  },

  /* -------------------------------------------
     Active Conversational Thread Styles
  ------------------------------------------- */
  chatTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(215, 230, 245, 0.8)',
  },
  chatBackButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.8)',
  },
  chatTitleContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  chatTitleText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13.5,
    color: '#0E1E38',
  },
  chatStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  chatOnlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  chatStatusText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: '#64748B',
  },
  chatOrbAnchor: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatScrollView: {
    flex: 1,
  },
  chatScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
  },
  chatMessageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  chatMessageRowUser: {
    justifyContent: 'flex-end',
  },
  chatMessageRowVaruna: {
    justifyContent: 'flex-start',
  },
  chatVarunaAvatarWrapper: {
    marginTop: 2,
  },
  chatBubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '82%',
  },
  chatUserBubble: {
    backgroundColor: '#2563EB',
    borderBottomRightRadius: 4,
  },
  chatVarunaBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.9)',
    borderBottomLeftRadius: 4,
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  chatBubbleText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
  },
  chatUserBubbleText: {
    color: '#FFFFFF',
  },
  chatVarunaBubbleText: {
    color: '#0E1E38',
  },
  chatTimestampText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 9.5,
    marginTop: 4,
  },
  chatUserTimestamp: {
    color: 'rgba(255, 255, 255, 0.75)',
    textAlign: 'right',
  },
  chatVarunaTimestamp: {
    color: '#94A3B8',
  },
  chatProcessingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 4,
    marginTop: 4,
  },
  chatProcessingText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#64748B',
  },
  chatInputCapsuleContainer: {
    paddingHorizontal: 16,
    paddingBottom: 96,
  },
  chatInputCapsule: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 6,
    borderWidth: 1,
    borderColor: 'rgba(215, 230, 245, 0.85)',
    shadowColor: '#1A4070',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  chatInputField: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#0E1E38',
    paddingVertical: 0,
    marginRight: 6,
  },
  chatSendCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatSendCircleActive: {
    backgroundColor: '#2563EB',
  },
});
