/**
 * OpponentSeat.tsx
 * One computer player at the top of the table: avatar, name, cards left and running score.
 * The seat whose turn it is gets a pulsing ring (reanimated withRepeat).
 * A small speech bubble shows what they just did ("played 8♥").
 */
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { ELIMINATION_LIMIT } from '../game/engine';
import { Player } from '../game/types';
import { colors, radius } from '../theme';

interface Props {
  player: Player;
  color: string;
  isTurn: boolean;
  bubble?: string | null;
}

export default function OpponentSeat({ player, color, isTurn, bubble }: Props) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isTurn) {
      pulse.value = withRepeat(withTiming(1.12, { duration: 600 }), -1, true);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1);
    }
  }, [isTurn, pulse]);

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const danger = player.total >= ELIMINATION_LIMIT * 0.75;

  return (
    <View style={[styles.seat, player.eliminated && styles.out]}>
      <Animated.View style={[styles.ring, { borderColor: isTurn ? color : 'transparent' }, ringStyle]}>
        <View style={[styles.avatar, { backgroundColor: color }]}>
          <Text style={styles.avatarText}>{player.name.slice(0, 1).toUpperCase()}</Text>
        </View>
      </Animated.View>
      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      {player.eliminated ? (
        <Text style={styles.outText}>OUT</Text>
      ) : (
        <View style={styles.row}>
          <View style={styles.countPill}>
            <Text style={styles.countText}>🂠 {player.hand.length}</Text>
          </View>
          <Text style={[styles.score, danger && { color: colors.coral }]}>{player.total}</Text>
        </View>
      )}
      {bubble ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={[styles.bubble, { borderColor: color }]}>
          <Text style={styles.bubbleText} numberOfLines={2}>
            {bubble}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { alignItems: 'center', width: 76, paddingVertical: 4 },
  out: { opacity: 0.35 },
  ring: { borderWidth: 3, borderRadius: radius.pill, padding: 3 },
  avatar: { width: 42, height: 42, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.bgDeep, fontWeight: '900', fontSize: 18 },
  name: { color: colors.text, fontWeight: '700', fontSize: 12, marginTop: 4, maxWidth: 74 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  countPill: { backgroundColor: colors.surfaceHigh, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 1 },
  countText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  score: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  outText: { color: colors.coral, fontWeight: '900', fontSize: 11, marginTop: 2 },
  bubble: {
    position: 'absolute',
    bottom: -30, // just under the seat, over the table edge
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    zIndex: 10,
    width: 84,
  },
  bubbleText: { color: colors.text, fontSize: 10, textAlign: 'center' },
});
