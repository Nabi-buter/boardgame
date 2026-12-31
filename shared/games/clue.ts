/** 저택의 비밀: 범인, 흉기, 장소를 물으며 숨겨진 세 장을 추리한다 */
import type { GameEngine } from '../engine.ts';
import { die, isInt, shuffle } from '../engine.ts';

export const SUSPECTS = [{ name: '배우', icon: 'c_actress' }, { name: '대령', icon: 'c_colonel' }, { name: '요리사', icon: 'd_cook' }, { name: '집사', icon: 'c_butler' }, { name: '상속녀', icon: 'c_heiress' }, { name: '교수', icon: 'c_prof' }];
export const WEAPONS = [{ name: '촛대', icon: 'w_candle' }, { name: '단검', icon: 'w_knife' }, { name: '권총', icon: 'pistol2' }, { name: '밧줄', icon: 'w_rope' }, { name: '쇠파이프', icon: 'w_pipe' }, { name: '렌치', icon: 'w_wrench' }];
export const ROOMS = ['주방', '무도회장', '온실', '식당', '현관', '당구실', '거실', '응접실', '서재'];
/** 카드 0~5 사람, 6~11 흉기, 12~20 장소 */
export const cardOf = (c: number) => (c < 6 ? SUSPECTS[c] : c < 12 ? WEAPONS[c - 6] : { name: ROOMS[c - 12], icon: '' });
// ── 저택 도면: 가로 24칸, 세로 25칸. 위치는 0~8이면 방, 그보다 크면 복도 칸(9 + 줄 * 24 + 칸) ──
export const GW = 24, GH = 25;
/** 방의 왼쪽 위 칸과 크기 */
export const PLAN: [number, number, number, number][] = [[0, 1, 6, 6], [8, 1, 8, 7], [18, 1, 6, 5], [0, 9, 8, 7], [9, 18, 6, 7], [18, 8, 6, 5], [0, 19, 7, 6], [17, 14, 7, 5], [17, 21, 7, 4]];
/** 가운데 막힌 곳 */
export const HALL: [number, number, number, number] = [10, 10, 5, 7];
/** 문: [방, 문 앞 복도 칸 x, y] */
export const DOORS: [number, number, number][] = [[0, 4, 7], [1, 7, 5], [1, 16, 5], [1, 9, 8], [1, 14, 8], [2, 17, 4], [3, 8, 12], [3, 6, 16], [4, 11, 17], [4, 12, 17], [4, 15, 20], [5, 17, 9], [5, 22, 13], [6, 6, 18], [7, 16, 16], [7, 20, 13], [8, 17, 20]];
export const cell = (x: number, y: number) => 9 + y * GW + x;
export const xy = (c: number): [number, number] => [(c - 9) % GW, Math.floor((c - 9) / GW)];
const inside = ([x, y, w, h]: number[], a: number, b: number) => a >= x && a < x + w && b >= y && b < y + h;
export const roomAt = (x: number, y: number) => PLAN.findIndex((r) => inside(r, x, y));
export const isPathCell = (x: number, y: number) => x >= 0 && y >= 1 && x < GW && y < GH && roomAt(x, y) < 0 && !inside(HALL, x, y);
/** 말 여섯 개가 처음 서는 칸 */
export const HOME = [cell(7, 24), cell(0, 17), cell(7, 1), cell(16, 1), cell(23, 7), cell(0, 7)];
export const passage = (r: number) => (r < 9 && r % 2 === 0 && r !== 4 ? 8 - r : -1);
const nextTo = (at: number): number[] => {
  if (at < 9) return DOORS.filter((d) => d[0] === at).map((d) => cell(d[1], d[2]));
  const [x, y] = xy(at); return [...[[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([a, b]) => (isPathCell(x + a, y + b) ? [cell(x + a, y + b)] : [])), ...DOORS.filter((d) => d[1] === x && d[2] === y).map((d) => d[0])];
};
const NEXT = Array.from({ length: 9 + GW * GH }, (_, i) => (i < 9 || isPathCell(...xy(i)) ? nextTo(i) : []));
/** steps칸 안에 갈 수 있는 곳과 바로 앞 칸. 방에 들어가면 멈추고, 다른 말이 선 복도는 지날 수 없다 */
export function walk(at: number[], p: number, steps: number): Map<number, number> {
  const from = new Map<number, number>([[at[p], -1]]), busy = new Set(at.filter((x, i) => i !== p && x >= 9)); let edge = [at[p]];
  for (let k = 0; k < steps; k++) { const next: number[] = []; for (const c of edge) for (const q of NEXT[c]) if (!from.has(q) && !busy.has(q)) { from.set(q, c); if (q >= 9) next.push(q); } edge = next; }
  from.delete(at[p]); return from;
}
export const reach = (v: { at: number[]; dice: number[] | null }, p: number) => (v.dice ? [...walk(v.at, p, v.dice[0] + v.dice[1]).keys()] : []);
/** 방 r까지 남은 칸 수 */
const DIST = ROOMS.map((_, r) => { const d = Array(NEXT.length).fill(99); d[r] = 0; let edge = [r]; while (edge.length) { const next: number[] = []; for (const c of edge) NEXT.forEach((l, q) => { if (d[q] === 99 && l.includes(c) && (c >= 9 || c === r)) { d[q] = d[c] + 1; next.push(q); } }); edge = next; } return d as number[]; });
export interface Ask { by: number; cards: number[]; passed: number[]; shown: number | null }
export interface ClueState { hands: number[][]; answer: number[]; /** 말 여섯 개의 위치. 앞에서부터 자리 순서 */ at: number[]; /** 질문 때문에 방으로 불려 온 사람 */ called: boolean[]; trail: { who: number; cells: number[] } | null; turn: number; phase: 'roll' | 'move' | 'ask' | 'show' | 'end'; dice: number[] | null; rollId: number; ask: Ask | null; history: Ask[]; seen: { card: number; by: number; to: number }[]; out: boolean[]; guess: { seat: number; cards: number[]; ok: boolean } | null; winner: number | null; log: string[]; tick: number }
export interface ClueView extends Omit<ClueState, 'hands' | 'answer'> { hand: number[]; counts: number[]; answer: number[] | null }
export type ClueAction = { t: 'roll' } | { t: 'move'; to: number } | { t: 'secret' } | { t: 'stay' } | { t: 'ask'; who: number; with: number } | { t: 'show'; card: number } | { t: 'accuse'; who: number; with: number; room: number } | { t: 'end' };
const say = (s: ClueState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function finish(s: ClueState) { const n = s.hands.length; s.called[s.turn] = false; do s.turn = (s.turn + 1) % n; while (s.out[s.turn]); s.phase = 'roll'; s.dice = null; s.ask = null; }
export const clue: GameEngine<ClueState, ClueAction, ClueView> = {
  create(n, rng) { const pick = (a: number, k: number) => a + Math.floor(rng() * k), answer = [pick(0, 6), pick(6, 6), pick(12, 9)], d = shuffle(Array.from({ length: 21 }, (_, i) => i).filter((c) => !answer.includes(c)), rng), hands: number[][] = Array.from({ length: n }, () => []); d.forEach((c, i) => hands[i % n].push(c)); hands.forEach((h) => h.sort((a, b) => a - b)); return { hands, answer, at: [...HOME], called: Array(n).fill(false), trail: null, turn: 0, phase: 'roll', dice: null, rollId: 0, ask: null, history: [], seen: [], out: Array(n).fill(false), guess: null, winner: null, log: [], tick: 0 }; },
  actors: (s) => (s.winner !== null ? [] : [s.phase === 'show' ? s.ask!.shown! : s.turn]),
  act(s, p, a, rng) {
    if (a.t === 'accuse') {
      if (s.phase === 'show' || p !== s.turn) return '내 차례에만 범인을 지목할 수 있어요.';
      if (!isInt(a.who, 0, 5) || !isInt(a.with, 6, 11) || !isInt(a.room, 12, 20)) return '사람, 흉기, 장소를 모두 골라 주세요.';
      const cards = [a.who, a.with, a.room], ok = cards.every((c, i) => c === s.answer[i]); s.guess = { seat: p, cards, ok };
      if (ok) { s.winner = p; say(s, `{${p}} 사건을 해결했어요!`); } else { s.out[p] = true; say(s, `{${p}} 지목이 빗나갔어요. 이제 카드만 보여 줘요.`); const l = s.out.flatMap((o, i) => (o ? [] : [i])); if (l.length === 1) { s.winner = l[0]; say(s, `{${l[0]}} 마지막까지 남은 탐정이에요.`); } else finish(s); }
    } else if (s.phase === 'roll') {       if (a.t === 'secret') { const r = passage(s.at[p]); if (r < 0) return '비밀 통로가 없는 방이에요.'; s.guess = null; s.trail = null; s.at[p] = r; s.phase = 'ask'; say(s, `{${p}} 비밀 통로로 ${ROOMS[r]}에 들어갔어요.`); s.tick++; return null; }
      if (a.t === 'stay') { if (!s.called[p] || s.at[p] > 8) return '먼저 주사위를 굴려 주세요.'; s.guess = null; s.trail = null; s.phase = 'ask'; s.tick++; return null; }
      if (a.t !== 'roll') return '먼저 주사위를 굴려 주세요.'; s.guess = null; s.trail = null; s.dice = [die(rng), die(rng)]; s.rollId++; s.phase = 'move'; }
    else if (s.phase === 'move') {
      if (a.t === 'stay') { say(s, `{${p}} 움직이지 않았어요.`); finish(s); s.tick++; return null; }
      if (a.t !== 'move' || !isInt(a.to, 0, NEXT.length - 1)) return '갈 곳을 골라 주세요.';
      const w = walk(s.at, p, s.dice![0] + s.dice![1]); if (!w.has(a.to)) return '주사위 눈으로 갈 수 없는 곳이에요.';
      const cells: number[] = []; for (let c = a.to; c !== s.at[p]; c = w.get(c)!) cells.unshift(c);
      s.trail = { who: p, cells }; s.at[p] = a.to;
      if (a.to < 9) { s.phase = 'ask'; say(s, `{${p}} ${ROOMS[a.to]}에 들어갔어요.`); } else { say(s, `{${p}} 복도를 ${cells.length}칸 걸었어요.`); finish(s); }
    }
    else if (s.phase === 'ask') {
      if (a.t !== 'ask' || !isInt(a.who, 0, 5) || !isInt(a.with, 6, 11)) return '사람과 흉기를 골라 주세요.';
      const cards = [a.who, a.with, 12 + s.at[p]], n = s.hands.length;
      if (a.who !== p && s.at[a.who] !== s.at[p]) { s.at[a.who] = s.at[p]; if (a.who < n) s.called[a.who] = true; }
      s.trail = null; const ask: Ask = { by: p, cards, passed: [], shown: null };
      for (let k = 1; k < n; k++) { const q = (p + k) % n; if (s.hands[q].some((c) => cards.includes(c))) { ask.shown = q; break; } ask.passed.push(q); }
      s.ask = ask; say(s, `{${p}} "${SUSPECTS[a.who].name}, ${WEAPONS[a.with - 6].name}, ${ROOMS[s.at[p]]}?"`);
      if (ask.shown === null) { s.history.push(ask); s.phase = 'end'; say(s, '아무도 카드를 보여 주지 못했어요!'); } else s.phase = 'show';
    } else if (s.phase === 'show') {
      const k = s.ask!; if (a.t !== 'show' || !k.cards.includes(a.card) || !s.hands[p].includes(a.card)) return '보여 줄 카드를 골라 주세요.';
      s.seen.push({ card: a.card, by: p, to: k.by }); s.history.push(k); s.phase = 'end'; say(s, `{${p}} {${k.by}}에게 카드 한 장을 몰래 보여 줬어요.`);
    } else { if (a.t !== 'end') return '차례를 마치거나 범인을 지목해 주세요.'; finish(s); }
    s.tick++; return null;
  },
  view: ({ hands, answer, seen, ...s }, seat) => ({ ...s, seen: seen.filter((x) => x.to === seat || x.by === seat), hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), answer: s.winner !== null || (seat !== null && s.out[seat]) ? answer : null }),
  bot(v, p, rng) {
    if (v.phase === 'show') { const c = v.hand.filter((x) => v.ask!.cards.includes(x)), old = c.find((x) => v.seen.some((q) => q.by === p && q.card === x && q.to === v.ask!.by)) ?? c.find((x) => v.seen.some((q) => q.by === p && q.card === x)); return { t: 'show', card: old ?? c[Math.floor(rng() * c.length)] }; }
    const left = deduce(v, p), sure = left.every((l) => l.length === 1), R = (l: number[]) => l[Math.floor(rng() * l.length)];
    if (sure) return { t: 'accuse', who: left[0][0], with: left[1][0], room: left[2][0] };
    const want = left[2].length === 1 ? v.hand.filter((c) => c >= 12).concat(left[2]) : left[2], near = (c: number) => Math.min(...want.map((w) => DIST[w - 12][c])), here = v.at[p];
    if (v.phase === 'roll') return v.called[p] && want.includes(here + 12) ? { t: 'stay' } : passage(here) >= 0 && (want.includes(passage(here) + 12) || rng() < 0.3) ? { t: 'secret' } : { t: 'roll' };
    if (v.phase === 'move') {
      const can = reach(v, p); if (!can.length) return { t: 'stay' };
      const good = can.filter((r) => want.includes(r + 12)); if (good.length) return { t: 'move', to: R(good) };
      const rooms = can.filter((r) => r < 9), step = [...can].filter((c) => c > 8).sort((x, y) => near(x) - near(y))[0];
      return { t: 'move', to: rooms.length && (step === undefined || near(step) > 5 || rng() < 0.4) ? R(rooms) : step };
    }
    if (v.phase === 'ask') return { t: 'ask', who: R(left[0]), with: R(left[1]) };
    return { t: 'end' };
  },
  result(s) { return s.winner === null ? null : { winners: [s.winner], notes: s.out.map((o, i) => (i === s.winner ? '사건 해결!' : o ? '지목 실패' : '수사 중')) }; },
  botDelay: (v) => (v.phase === 'move' ? 1900 : v.phase === 'show' ? 1700 : v.phase === 'end' ? 2100 : 1300),
};
/** 아직 정답일 수 있는 카드. 내 카드, 본 카드, 남들이 넘어간 질문에서 좁힌다 */
export function deduce(v: Pick<ClueView, 'hand' | 'seen' | 'history' | 'counts'>, me: number): number[][] {
  const n = v.counts.length, own: (number | null)[] = Array(21).fill(null), no = Array.from({ length: n }, () => Array<boolean>(21).fill(false));
  for (const c of v.hand) own[c] = me; for (let c = 0; c < 21; c++) if (own[c] !== me) no[me][c] = true;
  for (const x of v.seen) if (x.to === me) own[x.card] = x.by;
  for (const h of v.history) for (const q of h.passed) for (const c of h.cards) no[q][c] = true;
  for (let k = 0; k < 4; k++) for (const h of v.history) if (h.shown !== null && !h.cards.some((c) => own[c] === h.shown)) { const m = h.cards.filter((c) => own[c] === null && !no[h.shown!][c]); if (m.length === 1) own[m[0]] = h.shown; }
  return [[0, 6], [6, 12], [12, 21]].map(([a, b]) => { const l = Array.from({ length: b - a }, (_, i) => a + i), hit = l.find((c) => own[c] === null && no.every((q) => q[c])); return hit !== undefined ? [hit] : l.filter((c) => own[c] === null); });
}
