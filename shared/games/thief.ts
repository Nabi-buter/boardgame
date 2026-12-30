/** 도둑잡기: 옆 사람 패에서 한 장씩 뽑아 짝을 버린다. 끝까지 조커를 든 사람이 도둑 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';
import { rankOf } from './onecard.ts';

export const JOKER = 52;
export interface ThiefState {
  hands: number[][]; turn: number; from: number; pile: number[]; out: number[]; count: number; loser: number | null;
  last: { seat: number; from: number; at: number; card: number; pair: number[] | null } | null; log: string[];
}
export interface ThiefView extends Omit<ThiefState, 'hands'> { hand: number[]; counts: number[]; hands: number[][] | null }
export type ThiefAction = { t: 'draw'; at: number } | { t: 'mix' };
const NAME = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const rankName = (c: number) => (c === JOKER ? '조커' : NAME[rankOf(c)]);
/** 짝이 맞는 카드를 모두 버린다 */
function pairs(h: number[]): [number[], number[]] {
  const keep: number[] = [], gone: number[] = [];
  for (const c of h) { const k = c === JOKER ? -1 : keep.findIndex((q) => q !== JOKER && rankOf(q) === rankOf(c)); if (k < 0) keep.push(c); else gone.push(keep.splice(k, 1)[0], c); }
  return [keep, gone];
}
const nextSeat = (s: ThiefState, i: number) => { const n = s.hands.length; do i = (i + 1) % n; while (!s.hands[i].length); return i; };
function settle(s: ThiefState) {
  s.hands.forEach((h, i) => { if (!h.length && !s.out.includes(i)) { s.out.push(i); s.log.push(`{${i}} 패를 다 털었어요! ${s.out.length}등`); } });
  const left = s.hands.flatMap((h, i) => (h.length ? [i] : []));
  if (left.length === 1) { s.loser = left[0]; s.log.push(`{${s.loser}} 조커를 들고 있던 도둑이에요!`); return true; }
  return false;
}
export const thief: GameEngine<ThiefState, ThiefAction, ThiefView> = {
  create(n, rng) {
    const deck = shuffle(Array.from({ length: 53 }, (_, i) => i), rng), hands: number[][] = Array.from({ length: n }, () => []), pile: number[] = [];
    deck.forEach((c, i) => hands[i % n].push(c));
    hands.forEach((h, i) => { const [k, g] = pairs(h); hands[i] = shuffle(k, rng); pile.push(...g); });
    const s: ThiefState = { hands, turn: 0, from: 0, pile, out: [], count: 0, loser: null, last: null, log: ['짝이 맞는 카드를 모두 버리고 시작해요.'] };
    if (!settle(s)) { if (!s.hands[0].length) s.turn = nextSeat(s, 0); s.from = nextSeat(s, s.turn); }
    return s;
  },
  actors: (s) => (s.loser === null ? [s.turn] : []),
  act(s, seat, a, rng) {
    if (a.t !== 'draw' || !isInt(a.at, 0, s.hands[s.from].length - 1)) return '뽑을 카드를 골라 주세요.';
    s.log = s.log.slice(-296);
    const from = s.from, [card] = s.hands[from].splice(a.at, 1), h = s.hands[seat], k = card === JOKER ? -1 : h.findIndex((c) => c !== JOKER && rankOf(c) === rankOf(card));
    let pair: number[] | null = null;
    if (k >= 0) { pair = [h.splice(k, 1)[0], card]; s.pile.push(...pair); } else h.push(card);
    shuffle(h, rng); // 어디에 꽂았는지 모르게
    s.last = { seat, from, at: a.at, card, pair }; s.count++;
    s.log.push(`{${seat}} {${from}}의 카드를 뽑았어요.${pair ? ` ${rankName(card)} 두 장을 버렸어요.` : ''}`);
    if (settle(s)) return null;
    s.turn = nextSeat(s, seat); s.from = nextSeat(s, s.turn);
    return null;
  },
  view: (s, seat) => {
    const { hands, last, ...rest } = s, open = s.loser !== null;
    // 뽑은 카드는 뽑은 사람과 빼앗긴 사람만 안다
    const l = last && { ...last, card: last.pair || open || seat === last.seat || seat === last.from ? last.card : -1 };
    return { ...rest, last: l, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), hands: open ? hands : null };
  },
  bot: (v, _seat, rng) => ({ t: 'draw', at: Math.floor(rng() * v.counts[v.from]) }),
  result: (s) => (s.loser === null ? null : { winners: s.hands.flatMap((_, i) => (i === s.loser ? [] : [i])), notes: s.hands.map((_, i) => (i === s.loser ? '도둑!' : `${s.out.indexOf(i) + 1}등`)) }),
  botDelay: () => 1500,
};
