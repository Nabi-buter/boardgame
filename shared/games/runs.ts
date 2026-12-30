/** 숫자 잇기: 숫자 타일을 줄과 묶음으로 내려놓는 러미 계열 게임 */
import type { GameEngine } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const JOKER = 104, TILES = 106, OPEN = 30;
export const tileNum = (t: number) => (t >= JOKER ? 0 : (t % 13) + 1);
export const tileColor = (t: number) => (t >= JOKER ? 4 : Math.floor((t % 52) / 13));
/** 올바른 묶음이면 점수, 아니면 0 */
export function setValue(ts: number[]): number {
  if (ts.length < 3 || ts.length > 13) return 0;
  const real = ts.filter((t) => t < JOKER), nums = real.map(tileNum), cols = real.map(tileColor);
  if (!real.length) return 0;
  if (ts.length <= 4 && new Set(nums).size === 1 && new Set(cols).size === cols.length) return nums[0] * ts.length;
  const lo = Math.min(...nums), hi = Math.max(...nums), n = ts.length;
  if (new Set(cols).size !== 1 || new Set(nums).size !== nums.length || hi - lo + 1 > n) return 0;
  const start = Math.min(lo, 14 - n);
  return ((start + start + n - 1) * n) / 2;
}
/** 보기 좋은 순서로 */
export function arrange(ts: number[]): number[] {
  const real = ts.filter((t) => t < JOKER).sort((a, b) => tileNum(a) - tileNum(b) || tileColor(a) - tileColor(b)), jk = ts.filter((t) => t >= JOKER);
  if (!jk.length || !setValue(ts) || real.length < 1 || new Set(real.map(tileNum)).size === 1) return [...real, ...jk];
  const start = Math.min(tileNum(real[0]), 14 - ts.length);
  return ts.map((_, i) => real.find((t) => tileNum(t) === start + i) ?? jk.pop()!);
}
export interface RunsState { hands: number[][]; pool: number[]; table: number[][]; opened: boolean[]; turn: number; passes: number; log: string[]; tick: number; drew: number }
export interface RunsView { hand: number[]; counts: number[]; pool: number; table: number[][]; opened: boolean[]; turn: number; log: string[]; tick: number }
export type RunsAction = { t: 'draw' } | { t: 'play'; sets: number[][] };
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

