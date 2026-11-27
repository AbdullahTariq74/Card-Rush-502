/**
 * PlayingCard.tsx
 * Draws one card (face up or face down).
 * Animations (react-native-reanimated):
 *  - playable cards float up a little so they stand out,
 *  - pressing a card squashes it with a spring,
 *  - new cards zoom in when they appear (entering layout animation).
 */
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { cardPower, isRed, SUIT_SYMBOL } from '../game/cards';
import { Card } from '../game/types';
import { colors, radius } from '../theme';

const SIZES = {
  sm: { w: 34, h: 48, rank: 12, center: 16 },
  md: { w: 64, h: 92, rank: 16, center: 30 },
  lg: { w: 84, h: 120, rank: 20, center: 40 },
};

interface Props {
  card?: Card; // omit for a face-down card
  size?: keyof typeof SIZES;
  playable?: boolean;
  dimmed?: boolean;
  showPower?: boolean;
  onPress?: () => void;
  animateIn?: boolean;
}

export default function PlayingCard({ card, size = 'md', playable, dimmed, showPower, onPress, animateIn = true }: Props) {
  const dims = SIZES[size];
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);

  // Raise playable cards; drop them back when they stop being playable.
  useEffect(() => {
    lift.value = withSpring(playable ? -10 : 0, { damping: 14 });
  }, [playable, lift]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));

  const box = { width: dims.w, height: dims.h };

  const content = !card ? (
    <View style={[styles.card, styles.back, box]}>
      <View style={styles.backInner}>
        <Text style={[styles.backText, { fontSize: dims.center * 0.55 }]}>502</Text>
      </View>
    </View>
  ) : (
    <View
      style={[
        styles.card,
        box,
        playable && styles.playable,
        dimmed && styles.dimmed,
      ]}
    >
      <Text style={[styles.corner, { fontSize: dims.rank, color: isRed(card.suit) ? colors.cardRed : colors.cardBlack }]}>
        {card.rank}
        {'\n'}
        {SUIT_SYMBOL[card.suit]}
      </Text>
      {size !== 'sm' ? (
        <Text style={[styles.center, { fontSize: dims.center, color: isRed(card.suit) ? colors.cardRed : colors.cardBlack }]}>
          {SUIT_SYMBOL[card.suit]}
        </Text>
      ) : null}
      {showPower && cardPower(card) && size !== 'sm' ? (
        <View style={styles.powerTag}>
          <Text style={styles.powerText} numberOfLines={1}>
            {cardPower(card)}
          </Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <Animated.View entering={animateIn ? ZoomIn.springify().damping(15) : undefined} style={animatedStyle}>
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        onPressIn={() => (scale.value = withSpring(0.92))}
        onPressOut={() => (scale.value = withSpring(1))}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityState={onPress ? { disabled: !!dimmed } : undefined}
        testID={playable ? 'card-playable' : 'card'}
        accessibilityLabel={card ? `${card.rank} of ${card.suit}` : 'face down card'}
      >
        {content}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardFace,
    borderRadius: radius.sm + 2,
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4DECF',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  playable: { borderColor: colors.mint, borderWidth: 3 },
  dimmed: { opacity: 0.45 },
  corner: { position: 'absolute', top: 4, left: 6, fontWeight: '800', lineHeight: undefined, textAlign: 'center' },
  center: { fontWeight: '700' },
  powerTag: {
    position: 'absolute',
    bottom: 4,
    left: 3,
    right: 3,
    backgroundColor: colors.surfaceHigh,
    borderRadius: 6,
    paddingVertical: 1,
  },
  powerText: { color: colors.amber, fontSize: 8, fontWeight: '700', textAlign: 'center' },
  back: { backgroundColor: colors.cardBack, borderColor: colors.cardBackAlt, padding: 4 },
  backInner: {
    flex: 1,
    alignSelf: 'stretch',
    borderRadius: radius.sm - 2,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: 'rgba(255,255,255,0.85)', fontWeight: '900' },
});
