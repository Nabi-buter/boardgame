/** 숫자 한 줄: 모두 같은 숫자를 받아 저마다 스무 칸에 적는다. 커지는 줄이 길수록 점수가 크다 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const CELLS = 20, STAR = 0, PAY = [0, 0, 1, 3, 5, 7, 9, 11, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 100, 150, 300];
/** 1~30에서 11~19는 두 장씩, 별 한 장. 모두 40장 */
export const TILES = [STAR, ...Array.from({ length: 30 }, (_, i) => i + 1), ...Array.from({ length: 9 }, (_, i) => i + 11)];
export type Cell = number | null;
export interface LineState { deck: number[]; now: number; round: number; boards: Cell[][]; at: (number | null)[]; seen: number[]; log: string[]; tick: number; over: boolean }
export interface LineView extends Omit<LineState, 'deck'> {}
export type LineAction = { t: 'put'; at: number };
const say = (s: LineState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 점수가 가장 커지게 줄을 나눈다. [점수, 끊기는 자리들] */
export function streams(b: Cell[]): { score: number; runs: [number, number][] } {
  const n = b.length, best = Array(n + 1).fill(0) as number[], from = Array(n + 1).fill(0) as number[];
  for (let e = 1; e <= n; e++) {
    best[e] = -1; let hi = Infinity;
    for (let i = e - 1; i >= 0; i--) { const x = b[i]; if (x === null) { if (i === e - 1) { best[e] = best[i]; from[e] = i; } break; } if (x !== STAR) { if (x > hi) break; hi = x; } const k = best[i] + PAY[e - i]; if (k >= best[e]) { best[e] = k; from[e] = i; } }
  }
  const runs: [number, number][] = []; for (let e = n; e > 0; e = from[e]) if (b[e - 1] !== null) runs.unshift([from[e], e]);
  return { score: best[n], runs };
}
const RANK = (t: number) => (TILES.filter((x) => x && x < t).length + (TILES.filter((x) => x === t).length - 1) / 2) / 38;
export const line: GameEngine<LineState, LineAction, LineView> = {
  create(n, rng) { const d = shuffle([...TILES], rng), now = d.pop()!; return { deck: d, now, round: 1, boards: Array.from({ length: n }, () => Array(CELLS).fill(null)), at: Array(n).fill(null), seen: [now], log: [`1번째 숫자는 ${now || '별'}!`], tick: 0, over: false }; },
  actors: (s) => (s.over ? [] : s.at.flatMap((x, i) => (x === null ? [i] : []))),
  act(s, p, a) {
    if (a.t !== 'put' || !isInt(a.at, 0, CELLS - 1)) return '적을 칸을 골라 주세요.';
    if (s.boards[p][a.at] !== null) return '이미 숫자가 있는 칸이에요.';
    s.boards[p][a.at] = s.now; s.at[p] = a.at;
    if (s.at.every((x) => x !== null)) {
      if (s.round >= CELLS) { s.over = true; s.boards.forEach((b, i) => say(s, `{${i}} ${streams(b).score}점, 가장 긴 줄 ${Math.max(...streams(b).runs.map(([x, y]) => y - x))}칸`)); }
      else { s.round++; s.now = s.deck.pop()!; s.seen.push(s.now); s.at = s.at.map(() => null); say(s, `${s.round}번째 숫자는 ${s.now || '별'}!`); }
    }
    s.tick++; return null;
  },
  view: ({ deck: _, ...s }) => s,
  bot(v, p, rng) {
    const b = v.boards[p], t = v.now, free = b.flatMap((x, i) => (x === null ? [i] : []));
    let best = free[0], top = -Infinity;
    for (const i of free) {
      let lo = i - 1, hi = i + 1; while (lo >= 0 && !b[lo]) lo--; while (hi < CELLS && !b[hi]) hi++;
      const L = lo >= 0 ? b[lo]! : 0, H = hi < CELLS ? b[hi]! : 31, x = t === STAR ? (L + H) / 2 : t;
      let s = rng() * 0.3;
      if (L > H) s -= 2; // 이미 끊긴 자리는 버리는 칸으로 쓴다
      else if (x < L || x > H) s -= 9; else { const a = L ? RANK(L) : 0, c = H > 30 ? 1 : RANK(H), want = lo + 1 + ((t === STAR ? 0.5 : (RANK(t) - a) / Math.max(c - a, 0.02))) * (hi - lo - 2); s -= Math.abs(i - Math.max(lo + 1, Math.min(hi - 1, want))) * 1.3; }
      if (t === STAR) s += (i > 0 && b[i - 1] !== null ? 1 : 0) + (i < 19 && b[i + 1] !== null ? 1 : 0);
      if (s > top) { top = s; best = i; }
    }
    return { t: 'put', at: best };
  },
  result(s) { if (!s.over) return null; const p = s.boards.map((b) => streams(b).score), hi = Math.max(...p); return { winners: p.flatMap((x, i) => (x === hi ? [i] : [])), notes: p.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.at.some((x) => x !== null) ? 350 : 1300),
};
