/** 체스: 캐슬링, 앙파상, 승격, 스테일메이트, 50수, 세 번 반복까지 모두 다룬다 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';
import { KING, think } from './search.ts';
import type { Move, Rules } from './search.ts';

/** 1 폰 2 나이트 3 비숍 4 룩 5 퀸 6 킹. 백은 +, 흑은 -. 0번 칸이 a8, 63번 칸이 h1 */
export interface ChessState {
  b: number[]; turn: number;
  /** 백 킹쪽, 백 퀸쪽, 흑 킹쪽, 흑 퀸쪽 */
  castle: boolean[];
  /** 앙파상으로 들어갈 수 있는 칸 */
  ep: number;
  half: number; seen: Record<string, number>;
  last: { from: number; to: number; took: number } | null;
  taken: number[]; check: boolean;
  over: '' | 'mate' | 'stale' | 'few' | 'fifty' | 'three' | 'resign'; winner: number | null; log: string[];
}
export type ChessAction = { t: 'move'; from: number; to: number; up?: number } | { t: 'resign' };
export const MEN = ['', '폰', '나이트', '비숍', '룩', '퀸', '킹'];
export const OVER: Record<string, string> = { mate: '체크메이트', stale: '스테일메이트로 무승부', few: '남은 말로는 이길 수 없어 무승부', fifty: '50수 동안 변화가 없어 무승부', three: '같은 모양이 세 번 나와 무승부', resign: '기권' };
export const square = (i: number) => 'abcdefgh'[i % 8] + (8 - (i >> 3));
const BACK = [4, 2, 3, 5, 6, 3, 2, 4];
const HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...DIAG, ...STRAIGHT];
const side = (turn: number) => (turn ? -1 : 1);
type Pos = Pick<ChessState, 'b' | 'turn' | 'castle' | 'ep'>;