/** 확정할 수 있는 배치인지. 문제가 있으면 이유 */
export function checkPlay(table: number[][], hand: number[], opened: boolean, sets: number[][]): string | null {
  const flat = sets.flat(), old = table.flat();
  if (new Set(flat).size !== flat.length || !old.every((t) => flat.includes(t))) return '테이블에 있던 타일은 모두 테이블에 남아야 해요.';
  const added = flat.filter((t) => !old.includes(t));
  if (!added.length) return '손에서 한 장 이상 내려놓아야 해요.';
  if (!added.every((t) => hand.includes(t))) return '내 타일이 아니에요.';
  if (sets.some((s) => !setValue(s))) return '아직 완성되지 않은 묶음이 있어요.';
  if (!opened) {
    if (!table.every((s) => sets.some((x) => same(s, x)))) return `첫 등록 전에는 테이블 타일을 건드릴 수 없어요.`;
    const sum = sets.filter((x) => !table.some((s) => same(s, x))).reduce((a, x) => a + setValue(x), 0);
    if (sum < OPEN) return `첫 등록은 합이 ${OPEN} 이상이어야 해요. (지금 ${sum})`;
  }
  return null;
}
/** 손에서 만들 수 있는 묶음을 큰 것부터 겹치지 않게 고른다 */
function melds(hand: number[], jokers: boolean): number[][] {
  const out: number[][] = [], jk = jokers ? hand.filter((t) => t >= JOKER) : [];
  let left = hand.filter((t) => t < JOKER);
  for (;;) {
    let best: number[] = [];
    const jn = jk.length ? 1 : 0;
    const at = (c: number, n: number) => left.find((t) => tileColor(t) === c && tileNum(t) === n);
    for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) {
      const run: number[] = []; let used = 0;
      for (let k = n; k <= 13; k++) { const t = at(c, k); if (t !== undefined) run.push(t); else if (used < jn && at(c, k + 1) !== undefined) { run.push(jk[0]); used++; } else break; }
      if (run.length === 2 && used < jn) run.push(jk[0]);
      if (run.length >= 3 && setValue(run) && setValue(run) > (best.length ? setValue(best) : 0)) best = run;
    }
    for (let n = 1; n <= 13; n++) { const g = [0, 1, 2, 3].flatMap((c) => at(c, n) ?? []); if (g.length === 2 && jn) g.push(jk[0]); if (g.length >= 3 && setValue(g) > (best.length ? setValue(best) : 0)) best = g; }
    if (!best.length) return out;
    out.push(best);
    left = left.filter((t) => !best.includes(t));
    for (const t of best) if (t >= JOKER) jk.splice(jk.indexOf(t), 1);
  }
}
export function suggest(v: { hand: number[]; table: number[][]; opened: boolean }): number[][] | null {
  for (const j of [false, true]) {
    if (j && v.opened && v.hand.length > 7) break;
    const add = melds(v.hand, j), sets = [...v.table.map((s) => [...s]), ...add];
    if (v.opened) {
      let more = true;
      while (more) { more = false; for (const t of v.hand) if ((t < JOKER || v.hand.length <= 4) && !sets.some((s) => s.includes(t))) { const s = sets.find((x) => setValue([...x, t])); if (s) { s.push(t); more = true; } } }
    }
    if (!checkPlay(v.table, v.hand, v.opened, sets)) return sets.map(arrange);
  }
  return null;
}
const say = (s: RunsState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const runs: GameEngine<RunsState, RunsAction, RunsView> = {
  create(n, rng) {
    const pool = shuffle(Array.from({ length: TILES }, (_, i) => i), rng);
    return { hands: Array.from({ length: n }, () => pool.splice(0, 14)), pool, table: [], opened: Array(n).fill(false), turn: 0, passes: 0, log: [], tick: 0, drew: -1 };
  },
  actors: (s) => (runs.result(s) ? [] : [s.turn]),
  act(s, p, a) {
    if (a.t === 'draw') {
      if (s.pool.length) { s.hands[p].push(s.pool.pop()!); s.passes = 0; say(s, `{${p}} 타일을 한 장 가져왔어요.`); }
      else { s.passes++; say(s, `{${p}} 넘겼어요.`); }
    } else if (a.t === 'play' && Array.isArray(a.sets) && a.sets.length <= 60 && a.sets.every((x) => Array.isArray(x) && x.length <= 13 && x.every((t) => Number.isInteger(t)))) {
      const err = checkPlay(s.table, s.hands[p], s.opened[p], a.sets);
      if (err) return err;
      const before = s.hands[p].length, used = a.sets.flat();
      s.hands[p] = s.hands[p].filter((t) => !used.includes(t));
      s.table = a.sets.map(arrange); s.passes = 0;
      say(s, `{${p}} ${before - s.hands[p].length}장 내려놓았어요${s.opened[p] ? '.' : ' (첫 등록!)'}`);
      s.opened[p] = true;
    } else return '잘못된 요청이에요.';
    s.turn = (s.turn + 1) % s.hands.length; s.tick++;
    return null;
  },
  view: (s, seat) => ({ hand: seat === null ? [] : s.hands[seat], counts: s.hands.map((h) => h.length), pool: s.pool.length, table: s.table, opened: s.opened, turn: s.turn, log: s.log, tick: s.tick }),
  bot(v, p) { const sets = suggest({ hand: v.hand, table: v.table, opened: v.opened[p] }); return sets ? { t: 'play', sets } : { t: 'draw' }; },
  result(s) {
    const out = s.hands.findIndex((h) => !h.length);
    if (out < 0 && s.passes < s.hands.length) return null;
    const sum = s.hands.map((h) => h.reduce((a, t) => a + (t >= JOKER ? 30 : tileNum(t)), 0)), lo = Math.min(...sum);
    return { winners: sum.flatMap((x, i) => (x === lo ? [i] : [])), notes: sum.map((x) => (x ? `남은 숫자 합 ${x}` : '모두 털었어요')) };
  },
  botDelay: () => 1800,
};
