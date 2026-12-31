/** 바둑판 모양 2인 게임: 오목, 사목, 리버시 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt } from '../engine.ts';

export interface GridState {
  w: number; h: number;
  /** -1 빈칸, 0/1 좌석 */
  cells: number[];
  turn: number;
  last: number | null;
  /** 이긴 줄 */
  line: number[];
  winner: number | null;
  over: boolean;
  /** 리버시에서 둘 곳이 없어 건너뛴 좌석 */
  passed: number | null;
}
export type GridAction = { cell: number };

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
const inside = (s: GridState, x: number, y: number) => x >= 0 && y >= 0 && x < s.w && y < s.h;

function runThrough(s: GridState, cell: number, need: number): number[] | null {
  const who = s.cells[cell], x0 = cell % s.w, y0 = Math.floor(cell / s.w);
  for (const [dx, dy] of DIRS) {
    const run = [cell];
    for (const k of [1, -1]) {
      let x = x0 + dx * k, y = y0 + dy * k;
      while (inside(s, x, y) && s.cells[y * s.w + x] === who) { run.push(y * s.w + x); x += dx * k; y += dy * k; }
    }
    if (run.length >= need) return run;
  }
  return null;
}
const blank = (w: number, h: number): GridState =>
  ({ w, h, cells: Array(w * h).fill(-1), turn: 0, last: null, line: [], winner: null, over: false, passed: null });

/** 한 수로 열린 3을 둘 이상 만드는지. 다섯이 되면 괜찮다 */
export function doubleThree(s: GridState, cell: number, who: number): boolean {
  if (s.cells[cell] !== -1) return false;
  const x0 = cell % s.w, y0 = Math.floor(cell / s.w), get = (x: number, y: number) => (inside(s, x, y) ? s.cells[y * s.w + x] : -2);
  s.cells[cell] = who; let threes = 0;
  if (!runThrough(s, cell, 5)) for (const [dx, dy] of DIRS) {
    let open = false;
    // 빈칸 하나를 더 채우면 양끝이 빈 네 개가 되는 모양
    for (let k = -4; k <= 4 && !open; k++) {
      if (!k || get(x0 + dx * k, y0 + dy * k) !== -1) continue;
      const at = (j: number) => (j === k ? who : get(x0 + dx * j, y0 + dy * j)); let a = 0, b = 0; while (at(a - 1) === who) a--; while (at(b + 1) === who) b++;
      if (k >= a && k <= b && b - a === 3 && at(a - 1) === -1 && at(b + 1) === -1) open = true;
    }
    if (open) threes++;
  }
  s.cells[cell] = -1; return threes >= 2;
}
function lineGame(w: number, h: number, need: number, drop: boolean, bot: (v: GridState, seat: number, rng: Rng) => GridAction): GameEngine<GridState, GridAction, GridState> {
  return {
    create: () => blank(w, h),
    actors: (s) => (s.over ? [] : [s.turn]),
    act(s, seat, a) {
      if (!isInt(a?.cell, 0, w * h - 1)) return '잘못된 위치예요.';
      let cell = a.cell;
      if (drop) {
        const c = landing(s, cell % w);
        if (c === null) return '이 줄은 가득 찼어요.';
        cell = c;
      }
      if (s.cells[cell] !== -1) return '이미 돌이 있어요.';
      if (!drop && doubleThree(s, cell, seat)) return '3·3 자리예요. 열린 3을 한꺼번에 둘 만들 수 없어요.';
      s.cells[cell] = seat;
      s.last = cell;
      const run = runThrough(s, cell, need);
      if (run) { s.line = run; s.winner = seat; s.over = true; }
      else if (!s.cells.includes(-1)) s.over = true;
      else s.turn = 1 - seat;
      return null;
    },
    view: (s) => s,
    bot,
    result: (s) => (s.over ? { winners: s.winner === null ? [] : [s.winner] } : null),
  };
}

