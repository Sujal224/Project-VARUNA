import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Platform,
} from 'react-native';
import {
  Check,
  ArrowUp,
  ArrowDown,
  Maximize2,
} from 'lucide-react-native';
import * as Haptics from '../../../utils/haptics';
import { CardSize, CardWidgetId } from './WidgetStudioModal';
import { DaylightGlassSurface } from '../common/DaylightGlassSurface';

export interface HoldableWidgetCardProps {
  id: CardWidgetId;
  title: string;
  currentSize: CardSize;
  isEditing: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  prevTitle?: string;
  nextTitle?: string;
  onStartEditing: () => void;
  onStopEditing: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onChangeSize: (size: CardSize) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  children: React.ReactNode;
}

export const HoldableWidgetCard: React.FC<HoldableWidgetCardProps> = ({
  id,
  title,
  currentSize,
  isEditing,
  canMoveUp,
  canMoveDown,
  prevTitle,
  nextTitle,
  onStartEditing,
  onStopEditing,
  onMoveUp,
  onMoveDown,
  onChangeSize,
  onDragStateChange,
  children,
}) => {
  // ── Apple Physics Animated Values ──
  const panY = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const cornerDragX = useRef(new Animated.Value(0)).current;
  const cornerDragY = useRef(new Animated.Value(0)).current;
  const cornerGrabberScale = useRef(new Animated.Value(1)).current;

  // ── Interactive State ──
  const [isActivelyDragging, setIsActivelyDragging] = useState(false);
  const [isActivelyResizing, setIsActivelyResizing] = useState(false);
  const [dropTarget, setDropTarget] = useState<'up' | 'down' | null>(null);
  const [previewSize, setPreviewSize] = useState<CardSize>(currentSize);

  // Synchronize latest values in refs for zero-latency gesture callbacks
  const isEditingRef = useRef(isEditing);
  isEditingRef.current = isEditing;

  const currentSizeRef = useRef(currentSize);
  currentSizeRef.current = currentSize;

  const canMoveUpRef = useRef(canMoveUp);
  canMoveUpRef.current = canMoveUp;

  const canMoveDownRef = useRef(canMoveDown);
  canMoveDownRef.current = canMoveDown;

  const dropTargetRef = useRef<'up' | 'down' | null>(null);
  dropTargetRef.current = dropTarget;

  const previewSizeRef = useRef<CardSize>(currentSize);
  previewSizeRef.current = previewSize;

  useEffect(() => {
    setPreviewSize(currentSize);
  }, [currentSize]);

  // ── Apple-Grade Pure Elevation Lift (Zero border, pure shadow & scale) ──
  useEffect(() => {
    if (isEditing) {
      Animated.spring(scaleAnim, {
        toValue: 1.025,
        damping: 16,
        mass: 0.6,
        stiffness: 280,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1.0,
          damping: 18,
          mass: 0.5,
          stiffness: 320,
          useNativeDriver: true,
        }),
        Animated.spring(panY, {
          toValue: 0,
          damping: 18,
          stiffness: 350,
          useNativeDriver: true,
        }),
        Animated.spring(cornerDragX, {
          toValue: 0,
          damping: 16,
          useNativeDriver: true,
        }),
        Animated.spring(cornerDragY, {
          toValue: 0,
          damping: 16,
          useNativeDriver: true,
        }),
        Animated.spring(cornerGrabberScale, {
          toValue: 1.0,
          damping: 14,
          useNativeDriver: true,
        }),
      ]).start();

      setIsActivelyDragging(false);
      setIsActivelyResizing(false);
      setDropTarget(null);
      setPreviewSize(currentSize);
    }
  }, [isEditing]);

  // ── 1. Long-Press Hold Detection (Flawless on Mobile & Web) ──
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchOrigin = useRef({ x: 0, y: 0 });

  const startHoldDetection = (clientX: number, clientY: number) => {
    if (isEditingRef.current) return;
    touchOrigin.current = { x: clientX, y: clientY };

    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      onStartEditing();
      holdTimer.current = null;
    }, 320);
  };

  const cancelHoldIfMoved = (clientX: number, clientY: number) => {
    if (!holdTimer.current) return;
    const dx = Math.abs(clientX - touchOrigin.current.x);
    const dy = Math.abs(clientY - touchOrigin.current.y);
    if (dx > 8 || dy > 8) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const clearHoldDetection = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  // ── 2. Card Drag-to-Reorder Logic ──
  const handleDragStart = () => {
    setIsActivelyDragging(true);
    setDropTarget(null);
    onDragStateChange?.(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.spring(scaleAnim, {
      toValue: 1.04,
      damping: 15,
      stiffness: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleDragMove = (dy: number) => {
    panY.setValue(dy);

    const SWAP_THRESHOLD = 42;
    let target: 'up' | 'down' | null = null;

    if (dy < -SWAP_THRESHOLD && canMoveUpRef.current) {
      target = 'up';
    } else if (dy > SWAP_THRESHOLD && canMoveDownRef.current) {
      target = 'down';
    }

    if (target !== dropTargetRef.current) {
      setDropTarget(target);
      if (target !== null) {
        Haptics.selectionAsync();
      }
    }
  };

  const handleDragEnd = (dy: number) => {
    setIsActivelyDragging(false);
    onDragStateChange?.(false);

    const target = dropTargetRef.current;
    if (target === 'up' && canMoveUpRef.current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      onMoveUp();
    } else if (target === 'down' && canMoveDownRef.current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      onMoveDown();
    }

    setDropTarget(null);

    Animated.parallel([
      Animated.spring(panY, {
        toValue: 0,
        damping: 15,
        mass: 0.5,
        stiffness: 320,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: isEditingRef.current ? 1.025 : 1.0,
        damping: 16,
        stiffness: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Native PanResponder for Card Drag
  const cardDragPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => isEditingRef.current,
      onStartShouldSetPanResponderCapture: () => isEditingRef.current,
      onMoveShouldSetPanResponder: (_, g) => isEditingRef.current && Math.abs(g.dy) > 3,
      onMoveShouldSetPanResponderCapture: (_, g) => isEditingRef.current && Math.abs(g.dy) > 3,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: handleDragStart,
      onPanResponderMove: (_, g) => handleDragMove(g.dy),
      onPanResponderRelease: (_, g) => handleDragEnd(g.dy),
      onPanResponderTerminate: () => handleDragEnd(0),
    })
  ).current;

  // Web Pointer Handler for Card Drag (Direct 120fps window tracking)
  const handleWebCardPointerDown = (e: any) => {
    if (!isEditingRef.current) return;
    e.preventDefault?.();
    e.stopPropagation?.();

    const startY = e.clientY;
    handleDragStart();

    const onPointerMove = (moveEvt: MouseEvent | PointerEvent) => {
      moveEvt.preventDefault?.();
      const dy = moveEvt.clientY - startY;
      handleDragMove(dy);
    };

    const onPointerUp = (upEvt: MouseEvent | PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);

      const finalDy = upEvt.clientY - startY;
      handleDragEnd(finalDy);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp, { passive: false });
    window.addEventListener('mousemove', onPointerMove, { passive: false });
    window.addEventListener('mouseup', onPointerUp, { passive: false });
  };

  // ── 3. Apple-Grade Interactive Corner Resizing ──
  const calculatePredictedSize = (current: CardSize, dy: number): CardSize => {
    if (current === 'standard') {
      if (dy > 35) return 'expanded';
      if (dy < -30) return 'compact';
      return 'standard';
    } else if (current === 'compact') {
      if (dy > 65) return 'expanded';
      if (dy > 25) return 'standard';
      return 'compact';
    } else {
      // expanded
      if (dy < -65) return 'compact';
      if (dy < -25) return 'standard';
      return 'expanded';
    }
  };

  const handleResizeStart = () => {
    setIsActivelyResizing(true);
    onDragStateChange?.(true);
    setPreviewSize(currentSizeRef.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.spring(cornerGrabberScale, {
      toValue: 1.20,
      damping: 12,
      stiffness: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleResizeMove = (dx: number, dy: number) => {
    const dampedY = dy * 0.65;
    const dampedX = dx * 0.65;
    cornerDragY.setValue(dampedY);
    cornerDragX.setValue(dampedX);

    const predicted = calculatePredictedSize(currentSizeRef.current, dy);
    if (predicted !== previewSizeRef.current) {
      setPreviewSize(predicted);
      Haptics.selectionAsync();
    }
  };

  const handleResizeEnd = (dx: number, dy: number) => {
    setIsActivelyResizing(false);
    onDragStateChange?.(false);

    Animated.parallel([
      Animated.spring(cornerGrabberScale, {
        toValue: 1.0,
        damping: 14,
        stiffness: 320,
        useNativeDriver: true,
      }),
      Animated.spring(cornerDragY, {
        toValue: 0,
        damping: 14,
        stiffness: 320,
        useNativeDriver: true,
      }),
      Animated.spring(cornerDragX, {
        toValue: 0,
        damping: 14,
        stiffness: 320,
        useNativeDriver: true,
      }),
    ]).start();

    const isTap = Math.abs(dy) <= 10 && Math.abs(dx) <= 10;

    if (isTap) {
      const current = currentSizeRef.current;
      const nextSize: CardSize =
        current === 'compact'
          ? 'standard'
          : current === 'standard'
          ? 'expanded'
          : 'compact';

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onChangeSize(nextSize);
      setPreviewSize(nextSize);
    } else {
      const targetSize = previewSizeRef.current;
      if (targetSize !== currentSizeRef.current) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        onChangeSize(targetSize);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  // Native PanResponder for Corner Resize Handle
  const resizePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: handleResizeStart,
      onPanResponderMove: (_, g) => handleResizeMove(g.dx, g.dy),
      onPanResponderRelease: (_, g) => handleResizeEnd(g.dx, g.dy),
      onPanResponderTerminate: () => handleResizeEnd(0, 0),
    })
  ).current;

  // Web Pointer Handler for Corner Resize
  const handleWebResizePointerDown = (e: any) => {
    e.preventDefault?.();
    e.stopPropagation?.();

    const startX = e.clientX;
    const startY = e.clientY;
    handleResizeStart();

    const onPointerMove = (moveEvt: MouseEvent | PointerEvent) => {
      moveEvt.preventDefault?.();
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;
      handleResizeMove(dx, dy);
    };

    const onPointerUp = (upEvt: MouseEvent | PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);

      const finalDx = upEvt.clientX - startX;
      const finalDy = upEvt.clientY - startY;
      handleResizeEnd(finalDx, finalDy);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp, { passive: false });
    window.addEventListener('mousemove', onPointerMove, { passive: false });
    window.addEventListener('mouseup', onPointerUp, { passive: false });
  };

  const handleDone = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onStopEditing();
  };

  const formatSizeName = (s: CardSize) => {
    return s === 'compact' ? 'Mini' : s === 'standard' ? 'Standard' : 'Deep View';
  };

  // Subtle 3D tilt while dragging
  const tiltZ = panY.interpolate({
    inputRange: [-120, 0, 120],
    outputRange: ['-1.8deg', '0deg', '1.8deg'],
    extrapolate: 'clamp',
  });

  // Elastic physical stretch of card during corner pull
  const cardStretchY = cornerDragY.interpolate({
    inputRange: [-80, 0, 120],
    outputRange: [0.96, 1, 1.05],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={styles.outerWrapper}
      onTouchStart={(e) => startHoldDetection(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      onTouchMove={(e) => cancelHoldIfMoved(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      onTouchEnd={clearHoldDetection}
      onTouchCancel={clearHoldDetection}
      {...(Platform.OS === 'web'
        ? ({
            onPointerDown: (e: any) => {
              if (e.button === 0) {
                startHoldDetection(e.clientX, e.clientY);
              }
            },
            onPointerMove: (e: any) => cancelHoldIfMoved(e.clientX, e.clientY),
            onPointerUp: clearHoldDetection,
            onPointerCancel: clearHoldDetection,
            onPointerLeave: clearHoldDetection,
          } as any)
        : {})}
    >
      <Animated.View
        style={[
          styles.container,
          {
            transform: [
              { translateY: panY },
              { scale: scaleAnim },
              { rotateZ: tiltZ },
            ],
            zIndex: isActivelyDragging ? 9999 : isEditing ? 999 : 1,
          },
          // Pure Apple elevation shadow: Zero colored bounding boxes!
          isEditing && styles.containerEditingElevated,
          isActivelyDragging && styles.containerDraggingElevated,
        ]}
      >
        {/* Apple-Style Minimalist Floating Done Button (Top-Right, absolute, zero layout shift) */}
        {isEditing && (
          <TouchableOpacity
            accessibilityLabel="Done editing widget"
            activeOpacity={0.8}
            onPress={handleDone}
            style={styles.appleDonePill}
          >
            <Check size={12} color="#0066FF" strokeWidth={2.8} />
          </TouchableOpacity>
        )}

        {/* Apple-Style Minimal Size Chip (Top-Left, absolute, zero clutter) */}
        {isEditing && (
          <View style={styles.appleSizeChip}>
            <Text style={styles.appleSizeChipText}>
              {isActivelyResizing ? formatSizeName(previewSize) : formatSizeName(currentSize)}
            </Text>
          </View>
        )}

        {/* Translucent Floating Placement Hint ONLY during active drag */}
        {isActivelyDragging && dropTarget === 'up' && (
          <View style={styles.appleDropPill} pointerEvents="none">
            <ArrowUp size={11} color="#0E1E38" strokeWidth={2.6} />
            <Text style={styles.appleDropText}>
              {prevTitle ? `Before ${prevTitle}` : 'Move Up'}
            </Text>
          </View>
        )}

        {/* Card Content Body with Live Elastic Stretch */}
        <Animated.View
          style={[
            styles.cardContentWrapper,
            {
              transform: [{ scaleY: cardStretchY }],
            },
          ]}
        >
          {children}

          {/* Transparent Drag Surface Overlay when in edit mode */}
          {isEditing && (
            <View
              {...cardDragPanResponder.panHandlers}
              {...(Platform.OS === 'web'
                ? ({
                    onPointerDown: handleWebCardPointerDown,
                  } as any)
                : {})}
              style={[
                styles.editDragSurfaceOverlay,
                isActivelyDragging && styles.editDragSurfaceOverlayActive,
              ]}
            />
          )}

          {/* Minimalist Premium Resize Handle with Maximize2 Icon (Bottom-Right) */}
          {isEditing && (
            <Animated.View
              {...resizePanResponder.panHandlers}
              {...(Platform.OS === 'web'
                ? ({
                    onPointerDown: handleWebResizePointerDown,
                  } as any)
                : {})}
              style={[
                styles.cornerResizePillWrapper,
                {
                  transform: [
                    { scale: cornerGrabberScale },
                    { translateX: cornerDragX },
                    { translateY: cornerDragY },
                  ],
                },
              ]}
            >
              {/* Minimalist Daylight Glass Chip with Premium Maximize2 Icon */}
              <View
                style={[
                  styles.cornerResizePill,
                  isActivelyResizing && styles.cornerResizePillActive,
                ]}
              >
                <Maximize2
                  size={12}
                  color={isActivelyResizing ? '#0066FF' : '#55708E'}
                  strokeWidth={2.0}
                />
              </View>

              {/* Dynamic Size Tooltip only when pulling */}
              {isActivelyResizing && (
                <View style={styles.cornerLiveBadge} pointerEvents="none">
                  <Text style={styles.cornerLiveBadgeText}>
                    {formatSizeName(previewSize)}
                  </Text>
                </View>
              )}
            </Animated.View>
          )}
        </Animated.View>

        {/* Translucent Bottom Placement Hint ONLY during active drag */}
        {isActivelyDragging && dropTarget === 'down' && (
          <View style={styles.appleBottomDropPill} pointerEvents="none">
            <ArrowDown size={11} color="#0E1E38" strokeWidth={2.6} />
            <Text style={styles.appleDropText}>
              {nextTitle ? `After ${nextTitle}` : 'Move Down'}
            </Text>
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    marginVertical: 2,
    ...(Platform.OS === 'web'
      ? ({
          userSelect: 'none',
          WebkitUserSelect: 'none',
        } as any)
      : {}),
  },
  container: {
    position: 'relative',
  },
  /* Pure Apple elevation: Soft ambient shadow, absolutely ZERO blue bounding boxes! */
  containerEditingElevated: {
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 8,
  },
  containerDraggingElevated: {
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 30,
    elevation: 16,
  },
  /* Apple iOS Circular Done Button */
  appleDonePill: {
    position: 'absolute',
    top: -8,
    right: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 4,
    zIndex: 1000,
  },
  /* Apple iOS Minimalist Size Chip (Zero text clutter) */
  appleSizeChip: {
    position: 'absolute',
    top: -8,
    left: 14,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 0.8,
    borderColor: 'rgba(226, 232, 240, 0.95)',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1000,
  },
  appleSizeChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    color: '#0E1E38',
    letterSpacing: 0.2,
  },
  /* Apple Drop Hints (Translucent frosted glass with dark slate text) */
  appleDropPill: {
    position: 'absolute',
    top: -18,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.95)',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 9999,
  },
  appleBottomDropPill: {
    position: 'absolute',
    bottom: -18,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.95)',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 9999,
  },
  appleDropText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: '#0E1E38',
    letterSpacing: -0.1,
  },
  cardContentWrapper: {
    position: 'relative',
    zIndex: 1,
  },
  editDragSurfaceOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    backgroundColor: 'transparent',
    cursor: 'grab' as any,
  },
  editDragSurfaceOverlayActive: {
    cursor: 'grabbing' as any,
  },
  /* Minimalist Premium Resize Handle with Maximize2 Icon */
  cornerResizePillWrapper: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    cursor: 'nwse-resize' as any,
  },
  cornerResizePill: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 0.8,
    borderColor: 'rgba(215, 230, 245, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E2442',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  cornerResizePillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(0, 102, 255, 0.4)',
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  cornerLiveBadge: {
    position: 'absolute',
    bottom: 32,
    right: 0,
    backgroundColor: '#0E1E38',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cornerLiveBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
});
