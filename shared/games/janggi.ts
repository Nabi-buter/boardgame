/** 장기: 상차림 고르기, 궁성 대각선, 포의 넘기, 한 수 쉬기, 빅장, 점수 계산 */
import type { GameEngine } from '../engine.ts';
import { isInt } from '../engine.ts';
import { KING, think } from './search.ts';
import type { Move, Rules } from './search.ts';

/** 1 졸·병 2 사 3 상 4 마 5 포 6 차 7 궁. 초(0번 자리)는 +, 한(1번 자리)은 -. 가로 9, 세로 10이고 초가 아래쪽(9번 줄) */
export interface JanggiState {
  phase: 'setup' | 'play'; b: number[]; turn: number; form: (number | null)[];
  last: { from: number; to: number; took: number } | null; passed: boolean; face: boolean; count: number; seen: Record<string, number>;
  taken: number[]; check: boolean; over: '' | 'mate' | 'score' | 'resign'; why: string; winner: number | null; log: string[];
}
export type JanggiAction = { t: 'form'; form: number } | { t: 'move'; from: number; to: number } | { t: 'pass' } | { t: 'resign' };
export const TILE = [['', '졸', '사', '상', '마', '포', '차', '초'], ['', '병', '사', '상', '마', '포', '차', '한']];
export const POINT = [0, 2, 3, 3, 5, 7, 13, 0];
/** 내 쪽에서 본 왼쪽부터의 마·상 자리 */
export const FORMS: { name: string; at: number[]; text: string }[] = [
  { name: '왼상차림', at: [3, 4, 3, 4], text: '상마상마' }, { name: '오른상차림', at: [4, 3, 4, 3], text: '마상마상' },
  { name: '안상차림', at: [4, 3, 3, 4], text: '마상상마' }, { name: '바깥상차림', at: [3, 4, 4, 3], text: '상마마상' },
];
const LIMIT = 240, side = (t: number) => (t ? -1 : 1);
const O = [[1, 0], [-1, 0], [0, 1], [0, -1]];
type Pos = Pick<JanggiState, 'b' | 'turn'>;
const inside = (x: number, y: number) => x > 2 && x < 6 && (y < 3 || y > 6);
/** 궁성 안에서 대각선 길이 나 있는 자리 */
const node = (x: number, y: number) => inside(x, y) && (x + (y > 6 ? y - 7 : y)) % 2 === 1;
/** 궁성 대각선으로 한 칸 이어지는지 */
const slant = (x: number, y: number, X: number, Y: number) => node(x, y) && node(X, Y) && y > 6 === Y > 6;

