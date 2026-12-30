import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt } from '../engine.ts';

export interface Bid { seat: number; count: number; face: number }
export interface LiarState {
  dice: number[][];
  counts: number[];
  turn: number;
  bid: Bid | null;
  history: Bid[];
  /** 컵을 연 상태. 다음 라운드를 누르면 사라진다 */
  reveal: { caller: number; bid: Bid; actual: number; loser: number } | null;
  round: number;
}
/** 못 보는 주사위는 0 */
export type LiarView = LiarState;
export type LiarAction = { t: 'bid'; count: number; face: number } | { t: 'liar' } | { t: 'next' };

export const totalDice = (s: LiarState) => s.counts.reduce((a, b) => a + b, 0);
export const higher = (b: { count: number; face: number }, than: Bid | null) =>
  !than || b.count > than.count || (b.count === than.count && b.face > than.face);
const alive = (s: LiarState) => s.counts.flatMap((c, i) => (c > 0 ? [i] : []));
function after(s: LiarState, seat: number): number {
  for (let k = 1; k <= s.counts.length; k++) {
    const n = (seat + k) % s.counts.length;
    if (s.counts[n] > 0) return n;
  }
  return seat;
}
const deal = (s: LiarState, rng: Rng) => { s.dice = s.counts.map((c) => Array.from({ length: c }, () => die(rng)).sort()); };

/** n개 중 k개 이상이 조커 포함 원하는 눈일 확률(각 1/3) */
function atLeast(n: number, k: number): number {
  if (k <= 0) return 1;
  let p = 0, c = 1;
  for (let i = 0; i <= n; i++) {
    if (i >= k) p += c * (1 / 3) ** i * (2 / 3) ** (n - i);
    c = (c * (n - i)) / (i + 1);
  }
  return p;
}

export const liar: GameEngine<LiarState, LiarAction, LiarView> = {
  create(n, rng) {
    const s: LiarState = { dice: [], counts: Array(n).fill(5), turn: 0, bid: null, history: [], reveal: null, round: 1 };
    deal(s, rng);
    return s;
  },
  actors: (s) => (alive(s).length < 2 ? [] : [s.turn]),
  act(s, seat, a, rng) {
    if (s.reveal) {
      if (a?.t !== 'next') return '다음 라운드를 시작해 주세요.';
      s.reveal = null; s.bid = null; s.history = []; s.round++;
      deal(s, rng);
      return null;
    }
    if (a?.t === 'bid') {
      if (!isInt(a.face, 2, 6) || !isInt(a.count, 1, totalDice(s))) return '부를 수 없는 숫자예요.';
      if (!higher(a, s.bid)) return '앞사람보다 높게 불러야 해요.';
      s.bid = { seat, count: a.count, face: a.face };
      s.history.push(s.bid);
      s.turn = after(s, seat);
      return null;
    }
    if (a?.t === 'liar') {
      if (!s.bid) return '아직 아무도 부르지 않았어요.';
      const bid = s.bid, actual = s.dice.flat().filter((d) => d === bid.face || d === 1).length;
      const loser = actual >= bid.count ? seat : bid.seat;
      s.reveal = { caller: seat, bid, actual, loser };
      s.counts[loser]--;
      s.turn = s.counts[loser] > 0 ? loser : after(s, loser);
      return null;
    }
    return '잘못된 요청이에요.';
  },
  view: (s, seat) => ({ ...s, dice: s.reveal ? s.dice : s.dice.map((d, i) => (i === seat ? d : d.map(() => 0))) }),
  bot(v, seat, rng) {
    if (v.reveal) return { t: 'next' };
    const mine = v.dice[seat], others = totalDice(v) - mine.length;
    const have = (f: number) => mine.filter((d) => d === f || d === 1).length;
    const chance = (count: number, face: number) => atLeast(others, count - have(face));
    if (v.bid && chance(v.bid.count, v.bid.face) < 0.22 + rng() * 0.16) return { t: 'liar' };
    // 가능한 다음 부르기 중 그럴듯한 것. 가끔은 허세를 부린다
    const bluff = rng() < 0.18;
    let best = -Infinity, bid: { count: number; face: number } | null = null;
    const from = v.bid ? v.bid.count : Math.max(1, Math.round(totalDice(v) / 4));
    for (let count = from; count <= Math.min(from + 2, totalDice(v)); count++) for (let face = 2; face <= 6; face++) {
      if (!higher({ count, face }, v.bid)) continue;
      const score = chance(count, face) + (count - from) * (bluff ? 0.2 : 0.04) + (bluff ? rng() * 0.5 : have(face) * 0.05) + rng() * 0.08;
      if (score > best) { best = score; bid = { count, face }; }
    }
    if (!bid || (v.bid && chance(bid.count, bid.face) < 0.15)) return v.bid ? { t: 'liar' } : { t: 'bid', count: 1, face: 2 };
    return { t: 'bid', ...bid };
  },
  result(s) {
    const a = alive(s);
    return a.length > 1 ? null : { winners: a, notes: s.counts.map((c) => (c ? `주사위 ${c}개` : '탈락')) };
  },
  botDelay: (v) => (v.reveal ? 5200 : 1700),
};
