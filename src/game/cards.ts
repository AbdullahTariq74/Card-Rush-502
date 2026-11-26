/**
 * cards.ts
 * The deck: building, shuffling, card points and display helpers.
 * Nothing here knows about turns — that lives in engine.ts.
 */
import { Card, Rank, Suit } from './types';

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME: Record<Suit, string> = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };

export const isRed = (suit: Suit) => suit === 'H' || suit === 'D';
export const isSevenOfHearts = (c: Card) => c.rank === '7' && c.suit === 'H';
export const isAceOfSpades = (c: Card) => c.rank === 'A' && c.suit === 'S';

/** One standard 52-card deck, no jokers. */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) deck.push({ id: rank + suit, suit, rank });
  }
  return deck;
}

/** Fisher–Yates shuffle. Returns a new array; `random` can be swapped for tests. */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Penalty points for a card left in hand at the end of a round (official 502 table):
 * 7♥ and A♠ = 100 · 2, 8, J = 30 · other Aces = 20 · 10, Q, K = 10 · everything else = 5
 */
export function cardPoints(c: Card): number {
  if (isSevenOfHearts(c) || isAceOfSpades(c)) return 100;
  if (c.rank === '2' || c.rank === '8' || c.rank === 'J') return 30;
  if (c.rank === 'A') return 20;
  if (c.rank === '10' || c.rank === 'Q' || c.rank === 'K') return 10;
  return 5;
}

export const handPoints = (hand: Card[]) => hand.reduce((sum, c) => sum + cardPoints(c), 0);

export const cardLabel = (c: Card) => c.rank + SUIT_SYMBOL[c.suit];

/** Short description of a card's power, shown in the UI. */
export function cardPower(c: Card): string | null {
  if (isSevenOfHearts(c)) return 'Wins the round';
  if (isAceOfSpades(c)) return 'Next draws 5';
  if (c.rank === 'A') return 'Passes A♠';
  if (c.rank === '2') return 'Next draws 2';
  if (c.rank === '8') return 'Skip next';
  if (c.rank === 'J') return 'Wild · pick suit';
  return null;
}
