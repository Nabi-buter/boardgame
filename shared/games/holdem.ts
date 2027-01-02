/** 홀덤: 내 두 장과 모두의 다섯 장으로 가장 좋은 다섯 장을 만든다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';
import { betBot, inHand, move, newBets, nextSeat, openHand, openRound, pay, potOf, seek, share } from './bets.ts';
import type { BetMove, Bets } from './bets.ts';

export const HANDS = 15;
/** 카드 번호: 무늬×13 + (A=0 … K=12) */
export const high = (c: number) => (c % 13 === 0 ? 14 : (c % 13) + 1);
export const RANKS = ['하이 카드', '원 페어', '투 페어', '트리플', '스트레이트', '플러시', '풀하우스', '포카드', '스트레이트 플러시', '로열 플러시'];
const num = (x: number) => ({ 14: 'A', 13: 'K', 12: 'Q', 11: 'J' })[x] ?? `${x}`;
function rank5(c: number[]): number[] {
  const v = c.map(high).sort((a, b) => b - a), flush = c.every((x) => Math.floor(x / 13) === Math.floor(c[0] / 13)), g = new Map<number, number>(); for (const x of v) g.set(x, (g.get(x) ?? 0) + 1);
  const by = [...g].sort((a, b) => b[1] - a[1] || b[0] - a[0]), keys = by.map((x) => x[0]), cnt = by.map((x) => x[1]), low = v.join() === '14,5,4,3,2', run = low ? 5 : g.size === 5 && v[0] - v[4] === 4 ? v[0] : 0;
  if (run && flush) return [run === 14 ? 9 : 8, run]; if (cnt[0] === 4) return [7, ...keys]; if (cnt[0] === 3 && cnt[1] === 2) return [6, ...keys]; if (flush) return [5, ...v]; if (run) return [4, run];
  return [cnt[0] === 3 ? 3 : cnt[0] === 2 ? (cnt[1] === 2 ? 2 : 1) : 0, ...keys];
}
export const cmp = (a: number[], b: number[]) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0); return 0; };
/** 다섯 장 이상에서 가장 좋은 다섯 장 */
export function bestHand(c: number[]): { rank: number[]; cards: number[] } {
  let top: { rank: number[]; cards: number[] } | null = null; const n = c.length, go = (i: number, at: number[]) => { if (at.length === 5) { const r = rank5(at); if (!top || cmp(r, top.rank) > 0) top = { rank: r, cards: at }; return; } if (n - i < 5 - at.length) return; go(i + 1, [...at, c[i]]); go(i + 1, at); };
  go(0, []); return top!;
}
/** 일곱 장의 세기만 빠르게 구한다. AI가 수백 번 견줄 때 쓴다 */
export function rank7(c: number[]): number[] {
  const n = new Array<number>(15).fill(0), suit: number[][] = [[], [], [], []]; for (const x of c) { const h = high(x); n[h]++; suit[Math.floor(x / 13)].push(h); }
  const straight = (has: (r: number) => boolean) => { for (let t = 14; t >= 5; t--) { let k = 0; while (k < 5 && has(t - k === 1 ? 14 : t - k)) k++; if (k === 5) return t; } return 0; }, top = (m: number, skip: number[], k: number) => { const o: number[] = []; for (let r = 14; r > 1 && o.length < k; r--) if (n[r] >= m && !skip.includes(r)) o.push(r); return o; };
  const f = suit.find((s) => s.length >= 5); if (f) { const t = straight((r) => f.includes(r)); if (t) return [t === 14 ? 9 : 8, t]; }
  const q = top(4, [], 1); if (q.length) return [7, q[0], ...top(1, q, 1)]; const t3 = top(3, [], 1), t2 = top(2, t3, 2); if (t3.length && t2.length) return [6, t3[0], t2[0]];
  if (f) return [5, ...f.sort((a, b) => b - a).slice(0, 5)]; const t = straight((r) => n[r] > 0); if (t) return [4, t];
  if (t3.length) return [3, t3[0], ...top(1, t3, 2)]; if (t2.length === 2) return [2, ...t2, ...top(1, t2, 1)]; if (t2.length) return [1, t2[0], ...top(1, t2, 3)]; return [0, ...top(1, [], 5)];
}
export const handName = (r: number[]) => (r[0] === 9 ? RANKS[9] : r[0] === 2 || r[0] === 6 ? `${num(r[1])}·${num(r[2])} ${RANKS[r[0]]}` : `${num(r[1])} ${RANKS[r[0]]}`);
export interface Win { won: number[]; names: (string | null)[]; best: number[]; seats: number[] }
export interface HoldemState { b: Bets; hole: number[][]; board: number[]; deck: number[]; dealer: number; small: number; big: number; street: number; hand: number; blind: number; phase: 'bet' | 'end'; open: boolean[]; win: Win | null; out: number[]; log: string[]; tick: number; over: boolean }
export interface HoldemView extends Omit<HoldemState, 'deck' | 'hole'> { hole: (number[] | null)[] }
export type HoldemAction = BetMove | { t: 'next' };
const say = (s: HoldemState, t: string) => { s.log = [...s.log.slice(-299), t]; }, STREET = ['', '플롭', '턴', '리버'];
export const NEED = [0, 3, 4, 5];
function deal(s: HoldemState, rng: Rng) {
  const d = shuffle(Array.from({ length: 52 }, (_, i) => i), rng), b = s.b; s.blind = 1 + Math.floor((s.hand - 1) / 3); openHand(b, s.blind * 2);
  s.hole = b.fold.map((f) => (f ? [] : d.splice(0, 2))); s.deck = d; s.board = []; s.street = 0; s.phase = 'bet'; s.win = null; s.open = b.fold.map(() => false);
  s.dealer = nextSeat(b, s.dealer); const two = inHand(b).length === 2; s.small = two ? s.dealer : nextSeat(b, s.dealer); s.big = nextSeat(b, s.small);
  // 블라인드를 내며 올인이 되어도 자리는 그대로 센다
  const sb = s.small, bb = s.big; pay(b, sb, s.blind); pay(b, bb, s.blind * 2); b.high = s.blind * 2; b.said[sb] = `스몰 ${b.bet[sb]}`; b.said[bb] = `빅 ${b.bet[bb]}`;
  say(s, `— ${s.hand}번째 판 · 블라인드 ${s.blind}/${s.blind * 2} —`); b.turn = seek(b, (bb + 1) % b.stack.length); flow(s);
}
/** 바퀴가 끝났으면 다음 카드를 펴고, 다 끝났으면 승부를 가린다 */
function flow(s: HoldemState) {
  const b = s.b;
  while (b.turn < 0) {
    if (inHand(b).length < 2 || s.street === 3) return finish(s);
    s.street++; s.deck.pop(); while (s.board.length < NEED[s.street]) s.board.push(s.deck.pop()!); openRound(b, s.blind * 2); say(s, `${STREET[s.street]} 카드를 폈어요`);
    if (inHand(b).filter((i) => b.stack[i] > 0).length > 1) b.turn = seek(b, (s.dealer + 1) % b.stack.length); else s.open = s.open.map((x, i) => x || !b.fold[i]);
  }
}
function finish(s: HoldemState) {
  const b = s.b, live = inHand(b), show = live.length > 1, r = s.hole.map((h, i) => (show && !b.fold[i] ? bestHand([...h, ...s.board]) : null));
  const won = share(b, (who) => { if (!show) return who; let top: number[] = []; for (const i of who) { const c = top.length ? cmp(r[i]!.rank, r[top[0]]!.rank) : 1; if (c > 0) top = [i]; else if (c === 0) top.push(i); } return top; });
  const top = live.reduce((a, i) => (won[i] > won[a] ? i : a), live[0]), main = show ? live.filter((i) => cmp(r[i]!.rank, live.reduce((m, j) => (cmp(r[j]!.rank, m) > 0 ? r[j]!.rank : m), [-1])) === 0) : live;
  s.win = { won, names: r.map((x) => x && handName(x.rank)), best: show ? r[main[0]]!.cards : [], seats: main }; if (show) s.open = b.fold.map((f) => !f);
  for (const i of live) if (won[i]) say(s, `{${i}} ${s.win.names[i] ? `${s.win.names[i]}, ` : '모두 접어서 '}칩 ${won[i]}개를 가져가요`); void top;
  b.stack.forEach((x, i) => { if (!x && !s.out.includes(i)) { s.out.push(i); say(s, `{${i}} 칩을 모두 잃었어요`); } });
  b.turn = -1; s.phase = 'end'; if (b.stack.filter((x) => x > 0).length < 2 || s.hand >= HANDS) s.over = true;
}
/** 남은 카드를 여러 번 깔아 보고 이길 확률을 어림한다 */
function odds(hole: number[], board: number[], foes: number, rng: Rng, times = 300): number {
  const used = new Set([...hole, ...board]), rest = Array.from({ length: 52 }, (_, i) => i).filter((c) => !used.has(c)); let w = 0;
  const quick = rank7;
  for (let k = 0; k < times; k++) { const need = 5 - board.length + foes * 2; for (let i = 0; i < need; i++) { const j = i + Math.floor(rng() * (rest.length - i)); [rest[i], rest[j]] = [rest[j], rest[i]]; } const full = [...board, ...rest.slice(0, 5 - board.length)], me = quick([...hole, ...full]); let ok = 1; for (let f = 0; f < foes && ok; f++) { const o = 5 - board.length + f * 2, c = cmp(me, quick([rest[o], rest[o + 1], ...full])); if (c < 0) ok = 0; else if (c === 0) ok = 0.5; } w += ok; }
  return w / times;
}
export const holdem: GameEngine<HoldemState, HoldemAction, HoldemView> = {
  create(n, rng) { const s: HoldemState = { b: newBets(n), hole: [], board: [], deck: [], dealer: Math.floor(rng() * n), small: 0, big: 0, street: 0, hand: 1, blind: 1, phase: 'bet', open: [], win: null, out: [], log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.b.stack.map((_, i) => i) : [s.b.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.hand++; deal(s, rng); }
    else { if (a.t === 'next') return '아직 판이 끝나지 않았어요.'; const e = move(s.b, p, a); if (e) return e; say(s, `{${p}} ${s.b.said[p]}`); s.b.turn = seek(s.b, (p + 1) % s.b.stack.length); flow(s); }
    s.tick++; return null;
  },
  view: ({ deck: _d, hole, ...s }, seat) => ({ ...s, hole: hole.map((h, i) => (!h.length ? [] : i === seat || s.open[i] ? h : null)) }),
  bot(v, p, rng) { return v.phase === 'end' ? { t: 'next' } : betBot(v.b, p, odds(v.hole[p]!, v.board, Math.min(4, inHand(v.b).length - 1), rng), rng); },
  result(s) { if (!s.over) return null; const x = s.b.stack, hi = Math.max(...x); return { winners: x.flatMap((n, i) => (n === hi ? [i] : [])), notes: x.map((n) => (n ? `칩 ${n}개` : '탈락')) }; },
  botDelay: (v) => (v.phase === 'end' ? 7500 : 1300),
};
export { potOf };
