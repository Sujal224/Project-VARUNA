import React, { useState, useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, Text } from 'react-native';

const QUESTION_PROMPTS = [
  'Plan routes, analyze conditions, get insights...',
  'Where is the safest channel around the bay?',
  'Check live swell & wave forecast today...',
  'Find potential fishing zones nearby...',
  'Will wind conditions remain calm tonight?',
  'Optimize fuel-efficient route to harbor...',
  'Show barometric pressure & storm advisory...',
];

interface PromptQuestionCarouselProps {
  onPromptChange?: (prompt: string) => void;
}

/**
 * Ultra-Smooth Apple Intelligence Questioning Prompt Carousel
 * Performs seamless vertical slide & cross-fade transitions between contextual queries.
 */
export const PromptQuestionCarousel: React.FC<PromptQuestionCarouselProps> = ({
  onPromptChange,
}) => {
  const [index, setIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Slide up and fade out current question
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -6,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // 2. Change text to next question
        setIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % QUESTION_PROMPTS.length;
          onPromptChange?.(QUESTION_PROMPTS[nextIndex]);
          return nextIndex;
        });

        // 3. Reset slide position below and animate in
        slideAnim.setValue(6);

        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 320,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 3800);

    return () => clearInterval(interval);
  }, [fadeAnim, slideAnim, onPromptChange]);

  return (
    <View style={styles.container}>
      <Animated.Text
        numberOfLines={1}
        style={[
          styles.text,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {QUESTION_PROMPTS[index]}
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 18,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  text: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#557294',
    letterSpacing: -0.1,
  },
});