function pseudo(s: Pos, caps: boolean): Move[] {
  const out: Move[] = [], { b } = s, me = side(s.turn);
  for (let i = 0; i < 90; i++) {
    const p = b[i] * me;
    if (p <= 0) continue;
    const x = i % 9, y = (i / 9) | 0;
    const on = (X: number, Y: number) => X >= 0 && Y >= 0 && X < 9 && Y < 10;
    const go = (X: number, Y: number) => { if (!on(X, Y)) return; const q = b[Y * 9 + X] * me; if (q < 0 || (!q && !caps)) out.push({ from: i, to: Y * 9 + X }); };
    if (p === 1) {
      go(x, y - me); go(x - 1, y); go(x + 1, y);
      for (const d of [-1, 1]) if (on(x + d, y - me) && slant(x, y, x + d, y - me)) go(x + d, y - me);
    } else if (p === 2 || p === 7) {
      for (const [dx, dy] of O) if (inside(x + dx, y + dy)) go(x + dx, y + dy);
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (on(x + dx, y + dy) && slant(x, y, x + dx, y + dy)) go(x + dx, y + dy);
    } else if (p === 4 || p === 3) {
      for (const [dx, dy] of O) {
        if (!on(x + dx, y + dy) || b[(y + dy) * 9 + x + dx]) continue;
        for (const k of [-1, 1]) {
          const ex = dx || k, ey = dy || k, X = x + dx + ex, Y = y + dy + ey;
          if (p === 4) go(X, Y); else if (on(X, Y) && !b[Y * 9 + X]) go(X + ex, Y + ey);
        }
      }
    } else {
      const ray = (dx: number, dy: number, diag: boolean) => {
        let over = p === 6;
        for (let k = 1; k < 10; k++) {
          const X = x + dx * k, Y = y + dy * k;
          if (!on(X, Y) || (diag && !slant(x + dx * (k - 1), y + dy * (k - 1), X, Y))) return;
          const q = b[Y * 9 + X] * me;
          if (!over) { if (q) { if (Math.abs(q) === 5) return; over = true; } continue; }
          if (q < 0 ? p === 6 || q !== -5 : !q && !caps) out.push({ from: i, to: Y * 9 + X });
          if (q) return;
        }
      };
      for (const [dx, dy] of O) ray(dx, dy, false);
      if (node(x, y)) for (const dx of [-1, 1]) for (const dy of [-1, 1]) ray(dx, dy, true);
    }
  }
  return out;
}
function make(s: Pos, m: Move): () => void {
  const p = s.b[m.from], q = s.b[m.to];
  s.b[m.to] = p; if (m.from !== m.to) s.b[m.from] = 0; s.turn = 1 - s.turn;
  return () => { s.b[m.from] = p; if (m.from !== m.to) s.b[m.to] = q; s.turn = 1 - s.turn; };
}
/** seat의 궁이 잡힐 자리에 있는지 */
export const threatened = (b: number[], seat: number) => { const k = b.indexOf(7 * side(seat)); return pseudo({ b, turn: 1 - seat }, true).some((m) => m.to === k); };
export function legal(s: Pos): Move[] {
  const p: Pos = { b: [...s.b], turn: s.turn }, me = p.turn;
  return pseudo(p, false).filter((m) => { const undo = make(p, m), ok = !threatened(p.b, me); undo(); return ok; });
}
/** 궁끼리 사이에 아무것도 없이 마주 보는지 */
export function facing(b: number[]): boolean {
  const c = b.indexOf(7), h = b.indexOf(-7);
  if (c % 9 !== h % 9) return false;
  for (let i = h + 9; i < c; i += 9) if (b[i]) return false;
  return true;
}
/** 남은 말의 점수. 나중에 두는 한은 덤으로 1.5점을 더 받는다 */
export const points = (b: number[], seat: number) => b.reduce((n, p) => n + (p * side(seat) > 0 ? POINT[Math.abs(p)] : 0), seat ? 1.5 : 0);
const VALUE = [0, 200, 300, 300, 500, 700, 1300, KING * 2];
const RULES: Rules<Pos> = {
  moves: pseudo, make,
  gain: (s, m) => (s.b[m.to] && m.from !== m.to ? VALUE[Math.abs(s.b[m.to])] + 9 - Math.abs(s.b[m.from]) : 0),
  score(s) {
    let v = 0;
    for (let i = 0; i < 90; i++) {
      const p = s.b[i];
      if (!p) continue;
      const k = Math.abs(p), x = i % 9, y = (i / 9) | 0, f = p > 0 ? 9 - y : y, c = 4 - Math.abs(x - 4); // f: 앞으로 나아간 정도
      v += Math.sign(p) * (VALUE[k] + (k === 1 ? c * 4 + (f > 6 ? (f === 9 ? -30 : 16) : (f - 3) * 5) : k === 4 ? c * 7 + Math.min(f, 6) * 6 : k === 3 ? c * 4 + (f ? 16 : 0) : k === 6 ? c * 3 + (f > 3 ? 14 : 0) + (f ? 6 : 0) : k === 5 ? (x === 4 ? 26 : 0) + (f === 1 ? 10 : 0) : k === 7 ? (f === 0 ? 24 : 0) - (f === 2 ? 30 : 0) : f === 0 ? 4 : 10));
    }
    return v * side(s.turn);
  },
};
const key = (s: Pos) => `${s.b.join('')}${s.turn}`;
const name = (seat: number, k: number) => TILE[seat][k];
export const at = (i: number) => `${((i / 9) | 0) + 1}줄 ${(i % 9) + 1}칸`;
function settle(s: JanggiState, why: string) {
  const a = points(s.b, 0), b = points(s.b, 1);
  s.over = 'score'; s.why = why; s.winner = a > b ? 0 : 1;
  s.log.push(`${why} 점수로 가려요. 초 ${a}점, 한 ${b}점.`, `{${s.winner}} 이겼어요!`);
}