export function attacked(b: number[], sq: number, by: number): boolean {
  const x = sq % 8, y = sq >> 3, at = (X: number, Y: number) => (X < 0 || Y < 0 || X > 7 || Y > 7 ? 0 : b[Y * 8 + X] * by);
  if (at(x - 1, y + by) === 1 || at(x + 1, y + by) === 1) return true;
  for (const [i, j] of HOP) if (at(x + i, y + j) === 2) return true;
  for (const [i, j] of ALL) {
    const slide = i && j ? 3 : 4;
    for (let k = 1; k < 8; k++) {
      const X = x + i * k, Y = y + j * k;
      if (X < 0 || Y < 0 || X > 7 || Y > 7) break;
      const p = b[Y * 8 + X] * by;
      if (!p) continue;
      if (p === 5 || p === slide || (k === 1 && p === 6)) return true;
      break;
    }
  }
  return false;
}
function pseudo(s: Pos, caps: boolean): Move[] {
  const out: Move[] = [], { b } = s, me = side(s.turn), home = s.turn ? 0 : 7;
  for (let i = 0; i < 64; i++) {
    const p = b[i] * me;
    if (p <= 0) continue;
    const x = i % 8, y = i >> 3;
    if (p === 1) {
      const n = i - 8 * me, last = (n >> 3) === (s.turn ? 7 : 0);
      const add = (to: number) => { if (last) for (const up of caps ? [5] : [5, 4, 3, 2]) out.push({ from: i, to, up }); else out.push({ from: i, to }); };
      if (!b[n] && (!caps || last)) { add(n); if (!caps && y === (s.turn ? 1 : 6) && !b[n - 8 * me]) out.push({ from: i, to: n - 8 * me }); }
      for (const d of [-1, 1]) if (x + d >= 0 && x + d < 8 && (b[n + d] * me < 0 || n + d === s.ep)) add(n + d);
      continue;
    }
    const jump = p === 2 || p === 6;
    for (const [dx, dy] of p === 2 ? HOP : p === 3 ? DIAG : p === 4 ? STRAIGHT : ALL) for (let k = 1; k < 8; k++) {
      const X = x + dx * k, Y = y + dy * k;
      if (X < 0 || Y < 0 || X > 7 || Y > 7) break;
      const q = b[Y * 8 + X] * me;
      if (q > 0) break;
      if (q < 0 || !caps) out.push({ from: i, to: Y * 8 + X });
      if (q < 0 || jump) break;
    }
    if (p === 6 && !caps && i === home * 8 + 4) {
      const K = s.castle[s.turn * 2], Q = s.castle[s.turn * 2 + 1], safe = (q: number) => !attacked(b, q, -me);
      if (K && !b[i + 1] && !b[i + 2] && safe(i) && safe(i + 1) && safe(i + 2)) out.push({ from: i, to: i + 2 });
      if (Q && !b[i - 1] && !b[i - 2] && !b[i - 3] && safe(i) && safe(i - 1) && safe(i - 2)) out.push({ from: i, to: i - 2 });
    }
  }
  return out;
}
/** 말을 옮기고, 되돌리는 함수를 준다 */
function make(s: Pos, m: Move): () => void {
  const { b } = s, p = b[m.from], took = b[m.to], ep = s.ep, turn = s.turn, castle = s.castle, me = side(turn), kind = p * me;
  const pass = kind === 1 && m.to === ep && !took ? m.to + 8 * me : -1, foe = pass >= 0 ? b[pass] : 0;
  const rook = kind === 6 && Math.abs(m.to - m.from) === 2 ? (m.to > m.from ? [m.to + 1, m.to - 1] : [m.to - 2, m.to + 1]) : null;
  b[m.to] = m.up ? m.up * me : p; b[m.from] = 0;
  if (pass >= 0) b[pass] = 0;
  if (rook) { b[rook[1]] = b[rook[0]]; b[rook[0]] = 0; }
  s.ep = kind === 1 && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1;
  const gone = (q: number) => m.from === q || m.to === q;
  if (castle.some(Boolean)) s.castle = [castle[0] && !gone(60) && !gone(63), castle[1] && !gone(60) && !gone(56), castle[2] && !gone(4) && !gone(7), castle[3] && !gone(4) && !gone(0)];
  s.turn = 1 - turn;
  return () => { b[m.from] = p; b[m.to] = took; if (pass >= 0) b[pass] = foe; if (rook) { b[rook[0]] = b[rook[1]]; b[rook[1]] = 0; } s.ep = ep; s.castle = castle; s.turn = turn; };
}
const inCheck = (s: Pos, seat: number) => attacked(s.b, s.b.indexOf(6 * side(seat)), -side(seat));
export function legal(s: Pos): Move[] {
  const p: Pos = { b: [...s.b], turn: s.turn, castle: s.castle, ep: s.ep }, me = p.turn;
  return pseudo(p, false).filter((m) => { const undo = make(p, m), ok = !inCheck(p, me); undo(); return ok; });
}
const VALUE = [0, 100, 320, 330, 500, 900, KING * 2];
const PAWN = [0, 60, 34, 18, 10, 4, 0, 0];
function place(kind: number, x: number, y: number, end: boolean): number { // y는 상대 끝줄이 0
  const mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)), c = Math.abs(x - 3.5) < 2;
  switch (kind) {
    case 1: return PAWN[y] + (c && y < 6 && y > 2 ? 14 + (4 - Math.min(4, y)) * 4 : 0) - (y === 6 && (x === 3 || x === 4) ? 14 : 0);
    case 2: return mid * 11 - 18;
    case 3: return mid * 6 - 6 - (y === 7 ? 8 : 0);
    case 4: return (y === 1 ? 18 : 0) + (x === 3 || x === 4 ? 5 : 0);
    case 5: return mid * 2;
    default: return end ? mid * 9 : (y === 7 ? 14 : (y - 7) * 22) + (y === 7 && (x === 6 || x === 2 || x === 1) ? 18 : 0) - (y === 7 && (x === 3 || x === 5) ? 6 : 0);
  }
}
const RULES: Rules<Pos> = {
  moves: pseudo, make,
  gain: (s, m) => (s.b[m.to] ? VALUE[Math.abs(s.b[m.to])] * 1 + 9 - Math.abs(s.b[m.from]) : 0) + (m.up === 5 ? 800 : 0),
  score(s) {
    let v = 0, big = 0;
    for (const p of s.b) if (p && Math.abs(p) > 1 && Math.abs(p) < 6) big += VALUE[Math.abs(p)];
    const end = big < 2600;
    for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p) { const k = Math.abs(p), y = i >> 3; v += Math.sign(p) * (VALUE[k] + place(k, i % 8, p > 0 ? y : 7 - y, end)); } }
    return v * side(s.turn);
  },
};
const key = (s: Pos) => `${s.b.join('')}${s.turn}${s.castle.map(Number).join('')}${s.ep >= 0 && pseudo(s, true).some((m) => m.to === s.ep && Math.abs(s.b[m.from]) === 1) ? s.ep : ''}`;
function few(b: number[]) {
  const men = b.flatMap((p, i) => (p && Math.abs(p) !== 6 ? [[Math.abs(p), ((i % 8) + (i >> 3)) % 2]] : []));
  return !men.length || (men.length === 1 && (men[0][0] === 2 || men[0][0] === 3)) || men.every(([k, c]) => k === 3 && c === men[0][1]);
}

