/**
 * TableCenter.tsx
 * The middle of the table: draw pile (left) and discard pile (right).
 * The newest discard spins in (keyed by card id so the entering animation replays each time).
 * Underneath sits a banner explaining any pending penalty / called suit.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { BounceIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { SUIT_SYMBOL, isRed } from '../game/cards';
import { Card, Suit } from '../game/types';
import { colors, radius } from '../theme';
import PlayingCard from './PlayingCard';

interface Props {
  top: Card;
  under?: Card;
  drawCount: number;
  declaredSuit: Suit | null;
  banner: string | null;
  bannerDanger: boolean;
  canDraw: boolean;
  onDraw: () => void;
}

export default function TableCenter({ top, under, drawCount, declaredSuit, banner, bannerDanger, canDraw, onDraw }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.piles}>
        <Pressable onPress={canDraw ? onDraw : undefined} style={styles.pileCol} accessibilityRole="button" accessibilityLabel="Draw pile">
          <View>
            {drawCount > 1 && (
              <View style={styles.stackShadow}>
                <PlayingCard size="lg" animateIn={false} />
              </View>
            )}
            {drawCount > 0 ? (
              <PlayingCard size="lg" animateIn={false} />
            ) : (
              <View style={styles.emptyPile}>
                <Text style={styles.emptyText}>empty</Text>
              </View>
            )}
          </View>
          <Text style={styles.pileLabel}>Deck · {drawCount}</Text>
        </Pressable>

        <View style={styles.pileCol}>
          <View>
            {under && (
              <View style={styles.underCard}>
                <PlayingCard card={under} size="lg" animateIn={false} />
              </View>
            )}
            {/* key = card id -> a new card re-mounts and plays the spin-in animation */}
            <Animated.View key={top.id} entering={BounceIn.duration(450)}>
              <PlayingCard card={top} size="lg" animateIn={false} />
            </Animated.View>
            {declaredSuit && (
              <Animated.View entering={BounceIn} style={styles.suitBadge}>
                <Text style={[styles.suitBadgeText, { color: isRed(declaredSuit) ? colors.cardRed : colors.cardBlack }]}>
                  {SUIT_SYMBOL[declaredSuit]}
                </Text>
              </Animated.View>
            )}
          </View>
          <Text style={styles.pileLabel}>Top card</Text>
        </View>
      </View>

      {banner ? (
        <Animated.View
          key={banner}
          entering={FadeInDown.duration(250)}
          exiting={FadeOut.duration(150)}
          style={[styles.banner, bannerDanger ? styles.bannerDanger : styles.bannerInfo]}
        >
          <Text style={styles.bannerText}>{banner}</Text>
        </Animated.View>
      ) : (
        <View style={styles.bannerSpacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  piles: { flexDirection: 'row', gap: 36, alignItems: 'flex-end' },
  pileCol: { alignItems: 'center', gap: 6 },
  stackShadow: { position: 'absolute', top: 4, left: 4 },
  underCard: { position: 'absolute', transform: [{ rotate: '-9deg' }], opacity: 0.8 },
  emptyPile: {
    width: 84,
    height: 120,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: colors.textMuted },
  pileLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  suitBadge: {
    position: 'absolute',
    right: -14,
    top: -14,
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.table,
  },
  suitBadgeText: { fontSize: 18, fontWeight: '900' },
  banner: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill },
  bannerDanger: { backgroundColor: colors.coral },
  bannerInfo: { backgroundColor: colors.amber },
  bannerText: { color: colors.bgDeep, fontWeight: '800', fontSize: 13 },
  bannerSpacer: { height: 33 },
});
