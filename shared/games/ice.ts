/** 펭귄 빙판: 지나온 얼음은 사라진다. 물고기가 많은 얼음을 차지하자 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const ROWS = 8, COUNT: Record<number, number> = { 2: 4, 3: 3, 4: 2 };
export const CELLS: { r: number; c: number; x: number; z: number }[] = []; // 7칸 줄과 8칸 줄을 번갈아
const INDEX = new Map<string, number>();
for (let r = 0; r < ROWS; r++) for (let c = 0; c < 7 + (r % 2); c++) { INDEX.set(`${r},${c}`, CELLS.length); CELLS.push({ r, c, x: c - (6 + (r % 2)) / 2, z: (r - (ROWS - 1) / 2) * 0.866 }); }
const step = (i: number, d: number): number => { const { r, c } = CELLS[i], odd = r % 2, t = [[0, 1], [0, -1], [1, odd ? 0 : 1], [1, odd ? -1 : 0], [-1, odd ? 0 : 1], [-1, odd ? -1 : 0]][d]; return INDEX.get(`${r + t[0]},${c + t[1]}`) ?? -1; };
export interface IceState { fish: number[]; birds: number[][]; score: number[]; tiles: number[]; turn: number; phase: 'put' | 'move'; last: { seat: number; from: number | null; to: number; fish: number } | null; log: string[]; tick: number; over: boolean }
export type IceAction = { t: 'put'; at: number } | { t: 'move'; i: number; to: number };
type S = Pick<IceState, 'fish' | 'birds'>;
/** 펭귄이 미끄러져 갈 수 있는 얼음. 빈 곳과 다른 펭귄은 넘지 못한다 */
export function slides(s: S, from: number): number[] { const busy = new Set(s.birds.flat()), out: number[] = []; for (let d = 0; d < 6; d++) for (let q = step(from, d); q >= 0 && s.fish[q] && !busy.has(q); q = step(q, d)) out.push(q); return out; }
const say = (s: IceState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const ice: GameEngine<IceState, IceAction, IceState> = {
  create: (n, rng) => ({ fish: shuffle(CELLS.map((_, i) => (i < 30 ? 1 : i < 50 ? 2 : 3)), rng), birds: Array.from({ length: n }, () => []), score: Array(n).fill(0), tiles: Array(n).fill(0), turn: 0, phase: 'put', last: null, log: [], tick: 0, over: false }),
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a) {
    const n = s.score.length;
    if (s.phase === 'put') {
      if (a.t !== 'put' || !isInt(a.at, 0, CELLS.length - 1) || s.fish[a.at] !== 1 || s.birds.flat().includes(a.at)) return '물고기 한 마리짜리 빈 얼음에 놓아 주세요.';
      s.birds[p].push(a.at); s.last = { seat: p, from: null, to: a.at, fish: 0 }; s.turn = (p + 1) % n; if (s.birds.every((b) => b.length === COUNT[n])) s.phase = 'move'; else { s.tick++; return null; }
    } else {
      if (a.t !== 'move' || !isInt(a.i, 0, 3) || s.birds[p][a.i] === undefined || !slides(s, s.birds[p][a.i]).includes(a.to)) return '그 얼음으로는 갈 수 없어요.';
      const from = s.birds[p][a.i], f = s.fish[from]; s.fish[from] = 0; s.score[p] += f; s.tiles[p]++; s.birds[p][a.i] = a.to; s.last = { seat: p, from, to: a.to, fish: f }; say(s, `{${p}} 물고기 ${f}마리`); s.turn = (p + 1) % n;
    }
    for (let k = 0; k < n; k++) { const q = (s.turn + k) % n; if (s.birds[q].some((b) => slides(s, b).length)) { s.turn = q; s.tick++; return null; } }
    s.birds.forEach((b, i) => b.forEach((x) => { s.score[i] += s.fish[x]; s.tiles[i]++; })); s.over = true; s.tick++;
    return null;
  },
  view: (s) => s,
  bot(v, p, rng) {
    if (v.phase === 'put') { const busy = new Set(v.birds.flat()); let b = -1, top = -1; v.fish.forEach((f, i) => { if (f !== 1 || busy.has(i)) return; const sc = slides(v, i).reduce((a, q) => a + v.fish[q], 0) + rng() * 4; if (sc > top) { top = sc; b = i; } }); return { t: 'put', at: b }; }
    let best: IceAction | null = null, top = -Infinity; const mine = v.birds[p].map((b) => slides(v, b).length);
    v.birds[p].forEach((from, i) => { for (const to of slides(v, from)) {
      const fish = [...v.fish], birds = v.birds.map((b) => [...b]); fish[from] = 0; birds[p][i] = to; const s2 = { fish, birds }, free = slides(s2, to);
      let sc = v.fish[to] * 1.1 + Math.min(free.length, 8) * 0.22 + Math.max(0, ...free.map((q) => v.fish[q])) * 0.3 + (mine[i] <= 2 ? 0.8 : 0);
      birds.forEach((b, q) => { if (q !== p) b.forEach((x, k) => { const was = slides(v, v.birds[q][k]).length, now = slides(s2, x).length; sc += (was - now) * 0.12 + (was && !now ? 2 : 0); }); });
      sc += rng() * 0.5; if (sc > top) { top = sc; best = { t: 'move', i, to }; }
    } });
    return best!;
  },
  result(s) { if (!s.over) return null; const k = s.score.map((x, i) => x * 100 + s.tiles[i]), top = Math.max(...k); return { winners: k.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x) => `물고기 ${x}마리`) }; },
  botDelay: () => 1500,
};
