/** 윷놀이: 말 넷을 먼저 내는 사람이 이긴다. 잡기, 업기, 지름길, 뒷도 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';

export const HOME = -1, OUT = 99, MALS = 4;
export interface Mal { at: number; /** 밟아 온 칸. 뒷도가 나오면 이 길로 되돌아간다 */ trail: number[] }
export interface YutState {
  turn: number; phase: 'throw' | 'move'; rolls: number; pool: number[]; mals: Mal[][];
  /** 마지막으로 던진 윷. 참이면 배(평평한 쪽)가 위. 0번 가락이 뒷도 표시가 있는 가락 */
  sticks: boolean[]; thrown: number; by: number; value: number;
  last: { seat: number; ids: number[]; path: number[]; caught: number[][] } | null; moved: number;
  winner: number | null; log: string[];
}
export type YutAction = { t: 'throw' } | { t: 'move'; mal: number; k: number };
export const YUT: Record<number, string> = { [-1]: '뒷도', 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' };
/** 갈림길에 멈춰 있다가 떠날 때 들어서는 칸 */
const TURN: Record<number, number> = { 5: 20, 10: 25, 22: 27 };
function next(from: number, prev: number, first: boolean): number {
  if (first && TURN[from]) return TURN[from];
  if (from === HOME) return 1;
  if (from === 0) return OUT;
  if (from === 22) return prev === 26 ? 27 : 23;
  if (from === 24) return 15;
  if (from === 28 || from === 19) return 0;
  if (from === 26) return 22;
  return from + 1;
}
/** 한 번에 지나갈 칸들. 움직일 수 없으면 빈 배열 */
export function route(m: Mal, v: number): number[] {
  if (m.at === OUT) return [];
  if (v < 0) return m.at === HOME ? [] : [m.trail.length > 1 ? m.trail[m.trail.length - 2] : m.at === 1 ? 0 : 19];
  const out: number[] = [];
  let at = m.at, prev = m.trail[m.trail.length - 2] ?? HOME;
  for (let i = 0; i < v; i++) { const n = next(at, prev, i === 0); out.push(n); if (n === OUT) break; prev = at; at = n; }
  return out;
}
export const stack = (s: YutState, seat: number, mal: number) => { const at = s.mals[seat][mal].at; return at === HOME ? [mal] : s.mals[seat].flatMap((m, i) => (m.at === at ? [i] : [])); };
/** 대기 중인 말은 어느 것이나 같으므로 첫 번째만 움직인다 */
export const movable = (s: YutState, seat: number, k: number) => { const home = s.mals[seat].findIndex((m) => m.at === HOME); return s.mals[seat].flatMap((m, i) => ((m.at !== HOME || i === home) && route(m, s.pool[k]).length ? [i] : [])); };
export const homeCount = (s: YutState, seat: number) => s.mals[seat].filter((m) => m.at === OUT).length;
const any = (s: YutState) => s.pool.some((_, k) => movable(s, s.turn, k).length > 0);
function pass(s: YutState) { s.turn = (s.turn + 1) % s.mals.length; s.phase = 'throw'; s.rolls = 1; s.pool = []; }
const say = (s: YutState, ...t: string[]) => { s.log = [...s.log.slice(-298), ...t]; };
/** 말 하나가 앞으로 가야 할 칸 수 */
export function away(m: Mal): number { let n = 0; if (m.at === OUT) return 0; let at = m.at, prev = m.trail[m.trail.length - 2] ?? HOME; for (let first = true; at !== OUT && n < 40; first = false) { const q = next(at, prev, first); prev = at; at = q; n++; } return n; }

export const yut: GameEngine<YutState, YutAction, YutState> = {
  create: (n) => ({ turn: 0, phase: 'throw', rolls: 1, pool: [], mals: Array.from({ length: n }, () => Array.from({ length: MALS }, () => ({ at: HOME, trail: [] }))), sticks: [true, false, true, false], thrown: 0, by: 0, value: 0, last: null, moved: 0, winner: null, log: ['{0} 먼저 던져요.'] }),
  actors: (s) => (s.winner === null ? [s.turn] : []),
  act(s, seat, a, rng) {
    if (a.t === 'throw') {
      if (s.phase !== 'throw') return '나온 만큼 말을 먼저 움직여 주세요.';
      s.sticks = [0, 1, 2, 3].map(() => rng() < 0.58);
      const flat = s.sticks.filter(Boolean).length, v = flat === 0 ? 5 : flat === 1 && s.sticks[0] ? -1 : flat;
      s.thrown++; s.by = seat; s.value = v; s.pool.push(v); s.rolls--;
      say(s, `{${seat}} ${YUT[v]}!${v > 3 ? ' 한 번 더 던져요.' : ''}`);
      if (v > 3) s.rolls++;
      if (s.rolls) return null;
      s.phase = 'move';
      if (!any(s)) { say(s, '판 위에 말이 없어 뒷도는 쉬어 가요.'); pass(s); }
      return null;
    }
    if (a.t !== 'move' || !isInt(a.mal, 0, MALS - 1) || !isInt(a.k, 0, s.pool.length - 1)) return '잘못된 요청이에요.';
    if (s.phase !== 'move') return '윷을 먼저 던져 주세요.';
    const mal = s.mals[seat][a.mal], v = s.pool[a.k], path = route(mal, v);
    if (!path.length) return mal.at === OUT ? '이미 난 말이에요.' : '판에 나온 말만 뒤로 갈 수 있어요.';
    const ids = stack(s, seat, a.mal), to = path[path.length - 1];
    const trail = to === OUT ? [] : v < 0 ? (mal.trail.length > 1 ? mal.trail.slice(0, -1) : [to]) : [...mal.trail, ...path];
    for (const i of ids) s.mals[seat][i] = { at: to, trail: [...trail] };
    s.pool.splice(a.k, 1);
    const caught: number[][] = [];
    if (to !== OUT) s.mals.forEach((ms, p) => { if (p !== seat) ms.forEach((m, i) => { if (m.at === to) { caught.push([p, i]); ms[i] = { at: HOME, trail: [] }; } }); });
    s.last = { seat, ids, path, caught }; s.moved++;
    const joined = to !== OUT ? stack(s, seat, a.mal).length : 0;
    say(s, `{${seat}} ${YUT[v]}로 말 ${ids.length > 1 ? `${ids.length}개를 ` : ''}이동${to === OUT ? ` · ${ids.length}개 났어요!` : joined > ids.length ? ` · ${joined}개를 업었어요` : ''}`.replace('윷로', '윷으로').replace('걸로', '걸로'));
    if (caught.length) { s.rolls++; say(s, `{${caught[0][0]}}의 말 ${caught.length}개를 잡았어요! 한 번 더 던져요.`); }
    if (homeCount(s, seat) === MALS) { s.winner = seat; say(s, `{${seat}} 말 넷을 모두 내서 이겼어요!`); return null; }
    if (s.rolls) { s.phase = 'throw'; return null; }
    if (!s.pool.length) pass(s); else if (!any(s)) { say(s, '남은 뒷도는 쓸 수 없어 넘어가요.'); pass(s); }
    return null;
  },
  view: (s) => s,
  bot(v, seat, rng) {
    if (v.phase === 'throw') return { t: 'throw' };
    let best: YutAction = { t: 'move', mal: 0, k: 0 }, top = -Infinity;
    v.pool.forEach((val, k) => movable(v, seat, k).forEach((mal) => {
      const m = v.mals[seat][mal], path = route(m, val), to = path[path.length - 1], n = stack(v, seat, mal).length, before = away(m);
      const after = to === OUT ? 0 : away({ at: to, trail: [...m.trail, ...path] });
      let w = (before - after) * n * 1.2 + rng() * 2;
      if (to === OUT) w += 9 * n + (m.at !== HOME ? risk(v, seat, m.at) * n * (20 - before) * 0.5 : 0);
      else {
        v.mals.forEach((ms, p) => { if (p !== seat) for (const q of ms) if (q.at === to) w += 14 + (20 - away(q)) * 1.3; });
        if (v.mals[seat].some((q, i) => i !== mal && q.at === to && m.at !== to)) w += 7;
        if (TURN[to]) w += 6;
        const all = v.mals[seat].filter((q) => q.at === to).length + n;
        w -= risk(v, seat, to) * all * (6 + (20 - after) * 0.9);
        if (m.at !== HOME) w += risk(v, seat, m.at) * n * (20 - before) * 0.6;
      }
      if (w > top) { top = w; best = { t: 'move', mal, k }; }
    }));
    return best;
  },
  result: (s) => (s.winner === null ? null : { winners: [s.winner], notes: s.mals.map((_, i) => `난 말 ${homeCount(s, i)}개`) }),
  botDelay: (v) => (v.phase === 'throw' ? (v.thrown ? 1500 : 900) : 1900),
};
/** at에 서 있을 때 다른 사람에게 바로 잡힐 가능성 */
const P: Record<number, number> = { [-1]: 0.04, 1: 0.13, 2: 0.36, 3: 0.33, 4: 0.11, 5: 0.03 };
function risk(s: YutState, seat: number, at: number): number {
  let p = 0;
  s.mals.forEach((ms, k) => { if (k === seat) return; for (const v of [-1, 1, 2, 3, 4, 5]) if (ms.some((m) => { const r = route(m, v); return r.length > 0 && r[r.length - 1] === at; })) p += P[v]; });
  return Math.min(1, p);
}
