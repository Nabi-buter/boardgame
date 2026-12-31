/** 벽과 미로: 한 칸 움직이거나 벽을 세워 길을 막는 경주 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';

export const N = 9;
/** 벽 i는 8×8 교차점 번호. h는 가로(위아래를 막음), v는 세로 */
export interface FenceState { side: number[]; pos: number[]; left: number[]; h: number[]; v: number[]; turn: number; log: string[]; tick: number; turns: number }
export type FenceAction = { t: 'move'; to: number } | { t: 'wall'; o: 'h' | 'v'; i: number } | { t: 'pass' };
/** 변(0 아래, 1 왼쪽, 2 위, 3 오른쪽)마다 출발칸. 도착은 맞은편 줄 */
const START = [[4, 8], [0, 4], [4, 0], [8, 4]];
const SIDES: Record<number, number[]> = { 2: [0, 2], 3: [0, 1, 3], 4: [0, 1, 2, 3] };
export const goal = (side: number, c: number) => { const x = c % N, y = Math.floor(c / N); return [y === 0, x === N - 1, y === N - 1, x === 0][side]; };
type Walls = { side: number[]; h: number[]; v: number[] };
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function blocked(w: Walls, c: number, d: number): boolean {
  const x = c % N, y = Math.floor(c / N), nx = x + D[d][0], ny = y + D[d][1];
  if (nx < 0 || ny < 0 || nx >= N || ny >= N) return true;
  if (d % 2 === 0) { const r = Math.min(y, ny); return (x < 8 && w.h.includes(r * 8 + x)) || (x > 0 && w.h.includes(r * 8 + x - 1)); }
  const k = Math.min(x, nx); return (y < 8 && w.v.includes(y * 8 + k)) || (y > 0 && w.v.includes((y - 1) * 8 + k));
}
const go = (c: number, d: number) => c + D[d][0] + D[d][1] * N;
/** 갈 수 있는 칸. 마주 보면 뛰어넘고, 뒤가 막히면 비스듬히 */
export function moves(s: FenceState, p: number): number[] {
  const out = new Set<number>(), c = s.pos[p];
  for (let d = 0; d < 4; d++) {
    if (blocked(s, c, d)) continue;
    const n = go(c, d);
    if (!s.pos.includes(n)) { out.add(n); continue; }
    if (!blocked(s, n, d) && !s.pos.includes(go(n, d))) out.add(go(n, d));
    else for (const e of [(d + 1) % 4, (d + 3) % 4]) if (!blocked(s, n, e) && !s.pos.includes(go(n, e))) out.add(go(n, e));
  }
  return [...out];
}
/** 도착줄까지 최단 거리(말은 무시). 막혔으면 Infinity */
export function dist(w: Walls, seat: number, from: number, next?: { step: number }): number {
  const prev = new Int16Array(N * N).fill(-1), q = [from]; prev[from] = from;
  const len = new Int16Array(N * N);
  for (const c of q) {
    if (goal(w.side[seat], c)) { if (next) { let x = c; while (prev[x] !== from && x !== from) x = prev[x]; next.step = x; } return len[c]; }
    for (let d = 0; d < 4; d++) if (!blocked(w, c, d)) { const n = go(c, d); if (prev[n] < 0) { prev[n] = c; len[n] = len[c] + 1; q.push(n); } }
  }
  return Infinity;
}
export function wallError(s: FenceState, p: number, o: 'h' | 'v', i: number): string | null {
  if (!s.left[p]) return '남은 벽이 없어요.';
  if ((o !== 'h' && o !== 'v') || !isInt(i, 0, 63)) return '벽을 놓을 자리를 골라 주세요.';
  const x = i % 8, y = Math.floor(i / 8), same = s[o];
  if (s.h.includes(i) || s.v.includes(i)) return '다른 벽과 겹쳐요.';
  if (o === 'h' ? (x > 0 && same.includes(i - 1)) || (x < 7 && same.includes(i + 1)) : (y > 0 && same.includes(i - 8)) || (y < 7 && same.includes(i + 8))) return '다른 벽과 겹쳐요.';
  const w = { side: s.side, h: o === 'h' ? [...s.h, i] : s.h, v: o === 'v' ? [...s.v, i] : s.v };
  return s.pos.every((c, k) => dist(w, k, c) < Infinity) ? null : '길을 완전히 막을 수는 없어요.';
}
export const fence: GameEngine<FenceState, FenceAction, FenceState> = {
  create: (n) => ({ side: SIDES[n], pos: SIDES[n].map((k) => START[k][1] * N + START[k][0]), left: Array(n).fill([0, 0, 10, 7, 5][n]), h: [], v: [], turn: 0, log: [], tick: 0, turns: 0 }),
  actors: (s) => (fence.result(s) ? [] : [s.turn]),
  act(s, p, a) {
    if (a.t === 'move') { if (!moves(s, p).includes(a.to)) return '갈 수 없는 칸이에요.'; s.pos[p] = a.to; s.log = [...s.log.slice(-299), `{${p}} 한 칸 움직였어요.`]; }
    else if (a.t === 'wall') { const e = wallError(s, p, a.o, a.i); if (e) return e; s[a.o].push(a.i); s.left[p]--; s.log = [...s.log.slice(-299), `{${p}} 벽을 세웠어요. (${s.left[p]}개 남음)`]; }
    else if (a.t === 'pass') { if (moves(s, p).length) return '움직일 수 있는 칸이 있어요.'; s.log = [...s.log.slice(-299), `{${p}} 갈 곳이 없어 한 번 쉬었어요.`]; }
    else return '잘못된 요청이에요.';
    s.turn = (s.turn + 1) % s.pos.length; s.tick++; s.turns++;
    return null;
  },
  view: (s) => s,
  bot(v, p, rng): FenceAction {
    const step = { step: -1 }, mine = dist(v, p, v.pos[p], step), rivals = v.pos.flatMap((c, i) => (i === p ? [] : [{ i, d: dist(v, i, c) }])).sort((a, b) => a.d - b.d), r = rivals[0];
    if (v.left[p] && (r.d < mine || (r.d <= mine && rng() < 0.4)) && r.d < 7) {
      let best: FenceAction | null = null, top = 0.9;
      for (const o of ['h', 'v'] as const) for (let i = 0; i < 64; i++) {
        const cx = v.pos[r.i] % N, cy = Math.floor(v.pos[r.i] / N);
        if (Math.abs((i % 8) + 0.5 - cx) + Math.abs(Math.floor(i / 8) + 0.5 - cy) > 5 || wallError(v, p, o, i)) continue;
        const w = { side: v.side, h: o === 'h' ? [...v.h, i] : v.h, v: o === 'v' ? [...v.v, i] : v.v };
        const g = dist(w, r.i, v.pos[r.i]) - r.d - 1.1 * (dist(w, p, v.pos[p]) - mine) + rng() * 0.2;
        if (g > top) { top = g; best = { t: 'wall', o, i }; }
      }
      if (best) return best;
    }
    const m = moves(v, p);
    if (!m.length) { for (const o of ['h', 'v'] as const) for (let i = 0; i < 64; i++) if (!wallError(v, p, o, i)) return { t: 'wall', o, i }; return { t: 'pass' }; }
    return { t: 'move', to: m.map((c) => [dist(v, p, c) + (c === step.step ? -0.1 : 0) + rng() * 0.05, c]).sort((a, b) => a[0] - b[0])[0][1] };
  },
  result(s) {
    const w = s.pos.findIndex((c, i) => goal(s.side[i], c));
    if (w >= 0) return { winners: [w], notes: s.pos.map((c, i) => (i === w ? '맞은편 도착!' : `${dist(s, i, c)}칸 남음`)) };
    return s.turns > 400 ? { winners: [], notes: s.pos.map(() => '지쳐서 무승부') } : null;
  },
  botDelay: () => 1300,
};
