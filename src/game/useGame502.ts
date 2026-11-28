/**
 * useGame502.ts
 * React hook that connects the pure engine to the screen.
 *  - holds the GameState
 *  - lets the human play / draw (with validation and friendly error messages)
 *  - runs the computer players' turns with a short "thinking" delay
 *  - saves the result to history when the game ends
 *  - restart, next round and "skip to result" (when you are eliminated)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { chooseMove } from './ai';
import { applyMove, createGame, isCardPlayable, PlayerSetup, startNextRound, validateMove } from './engine';
import { Card, GameState, Move, Suit } from './types';
import { recordFromState, saveGame } from '../services/history';

const AI_DELAY_MS = 900;
const AI_FAST_DELAY_MS = 250; // used when the human is eliminated and just watching

function buzz(kind: 'tap' | 'warn' | 'win') {
  if (Platform.OS === 'web') return; // no haptics on the web build
  const p =
    kind === 'tap'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : kind === 'warn'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  p.catch(() => {}); // haptics are a nice-to-have; ignore devices without them
}

/** Plays the computer's move; if anything unexpected happens it falls back to drawing so the game never freezes. */
function aiStep(s: GameState): GameState {
  try {
    return applyMove(s, chooseMove(s));
  } catch {
    return applyMove(s, { type: 'draw' });
  }
}

export function useGame502(setup: PlayerSetup[]) {
  const [state, setState] = useState<GameState>(() => createGame(setup));
  const [notice, setNotice] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const savedForGame = useRef(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const human = state.players.find(p => p.isHuman)!;
  const current = state.players[state.currentIndex];
  const isHumanTurn = state.phase === 'playing' && current.isHuman;

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2200);
  }, []);

  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
  }, []);

  // ---- computer turns
  useEffect(() => {
    if (state.phase !== 'playing' || current.isHuman) return;
    const timer = setTimeout(
      () =>
        setState(s => {
          // re-check inside the updater in case the state changed meanwhile (restart, etc.)
          if (s.phase !== 'playing' || s.players[s.currentIndex].isHuman) return s;
          return aiStep(s);
        }),
      human.eliminated ? AI_FAST_DELAY_MS : AI_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [state, current.isHuman, human.eliminated]);

  // ---- save the result once when the game ends (bonus: history)
  useEffect(() => {
    if (state.phase !== 'gameOver' || savedForGame.current) return;
    savedForGame.current = true;
    buzz(state.players.find(p => p.id === state.gameWinnerId)?.isHuman ? 'win' : 'warn');
    setSaveStatus('Saving result…');
    saveGame(recordFromState(state))
      .then(setSaveStatus)
      .catch(() => setSaveStatus('Could not save this result'));
  }, [state]);

  // ---- human actions
  const doMove = useCallback(
    (move: Move): boolean => {
      const problem = validateMove(state, move);
      if (!isHumanTurn) {
        showNotice(`Wait — it's ${current.name}'s turn`);
        return false;
      }
      if (problem) {
        showNotice(problem);
        buzz('warn');
        return false;
      }
      buzz('tap');
      setState(applyMove(state, move));
      return true;
    },
    [state, isHumanTurn, current.name, showNotice],
  );

  /** True when tapping this card should first open the suit picker. */
  const needsSuitChoice = useCallback(
    (card: Card) => isHumanTurn && card.rank === 'J' && human.hand.length > 1 && isCardPlayable(state, card),
    [isHumanTurn, human.hand.length, state],
  );

  const playCard = useCallback((card: Card, chosenSuit?: Suit) => doMove({ type: 'play', cardId: card.id, chosenSuit }), [doMove]);
  const draw = useCallback(() => doMove({ type: 'draw' }), [doMove]);

  const nextRound = useCallback(() => setState(s => startNextRound(s)), []);

  const restart = useCallback(() => {
    savedForGame.current = false;
    setSaveStatus(null);
    setNotice(null);
    setState(createGame(setup));
  }, [setup]);

  /** When you are eliminated: play out the rest of the game instantly. */
  const skipToResult = useCallback(() => {
    setState(s => {
      let g = s;
      let guard = 0;
      while (g.phase !== 'gameOver' && guard++ < 100000) {
        g = g.phase === 'roundOver' ? startNextRound(g) : aiStep(g);
      }
      return g;
    });
  }, []);

  return { state, human, current, isHumanTurn, notice, saveStatus, playCard, draw, needsSuitChoice, nextRound, restart, skipToResult, showNotice };
}
