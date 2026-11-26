/**
 * types.ts
 * All the TypeScript types that describe a game of 502.
 * The engine (engine.ts), the computer player (ai.ts) and the screens all share these.
 */

export type Suit = 'S' | 'H' | 'D' | 'C'; // Spades, Hearts, Diamonds, Clubs

export type Rank =
  | 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  id: string; // unique, e.g. "7H" — handy as a React key
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: string;
  name: string;
  isHuman: boolean;
  hand: Card[];
  total: number; // running score across rounds (lower is better)
  eliminated: boolean;
  eliminatedInRound: number | null;
}

/**
 * Something the next player has to deal with before they can play normally.
 * - draw2: one or more 2s were played; answer with a 2 or draw `amount` cards.
 * - ace:   the A♠ was played; answer with any Ace or draw 5 cards.
 * - skip:  an 8 was played; answer with an 8 or lose your turn.
 */
export type Pending =
  | { kind: 'none' }
  | { kind: 'draw2'; amount: number }
  | { kind: 'ace'; amount: 5 }
  | { kind: 'skip' };

export type Phase = 'playing' | 'roundOver' | 'gameOver';

export interface RoundResult {
  playerId: string;
  points: number; // points added this round
  cardsLeft: Card[];
}

export interface GameState {
  phase: Phase;
  round: number;
  players: Player[];
  drawPile: Card[];
  discardPile: Card[]; // last element = top card
  currentIndex: number; // index into players[] of whose turn it is
  pending: Pending;
  declaredSuit: Suit | null; // set when a Jack was played
  roundWinnerId: string | null;
  roundResults: RoundResult[];
  eliminatedThisRound: string[];
  gameWinnerId: string | null;
  idleTurns: number; // turns in a row where nobody played or drew (stalemate guard)
  log: string[]; // newest message first
  lastAction: { playerId: string; text: string } | null;
}

/** Everything a player can do on their turn. */
export type Move =
  | { type: 'play'; cardId: string; chosenSuit?: Suit }
  | { type: 'draw' }; // also means "accept the penalty / skip"
