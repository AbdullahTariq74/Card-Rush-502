/**
 * scripts/simulate.ts — automated test of the game engine (run: npm run simulate)
 *
 * 1. Rule checks: small hand-made situations that check each special card.
 * 2. Stress test: plays thousands of complete computer-vs-computer games with 2–6 players and
 *    checks after EVERY move that no cards are lost or duplicated and that the game always ends.
 */
import { chooseMove } from '../src/game/ai';
import { createDeck, handPoints } from '../src/game/cards';
import { applyMove, createGame, isCardPlayable, startNextRound, validateMove, ELIMINATION_LIMIT } from '../src/game/engine';
import { Card, GameState } from '../src/game/types';

let failures = 0;
function check(cond: boolean, msg: string) {
  if (!cond) {
    failures++;
    console.error('  ✗ ' + msg);
  }
}

// Seeded random so a failing game can be replayed.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const card = (id: string): Card => createDeck().find(c => c.id === id)!;

/** Builds a controlled 3-player situation for rule tests. */
function scenario(hands: string[][], top: string, extra: Partial<GameState> = {}): GameState {
  const g = createGame([{ name: 'A', isHuman: true }, { name: 'B', isHuman: false }, { name: 'C', isHuman: false }], rng(1));
  const used = new Set([...hands.flat(), top]);
  return {
    ...g,
    players: g.players.map((p, i) => ({ ...p, hand: hands[i].map(card) })),
    discardPile: [card(top)],
    drawPile: createDeck().filter(c => !used.has(c.id)),
    currentIndex: 0,
    ...extra,
  };
}

console.log('Rule checks');
{
  // Matching suit or rank
  const s = scenario([['9C', '4H', '9D'], ['5S'], ['6S']], '9H');
  check(isCardPlayable(s, card('4H')), 'same suit is playable');
  check(isCardPlayable(s, card('9C')), 'same rank is playable');
  check(!isCardPlayable(s, card('5S')), 'other suit+rank is not playable');
}
{
  // 2s stack, only a 2 can answer, then the total is drawn
  let s = scenario([['2C', '5C'], ['2H', 'KD'], ['3S', '4S']], '9C');
  s = applyMove(s, { type: 'play', cardId: '2C' });
  check(s.pending.kind === 'draw2' && s.pending.amount === 2, '2 makes next draw 2');
  check(validateMove(s, { type: 'play', cardId: 'KD' }) !== null, 'cannot answer a 2 with a non-2');
  s = applyMove(s, { type: 'play', cardId: '2H' });
  check(s.pending.kind === 'draw2' && s.pending.amount === 4, '2s stack to 4');
  const before = s.players[2].hand.length;
  s = applyMove(s, { type: 'draw' });
  check(s.players[2].hand.length === before + 4, 'player without a 2 draws the whole stack');
  check(s.pending.kind === 'none' && s.currentIndex === 0, 'turn passes after taking penalty');
}
{
  // A♠ = 5, passed with any Ace, does not grow; 7♥ cannot cancel it
  let s = scenario([['AS', '5C'], ['AH', '7H', 'KD'], ['3S', '4S']], '9S');
  s = applyMove(s, { type: 'play', cardId: 'AS' });
  check(s.pending.kind === 'ace', 'A♠ creates a 5-card penalty');
  check(validateMove(s, { type: 'play', cardId: '7H' }) !== null, '7♥ cannot cancel a pending penalty');
  s = applyMove(s, { type: 'play', cardId: 'AH' });
  check(s.pending.kind === 'ace' && s.pending.amount === 5, 'Ace passes the penalty and it stays 5');
  const before = s.players[2].hand.length;
  s = applyMove(s, { type: 'draw' });
  check(s.players[2].hand.length === before + 5, 'next player draws exactly 5');
}
{
  // Other Aces have no effect on their own
  let s = scenario([['AD', '5C'], ['KD'], ['3S']], '9D');
  s = applyMove(s, { type: 'play', cardId: 'AD' });
  check(s.pending.kind === 'none', 'A♦ on its own has no penalty');
}
{
  // 8 skips; an 8 passes the skip on; accepting does not draw
  let s = scenario([['8C', '5C'], ['8H', 'KD'], ['3S', '4S']], '9C');
  s = applyMove(s, { type: 'play', cardId: '8C' });
  check(s.pending.kind === 'skip' && s.currentIndex === 1, '8 sets up a skip for the next player');
  s = applyMove(s, { type: 'play', cardId: '8H' });
  check(s.pending.kind === 'skip' && s.currentIndex === 2, 'an 8 passes the skip on');
  const before = s.players[2].hand.length;
  s = applyMove(s, { type: 'draw' });
  check(s.players[2].hand.length === before && s.currentIndex === 0, 'skipped player loses turn without drawing');
}
{
  // Jack is wild and the chosen suit must be followed
  let s = scenario([['JC', '5C'], ['KD', '4H'], ['3S']], '9S');
  check(validateMove(s, { type: 'play', cardId: 'JC' }) !== null, 'a Jack needs a chosen suit');
  s = applyMove(s, { type: 'play', cardId: 'JC', chosenSuit: 'H' });
  check(s.declaredSuit === 'H', 'Jack sets the suit');
  check(isCardPlayable(s, card('4H')) && !isCardPlayable(s, card('KD')), 'next player must follow the called suit');
}
{
  // 7♥ ends the round, holder still scores their cards and is not eliminated
  let s = scenario([['7H', 'AS', 'KD'], ['5S'], ['6S']], '9C');
  s.players[0].total = 480;
  s = applyMove(s, { type: 'play', cardId: '7H' });
  check(s.phase === 'roundOver' && s.roundWinnerId === 'p0', '7♥ wins the round immediately');
  check(s.players[0].total === 480 + 110, '7♥ winner still scores remaining cards (A♠ 100 + K 10)');
  check(!s.players[0].eliminated, 'round winner is safe this round even past 502');
  check(s.players[1].total === 5 && s.players[2].total === 5, 'others score their hands');
}
{
  // Going out with a 2: next player still draws before scoring
  let s = scenario([['2C'], ['KD'], ['3S']], '9C');
  s = applyMove(s, { type: 'play', cardId: '2C' });
  check(s.phase === 'roundOver', 'last card ends the round');
  check(s.players[0].total === 0, 'player who went out scores 0');
  check(s.roundResults.find(r => r.playerId === 'p1')!.cardsLeft.length === 3, 'next player drew 2 before scoring');
}
{
  // Elimination and game over
  let s = scenario([['5C'], ['KD', 'AS'], ['3S']], '9C');
  s.players[1].total = 400; // 400 + 110 = 510 -> out
  s = applyMove(s, { type: 'play', cardId: '5C' });
  check(s.players[1].eliminated && s.phase === 'roundOver', 'player at 502+ is eliminated');
  s = startNextRound(s);
  check(s.players[1].hand.length === 0 && s.players[0].hand.length === 7, 'eliminated players are not dealt in');
  check(s.currentIndex === 0, 'fewest-points player starts next round');
}
{
  // Everyone over the limit together -> lowest total wins
  let s = scenario([['5C', 'KH'], ['KD', 'AS'], ['3S', 'JD']], '9C');
  s.players[0].total = 500;
  s.players[1].total = 500;
  s.players[2].total = 495;
  s = applyMove(s, { type: 'play', cardId: '5C' }); // p0 plays, nobody out yet
  check(s.phase === 'playing', 'game continues normally');
  // Force a round end via 7♥ for p1
  s.players[1].hand.push(card('7H'));
  s = applyMove({ ...s, currentIndex: 1 }, { type: 'play', cardId: '7H' });
  check(s.phase === 'gameOver', 'all past 502 together ends the game');
  const lowest = [...s.players].sort((a, b) => a.total - b.total)[0];
  check(s.gameWinnerId === lowest.id, 'lowest total wins the tie-break');
}
{
  // Starting card is never a 2, Jack, Ace or 7♥
  for (let seed = 1; seed < 300; seed++) {
    const g = createGame([{ name: 'A', isHuman: true }, { name: 'B', isHuman: false }], rng(seed));
    const t = g.discardPile[0];
    check(!(t.rank === '2' || t.rank === 'J' || t.rank === 'A' || (t.rank === '7' && t.suit === 'H')), 'starting card is neutral');
  }
}
console.log(failures ? `  ${failures} rule check(s) failed` : '  all rule checks passed');

