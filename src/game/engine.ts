/**
 * engine.ts
 * The rules of 502 as pure functions: (state, move) -> new state.
 * No React here, so the same code runs in the app and in scripts/simulate.ts.
 *
 * Rules implemented (from the reference game):
 *  - 2–6 players, one 52-card deck, 7 cards each.
 *  - Starting card may not be a 2, Jack, Ace or 7♥ (it goes to the bottom and another is turned).
 *  - On your turn: play ONE card matching the top card's suit or rank, OR draw ONE card (turn ends).
 *  - 2: next player draws 2; 2s stack (+2 each). Only a 2 can answer.
 *  - A♠: next player draws 5; any Ace passes it on, it stays at 5. Only an Ace can answer.
 *  - 8: next player is skipped; they may answer with an 8 to pass the skip on.
 *  - J: wild, choose a suit the next player must follow.
 *  - 7♥: wild, ends the round at once — its player wins the round.
 *  - While a penalty is pending you may only answer with the matching card or accept it.
 *  - Round ends when someone plays their last card (penalty from a last 2/A♠ is still drawn) or the 7♥.
 *  - Everyone adds the points of the cards left in hand. 502+ = eliminated (round winner is safe that round).
 *    If every remaining player reaches 502 in the same round, the lowest total wins.
 *  - Next round is started by the player with the fewest points in the round just played.
 */
import { createDeck, handPoints, isAceOfSpades, isSevenOfHearts, shuffle, cardLabel, SUIT_NAME } from './cards';
import { Card, GameState, Move, Pending, Player } from './types';

export const ELIMINATION_LIMIT = 502;
export const HAND_SIZE = 7;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

type Rng = () => number;

// ---------------------------------------------------------------- helpers

/** Copies the parts of the state we change, so React sees a brand-new object (no mutation). */
function cloneState(s: GameState): GameState {
  return {
    ...s,
    players: s.players.map(p => ({ ...p, hand: [...p.hand] })),
    drawPile: [...s.drawPile],
    discardPile: [...s.discardPile],
    roundResults: [...s.roundResults],
    eliminatedThisRound: [...s.eliminatedThisRound],
    log: [...s.log],
  };
}

const addLog = (s: GameState, text: string) => {
  s.log = [text, ...s.log].slice(0, 60);
};

export const topCard = (s: GameState): Card => s.discardPile[s.discardPile.length - 1];
export const activePlayers = (s: GameState) => s.players.filter(p => !p.eliminated);

/** Index of the next player still in the game (play always goes the same direction). */
export function nextActiveIndex(s: GameState, from: number): number {
  const n = s.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (from + step) % n;
    if (!s.players[i].eliminated) return i;
  }
  return from;
}

/** Draws up to `count` cards for a player. Reshuffles the discard pile (minus its top card) if the draw pile runs out. */
function drawCards(s: GameState, player: Player, count: number, rng: Rng): number {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (s.drawPile.length === 0) {
      if (s.discardPile.length <= 1) break; // nothing left anywhere
      const top = s.discardPile.pop()!;
      s.drawPile = shuffle(s.discardPile, rng);
      s.discardPile = [top];
      addLog(s, 'Draw pile empty: discards reshuffled');
    }
    player.hand.push(s.drawPile.pop()!);
    drawn++;
  }
  return drawn;
}

// ---------------------------------------------------------------- legality

/** Can this card be played right now? */
export function isCardPlayable(s: GameState, card: Card): boolean {
  switch (s.pending.kind) {
    case 'draw2':
      return card.rank === '2';
    case 'ace':
      return card.rank === 'A';
    case 'skip':
      return card.rank === '8';
    case 'none': {
      if (card.rank === 'J' || isSevenOfHearts(card)) return true; // wild cards
      const top = topCard(s);
      const suitToFollow = s.declaredSuit ?? top.suit; // a Jack replaces the suit
      return card.suit === suitToFollow || card.rank === top.rank;
    }
  }
}

export function getPlayableCards(s: GameState, playerIndex = s.currentIndex): Card[] {
  if (s.phase !== 'playing' || playerIndex !== s.currentIndex) return [];
  return s.players[playerIndex].hand.filter(c => isCardPlayable(s, c));
}

/** Returns null if the move is allowed, otherwise a short reason (used to show errors in the UI). */
export function validateMove(s: GameState, move: Move): string | null {
  if (s.phase !== 'playing') return 'The round is not in progress.';
  if (move.type === 'draw') return null; // drawing / accepting is always allowed
  const player = s.players[s.currentIndex];
  const card = player.hand.find(c => c.id === move.cardId);
  if (!card) return 'That card is not in your hand.';
  if (!isCardPlayable(s, card)) {
    if (s.pending.kind === 'draw2') return 'You must answer with a 2 or draw the penalty.';
    if (s.pending.kind === 'ace') return 'You must answer with an Ace or draw 5.';
    if (s.pending.kind === 'skip') return 'You can only answer the skip with an 8.';
    return 'That card does not match the suit or rank.';
  }
  if (card.rank === 'J' && player.hand.length > 1 && !move.chosenSuit) return 'Choose a suit for the Jack.';
  return null;
}

