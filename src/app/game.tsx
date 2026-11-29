/**
 * game.tsx — Game screen
 * Layout (top to bottom):
 *   top bar (leave, round number, restart) → opponents → table (draw + discard piles)
 *   → recent moves → your info + draw/accept button → your hand.
 * All rules come from the engine via the useGame502 hook; this file only draws and forwards taps.
 */
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import ConfirmDialog from '../components/ConfirmDialog';
import GameButton from '../components/GameButton';
import Hand from '../components/Hand';
import OpponentSeat from '../components/OpponentSeat';
import RoundSummary from '../components/RoundSummary';
import SuitPicker from '../components/SuitPicker';
import TableCenter from '../components/TableCenter';
import { drawActionLabel, ELIMINATION_LIMIT, getPlayableCards, pendingDescription, PlayerSetup } from '../game/engine';
import { Card } from '../game/types';
import { useGame502 } from '../game/useGame502';
import { colors, radius, seatColors } from '../theme';

const BOT_NAMES = ['Nova', 'Rook', 'Pixel', 'Juno', 'Blaze'];

export default function GameScreen() {
  const params = useLocalSearchParams<{ name?: string; bots?: string }>();

  // Read and sanitise the route params so a bad value can never crash the game.
  const setup = useMemo<PlayerSetup[]>(() => {
    const botCount = Math.min(5, Math.max(1, parseInt(params.bots ?? '3', 10) || 3));
    const name = (params.name ?? 'You').toString().trim().slice(0, 14) || 'You';
    return [{ name, isHuman: true }, ...BOT_NAMES.slice(0, botCount).map(n => ({ name: n, isHuman: false }))];
  }, [params.bots, params.name]);

  const game = useGame502(setup);
  const { state, human, current, isHumanTurn } = game;

  const [jackCard, setJackCard] = useState<Card | null>(null);
  const [confirm, setConfirm] = useState<'restart' | 'leave' | null>(null);

  const playableIds = useMemo(() => new Set(getPlayableCards(state).map(c => c.id)), [state]);
  const top = state.discardPile[state.discardPile.length - 1];
  const under = state.discardPile.length > 1 ? state.discardPile[state.discardPile.length - 2] : undefined;
  const banner = state.phase === 'playing' ? pendingDescription(state) : null;
  const opponents = state.players.filter(p => !p.isHuman);
  const humanSeat = state.players.findIndex(p => p.isHuman);

  const onCardTap = (card: Card) => {
    if (game.needsSuitChoice(card)) setJackCard(card);
    else game.playCard(card);
  };

  const statusText =
    state.phase !== 'playing'
      ? 'Round finished'
      : human.eliminated
        ? `You're out — watching ${current.name}`
        : isHumanTurn
          ? state.pending.kind !== 'none'
            ? 'Your turn — answer or accept'
            : playableIds.size
              ? 'Your turn — play a glowing card or draw'
              : 'Your turn — no match, draw a card'
          : `${current.name} is thinking…`;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* ---------- top bar */}
      <View style={styles.topBar}>
        <GameButton title="✕ Leave" variant="ghost" small onPress={() => setConfirm('leave')} />
        <View style={styles.roundPill}>
          <Text style={styles.roundText}>ROUND {state.round}</Text>
        </View>
        <GameButton title="↻ Restart" variant="ghost" small onPress={() => setConfirm('restart')} />
      </View>

      {/* ---------- opponents */}
      <View style={styles.opponents}>
        {opponents.map(p => {
          const seat = state.players.indexOf(p);
          return (
            <OpponentSeat
              key={p.id}
              player={p}
              color={seatColors[seat % seatColors.length]}
              isTurn={state.phase === 'playing' && current.id === p.id}
              bubble={state.lastAction?.playerId === p.id ? state.lastAction.text : null}
            />
          );
        })}
      </View>

      {/* ---------- table */}
      <View style={styles.table}>
        <TableCenter
          top={top}
          under={under}
          drawCount={state.drawPile.length}
          declaredSuit={state.phase === 'playing' ? state.declaredSuit : null}
          banner={banner}
          bannerDanger={state.pending.kind !== 'none'}
          canDraw={isHumanTurn}
          onDraw={game.draw}
        />
        <View style={styles.logBox}>
          {state.log.slice(0, 3).map((line, i) => (
            <Text key={state.log.length - i} style={[styles.logLine, i === 0 && styles.logLatest]} numberOfLines={1}>
              {line}
            </Text>
          ))}
        </View>
      </View>

      {/* ---------- notices (invalid move, etc.) */}
      <View style={styles.noticeSlot}>
        {game.notice ? (
          <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut.duration(200)} style={styles.notice}>
            <Text style={styles.noticeText}>{game.notice}</Text>
          </Animated.View>
        ) : null}
      </View>

      {/* ---------- you */}
      <View style={styles.me}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.status, isHumanTurn && { color: colors.mint }]}>{statusText}</Text>
          <Text style={styles.meLine}>
            <Text style={{ color: seatColors[humanSeat], fontWeight: '900' }}>{human.name}</Text>
            {'  ·  '}
            {human.hand.length} cards  ·  score{' '}
            <Text style={{ color: human.total > ELIMINATION_LIMIT * 0.75 ? colors.coral : colors.text, fontWeight: '800' }}>{human.total}</Text>
            /{ELIMINATION_LIMIT}
          </Text>
        </View>
        {human.eliminated && state.phase === 'playing' ? (
          <GameButton title="Skip ▶▶" small onPress={game.skipToResult} />
        ) : (
          <GameButton
            title={drawActionLabel(state)}
            small
            variant={state.pending.kind !== 'none' ? 'danger' : 'primary'}
            disabled={!isHumanTurn}
            onPress={game.draw}
          />
        )}
      </View>

      {human.eliminated ? (
        <Animated.View entering={FadeIn} style={styles.outBox}>
          <Text style={styles.outText}>You reached {human.total} points and are out of this game.</Text>
        </Animated.View>
      ) : (
        <Hand cards={human.hand} playableIds={playableIds} isMyTurn={isHumanTurn} onPlay={onCardTap} />
      )}

      {/* ---------- dialogs */}
      <SuitPicker
        visible={!!jackCard}
        onCancel={() => setJackCard(null)}
        onPick={suit => {
          if (jackCard) game.playCard(jackCard, suit);
          setJackCard(null);
        }}
      />
      <RoundSummary
        state={state}
        visible={state.phase === 'roundOver' || state.phase === 'gameOver'}
        saveStatus={state.phase === 'gameOver' ? game.saveStatus : null}
        onNextRound={game.nextRound}
        onPlayAgain={game.restart}
        onSkip={game.skipToResult}
        onHome={() => router.back()}
        onHistory={() => router.replace('/history')}
      />
      <ConfirmDialog
        visible={confirm !== null}
        title={confirm === 'restart' ? 'Restart game?' : 'Leave game?'}
        message={
          confirm === 'restart'
            ? 'All scores reset and new cards are dealt to the same players.'
            : 'Your current game will be lost and will not be saved to history.'
        }
        confirmLabel={confirm === 'restart' ? 'Restart' : 'Leave'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const action = confirm;
          setConfirm(null);
          if (action === 'restart') game.restart();
          else router.back();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  roundPill: { backgroundColor: colors.surfaceHigh, paddingHorizontal: 14, paddingVertical: 5, borderRadius: radius.pill },
  roundText: { color: colors.text, fontWeight: '900', letterSpacing: 2, fontSize: 12 },
  opponents: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, paddingHorizontal: 8, zIndex: 5 },
  table: {
    flex: 1,
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: colors.table,
    borderRadius: radius.lg + 10,
    borderWidth: 3,
    borderColor: colors.tableEdge,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 12,
    minHeight: 250,
  },
  logBox: { alignItems: 'center', paddingHorizontal: 12 },
  logLine: { color: colors.textMuted, fontSize: 11, opacity: 0.7 },
  logLatest: { color: colors.text, opacity: 1, fontSize: 12, fontWeight: '600' },
  noticeSlot: { height: 34, alignItems: 'center', justifyContent: 'center' },
  notice: { backgroundColor: colors.bgDeep, borderColor: colors.coral, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill },
  noticeText: { color: colors.coral, fontWeight: '700', fontSize: 13 },
  me: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  status: { color: colors.textMuted, fontWeight: '800', fontSize: 14 },
  meLine: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  outBox: { margin: 16, padding: 16, backgroundColor: colors.surface, borderRadius: radius.md },
  outText: { color: colors.coral, textAlign: 'center', fontWeight: '700' },
});