export const janggi: GameEngine<JanggiState, JanggiAction, JanggiState> = {
  create() {
    const b = Array(90).fill(0), put = (seat: number, x: number, up: number, k: number) => { b[(seat ? up : 9 - up) * 9 + x] = k * side(seat); };
    for (const seat of [0, 1]) { put(seat, 0, 0, 6); put(seat, 8, 0, 6); put(seat, 3, 0, 2); put(seat, 5, 0, 2); put(seat, 4, 1, 7); put(seat, 1, 2, 5); put(seat, 7, 2, 5); for (let x = 0; x < 9; x += 2) put(seat, x, 3, 1); }
    return { phase: 'setup', b, turn: 1, form: [null, null], last: null, passed: false, face: false, count: 0, seen: {}, taken: [], check: false, over: '', why: '', winner: null, log: ['{0} 초(초록), {1} 한(빨강)이에요. 한이 먼저 상차림을 골라요.'] };
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, seat, a) {
    if (a.t === 'resign') { s.over = 'resign'; s.winner = 1 - seat; s.log = [...s.log.slice(-299), `{${seat}} 기권했어요.`]; return null; }
    if (s.phase === 'setup') {
      if (a.t !== 'form' || !isInt(a.form, 0, 3)) return '상차림을 먼저 골라 주세요.';
      const f = FORMS[a.form]; s.form[seat] = a.form;
      [1, 2, 6, 7].forEach((x, k) => { s.b[(seat ? 0 : 9) * 9 + (seat ? 8 - x : x)] = f.at[k] * side(seat); });
      s.log.push(`{${seat}} ${f.name} (${f.text})`);
      s.turn = 0; if (seat === 0) { s.phase = 'play'; s.seen[key(s)] = 1; }
      return null;
    }
    if (a.t === 'pass') {
      if (s.check) return '장군일 때는 쉴 수 없어요.';
      s.log = [...s.log.slice(-296), `{${seat}} 한 수 쉬었어요.`];
      if (s.passed) { settle(s, '둘 다 한 수씩 쉬었어요.'); return null; }
      s.passed = true; s.last = null; s.turn = 1 - seat; s.count++;
    } else {
      if (a.t !== 'move' || !isInt(a.from, 0, 89) || !isInt(a.to, 0, 89)) return '잘못된 요청이에요.';
      const k = s.b[a.from] * side(seat);
      if (k <= 0) return '내 말을 골라 주세요.';
      if (!legal(s).some((m) => m.from === a.from && m.to === a.to)) return s.check ? '장군을 막아야 해요.' : '그 말은 거기로 갈 수 없어요.';
      const took = Math.abs(s.b[a.to]);
      if (took) { s.taken.push(s.b[a.to]); s.seen = {}; }
      make(s, a);
      s.passed = false; s.last = { from: a.from, to: a.to, took }; s.count++;
      s.check = threatened(s.b, s.turn);
      s.log = [...s.log.slice(-296), `{${seat}} ${name(seat, k)} ${at(a.from)} → ${at(a.to)}${took ? ` · ${name(1 - seat, took)} 잡음` : ''}${s.check ? ' · 장군!' : ''}`];
      if (s.check && !legal(s).length) { s.over = 'mate'; s.winner = seat; s.log.push(`외통이에요! {${seat}} 이겼어요.`); return null; }
    }
    const face = facing(s.b), n = (s.seen[key(s)] = (s.seen[key(s)] ?? 0) + 1);
    if (face && s.face) settle(s, '빅장을 풀지 않았어요.');
    else if (n >= 3) settle(s, '같은 모양이 세 번 나왔어요.');
    else if (s.count >= LIMIT) settle(s, `${LIMIT}수까지 두었어요.`);
    else if (face) s.log.push('빅장! 궁끼리 마주 봤어요.');
    s.face = face;
    return null;
  },
  view: (s) => s,
  slow: true,
  bot(v, seat, rng, how = { level: 1, free: false }) {
    if (v.phase === 'setup') return { t: 'form', form: Math.floor(rng() * 4) };
    const p: Pos = { b: [...v.b], turn: v.turn }, all = legal(p);
    if (!all.length) return { t: 'pass' };
    const ahead = points(v.b, seat) > points(v.b, 1 - seat);
    const m = think(RULES, p, all, rng, [6000, 34000, how.free ? 260000 : 60000][how.level], [45, 12, 6][how.level], (q) => {
      const undo = make(p, q), f = facing(p.b), n = v.seen[key(p)] ?? 0; undo();
      return (f ? (ahead ? (v.face ? 400 : 0) : v.face ? -1500 : -60) : 0) - (ahead ? 0 : n * 150);
    });
    return { t: 'move', from: m.from, to: m.to };
  },
  result: (s) => (s.over ? { winners: [s.winner!], notes: [0, 1].map((i) => (s.over === 'score' ? `${points(s.b, i)}점` : s.winner === i ? (s.over === 'mate' ? '외통승' : '기권승') : '')) } : null),
  botDelay: (v) => (v.phase === 'setup' ? 900 : 1100),
};
