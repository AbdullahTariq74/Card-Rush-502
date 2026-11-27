/**
 * Hand.tsx
 * The human player's cards in a horizontal, scrollable fan.
 * Cards are sorted by suit then rank so they are easy to scan.
 * Playable cards are raised with a mint border; the rest are dimmed while it is your turn.
 */
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { RANKS, SUITS } from '../game/cards';
import { Card } from '../game/types';
import PlayingCard from './PlayingCard';

interface Props {
  cards: Card[];
  playableIds: Set<string>;
  isMyTurn: boolean;
  onPlay: (card: Card) => void;
}

const order = (c: Card) => SUITS.indexOf(c.suit) * 20 + RANKS.indexOf(c.rank);

export default function Hand({ cards, playableIds, isMyTurn, onPlay }: Props) {
  const sorted = useMemo(() => [...cards].sort((a, b) => order(a) - order(b)), [cards]);
  const overlap = sorted.length > 7 ? -26 : -14;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.row}>
      {sorted.map((card, i) => {
        const playable = isMyTurn && playableIds.has(card.id);
        return (
          // LinearTransition smoothly slides the other cards when one leaves the hand
          <Animated.View key={card.id} layout={LinearTransition.springify().damping(16)} style={{ marginLeft: i === 0 ? 0 : overlap, zIndex: i }}>
            <PlayingCard
              card={card}
              size="lg"
              playable={playable}
              dimmed={isMyTurn && !playable}
              showPower
              onPress={() => onPlay(card)}
            />
          </Animated.View>
        );
      })}
      <View style={{ width: 8 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: { flexGrow: 0 }, // only as tall as the cards, so the table above gets the free space
  row: { paddingTop: 16, paddingBottom: 6, paddingHorizontal: 16, alignItems: 'flex-end' },
});
