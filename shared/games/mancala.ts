/** 만칼라: 내 구멍의 돌을 집어 한 칸에 하나씩 뿌린다. 0~5와 6은 첫 사람, 7~12와 13은 둘째 사람 것 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';

export interface MancalaState { b: number[]; turn: number; last: { seat: number; from: number; path: number[]; took: number[] | null; again: boolean } | null; count: number; log: string[]; over: boolean }
export type MancalaAction = { t: 'sow'; pit: number };
export const store = (p: number) => (p ? 13 : 6), home = (p: number) => (p ? 7 : 0);
export const pitsOf = (b: number[], p: number) => [0, 1, 2, 3, 4, 5].map((k) => home(p) + k).filter((i) => b[i] > 0);
/** 판을 바꾸고 무슨 일이 있었는지 돌려준다 */
export function sow(b: number[], p: number, pit: number) {
  let n = b[pit], i = pit; b[pit] = 0; const path: number[] = [];
  while (n) { i = (i + 1) % 14; if (i === store(1 - p)) continue; b[i]++; n--; path.push(i); }
  let took: number[] | null = null; const opp = 12 - i;
  if (i !== store(p) && i >= home(p) && i < home(p) + 6 && b[i] === 1 && b[opp] > 0) { took = [i, opp]; b[store(p)] += b[opp] + 1; b[i] = b[opp] = 0; }
  const again = i === store(p); let over = false;
  if (!pitsOf(b, 0).length || !pitsOf(b, 1).length) { over = true; for (const q of [0, 1]) for (let k = 0; k < 6; k++) { b[store(q)] += b[home(q) + k]; b[home(q) + k] = 0; } }
  return { path, took, again, over };
}
function search(b: number[], turn: number, me: number, d: number, a: number, z: number): number {
  const val = () => b[store(me)] - b[store(1 - me)]; if (!d) return val();
  const M = pitsOf(b, turn).sort((x, y) => Number((y + b[y]) % 13 === store(turn)) - Number((x + b[x]) % 13 === store(turn)));
  if (!M.length) return val();
  for (const m of M) { const c = [...b], r = sow(c, turn, m), v = r.over ? (c[store(me)] - c[store(1 - me)]) * 3 : search(c, r.again ? turn : 1 - turn, me, d - 1, a, z); if (turn === me) { if (v > a) a = v; } else if (v < z) z = v; if (a >= z) break; }
  return turn === me ? a : z;
}
export const mancala: GameEngine<MancalaState, MancalaAction, MancalaState> = {
  create: (_n, rng) => ({ b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: rng() < 0.5 ? 0 : 1, last: null, count: 0, log: [], over: false }),
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a) {
    if (a.t !== 'sow' || !isInt(a.pit, home(p), home(p) + 5)) return '내 쪽 구멍을 골라 주세요.';
    if (!s.b[a.pit]) return '돌이 없는 구멍이에요.';
    const n = s.b[a.pit], before = s.b[store(p)], mine = a.pit - home(p) + 1;
    const r = sow(s.b, p, a.pit); s.last = { seat: p, from: a.pit, path: r.path, took: r.took, again: r.again }; s.count++; s.over = r.over;
    s.log = [...s.log.slice(-298), `{${p}} ${mine}번 구멍의 돌 ${n}개를 뿌렸어요.${r.took ? ` 맞은편 돌을 잡았어요! 창고 +${s.b[store(p)] - before}` : r.again && !r.over ? ' 창고에서 끝나 한 번 더!' : ''}`, ...(r.over ? ['한쪽 구멍이 모두 비어 끝났어요. 남은 돌은 그쪽 주인의 것이 돼요.'] : [])];
    if (!r.again) s.turn = 1 - p; return null;
  },
  view: (s) => s,
  bot(v, p, rng) { let best = -1, top = -Infinity; for (const m of pitsOf(v.b, p)) { const c = [...v.b], r = sow(c, p, m), x = (r.over ? (c[store(p)] - c[store(1 - p)]) * 3 : search(c, r.again ? p : 1 - p, p, 6, -999, 999)) + rng() * 1.6; if (x > top) { top = x; best = m; } } return { t: 'sow', pit: best }; },
  result(s) { if (!s.over) return null; const a = s.b[6], b = s.b[13]; return { winners: a === b ? [] : [a > b ? 0 : 1], notes: [`돌 ${a}개`, `돌 ${b}개`] }; },
  botDelay: (v) => 1100 + (v.last?.path.length ?? 0) * 170,
};
