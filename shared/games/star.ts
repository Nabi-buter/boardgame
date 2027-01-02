/** 별 건너기(다이아몬드 게임): 말을 징검다리처럼 뛰어넘어 맞은편 뿔을 먼저 채운다 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';

/** 세 축의 합이 0인 육각 좌표. 별 모양 121칸 */
export const SPOTS: [number, number, number][] = [];
for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { const z = -x - y; if ((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4)) SPOTS.push([x, y, z]); }
const KEY = new Map(SPOTS.map(([x, y], i) => [`${x},${y}`, i])), DIR = [[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]];
const NEAR = SPOTS.map(([x, y]) => DIR.map(([a, b]) => KEY.get(`${x + a},${y + b}`) ?? -1));
/** 뿔 여섯 개의 꼭짓점. 60도씩 돌아간다 */
export const TIPS: [number, number, number][] = [[4, 4, -8], [-4, 8, -4], [-8, 4, 4], [-4, -4, 8], [4, -8, 4], [8, -4, -4]];
const dist = (a: number[], b: number[]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
export const ARM = TIPS.map((t) => SPOTS.flatMap((s, i) => (dist(s, t) <= 3 && SPOTS[i].some((v) => Math.abs(v) > 4) ? [i] : [])));
export const armsFor = (n: number) => (n === 2 ? [0, 3] : n === 3 ? [0, 2, 4] : n === 4 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4, 5].slice(0, n));
export interface StarState { b: number[]; arms: number[]; turn: number; count: number; last: { seat: number; path: number[] } | null; winner: number | null; over: boolean; log: string[] }
export type StarAction = { t: 'move'; from: number; to: number };
/** 갈 수 있는 칸 → 거기까지의 길 */
export function reach(b: number[], from: number): Map<number, number[]> {
  const out = new Map<number, number[]>(); for (const q of NEAR[from]) if (q >= 0 && b[q] < 0) out.set(q, [from, q]);
  const hop = new Map<number, number[]>([[from, [from]]]), todo = [from];
  while (todo.length) { const c = todo.shift()!; for (let d = 0; d < 6; d++) { const o = NEAR[c][d], l = o < 0 ? -1 : NEAR[o][d]; if (l >= 0 && o !== from && b[o] >= 0 && b[l] < 0 && !hop.has(l)) { hop.set(l, [...hop.get(c)!, l]); todo.push(l); } } }
  for (const [k, p] of hop) if (k !== from && !out.has(k)) out.set(k, p);
  return out;
}
const goalArm = (s: StarState, p: number) => (s.arms[p] + 3) % 6;
export const arrived = (s: StarState, p: number) => ARM[goalArm(s, p)].filter((i) => s.b[i] === p).length;
const left = (s: StarState, p: number) => s.b.reduce((a, q, i) => a + (q === p ? dist(SPOTS[i], TIPS[goalArm(s, p)]) : 0), 0);
const CAP = 120;
export const star: GameEngine<StarState, StarAction, StarState> = {
  create(n) { const b = Array(SPOTS.length).fill(-1) as number[], arms = armsFor(n); arms.forEach((a, p) => ARM[a].forEach((i) => (b[i] = p))); return { b, arms, turn: 0, count: 0, last: null, winner: null, over: false, log: [] }; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a) {
    if (a.t !== 'move' || !isInt(a.from, 0, 120) || !isInt(a.to, 0, 120) || s.b[a.from] !== p) return '내 말을 골라 주세요.';
    const path = reach(s.b, a.from).get(a.to); if (!path) return '그곳으로는 갈 수 없어요.';
    s.b[a.to] = p; s.b[a.from] = -1; s.last = { seat: p, path }; s.count++; const jump = path.length > 2 || dist(SPOTS[a.from], SPOTS[a.to]) > 1, g = ARM[goalArm(s, p)];
    s.log = [...s.log.slice(-298), `{${p}} ${jump ? `${path.length - 1}번 뛰어넘었어요.` : '한 칸 움직였어요.'} 도착 ${arrived(s, p)}/10`];
    // 남의 말이 끝까지 비켜 주지 않아도 뿔이 가득 차고 내 말이 있으면 이긴다
    if (g.every((i) => s.b[i] >= 0) && g.some((i) => s.b[i] === p) && arrived(s, p) + g.filter((i) => s.b[i] !== p).length === 10 && arrived(s, p) >= 6) { s.winner = p; s.over = true; s.log.push(`{${p}} 맞은편을 모두 채웠어요!`); }
    else if (s.count >= CAP * s.arms.length) s.over = true;
    s.turn = (p + 1) % s.arms.length; return null;
  },
  view: (s) => s,
  bot(v, p, rng) {
    const g = ARM[goalArm(v, p)], tip = TIPS[goalArm(v, p)], open = g.filter((i) => v.b[i] !== p), deep = open.filter((i) => v.b[i] < 0).sort((a, b) => dist(SPOTS[a], tip) - dist(SPOTS[b], tip))[0] ?? open[0], aim = SPOTS[deep] ?? tip, done = 10 - open.length;
    let best: StarAction | null = null, top = -Infinity;
    v.b.forEach((q, from) => { if (q !== p) return; const inGoal = g.includes(from), d0 = dist(SPOTS[from], done > 6 ? aim : tip);
      for (const to of reach(v.b, from).keys()) { const inTo = g.includes(to); if (inGoal && !inTo) continue; const d1 = dist(SPOTS[to], done > 6 && !inGoal ? aim : tip); let s = inGoal ? (dist(SPOTS[from], tip) - dist(SPOTS[to], tip)) * 0.5 - 0.3 : (d0 - d1) * 1.5 + d0 * 0.16 + (inTo ? 1.2 : 0);
        // 가운데 길에서 벗어나지 않게 하고, 방금 온 길로 되돌아가지 않는다
        const c = SPOTS[to]; s -= Math.min(...[0, 1, 2].map((k) => Math.abs(c[k] - c[(k + 1) % 3] - (tip[k] - tip[(k + 1) % 3]) * 0))) * 0.02; s += rng() * (v.count > 60 * v.arms.length ? 2.5 : 0.35); if (s > top) { top = s; best = { t: 'move', from, to }; } } });
    if (best) return best;
    for (let from = 0; from < 121; from++) if (v.b[from] === p) for (const to of reach(v.b, from).keys()) return { t: 'move', from, to };
    return { t: 'move', from: -1, to: -1 };
  },
  result(s) { if (!s.over) return null; const d = s.arms.map((_, p) => left(s, p)), lo = Math.min(...d); return { winners: s.winner !== null ? [s.winner] : d.flatMap((x, i) => (x === lo ? [i] : [])), notes: s.arms.map((_, p) => `도착 ${arrived(s, p)}/10`) }; },
  botDelay: (v) => 800 + (v.last?.path.length ?? 0) * 180,
};
