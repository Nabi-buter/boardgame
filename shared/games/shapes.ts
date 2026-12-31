/** 도형 파티: 색이 같거나 모양이 같은 도형을 한 줄로 잇는다 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const SHAPE_NAME = ['동그라미', '네모', '세모', '별', '하트', '꽃'], TONE_NAME = ['빨강', '주황', '노랑', '초록', '파랑', '보라'], HAND = 6, BONUS = 6;
/** 타일 0~107: 색 = %6, 모양 = /6 %6, 세 벌 */
export const toneOf = (t: number) => t % 6, shapeOf = (t: number) => Math.floor(t / 6) % 6;
export interface Laid { id: number; x: number; y: number }
export interface ShapesState { hands: number[][]; bag: number[]; board: Laid[]; score: number[]; turn: number; idle: number; last: { seat: number; ids: number[]; points: number } | null; log: string[]; tick: number; over: boolean }
export interface ShapesView extends Omit<ShapesState, 'hands' | 'bag'> { hand: number[]; counts: number[]; bag: number }
export type ShapesAction = { t: 'place'; tiles: Laid[] } | { t: 'swap'; ids: number[] };
const K = (x: number, y: number) => x * 1000 + y;
export const gridOf = (b: Laid[]) => new Map(b.map((t) => [K(t.x, t.y), t.id]));
function line(g: Map<number, number>, x: number, y: number, dx: number, dy: number) { let a = x, b = y; while (g.has(K(a - dx, b - dy))) { a -= dx; b -= dy; } const out: number[] = []; for (; g.has(K(a, b)); a += dx, b += dy) out.push(g.get(K(a, b))!); return out; }
const good = (l: number[]) => { if (l.length < 2) return true; if (l.length > 6) return false; const c = new Set(l.map(toneOf)), s = new Set(l.map(shapeOf)); return (c.size === 1 && s.size === l.length) || (s.size === 1 && c.size === l.length); };
export function placeError(board: Laid[], tiles: Laid[]): string | null {
  if (!tiles.length) return '도형을 놓아 주세요.';
  const g = gridOf(board);
  for (const t of tiles) { if (g.has(K(t.x, t.y))) return '이미 도형이 있는 칸이에요.'; g.set(K(t.x, t.y), t.id); }
  return check(g, board.length > 0, tiles);
}
/** g에는 tiles까지 이미 들어 있다 */
function check(g: Map<number, number>, started: boolean, tiles: Laid[]): string | null {
  const sx = tiles.every((t) => t.x === tiles[0].x), sy = tiles.every((t) => t.y === tiles[0].y); if (!sx && !sy) return '한 줄로만 놓을 수 있어요.';
  if (tiles.length > 1) { const v = tiles.map((t) => (sx ? t.y : t.x)), lo = Math.min(...v), hi = Math.max(...v); for (let k = lo; k <= hi; k++) if (!g.has(sx ? K(tiles[0].x, k) : K(k, tiles[0].y))) return '사이가 비면 안 돼요.'; }
  if (started && !tiles.some((t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const q = g.get(K(t.x + a, t.y + b)); return q !== undefined && !tiles.some((x) => x.id === q); }))) return '놓여 있는 도형에 이어야 해요.';
  for (const t of tiles) if (!good(line(g, t.x, t.y, 1, 0)) || !good(line(g, t.x, t.y, 0, 1))) return '한 줄은 색만 같거나 모양만 같아야 하고, 똑같은 도형은 안 돼요.';
  return null;
}
export function scoreOf(board: Laid[], tiles: Laid[]) {
  const g = gridOf([...board, ...tiles]), one = (l: number[]) => (l.length < 2 ? 0 : l.length + (l.length === 6 ? BONUS : 0));
  if (tiles.length === 1) return one(line(g, tiles[0].x, tiles[0].y, 1, 0)) + one(line(g, tiles[0].x, tiles[0].y, 0, 1)) || 1;
  const col = tiles[0].x === tiles[1].x, [a, b, c, d] = col ? [0, 1, 1, 0] : [1, 0, 0, 1]; return one(line(g, tiles[0].x, tiles[0].y, a, b)) + tiles.reduce((n, t) => n + one(line(g, t.x, t.y, c, d)), 0);
}
/** 이미 놓은 laid에 이어 id를 놓을 수 있는 칸 */
export function spotsFor(board: Laid[], laid: Laid[], id: number, g = gridOf([...board, ...laid])): { x: number; y: number }[] {
  if (!g.size) return [{ x: 0, y: 0 }];
  const cells = new Map<number, { x: number; y: number }>(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if (laid.length) { const { x, y } = laid[0]; for (const [a, b] of D) { if (laid.length > 1 && (laid[1].x === x ? a : b)) continue; let k = 1; while (g.has(K(x + a * k, y + b * k))) k++; cells.set(K(x + a * k, y + b * k), { x: x + a * k, y: y + b * k }); } }
  else for (const t of board) for (const [a, b] of D) { const x = t.x + a, y = t.y + b, k = K(x, y); if (!g.has(k)) cells.set(k, { x, y }); }
  return [...cells].flatMap(([k, c]) => { g.set(k, id); const ok = !check(g, board.length > 0, [...laid, { id, ...c }]); g.delete(k); return ok ? [c] : []; });
}
export function bestMove(board: Laid[], hand: number[], rng: () => number): { tiles: Laid[]; points: number } | null {
  let best: { tiles: Laid[]; points: number } | null = null, top = 0, budget = 1500;
  const go = (laid: Laid[], rest: number[]) => { for (const id of rest) for (const s of spotsFor(board, laid, id)) { if (budget-- < 0) return; const tiles = [...laid, { id, ...s }], points = scoreOf(board, tiles), v = points + rng() * 0.4; if (v > top) { top = v; best = { tiles, points }; } if (tiles.length < 6) go(tiles, rest.filter((x) => x !== id && !(toneOf(x) === toneOf(id) && shapeOf(x) === shapeOf(id)))); } };
  go([], hand); return best;
}
const say = (s: ShapesState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const shapes: GameEngine<ShapesState, ShapesAction, ShapesView> = {
  create(n, rng) { const bag = shuffle(Array.from({ length: 108 }, (_, i) => i), rng); const hands = Array.from({ length: n }, () => bag.splice(0, HAND)), size = hands.map((h) => Math.max(...[toneOf, shapeOf].flatMap((f, k) => [0, 1, 2, 3, 4, 5].map((v) => new Set(h.filter((t) => f(t) === v).map(k ? toneOf : shapeOf)).size)))), first = size.indexOf(Math.max(...size));
    return { hands, bag, board: [], score: Array(n).fill(0), turn: first, idle: 0, last: null, log: [`{${first}} 한 줄로 가장 많이(${size[first]}개) 낼 수 있어서 먼저 시작해요.`], tick: 0, over: false }; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    const hand = s.hands[p];
    if (a.t === 'place') {
      if (!Array.isArray(a.tiles) || a.tiles.length > 6 || new Set(a.tiles.map((t) => t?.id)).size !== a.tiles.length || !a.tiles.every((t) => t && hand.includes(t.id) && isInt(t.x, -110, 110) && isInt(t.y, -110, 110))) return '손에 있는 도형만 놓을 수 있어요.';
      const tiles = a.tiles.map(({ id, x, y }) => ({ id, x, y })), e = placeError(s.board, tiles); if (e) return e;
      const points = scoreOf(s.board, tiles); s.board.push(...tiles); s.score[p] += points; s.hands[p] = hand.filter((t) => !tiles.some((x) => x.id === t)); s.hands[p].push(...s.bag.splice(0, HAND - s.hands[p].length));
      s.last = { seat: p, ids: tiles.map((t) => t.id), points }; s.idle = 0; say(s, `{${p}} 도형 ${tiles.length}개, +${points}점`);
      if (!s.hands[p].length) { s.score[p] += 6; s.over = true; say(s, `{${p}} 손을 모두 비웠어요! (+6점)`); }
    } else if (a.t === 'swap') {
      if (!Array.isArray(a.ids) || new Set(a.ids).size !== a.ids.length || !a.ids.every((x) => hand.includes(x))) return '바꿀 도형을 골라 주세요.';
      if (a.ids.length > s.bag.length) return '주머니에 남은 도형이 모자라요.';
      if (!a.ids.length && s.bag.length) return '바꿀 도형을 골라 주세요.';
      s.hands[p] = [...hand.filter((x) => !a.ids.includes(x)), ...s.bag.splice(0, a.ids.length)]; s.bag = shuffle([...s.bag, ...a.ids], rng); s.last = null; s.idle++; say(s, a.ids.length ? `{${p}} 도형 ${a.ids.length}개를 바꿨어요.` : `{${p}} 넘겼어요.`);
      if (s.idle >= s.score.length * 2) s.over = true;
    } else return '잘못된 요청이에요.';
    s.turn = (p + 1) % s.score.length; s.tick++;
    return null;
  },
  view: ({ hands, bag, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), bag: bag.length }),
  bot(v, _p, rng) { const m = bestMove(v.board, v.hand, rng); return m ? { t: 'place', tiles: m.tiles } : { t: 'swap', ids: v.hand.slice(0, v.bag) }; },
  result(s) { if (!s.over) return null; const top = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x) => `${x}점`) }; },
  botDelay: () => 1700,
};
