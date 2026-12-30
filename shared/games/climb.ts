/** 정상을 향해: 주사위 네 개를 둘씩 묶어 오르고, 욕심내면 미끄러진다 */
import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt } from '../engine.ts';

export const COLS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], LEN = [3, 5, 7, 9, 11, 13, 11, 9, 7, 5, 3], RUNNERS = 3, NEED = 3;
export interface ClimbState { camp: number[][]; run: Record<number, number>; done: (number | null)[]; dice: number[]; phase: 'roll' | 'pick'; rolls: number; turn: number; rollId: number; slip: { seat: number; dice: number[]; id: number } | null; log: string[]; tick: number; over: boolean }
export type ClimbAction = { t: 'roll' } | { t: 'stop' } | { t: 'pick'; i: number };
const say = (s: ClimbState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 한 칸 오를 수 있는지. run은 이번 차례에 오르는 중인 등반가 */
const canUp = (s: ClimbState, run: Record<number, number>, c: number) => s.done[c] === null && (run[c] ?? s.camp[s.turn][c]) < LEN[c] && (c in run || Object.keys(run).length < RUNNERS);
/** 고를 수 있는 묶음. 두 합을 다 못 오르면 한쪽씩 나뉜다 */
export function options(s: ClimbState): number[][] {
  const [a, b, c, d] = s.dice, out: number[][] = [], add = (o: number[]) => { const k = [...o].sort((x, y) => x - y).join(); if (o.length && !out.some((z) => [...z].sort((x, y) => x - y).join() === k)) out.push(o); };
  for (const [x, y] of [[a + b, c + d], [a + c, b + d], [a + d, b + c]].map((q) => q.map((n) => n - 2))) {
    const ok1 = canUp(s, s.run, x), ok2 = canUp(s, s.run, y);
    if (ok1) { const run = { ...s.run, [x]: (s.run[x] ?? s.camp[s.turn][x]) + 1 }; if (canUp(s, run, y)) { add([x, y]); continue; } }
    if (ok1) add([x]); if (ok2) add([y]);
  }
  // [x,y]의 한쪽만으로 이뤄진 선택은 남겨 두지 않는다
  return out;
}
export const tops = (s: ClimbState, p: number) => s.done.filter((d) => d === p).length;
const pass = (s: ClimbState) => { s.run = {}; s.phase = 'roll'; s.rolls = 0; s.turn = (s.turn + 1) % s.camp.length; };
export const climb: GameEngine<ClimbState, ClimbAction, ClimbState> = {
  create: (n) => ({ camp: Array.from({ length: n }, () => Array(11).fill(0)), run: {}, done: Array(11).fill(null), dice: [1, 2, 3, 4], phase: 'roll', rolls: 0, turn: 0, rollId: 0, slip: null, log: [], tick: 0, over: false }),
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'pick') {
      const o = options(s); if (a.t !== 'pick' || !isInt(a.i, 0, o.length - 1)) return '올라갈 묶음을 골라 주세요.';
      for (const c of o[a.i]) s.run[c] = (s.run[c] ?? s.camp[p][c]) + 1;
      s.phase = 'roll';
    } else if (a.t === 'roll') {
      s.dice = [die(rng), die(rng), die(rng), die(rng)]; s.rollId++; s.rolls++; s.phase = 'pick'; s.slip = null;
      if (!options(s).length) { s.slip = { seat: p, dice: [...s.dice], id: s.rollId }; say(s, `{${p}} 오를 길이 없어요! 이번 차례에 오른 만큼 미끄러졌어요.`); pass(s); }
    } else if (a.t === 'stop') {
      if (!s.rolls) return '먼저 주사위를 굴려 주세요.';
      const up: number[] = [];
      for (const k of Object.keys(s.run)) { const c = +k; s.camp[p][c] = s.run[c]; if (s.run[c] >= LEN[c]) { s.done[c] = p; up.push(c + 2); s.camp.forEach((q, i) => { if (i !== p) q[c] = 0; }); } }
      say(s, up.length ? `{${p}} ${up.join(', ')}번 길의 정상에 깃발을 꽂았어요!` : `{${p}} 텐트를 치고 쉬어 가요.`);
      if (tops(s, p) >= NEED) s.over = true; else pass(s);
    } else return '굴리거나 멈춰 주세요.';
    s.tick++; return null;
  },
  view: (s) => s,
  bot(v, p, rng) {
    if (v.phase === 'pick') {
      const val = (c: number) => (1 / LEN[c]) * (1 + ((v.run[c] ?? v.camp[p][c]) / LEN[c]) * 1.5) + (c in v.run ? 0.06 : -0.05) + (Math.abs(c - 5) < 3 ? 0.03 : 0);
      return { t: 'pick', i: options(v).map((o, i) => [o.reduce((a, c) => a + val(c), 0) + rng() * 0.03, i]).sort((a, b) => b[0] - a[0])[0][1] };
    }
    if (!v.rolls) return { t: 'roll' };
    const cs = Object.keys(v.run).map(Number), won = cs.filter((c) => v.run[c] >= LEN[c]).length;
    if (tops(v, p) + won >= NEED) return { t: 'stop' };
    if (cs.length < RUNNERS) return { t: won ? (rng() < 0.6 ? 'stop' : 'roll') : 'roll' };
    // 진행한 칸을 길의 어려움만큼 쳐서 28이 넘으면 멈춘다
    const sum = cs.reduce((a, c) => a + (v.run[c] - v.camp[p][c] + 1) * (Math.abs(c - 5) + 1), 0) + (cs.every((c) => c % 2) ? 2 : cs.every((c) => c % 2 === 0) ? -2 : 0);
    return { t: sum >= 26 + rng() * 5 || won ? 'stop' : 'roll' };
  },
  result: (s) => (s.over ? { winners: [s.turn], notes: s.camp.map((_, i) => `정상 ${tops(s, i)}곳`) } : null),
  botDelay: (v) => (v.phase === 'pick' ? 1500 : v.slip && !v.rolls ? 2400 : 1100),
};