/** 사목: 0번 행이 맨 아래 */
export function landing(s: GridState, col: number): number | null {
  for (let y = 0; y < s.h; y++) if (s.cells[y * s.w + col] === -1) return y * s.w + col;
  return null;
}

// ── 오목 AI: 각 빈칸에 놓았을 때 생기는 줄 모양에 점수를 매긴다
function shapeScore(s: GridState, cell: number, who: number): number {
  const x0 = cell % s.w, y0 = Math.floor(cell / s.w);
  let total = 0, strong = 0;
  for (const [dx, dy] of DIRS) {
    let best = 0;
    // 이 칸을 포함하는 5칸 창을 모두 본다
    for (let off = -4; off <= 0; off++) {
      let mine = 1, ok = true;
      for (let k = 0; k < 5; k++) {
        const x = x0 + dx * (off + k), y = y0 + dy * (off + k);
        if (!inside(s, x, y)) { ok = false; break; }
        const c = s.cells[y * s.w + x];
        if (c === 1 - who) { ok = false; break; }
        if (c === who) mine++;
      }
      if (!ok) continue;
      best = Math.max(best, mine);
      total += [0, 1, 8, 60, 500, 100000][mine];
    }
    // 연속된 줄의 양끝이 열렸는지
    let run = 1, open = 0;
    for (const k of [1, -1]) {
      let x = x0 + dx * k, y = y0 + dy * k;
      while (inside(s, x, y) && s.cells[y * s.w + x] === who) { run++; x += dx * k; y += dy * k; }
      if (inside(s, x, y) && s.cells[y * s.w + x] === -1) open++;
    }
    if (run === 4 && open === 2) total += 12000;
    if (best === 4 || (run === 3 && open === 2)) strong++;
  }
  if (strong >= 2) total += 5000;
  return total;
}
function omokBot(v: GridState, seat: number, rng: Rng): GridAction {
  let best = -1, cell = Math.floor(v.cells.length / 2);
  for (let i = 0; i < v.cells.length; i++) {
    if (v.cells[i] !== -1) continue;
    const cx = Math.abs((i % v.w) - 7), cy = Math.abs(Math.floor(i / v.w) - 7);
    const score = shapeScore(v, i, seat) * 1.1 + shapeScore(v, i, 1 - seat) + (14 - cx - cy) * 0.5 + rng() * 4;
    if (score > best && !doubleThree(v, i, seat)) { best = score; cell = i; }
  }
  return { cell };
}

// ── 사목 AI: 알파베타
function c4Eval(s: GridState, who: number): number {
  let t = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) for (const [dx, dy] of DIRS) {
    if (!inside(s, x + dx * 3, y + dy * 3)) continue;
    let a = 0, b = 0;
    for (let k = 0; k < 4; k++) {
      const c = s.cells[(y + dy * k) * s.w + x + dx * k];
      if (c === who) a++; else if (c !== -1) b++;
    }
    if (!b) t += [0, 1, 5, 25, 0][a]; else if (!a) t -= [0, 1, 5, 25, 0][b];
  }
  return t;
}
const ORDER = [3, 2, 4, 1, 5, 0, 6];
function c4Search(s: GridState, who: number, depth: number, a: number, b: number): number {
  if (depth === 0) return c4Eval(s, who);
  let any = false;
  for (const col of ORDER) {
    const c = landing(s, col);
    if (c === null) continue;
    any = true;
    s.cells[c] = who;
    const v = runThrough(s, c, 4) ? 10000 + depth : -c4Search(s, 1 - who, depth - 1, -b, -a);
    s.cells[c] = -1;
    if (v > a) a = v;
    if (a >= b) break;
  }
  return any ? a : 0;
}
function c4Bot(v: GridState, seat: number, rng: Rng): GridAction {
  const s = { ...v, cells: [...v.cells] };
  let best = -Infinity, cell = 0;
  for (const col of ORDER) {
    const c = landing(s, col);
    if (c === null) continue;
    s.cells[c] = seat;
    const score = (runThrough(s, c, 4) ? 99999 : -c4Search(s, 1 - seat, 4, -Infinity, Infinity)) + rng() * 3;
    s.cells[c] = -1;
    if (score > best) { best = score; cell = c; }
  }
  return { cell };
}