// ---------------------------------------------------------------- stress test
console.log('Stress test');
const GAMES = 3000;
let totalRounds = 0;
let totalMoves = 0;
const before = failures;
for (let gi = 0; gi < GAMES; gi++) {
  const n = 2 + (gi % 5);
  const r = rng(gi + 100);
  let s = createGame(Array.from({ length: n }, (_, i) => ({ name: 'Bot' + i, isHuman: false })), r);
  let moves = 0;
  while (s.phase !== 'gameOver') {
    if (s.phase === 'roundOver') {
      s = startNextRound(s, r);
      totalRounds++;
      continue;
    }
    const move = chooseMove(s);
    const err = validateMove(s, move);
    if (err) {
      check(false, `game ${gi}: AI chose illegal move (${err})`);
      break;
    }
    s = applyMove(s, move, r);
    moves++;
    const cardCount = s.drawPile.length + s.discardPile.length + s.players.reduce((a, p) => a + p.hand.length, 0);
    if (cardCount !== 52) {
      check(false, `game ${gi}: card count ${cardCount} != 52`);
      break;
    }
    if (moves > 200000) {
      check(false, `game ${gi}: did not finish`);
      break;
    }
  }
  totalMoves += moves;
  if (s.phase === 'gameOver') {
    const alive = s.players.filter(p => !p.eliminated);
    check(alive.length === 1 && alive[0].id === s.gameWinnerId, `game ${gi}: exactly one winner remains`);
    check(s.players.filter(p => p.eliminated).every(p => p.total >= ELIMINATION_LIMIT || alive[0].total >= ELIMINATION_LIMIT), `game ${gi}: eliminations valid`);
    check(handPoints([]) === 0, 'sanity');
  }
}
console.log(
  failures === before
    ? `  ${GAMES} games finished correctly (${totalRounds + GAMES} rounds, ${totalMoves} moves)`
    : `  ${failures - before} stress failure(s)`,
);
process.exit(failures ? 1 : 0);
