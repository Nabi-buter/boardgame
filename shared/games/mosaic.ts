/** 궁전의 타일: 접시에서 같은 무늬 타일을 모두 가져와 궁전 벽을 채운다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const GLASS = ['파랑', '노랑', '빨강', '검정', '하늘'], FLOOR = [-1, -1, -2, -2, -2, -3, -3];
/** 벽 r줄 c칸의 색 */
export const wallColor = (r: number, c: number) => (c - r + 5) % 5, wallCol = (r: number, color: number) => (color + r) % 5;
export interface MosaicState { plates: number[][]; middle: number[]; /** 가운데의 시작 표시 */ first: boolean; rows: { color: number; n: number }[][]; wall: boolean[][][]; floor: number[]; score: number[]; bag: number[]; box: number[]; turn: number; starter: number; round: number; gain: number[]; last: { seat: number; from: number; color: number; row: number } | null; log: string[]; tick: number; over: boolean }
export type MosaicAction = { t: 'take'; from: number; color: number; row: number };
export interface MosaicView extends Omit<MosaicState, 'bag' | 'box'> { bag: number }
type W = Pick<MosaicState, 'rows' | 'wall'>;
export const rowError = (v: W, p: number, row: number, color: number) => (row === 5 ? null : v.rows[p][row].n && v.rows[p][row].color !== color ? '그 줄에는 다른 색이 있어요.' : v.rows[p][row].n > row ? '그 줄은 가득 찼어요.' : v.wall[p][row][wallCol(row, color)] ? '그 줄 벽에 이미 있는 색이에요.' : null);
export const placeScore = (w: boolean[][], r: number, c: number) => { const run = (dr: number, dc: number) => { let n = 0; for (let k = 1; w[r + dr * k]?.[c + dc * k]; k++) n++; return n; }; const h = run(0, 1) + run(0, -1) + 1, v = run(1, 0) + run(-1, 0) + 1; return (h > 1 ? h : 0) + (v > 1 ? v : 0) || 1; };
const lost = (n: number) => FLOOR.slice(0, n).reduce((a, b) => a + b, 0);
const say = (s: MosaicState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function fill(s: MosaicState, rng: Rng) { s.plates = s.plates.map(() => { const p: number[] = []; for (let k = 0; k < 4; k++) { if (!s.bag.length) { s.bag = shuffle(s.box, rng); s.box = []; } if (s.bag.length) p.push(s.bag.pop()!); } return p.sort(); }); s.middle = []; s.first = true; }
function settle(s: MosaicState, rng: Rng) {
  s.gain = s.score.map((_, p) => {
    let g = 0; s.rows[p].forEach((q, r) => { if (q.n === r + 1) { const c = wallCol(r, q.color); s.wall[p][r][c] = true; g += placeScore(s.wall[p], r, c); for (let k = 0; k < r; k++) s.box.push(q.color); s.rows[p][r] = { color: 0, n: 0 }; } });
    g += lost(s.floor[p]); s.floor[p] = 0; const b = s.score[p]; s.score[p] = Math.max(0, b + g); return s.score[p] - b;
  });
  say(s, `${s.round}라운드 점수: ${s.gain.map((g, i) => `{${i}} ${g >= 0 ? '+' : ''}${g}`).join(' · ')}`);
  if (s.wall.some((w) => w.some((r) => r.every(Boolean))) || s.round >= 10) {
    s.over = true; s.wall.forEach((w, p) => { for (let k = 0; k < 5; k++) { if (w[k].every(Boolean)) s.score[p] += 2; if (w.every((r) => r[k])) s.score[p] += 7; if (w.every((r, i) => r[wallCol(i, k)])) s.score[p] += 10; } });
    return;
  }
  s.round++; s.turn = s.starter; fill(s, rng); if (!s.plates.some((x) => x.length)) s.over = true;
}
export const mosaic: GameEngine<MosaicState, MosaicAction, MosaicView> = {
  create(n, rng) { const each = <T,>(f: () => T) => Array.from({ length: n }, f), s: MosaicState = { plates: Array(2 * n + 1).fill([]), middle: [], first: true, rows: each(() => Array.from({ length: 5 }, () => ({ color: 0, n: 0 }))), wall: each(() => Array.from({ length: 5 }, () => Array(5).fill(false))), floor: Array(n).fill(0), score: Array(n).fill(0), bag: shuffle(Array.from({ length: 100 }, (_, i) => i % 5), rng), box: [], turn: 0, starter: 0, round: 1, gain: [], last: null, log: [], tick: 0, over: false }; fill(s, rng); return s; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    if (a.t !== 'take' || !isInt(a.from, -1, s.plates.length - 1) || !isInt(a.color, 0, 4) || !isInt(a.row, 0, 5)) return '가져올 타일과 줄을 골라 주세요.';
    const src = a.from < 0 ? s.middle : s.plates[a.from], n = src.filter((c) => c === a.color).length;
    if (!n) return '그 색 타일이 없어요.';
    const e = rowError(s, p, a.row, a.color); if (e) return e;
    const rest = src.filter((c) => c !== a.color);
    if (a.from < 0) { s.middle = rest; if (s.first) { s.first = false; s.starter = p; s.floor[p]++; } } else { s.plates[a.from] = []; s.middle.push(...rest); s.middle.sort(); }
    const room = a.row === 5 ? 0 : a.row + 1 - s.rows[p][a.row].n, put = Math.min(room, n);
    if (put) s.rows[p][a.row] = { color: a.color, n: s.rows[p][a.row].n + put };
    s.floor[p] += n - put; for (let k = put; k < n; k++) s.box.push(a.color);
    s.last = { seat: p, from: a.from, color: a.color, row: a.row }; say(s, `{${p}} ${GLASS[a.color]} ${n}장${n - put ? ` (${n - put}장은 깨졌어요)` : ''}`);
    s.turn = (p + 1) % s.score.length;
    if (!s.middle.length && s.plates.every((x) => !x.length)) settle(s, rng);
    s.tick++;
    return null;
  },
  view: ({ bag, box, ...s }) => ({ ...s, bag: bag.length }),
  bot(v, p, rng) {
    let best: MosaicAction = { t: 'take', from: -1, color: 0, row: 5 }, top = -Infinity;
    [v.middle, ...v.plates].forEach((src, i) => { for (const color of new Set(src)) { const n = src.filter((c) => c === color).length; for (let row = 0; row < 6; row++) {
      if (rowError(v, p, row, color)) continue;
      const have = row < 5 ? v.rows[p][row].n : 0, room = row < 5 ? row + 1 - have : 0, over = Math.max(0, n - room) + (i === 0 && v.first ? 1 : 0), done = row < 5 && n >= room;
      let sc = lost(Math.min(7, v.floor[p] + over)) - lost(Math.min(7, v.floor[p])); if (done) { const w = v.wall[p].map((r) => [...r]); w[row][wallCol(row, color)] = true; sc += placeScore(w, row, wallCol(row, color)) + 1.2 + row * 0.35; } else if (row < 5) sc += (n + have) / (row + 1) * 1.6 - (room - n) * 0.35;
      sc += rng() * 0.4; if (sc > top) { top = sc; best = { t: 'take', from: i - 1, color, row }; }
    } } });
    return best;
  },
  result(s) { if (!s.over) return null; const k = s.score.map((x, i) => x * 10 + s.wall[i].filter((r) => r.every(Boolean)).length), top = Math.max(...k); return { winners: k.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.plates.every((x) => x.length) && !v.middle.length && v.round > 1 ? 3000 : 1700),
};
