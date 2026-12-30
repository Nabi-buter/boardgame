import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

/** 카드 번호: 0~51 = 무늬*13 + (숫자-1), 52 흑백 조커, 53 컬러 조커 */
export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const suitOf = (c: number) => (c >= 52 ? -1 : Math.floor(c / 13));
export const rankOf = (c: number) => (c >= 52 ? 0 : (c % 13) + 1);
export const attackOf = (c: number) => (c === 53 ? 7 : c === 52 ? 5 : rankOf(c) === 1 ? 3 : rankOf(c) === 2 ? 2 : 0);
export const BUST = 15;

export interface OneCardState {
  hands: number[][];
  draw: number[];
  pile: number[];
  /** 지금 따라야 하는 무늬. -1이면 아무거나 */
  suit: number;
  turn: number;
  dir: 1 | -1;
  /** 쌓인 공격 장수 */
  attack: number;
  busted: boolean[];
  winner: number | null;
  moveId: number;
  last: { seat: number; kind: 'play' | 'draw'; card?: number; count?: number; bust?: boolean } | null;
}
export interface OneCardView extends Omit<OneCardState, 'hands' | 'draw' | 'pile'> {
  hand: number[];
  counts: number[];
  deck: number;
  top: number;
  pileCount: number;
}
export type OneCardAction = { t: 'play'; card: number; suit?: number } | { t: 'draw' };

export function playable(card: number, v: { top: number; suit: number; attack: number }): boolean {
  const power = attackOf(card);
  if (v.attack > 0 && power < attackOf(v.top)) return false;
  if (card >= 52 || v.suit === -1) return true;
  return suitOf(card) === v.suit || rankOf(card) === rankOf(v.top);
}
const topOf = (s: OneCardState) => s.pile[s.pile.length - 1];
function step(s: OneCardState, from: number, n = 1): number {
  let p = from;
  while (n > 0) {
    p = (p + s.dir + s.hands.length) % s.hands.length;
    if (!s.busted[p]) n--;
  }
  return p;
}
function take(s: OneCardState, seat: number, n: number, rng: Rng): number {
  let got = 0;
  for (; got < n; got++) {
    if (!s.draw.length) s.draw = shuffle(s.pile.splice(0, s.pile.length - 1), rng);
    if (!s.draw.length) break;
    s.hands[seat].push(s.draw.pop()!);
  }
  return got;
}
const living = (s: OneCardState) => s.busted.flatMap((b, i) => (b ? [] : [i]));

export const onecard: GameEngine<OneCardState, OneCardAction, OneCardView> = {
  create(n, rng) {
    const draw = shuffle(Array.from({ length: 54 }, (_, i) => i), rng);
    const hands = Array.from({ length: n }, () => draw.splice(0, n >= 5 ? 5 : 7));
    // 첫 카드는 특수 카드가 아닌 것으로
    const i = draw.findIndex((c) => c < 52 && rankOf(c) >= 3 && rankOf(c) <= 10 && rankOf(c) !== 7);
    const first = draw.splice(i, 1)[0];
    return { hands, draw, pile: [first], suit: suitOf(first), turn: 0, dir: 1, attack: 0, busted: Array(n).fill(false), winner: null, moveId: 0, last: null };
  },
  actors: (s) => (s.winner === null ? [s.turn] : []),
  act(s, seat, a, rng) {
    const hand = s.hands[seat];
    if (a?.t === 'draw') {
      const n = s.attack || 1, count = take(s, seat, n, rng);
      s.attack = 0;
      const bust = hand.length >= BUST;
      s.last = { seat, kind: 'draw', count, bust };
      s.moveId++;
      const next = step(s, seat);
      if (bust) {
        s.busted[seat] = true;
        s.pile.unshift(...hand.splice(0));
        const l = living(s);
        if (l.length === 1) s.winner = l[0];
      }
      s.turn = next;
      return null;
    }
    if (a?.t !== 'play' || !hand.includes(a.card)) return '손에 없는 카드예요.';
    const card = a.card, rank = rankOf(card);
    if (!playable(card, { top: topOf(s), suit: s.suit, attack: s.attack })) return s.attack ? '이 카드로는 공격을 막을 수 없어요.' : '무늬나 숫자가 같아야 해요.';
    if (rank === 7 && ![0, 1, 2, 3].includes(a.suit as number)) return '바꿀 무늬를 골라 주세요.';
    hand.splice(hand.indexOf(card), 1);
    s.pile.push(card);
    s.suit = rank === 7 ? a.suit! : suitOf(card);
    s.attack += attackOf(card);
    s.last = { seat, kind: 'play', card };
    s.moveId++;
    if (!hand.length) { s.winner = seat; return null; }
    if (rank === 12) s.dir = -s.dir as 1 | -1;
    if (rank === 13) return null;
    const skip = rank === 11 || (rank === 12 && living(s).length === 2);
    s.turn = step(s, seat, skip ? 2 : 1);
    return null;
  },
  view(s, seat) {
    const { hands, draw, pile, ...rest } = s;
    return { ...rest, hand: seat === null ? [] : [...hands[seat]].sort((x, y) => x - y), counts: hands.map((h) => h.length), deck: draw.length, top: topOf(s), pileCount: pile.length };
  },
  bot(v, seat, rng) {
    const ok = v.hand.filter((c) => playable(c, v));
    if (!ok.length) return { t: 'draw' };
    const n = v.counts.length, nextLow = v.counts[(seat + v.dir + n) % n] <= 2;
    const inSuit = [0, 1, 2, 3].map((s) => v.hand.filter((c) => suitOf(c) === s && rankOf(c) !== 7).length);
    const value = (c: number) => {
      const p = attackOf(c), r = rankOf(c);
      let x = rng() * 2 + (suitOf(c) >= 0 ? inSuit[suitOf(c)] : 0);
      if (v.attack) return x - p; // 막을 땐 가장 약한 카드로
      if (p) x += nextLow ? 10 + p : -p;
      if (r === 11 || r === 12) x += nextLow ? 6 : 1;
      if (r === 13) x += 3;
      if (r === 7) x -= 4;
      return x;
    };
    const card = ok.reduce((a, b) => (value(b) > value(a) ? b : a));
    return rankOf(card) === 7 ? { t: 'play', card, suit: inSuit.indexOf(Math.max(...inSuit)) } : { t: 'play', card };
  },
  result: (s) => (s.winner === null ? null : { winners: [s.winner], notes: s.hands.map((h, i) => (s.busted[i] ? '파산' : h.length ? `${h.length}장 남음` : '모두 털었어요')) }),
  botDelay: () => 1600,
};
