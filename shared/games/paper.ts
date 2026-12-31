/** 블록 영토: 내 블록끼리 모서리만 닿게 이어 놓는다 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';

const RAW = ['1', '11', '111', '11/10', '1111', '111/100', '111/010', '110/011', '11/11', '11111', '1111/1000', '1110/0011', '111/110', '111/101', '1111/0100', '111/010/010', '100/100/111', '110/011/001', '110/010/011', '010/111/010', '011/110/010'];
export type Cell = [number, number];
const norm = (c: Cell[]): Cell[] => { const x0 = Math.min(...c.map((q) => q[0])), y0 = Math.min(...c.map((q) => q[1])); return c.map(([x, y]): Cell => [x - x0, y - y0]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
export const PIECES: Cell[][] = RAW.map((r) => norm(r.split('/').flatMap((l, y) => [...l].flatMap((c, x): Cell[] => (c === '1' ? [[x, y]] : [])))));
/** o: 0~3 돌리기, 4를 더하면 뒤집기 */
export const shape = (piece: number, o: number): Cell[] => { let c = PIECES[piece]; if (o >= 4) c = c.map(([x, y]): Cell => [-x, y]); for (let k = 0; k < o % 4; k++) c = c.map(([x, y]): Cell => [-y, x]); return norm(c); };
const ORIENT: number[][] = PIECES.map((_, i) => { const seen = new Set<string>(), out: number[] = []; for (let o = 0; o < 8; o++) { const k = shape(i, o).join(';'); if (!seen.has(k)) { seen.add(k); out.push(o); } } return out; });
const SHAPES: Cell[][][] = PIECES.map((_, i) => Array.from({ length: 8 }, (_, o) => shape(i, o)));
export const SIZES: Record<number, number> = { 2: 14, 3: 20, 4: 20 };
export interface PaperState { size: number; board: number[]; /** 색마다 남은 블록. 셋이 하면 네 번째 색은 함께 쓴다 */ left: number[][]; out: boolean[]; /** 지금 놓는 색과 그 색을 맡은 사람 */ color: number; turn: number; shared: number; bonus: number[]; players: number; last: { seat: number; cells: number[] } | null; log: string[]; tick: number; over: boolean }
export type PaperAction = { t: 'place'; piece: number; o: number; x: number; y: number };
/** 색마다 시작하는 칸. 네 색이면 네 귀퉁이, 둘이면 안쪽 두 점 */
export const corner = (n: number, size: number, p: number) => { const e = size - 1, c = [[0, e], [0, 0], [e, 0], [e, e]]; const [x, y] = n === 2 ? [[4, 9], [9, 4]][p] : c[p]; return y * size + x; };
type B = Pick<PaperState, 'size' | 'board' | 'left'>;
const at = (s: B, x: number, y: number) => (x < 0 || y < 0 || x >= s.size || y >= s.size ? -2 : s.board[y * s.size + x]);
export function placeError(s: B, p: number, piece: number, o: number, x: number, y: number): string | null {
  const cells = SHAPES[piece][o]; let touch = false; const home = corner(s.left.length, s.size, p), first = s.board[home] !== p;
  for (const [a, b] of cells) {
    const X = x + a, Y = y + b, v = at(s, X, Y);
    if (v === -2) return '판 밖으로 나가요.';
    if (v !== -1) return '다른 블록과 겹쳐요.';
    if (at(s, X + 1, Y) === p || at(s, X - 1, Y) === p || at(s, X, Y + 1) === p || at(s, X, Y - 1) === p) return '내 블록과 변이 닿으면 안 돼요.';
    if (first ? Y * s.size + X === home : at(s, X + 1, Y + 1) === p || at(s, X - 1, Y - 1) === p || at(s, X + 1, Y - 1) === p || at(s, X - 1, Y + 1) === p) touch = true;
  }
  return touch ? null : first ? '첫 블록은 색 점이 있는 칸을 덮어야 해요.' : '내 블록과 모서리가 닿아야 해요.';
}
/** 이어 붙일 수 있는 귀퉁이 칸 */
export function anchors(s: B, p: number): Cell[] {
  const home = corner(s.left.length, s.size, p); if (s.board[home] !== p) return s.board[home] === -1 ? [[home % s.size, Math.floor(home / s.size)]] : [];
  const out: Cell[] = [];
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) if (at(s, x, y) === -1 && (at(s, x + 1, y + 1) === p || at(s, x - 1, y - 1) === p || at(s, x + 1, y - 1) === p || at(s, x - 1, y + 1) === p) && at(s, x + 1, y) !== p && at(s, x - 1, y) !== p && at(s, x, y + 1) !== p && at(s, x, y - 1) !== p) out.push([x, y]);
  return out;
}
/** 놓을 수 있는 수를 돌며 f를 부른다. f가 true를 돌려주면 멈춘다 */
export function eachMove(s: B, p: number, pieces: number[], f: (m: { piece: number; o: number; x: number; y: number }) => boolean | void) {
  const as = anchors(s, p);
  for (const piece of pieces) for (const o of ORIENT[piece]) { const seen = new Set<number>(); for (const [ax, ay] of as) for (const [a, b] of SHAPES[piece][o]) { const x = ax - a, y = ay - b, k = (y + 5) * 64 + x + 5; if (seen.has(k)) continue; seen.add(k); if (!placeError(s, p, piece, o, x, y) && f({ piece, o, x, y })) return; } }
}
export const canMove = (s: B, p: number) => { let ok = false; eachMove(s, p, s.left[p], () => (ok = true)); return ok; };
/** 남은 칸마다 1점을 잃고, 다 놓으면 15점(마지막이 한 칸짜리면 20점) */
export const scoreOf = (s: { left: number[][]; bonus: number[] }, p: number) => s.bonus[p] - s.left[p].reduce((a, i) => a + PIECES[i].length, 0);
/** 색 c를 놓을 사람 */
const holder = (s: PaperState, c: number) => (c < s.players ? c : s.shared % s.players);
const say = (s: PaperState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const paper: GameEngine<PaperState, PaperAction, PaperState> = {
  create: (n) => ({ size: SIZES[n], board: Array(SIZES[n] ** 2).fill(-1), left: Array.from({ length: n === 3 ? 4 : n }, () => PIECES.map((_, i) => i)), out: Array(n === 3 ? 4 : n).fill(false), color: 0, turn: 0, shared: 0, bonus: Array(n === 3 ? 4 : n).fill(0), players: n, last: null, log: [], tick: 0, over: false }),
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, who, a) {
    const p = s.color;
    if (a.t !== 'place' || !s.left[p].includes(a.piece) || !isInt(a.o, 0, 7) || !isInt(a.x, 0, s.size) || !isInt(a.y, 0, s.size)) return '놓을 블록을 골라 주세요.';
    const e = placeError(s, p, a.piece, a.o, a.x, a.y); if (e) return e;
    const cells = SHAPES[a.piece][a.o].map(([x, y]) => (a.y + y) * s.size + a.x + x);
    for (const c of cells) s.board[c] = p;
    s.left[p] = s.left[p].filter((x) => x !== a.piece); s.last = { seat: p, cells }; say(s, `{${who}} ${p >= s.players ? '함께 쓰는 색으로 ' : ''}${cells.length}칸 블록을 놓았어요.`);
    if (!s.left[p].length) { s.bonus[p] = cells.length === 1 ? 20 : 15; say(s, `{${who}} 블록을 모두 놓았어요! +${s.bonus[p]}점`); }
    if (p >= s.players) s.shared++;
    const n = s.left.length; let q = p;
    for (let k = 0; k < n; k++) { q = (q + 1) % n; if (s.out[q]) continue; if (canMove(s, q)) { s.color = q; s.turn = holder(s, q); s.tick++; return null; } s.out[q] = true; say(s, q < s.players ? `{${q}} ${s.left[q].length ? '더 놓을 자리가 없어 ' : ''}마쳤어요.` : '함께 쓰는 색은 더 놓을 자리가 없어요.'); }
    s.over = true; s.tick++;
    return null;
  },
  view: (s) => s,
  bot(v, _seat, rng) {
    const p = v.color; let best: PaperAction | null = null, top = -Infinity; const mid = (v.size - 1) / 2, early = v.left[p].length > 14, big = [...v.left[p]].sort((a, b) => PIECES[b].length - PIECES[a].length);
    // 큰 것부터 보고, 놓을 수 있는 크기가 나오면 그 크기 안에서 고른다
    for (const len of [5, 4, 3, 2, 1]) {
      const pool = big.filter((i) => PIECES[i].length === len); if (!pool.length) continue; let seen = 0;
      eachMove(v, p, pool, (m) => {
        if (seen++ && rng() < 0.5) return;
        let sc = rng() * 0.8; const cells = SHAPES[m.piece][m.o];
        for (const [a, b] of cells) { const x = m.x + a, y = m.y + b; if (early) sc -= (Math.abs(x - mid) + Math.abs(y - mid)) * 0.05; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const w = at(v, x + dx, y + dy); if (w === -1) sc += 0.18; } for (const [dx, dy] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) if (at(v, x + dx, y + dy) >= 0) sc += 0.22; }
        if (sc > top) { top = sc; best = { t: 'place', ...m }; }
      });
      if (best) break;
    }
    return best!;
  },
  result(s) { if (!s.over) return null; const n = s.left.slice(0, s.players).map((_, i) => scoreOf(s, i)), top = Math.max(...n); return { winners: n.flatMap((x, i) => (x === top ? [i] : [])), notes: n.map((x) => `${x}점`) }; },
  botDelay: () => 1500,
};