/** Text for the "draw" button, which changes meaning when a penalty is pending. */
export function drawActionLabel(s: GameState): string {
  switch (s.pending.kind) {
    case 'draw2':
      return `Take ${s.pending.amount} cards`;
    case 'ace':
      return 'Take 5 cards';
    case 'skip':
      return 'Accept skip';
    default:
      return s.drawPile.length + s.discardPile.length > 1 ? 'Draw a card' : 'Pass';
  }
}

// ---------------------------------------------------------------- setup

export interface PlayerSetup {
  name: string;
  isHuman: boolean;
}

export function createGame(setup: PlayerSetup[], rng: Rng = Math.random): GameState {
  if (setup.length < MIN_PLAYERS || setup.length > MAX_PLAYERS) {
    throw new Error(`502 needs ${MIN_PLAYERS}–${MAX_PLAYERS} players`);
  }
  const players: Player[] = setup.map((p, i) => ({
    id: 'p' + i,
    name: p.name.trim() || `Player ${i + 1}`,
    isHuman: p.isHuman,
    hand: [],
    total: 0,
    eliminated: false,
    eliminatedInRound: null,
  }));
  const empty: GameState = {
    phase: 'playing',
    round: 0,
    players,
    drawPile: [],
    discardPile: [],
    currentIndex: 0,
    pending: { kind: 'none' },
    declaredSuit: null,
    roundWinnerId: null,
    roundResults: [],
    eliminatedThisRound: [],
    gameWinnerId: null,
    idleTurns: 0,
    log: [],
    lastAction: null,
  };
  // First round: the first player at the table (the human, seat 0) starts.
  return startRound(empty, 0, rng);
}

/** Shuffle, deal 7 to everyone still in, and turn up a neutral starting card. */
function startRound(prev: GameState, starterIndex: number, rng: Rng): GameState {
  const s = cloneState(prev);
  s.round += 1;
  s.drawPile = shuffle(createDeck(), rng);
  s.discardPile = [];
  for (const p of s.players) p.hand = [];
  for (let k = 0; k < HAND_SIZE; k++) {
    for (const p of s.players) if (!p.eliminated) p.hand.push(s.drawPile.pop()!);
  }
  // Starting card must not be a 2, Jack, Ace or 7♥ — put it at the bottom and turn another.
  let start = s.drawPile.pop()!;
  let guard = 0;
  while ((start.rank === '2' || start.rank === 'J' || start.rank === 'A' || isSevenOfHearts(start)) && guard++ < 60) {
    s.drawPile.unshift(start); // index 0 is the bottom of the pile
    start = s.drawPile.pop()!;
  }
  s.discardPile = [start];
  s.phase = 'playing';
  s.currentIndex = starterIndex;
  s.pending = { kind: 'none' };
  s.declaredSuit = null;
  s.roundWinnerId = null;
  s.roundResults = [];
  s.eliminatedThisRound = [];
  s.idleTurns = 0;
  s.lastAction = null;
  addLog(s, `Round ${s.round} begins. Starting card ${cardLabel(start)}. ${s.players[starterIndex].name} starts.`);
  return s;
}

// ---------------------------------------------------------------- playing

/**
 * Applies one move for the current player and returns the new state.
 * Throws an Error for an illegal move — the UI calls validateMove() first so this never fires in normal play.
 */
export function applyMove(prev: GameState, move: Move, rng: Rng = Math.random): GameState {
  const problem = validateMove(prev, move);
  if (problem) throw new Error(problem);

  const s = cloneState(prev);
  const player = s.players[s.currentIndex];

  if (move.type === 'draw') {
    const pending = s.pending;
    if (pending.kind === 'draw2' || pending.kind === 'ace') {
      const n = drawCards(s, player, pending.amount, rng);
      s.lastAction = { playerId: player.id, text: `took ${n} penalty card${n === 1 ? '' : 's'}` };
      s.idleTurns = 0;
    } else if (pending.kind === 'skip') {
      s.lastAction = { playerId: player.id, text: 'was skipped' };
      s.idleTurns = 0; // a skip always follows a played 8, so it is progress
    } else {
      const n = drawCards(s, player, 1, rng);
      s.lastAction = { playerId: player.id, text: n ? 'drew a card' : 'passed (no cards left)' };
      s.idleTurns = n ? 0 : s.idleTurns + 1;
    }
    addLog(s, `${player.name} ${s.lastAction.text}`);
    s.pending = { kind: 'none' };
    s.currentIndex = nextActiveIndex(s, s.currentIndex);

    // Stalemate guard: if everybody has passed twice in a row with no cards to draw, end the round.
    if (s.idleTurns >= activePlayers(s).length * 2) {
      const lowest = [...activePlayers(s)].sort((a, b) => handPoints(a.hand) - handPoints(b.hand))[0];
      addLog(s, 'Nobody can move — round ends, lowest hand wins.');
      return endRound(s, lowest.id, rng);
    }
    return s;
  }

  // ---- play a card
  const card = player.hand.find(c => c.id === move.cardId)!;
  player.hand = player.hand.filter(c => c.id !== card.id);
  s.discardPile.push(card);
  s.declaredSuit = card.rank === 'J' ? move.chosenSuit ?? card.suit : null;
  s.idleTurns = 0;

  let text = `played ${cardLabel(card)}`;
  if (card.rank === 'J' && player.hand.length > 0) text += ` and chose ${SUIT_NAME[s.declaredSuit!]}`;
  s.lastAction = { playerId: player.id, text };
  addLog(s, `${player.name} ${text}`);

  // 7♥ ends the round immediately — even with cards left in hand.
  if (isSevenOfHearts(card)) {
    s.pending = { kind: 'none' };
    addLog(s, `${player.name} wins the round with the 7♥!`);
    return endRound(s, player.id, rng);
  }

  s.pending = pendingAfter(prev.pending, card);

  if (player.hand.length === 0) {
    addLog(s, `${player.name} is out of cards and wins the round!`);
    return endRound(s, player.id, rng);
  }

  s.currentIndex = nextActiveIndex(s, s.currentIndex);
  return s;
}