export const chess: GameEngine<ChessState, ChessAction, ChessState> = {
  create() {
    const b = Array(64).fill(0);
    BACK.forEach((k, x) => { b[x] = -k; b[8 + x] = -1; b[48 + x] = 1; b[56 + x] = k; });
    const s: ChessState = { b, turn: 0, castle: [true, true, true, true], ep: -1, half: 0, seen: {}, last: null, taken: [], check: false, over: '', winner: null, log: ['{0} 흰 말, {1} 검은 말로 시작해요.'] };
    s.seen[key(s)] = 1;
    return s;
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, seat, a) {
    if (a.t === 'resign') { s.over = 'resign'; s.winner = 1 - seat; s.log = [...s.log.slice(-299), `{${seat}} 기권했어요.`]; return null; }
    if (a.t !== 'move' || !isInt(a.from, 0, 63) || !isInt(a.to, 0, 63)) return '잘못된 요청이에요.';
    const mine = s.b[a.from] * side(seat), all = legal(s), ok = all.filter((m) => m.from === a.from && m.to === a.to);
    if (mine <= 0) return '내 말을 골라 주세요.';
    if (!ok.length) return s.check ? '체크를 막아야 해요.' : '그 말은 거기로 갈 수 없어요.';
    const m = ok[0].up ? ok.find((q) => q.up === a.up) : ok[0];
    if (!m) return '어떤 말로 바꿀지 골라 주세요.';
    const pass = mine === 1 && a.to === s.ep, took = pass ? 1 : Math.abs(s.b[a.to]), rook = mine === 6 && Math.abs(a.to - a.from) === 2;
    if (took) s.taken.push(pass ? -side(seat) : s.b[a.to]);
    make(s, m);
    s.last = { from: a.from, to: a.to, took };
    s.half = mine === 1 || took ? 0 : s.half + 1;
    // 말을 잡거나 폰이 움직이면 예전 모양은 다시 나올 수 없다
    if (!s.half) s.seen = {};
    const k = key(s), next = legal(s), n = (s.seen[k] = (s.seen[k] ?? 0) + 1);
    s.check = inCheck(s, s.turn);
    if (!next.length) { s.over = s.check ? 'mate' : 'stale'; s.winner = s.check ? seat : null; }
    else if (few(s.b)) s.over = 'few'; else if (n >= 3) s.over = 'three'; else if (s.half >= 100) s.over = 'fifty';
    s.log = [...s.log.slice(-298), `{${seat}} ${rook ? '캐슬링' : `${MEN[mine]} ${square(a.from)} → ${square(a.to)}`}${pass ? ' · 앙파상' : ''}${took ? ` · ${MEN[took]} 잡음` : ''}${m.up ? ` · ${MEN[m.up]}으로 승격`.replace(/(나이트|퀸|비숍|룩)으로/, (_, w) => w + (w === '나이트' ? '로' : w === '룩' ? '으로' : '으로')) : ''}${s.check && !s.over ? ' · 체크!' : ''}`, ...(s.over ? [OVER[s.over] + (s.winner !== null ? `! {${s.winner}} 이겼어요.` : '예요.')] : [])];
    return null;
  },
  view: (s) => s,
  bot(v, _seat, rng) {
    const p: Pos = { b: [...v.b], turn: v.turn, castle: v.castle, ep: v.ep }, all = legal(p);
    const m = think(RULES, p, all, rng, 40000, 10, (q) => { // 이기고 있으면 같은 모양을 되풀이하지 않는다
      if (!v.half) return 0;
      const undo = make(p, q), n = v.seen[key(p)] ?? 0, s = n ? RULES.score(p) : 0; undo();
      return n ? (-s > 100 ? -120 * n : 0) : 0;
    });
    return { t: 'move', ...m };
  },
  result: (s) => (s.over ? { winners: s.winner === null ? [] : [s.winner], notes: [0, 1].map((i) => (s.winner === null ? '무승부' : s.winner === i ? OVER[s.over] : '')) } : null),
  botDelay: () => 1100,
};
