/**
 * ai.ts
 * The computer opponents. chooseMove() looks at the state and returns a legal Move.
 * It only uses information a real player would have: its own hand, the top card,
 * the pending penalty and how many cards the others hold.
 */
import { cardPoints, isAceOfSpades, isSevenOfHearts, SUITS } from './cards';
import { getPlayableCards, nextActiveIndex } from './engine';
import { Card, GameState, Move, Suit } from './types';

/** The suit we hold most of (ignoring Jacks) — the best suit to call with a Jack. */
function bestSuit(hand: Card[]): Suit {
  const counts: Record<Suit, number> = { S: 0, H: 0, D: 0, C: 0 };
  for (const c of hand) if (c.rank !== 'J') counts[c.suit] += cardPoints(c) + 10;
  return SUITS.reduce((best, s) => (counts[s] > counts[best] ? s : best), 'S' as Suit);
}

export function chooseMove(s: GameState): Move {
  const me = s.players[s.currentIndex];
  const playable = getPlayableCards(s);

  // 1. Facing a penalty or skip: answer it if we can (the only playable cards are the answers).
  if (s.pending.kind !== 'none') {
    if (playable.length === 0) return { type: 'draw' };
    const answer = [...playable].sort((a, b) => cardPoints(a) - cardPoints(b))[0];
    return { type: 'play', cardId: answer.id };
  }

  if (playable.length === 0) return { type: 'draw' };

  const nextPlayer = s.players[nextActiveIndex(s, s.currentIndex)];
  const opponentsLow = s.players.some(p => !p.eliminated && p.id !== me.id && p.hand.length <= 2);

  // 2. The 7♥ ends the round: use it when someone is about to go out or our hand is small.
  const seven = playable.find(isSevenOfHearts);
  if (seven && (opponentsLow || me.hand.length <= 3)) return { type: 'play', cardId: seven.id };

  // 3. Prefer normal cards; keep Jacks and the 7♥ as emergency wild cards.
  const normal = playable.filter(c => c.rank !== 'J' && !isSevenOfHearts(c));
  if (normal.length > 0) {
    const attack = nextPlayer.hand.length <= 3; // hit the next player hard if they are close to going out
    const score = (c: Card) => {
      let v = cardPoints(c); // dumping expensive cards lowers our risk
      if (attack && (c.rank === '2' || isAceOfSpades(c) || c.rank === '8')) v += 200;
      v += me.hand.filter(h => h.suit === c.suit).length * 2; // keep suit options open
      return v;
    };
    const pick = [...normal].sort((a, b) => score(b) - score(a))[0];
    return { type: 'play', cardId: pick.id };
  }

  // 4. Only wild cards left to play.
  const jack = playable.find(c => c.rank === 'J');
  if (jack) {
    const rest = me.hand.filter(c => c.id !== jack.id);
    return { type: 'play', cardId: jack.id, chosenSuit: bestSuit(rest) };
  }
  if (seven) return { type: 'play', cardId: seven.id }; // a 7♥ that ends the round is better than drawing
  return { type: 'draw' };
}