/** What the next player has to deal with after `card` is played. */
function pendingAfter(before: Pending, card: Card): Pending {
  if (card.rank === '2') return { kind: 'draw2', amount: (before.kind === 'draw2' ? before.amount : 0) + 2 };
  if (isAceOfSpades(card)) return { kind: 'ace', amount: 5 };
  if (card.rank === 'A' && before.kind === 'ace') return { kind: 'ace', amount: 5 }; // passing the A♠ penalty on
  if (card.rank === '8') return { kind: 'skip' };
  return { kind: 'none' };
}

// ---------------------------------------------------------------- end of round / game

function endRound(s: GameState, winnerId: string, rng: Rng): GameState {
  // A last card of 2 / A♠ still hits the next player before scoring (they cannot answer it).
  if (s.pending.kind === 'draw2' || s.pending.kind === 'ace') {
    const winnerIndex = s.players.findIndex(p => p.id === winnerId);
    const victim = s.players[nextActiveIndex(s, winnerIndex)];
    const n = drawCards(s, victim, s.pending.amount, rng);
    addLog(s, `${victim.name} must still take ${n} penalty card${n === 1 ? '' : 's'}`);
  }
  s.pending = { kind: 'none' };
  s.roundWinnerId = winnerId;

  const active = activePlayers(s);
  s.roundResults = active.map(p => {
    const points = handPoints(p.hand); // 0 for someone who went out
    p.total += points;
    return { playerId: p.id, points, cardsLeft: [...p.hand] };
  });

  // Tie-break: everyone still in reached the limit in the same round -> lowest total wins.
  if (active.every(p => p.total >= ELIMINATION_LIMIT)) {
    const best = [...active].sort((a, b) => a.total - b.total || (a.id === winnerId ? -1 : b.id === winnerId ? 1 : 0))[0];
    for (const p of active) {
      if (p.id !== best.id) {
        p.eliminated = true;
        p.eliminatedInRound = s.round;
        s.eliminatedThisRound.push(p.id);
      }
    }
    return finishGame(s, best.id);
  }

  // Normal elimination at 502+, but the round winner is safe this round.
  for (const p of active) {
    if (p.total >= ELIMINATION_LIMIT && p.id !== winnerId) {
      p.eliminated = true;
      p.eliminatedInRound = s.round;
      s.eliminatedThisRound.push(p.id);
      addLog(s, `${p.name} reached ${p.total} and is eliminated`);
    }
  }

  const remaining = activePlayers(s);
  if (remaining.length === 1) return finishGame(s, remaining[0].id);

  s.phase = 'roundOver';
  return s;
}

function finishGame(s: GameState, winnerId: string): GameState {
  s.phase = 'gameOver';
  s.gameWinnerId = winnerId;
  addLog(s, `${s.players.find(p => p.id === winnerId)!.name} wins the game!`);
  return s;
}

/** Deal the next round. The player with the fewest points in the last round starts. */
export function startNextRound(s: GameState, rng: Rng = Math.random): GameState {
  if (s.phase !== 'roundOver') return s;
  const candidates = s.roundResults
    .map(r => ({ ...r, index: s.players.findIndex(p => p.id === r.playerId) }))
    .filter(r => !s.players[r.index].eliminated)
    .sort((a, b) => a.points - b.points || (a.playerId === s.roundWinnerId ? -1 : b.playerId === s.roundWinnerId ? 1 : a.index - b.index));
  return startRound(s, candidates[0].index, rng);
}

/** Short human-readable description of what the current player is facing. */
export function pendingDescription(s: GameState): string | null {
  switch (s.pending.kind) {
    case 'draw2':
      return `Penalty: play a 2 or take ${s.pending.amount}`;
    case 'ace':
      return 'A♠ penalty: play an Ace or take 5';
    case 'skip':
      return 'Skip: play an 8 or lose your turn';
    default:
      return s.declaredSuit ? `Jack called ${SUIT_NAME[s.declaredSuit]}` : null;
  }
}
