/**
 * SuitPicker.tsx
 * Pops up after you tap a Jack so you can choose the suit the next player must follow.
 */
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { isRed, SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/cards';
import { Suit } from '../game/types';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

interface Props {
  visible: boolean;
  onPick: (suit: Suit) => void;
  onCancel: () => void;
}

export default function SuitPicker({ visible, onPick, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify()} style={styles.sheet}>
          <Text style={styles.title}>Jack is wild</Text>
          <Text style={styles.subtitle}>Pick the suit the next player must follow</Text>
          <View style={styles.grid}>
            {SUITS.map(s => (
              <Pressable key={s} style={styles.suit} onPress={() => onPick(s)} accessibilityRole="button" accessibilityLabel={SUIT_NAME[s]}>
                <Text style={[styles.symbol, { color: isRed(s) ? colors.cardRed : colors.cardBlack }]}>{SUIT_SYMBOL[s]}</Text>
                <Text style={styles.suitName}>{SUIT_NAME[s]}</Text>
              </Pressable>
            ))}
          </View>
          <GameButton title="Cancel" variant="ghost" onPress={onCancel} small />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,6,20,0.75)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 22, width: '100%', maxWidth: 360, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  title: { color: colors.amber, fontSize: 22, fontWeight: '900' },
  subtitle: { color: colors.textMuted, marginTop: 4, marginBottom: 16, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginBottom: 8 },
  suit: { width: 120, paddingVertical: 14, backgroundColor: colors.cardFace, borderRadius: radius.md, alignItems: 'center' },
  symbol: { fontSize: 40, fontWeight: '900' },
  suitName: { color: colors.cardBlack, fontWeight: '700', marginTop: 2 },
});
