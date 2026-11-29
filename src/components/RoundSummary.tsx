/**
 * RoundSummary.tsx
 * Shown when a round or the whole game ends.
 * Lists every player's leftover cards, points added this round and new total,
 * with a bar that fills towards the 502 elimination limit.
 */
import React, { useEffect } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, useAnimatedStyle, useSharedValue, withDelay, withTiming, ZoomIn } from 'react-native-reanimated';
import { ELIMINATION_LIMIT } from '../game/engine';
import { GameState } from '../game/types';
import { colors, radius, seatColors } from '../theme';
import GameButton from './GameButton';
import PlayingCard from './PlayingCard';

interface Props {
  state: GameState;
  visible: boolean;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onHome: () => void;
  onHistory: () => void;
  saveStatus: string | null;
  onSkip?: () => void;
}

function ScoreBar({ total, delay }: { total: number; delay: number }) {
  const width = useSharedValue(0);
  const pct = Math.min(total / ELIMINATION_LIMIT, 1);
  useEffect(() => {
    width.value = withDelay(delay, withTiming(pct, { duration: 700 }));
  }, [pct, delay, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  const color = pct >= 1 ? colors.coral : pct > 0.75 ? colors.amber : colors.mint;
  return (
    <View style={styles.barTrack}>
      <Animated.View style={[styles.barFill, { backgroundColor: color }, style]} />
    </View>
  );
}

export default function RoundSummary({ state, visible, onNextRound, onPlayAgain, onHome, onHistory, saveStatus, onSkip }: Props) {
  const gameOver = state.phase === 'gameOver';
  const roundWinner = state.players.find(p => p.id === state.roundWinnerId);
  const gameWinner = state.players.find(p => p.id === state.gameWinnerId);
  const human = state.players.find(p => p.isHuman);
  const youWon = gameOver && gameWinner?.isHuman;
  const humanOut = !!human?.eliminated;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(16)} style={styles.sheet}>
          {gameOver ? (
            <>
              <Text style={styles.trophy}>{youWon ? '🏆' : '🃏'}</Text>
              <Text style={[styles.title, { color: youWon ? colors.mint : colors.amber }]}>
                {youWon ? 'You win the game!' : `${gameWinner?.name} wins the game`}
              </Text>
              <Text style={styles.subtitle}>
                Finished after {state.round} round{state.round === 1 ? '' : 's'}
                {human && !youWon && human.eliminated ? ` · you were out in round ${human.eliminatedInRound}` : ''}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.kicker}>ROUND {state.round} COMPLETE</Text>
              <Text style={styles.title}>{roundWinner?.isHuman ? 'You won the round!' : `${roundWinner?.name} won the round`}</Text>
            </>
          )}

          <ScrollView style={styles.list} contentContainerStyle={{ gap: 10 }}>
            {state.players.map((p, i) => {
              const result = state.roundResults.find(r => r.playerId === p.id);
              const outNow = state.eliminatedThisRound.includes(p.id);
              return (
                <Animated.View key={p.id} entering={FadeInUp.delay(120 * i)} style={[styles.row, p.eliminated && !outNow && { opacity: 0.4 }]}>
                  <View style={styles.rowTop}>
                    <View style={[styles.dot, { backgroundColor: seatColors[i % seatColors.length] }]} />
                    <Text style={styles.name} numberOfLines={1}>
                      {p.name}
                      {p.id === state.roundWinnerId ? '  ★' : ''}
                    </Text>
                    {result ? <Text style={styles.plus}>+{result.points}</Text> : null}
                    <Text style={styles.total}>{p.total}</Text>
                  </View>
                  <ScoreBar total={p.total} delay={120 * i} />
                  {outNow ? <Text style={styles.outTag}>ELIMINATED</Text> : null}
                  {result && result.cardsLeft.length > 0 ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, marginTop: 6 }}>
                      {result.cardsLeft.map(c => (
                        <PlayingCard key={c.id} card={c} size="sm" animateIn={false} />
                      ))}
                    </ScrollView>
                  ) : null}
                </Animated.View>
              );
            })}
          </ScrollView>

          {saveStatus ? <Text style={styles.save}>{saveStatus}</Text> : null}

          {gameOver ? (
            <View style={styles.buttons}>
              <GameButton title="Play again" onPress={onPlayAgain} />
              <View style={styles.buttonRow}>
                <GameButton title="History" variant="secondary" onPress={onHistory} style={{ flex: 1 }} small />
                <GameButton title="Home" variant="secondary" onPress={onHome} style={{ flex: 1 }} small />
              </View>
            </View>
          ) : (
            <View style={styles.buttons}>
              <GameButton title={humanOut ? 'Watch next round' : 'Deal next round'} onPress={onNextRound} />
              {humanOut && onSkip ? <GameButton title="Skip to final result" variant="secondary" onPress={onSkip} small /> : null}
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,6,20,0.8)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20, width: '100%', maxWidth: 440, maxHeight: '90%', borderWidth: 1, borderColor: colors.border },
  trophy: { fontSize: 48, textAlign: 'center' },
  kicker: { color: colors.textMuted, fontWeight: '800', letterSpacing: 2, textAlign: 'center', fontSize: 12 },
  title: { color: colors.text, fontSize: 22, fontWeight: '900', textAlign: 'center', marginTop: 4 },
  subtitle: { color: colors.textMuted, textAlign: 'center', marginTop: 4 },
  list: { marginTop: 16, flexGrow: 0 },
  row: { backgroundColor: colors.surfaceHigh, borderRadius: radius.md, padding: 12 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { color: colors.text, fontWeight: '700', flex: 1 },
  plus: { color: colors.coral, fontWeight: '800' },
  total: { color: colors.text, fontWeight: '900', minWidth: 40, textAlign: 'right' },
  barTrack: { height: 6, backgroundColor: colors.bgDeep, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  outTag: { color: colors.coral, fontWeight: '900', fontSize: 11, marginTop: 6, letterSpacing: 1 },
  save: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 10 },
  buttons: { marginTop: 14, gap: 10 },
  buttonRow: { flexDirection: 'row', gap: 10 },
});