export const omok = lineGame(15, 15, 5, false, omokBot);
export const connect4 = lineGame(7, 6, 4, true, c4Bot);

// ── 리버시
export function flips(s: GridState, cell: number, who: number): number[] {
  if (s.cells[cell] !== -1) return [];
  const out: number[] = [], x0 = cell % 8, y0 = Math.floor(cell / 8);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    if (!dx && !dy) continue;
    const run: number[] = [];
    let x = x0 + dx, y = y0 + dy;
    while (inside(s, x, y) && s.cells[y * 8 + x] === 1 - who) { run.push(y * 8 + x); x += dx; y += dy; }
    if (run.length && inside(s, x, y) && s.cells[y * 8 + x] === who) out.push(...run);
  }
  return out;
}
export const legalMoves = (s: GridState, who: number) => s.cells.map((_, i) => i).filter((i) => flips(s, i, who).length > 0);
export const countOf = (s: GridState, who: number) => s.cells.filter((c) => c === who).length;

const corner = [0, 7, 56, 63];
function cellWeight(s: GridState, i: number): number {
  const x = i % 8, y = Math.floor(i / 8), ex = Math.min(x, 7 - x), ey = Math.min(y, 7 - y);
  if (ex + ey === 0) return 100;
  if (ex <= 1 && ey <= 1) {
    const c = corner[(x > 3 ? 1 : 0) + (y > 3 ? 2 : 0)];
    return s.cells[c] === -1 ? (ex === 1 && ey === 1 ? -45 : -20) : 5;
  }
  return ex === 0 || ey === 0 ? 10 : 0;
}
export const reversi: GameEngine<GridState, GridAction, GridState> = {
  create() {
    const s = blank(8, 8);
    s.cells[27] = s.cells[36] = 1;
    s.cells[28] = s.cells[35] = 0;
    return s;
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, seat, a) {
    if (!isInt(a?.cell, 0, 63)) return '잘못된 위치예요.';
    const f = flips(s, a.cell, seat);
    if (!f.length) return '상대 돌을 끼울 수 있는 곳에만 놓을 수 있어요.';
    for (const c of [a.cell, ...f]) s.cells[c] = seat;
    s.last = a.cell;
    s.passed = null;
    if (legalMoves(s, 1 - seat).length) s.turn = 1 - seat;
    else if (legalMoves(s, seat).length) s.passed = 1 - seat;
    else {
      s.over = true;
      const d = countOf(s, 0) - countOf(s, 1);
      s.winner = d === 0 ? null : d > 0 ? 0 : 1;
    }
    return null;
  },
  view: (s) => s,
  bot(v, seat, rng) {
    let best = -Infinity, cell = 0;
    for (const i of legalMoves(v, seat)) {
      const n: GridState = { ...v, cells: [...v.cells] };
      const f = flips(v, i, seat);
      for (const c of [i, ...f]) n.cells[c] = seat;
      const replies = legalMoves(n, 1 - seat);
      const worst = replies.length ? Math.max(...replies.map((r) => cellWeight(n, r))) : -30;
      const late = v.cells.filter((c) => c === -1).length < 12;
      const score = cellWeight(v, i) - worst * 0.8 - replies.length * 2 + f.length * (late ? 4 : -0.5) + rng() * 2;
      if (score > best) { best = score; cell = i; }
    }
    return { cell };
  },
  result: (s) => (s.over ? { winners: s.winner === null ? [] : [s.winner], notes: [0, 1].map((w) => `${countOf(s, w)}개`) } : null),
};
