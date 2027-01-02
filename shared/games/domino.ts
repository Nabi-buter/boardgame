/** 도미노: 같은 눈끼리 이어 붙인다. 손을 먼저 비우면 남은 눈만큼 점수 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const GOAL = 50;
export const TILES: [number, number][] = Array.from({ length: 7 }, (_, a) => Array.from({ length: a + 1 }, (_, b) => [b, a] as [number, number])).flat();
export const pips = (t: number) => TILES[t][0] + TILES[t][1];
/** 판 위의 타일. a가 왼쪽 끝을 향한 눈, b가 오른쪽 끝을 향한 눈 */
export interface Laid { t: number; a: number; b: number; seat: number }
export interface DominoState { hands: number[][]; pool: number[]; chain: Laid[]; /** chain 안에서 맨 처음 놓은 타일의 자리 */ mid: number; turn: number; score: number[]; round: number; pass: number; drew: number; phase: 'play' | 'end'; win: { seat: number | null; points: number; blocked: boolean; left: number[] } | null; said: (string | null)[]; log: string[]; tick: number; over: boolean }
export interface DominoView extends Omit<DominoState, 'hands' | 'pool'> { hand: number[]; counts: number[]; pool: number; shown: number[][] | null }
export type DominoAction = { t: 'play'; tile: number; end: 'l' | 'r' } | { t: 'draw' } | { t: 'pass' } | { t: 'next' };
const say = (s: DominoState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const tileName = (t: number) => `[${TILES[t][0]}|${TILES[t][1]}]`;
export function spots(chain: Laid[], t: number): ('l' | 'r')[] { if (!chain.length) return ['r']; const [x, y] = TILES[t], l = chain[0].a, r = chain[chain.length - 1].b, o: ('l' | 'r')[] = []; if (x === l || y === l) o.push('l'); if ((x === r || y === r)) o.push('r'); return o; }
/** 처음 놓을 타일: 가장 큰 더블, 없으면 눈이 가장 많은 것 */
const weight = (t: number) => (TILES[t][0] === TILES[t][1] ? 100 : 0) + pips(t) + TILES[t][1] / 10;
function deal(s: DominoState, rng: Rng) {
  const n = s.score.length, d = shuffle(TILES.map((_, i) => i), rng), k = n === 2 ? 7 : 5; s.hands = s.score.map(() => d.splice(0, k).sort((a, b) => a - b)); s.pool = d; s.chain = []; s.mid = 0; s.pass = 0; s.drew = 0; s.phase = 'play'; s.said = s.score.map(() => null);
  if (s.win?.seat != null) s.turn = s.win.seat; else { let b = -1; s.hands.forEach((h, i) => h.forEach((t) => { if (weight(t) > b) { b = weight(t); s.turn = i; } })); } s.win = null; say(s, `— ${s.round}번째 판 —`);
}
function finish(s: DominoState, w: number | null, blocked: boolean) {
  const left = s.hands.map((h) => h.reduce((a, t) => a + pips(t), 0)), pts = w === null ? 0 : left.reduce((a, x, i) => a + (i === w ? 0 : x), 0) - (blocked ? left[w] : 0);
  if (w !== null) s.score[w] += pts; s.win = { seat: w, points: pts, blocked, left }; s.phase = 'end'; say(s, w === null ? '모두 막혔고 남은 눈이 같아서 비겼어요' : `{${w}} ${blocked ? '모두 막혔지만 남은 눈이 가장 적어서 ' : '손을 비웠어요! '}+${pts}점`); if (Math.max(...s.score) >= GOAL) s.over = true;
}
export const domino: GameEngine<DominoState, DominoAction, DominoView> = {
  create(n, rng) { const s: DominoState = { hands: [], pool: [], chain: [], mid: 0, turn: 0, score: Array(n).fill(0), round: 1, pass: 0, drew: 0, phase: 'play', win: null, said: [], log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.score.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    const h = s.hands[p], n = s.score.length, can = () => h.some((t) => spots(s.chain, t).length);
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.round++; deal(s, rng); }
    else if (a.t === 'play') {
      if (!h.includes(a.tile)) return '내 타일을 골라 주세요.'; if (!spots(s.chain, a.tile).includes(a.end)) return '끝의 눈과 같은 타일만 붙일 수 있어요.';
      const [x, y] = TILES[a.tile]; if (!s.chain.length) s.chain.push({ t: a.tile, a: x, b: y, seat: p }); else if (a.end === 'r') { const e = s.chain[s.chain.length - 1].b; s.chain.push({ t: a.tile, a: e, b: x === e ? y : x, seat: p }); } else { const e = s.chain[0].a; s.chain.unshift({ t: a.tile, a: x === e ? y : x, b: e, seat: p }); s.mid++; }
      s.hands[p] = h.filter((t) => t !== a.tile); s.said[p] = null; s.pass = 0; s.drew = 0; say(s, `{${p}} ${tileName(a.tile)} 놓기`);
      if (!s.hands[p].length) finish(s, p, false); else s.turn = (p + 1) % n;
    } else if (a.t === 'draw') { if (can()) return '놓을 수 있는 타일이 있어요.'; if (!s.pool.length) return '남은 타일이 없어요.'; s.hands[p] = [...h, s.pool.pop()!]; s.drew++; s.said[p] = `+${s.drew}장`; say(s, `{${p}} 타일을 한 장 가져왔어요`); }
    else if (a.t === 'pass') {
      if (can()) return '놓을 수 있는 타일이 있어요.'; if (s.pool.length) return '더미에서 타일을 가져와야 해요.'; s.said[p] = '패스'; s.drew = 0; say(s, `{${p}} 패스`); s.turn = (p + 1) % n;
      if (++s.pass >= n) { const l = s.hands.map((x) => x.reduce((q, t) => q + pips(t), 0)), m = Math.min(...l), w = l.flatMap((x, i) => (x === m ? [i] : [])); finish(s, w.length === 1 ? w[0] : null, true); }
    } else return '놓을 타일을 골라 주세요.';
    s.tick++; return null;
  },
  view: ({ hands, pool, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), pool: pool.length, shown: s.phase === 'end' ? hands : null }),
  bot(v, _p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const o = v.hand.flatMap((t) => spots(v.chain, t).map((end) => ({ t, end }))); if (!o.length) return { t: v.pool ? 'draw' : 'pass' };
    const sc = ({ t, end }: { t: number; end: 'l' | 'r' }) => { const [x, y] = TILES[t], e = v.chain.length ? (end === 'l' ? v.chain[0].a : v.chain[v.chain.length - 1].b) : x, out = x === e ? y : x; return pips(t) + (x === y ? 4 : 0) + v.hand.filter((q) => q !== t && TILES[q].includes(out)).length * 2.2 + rng(); };
    const b = o.reduce((m, q) => (sc(q) > sc(m) ? q : m)); return { t: 'play', tile: b.t, end: b.end };
  },
  result(s) { if (!s.over) return null; const hi = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === hi ? [i] : [])), notes: s.score.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.phase === 'end' ? 7000 : v.drew ? 700 : 1400),
};
/** 타일을 놓을 자리. 눈 한 칸이 1. 오른쪽 끝은 아래로, 왼쪽 끝은 위로 굽이친다 */
export interface Spot { x: number; y: number; /** 0 가로(a가 왼쪽), 1 세로(a가 위쪽) … 시계 방향 90° 단위 */ turn: number }
export function layout(chain: Laid[], mid: number, half = 7): Spot[] {
  const out: Spot[] = Array(chain.length); if (!chain.length) return out; const dbl = (i: number) => chain[i].a === chain[i].b, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], m = dbl(mid); out[mid] = { x: 0, y: 0, turn: m ? 1 : 0 };
  for (const side of [1, -1]) {
    let ex = m ? 0 : 0.5 * side, ey = 0, d = side === 1 ? 0 : 2; const down = side === 1 ? 1 : 3; let forced = false;
    for (let i = mid + side; i >= 0 && i < chain.length; i += side) {
      const room = () => half - (ex * D[d][0]); let cross = dbl(i);
      if (!forced && room() < 2) { const [vx, vy] = D[down]; out[i] = { x: ex + vx * 1.5, y: ey + vy * 1.5, turn: side === 1 ? down : (down + 2) % 4 }; ex += vx * 2; ey += vy * 2; d = (d + 2) % 4; forced = true; continue; }
      forced = false; if (cross && room() < 3) cross = false; const [vx, vy] = D[d];
      if (cross) { out[i] = { x: ex + vx, y: ey + vy, turn: 1 }; ex += vx; ey += vy; } else { out[i] = { x: ex + vx * 1.5, y: ey + vy * 1.5, turn: side === 1 ? d : (d + 2) % 4 }; ex += vx * 2; ey += vy * 2; }
    }
  }
  return out;
}
