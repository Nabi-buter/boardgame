/** 왕과 농노: 숫자가 낮을수록 귀한 카드. 먼저 털어 낸 순서대로 다음 판의 신분이 정해진다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const JESTER = 13, HANDS = 3;
export const RANKS = ['', '왕', '대주교', '시종장', '남작 부인', '수녀원장', '기사', '재봉사', '석공', '요리사', '양치기', '광부', '농노', '어릿광대'];
/** 자리 이름. 순위 k, 인원 n */
export const placeName = (k: number, n: number) => (k === 0 ? '왕' : k === n - 1 ? '농노' : k === 1 ? '총리' : k === n - 2 ? '소작농' : '상인');
export interface RanksState { hands: number[][]; /** 신분이 높은 순서의 좌석 */ order: number[]; turn: number; pile: { rank: number; n: number; seat: number } | null; played: { seat: number; cards: number[] } | null; passes: number; passed: boolean[]; out: number[]; phase: 'revolt' | 'tax' | 'play' | 'end'; tax: { from: number; to: number; n: number }[]; deal: number; score: number[]; places: number[]; log: string[]; tick: number; over: boolean }
export interface RanksView extends Omit<RanksState, 'hands'> { hand: number[]; counts: number[] }
export type RanksAction = { t: 'play'; cards: number[] } | { t: 'pass' } | { t: 'give'; cards: number[] } | { t: 'revolt'; yes: boolean } | { t: 'next' };
const say = (s: RanksState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 어릿광대는 함께 낸 카드와 같은 숫자가 된다 */
export const rankOf = (c: number[]) => { const r = c.filter((x) => x !== JESTER); return r.length ? (r.every((x) => x === r[0]) ? r[0] : 0) : JESTER; };
const remove = (h: number[], c: unknown): number[] | null => { if (!Array.isArray(c) || !c.length) return null; const r = [...h]; for (const x of c) { const i = r.indexOf(x as number); if (i < 0) return null; r.splice(i, 1); } return r; };
export function playError(pile: RanksState['pile'], c: number[]): string | null {
  if (!c.length) return '낼 카드를 골라 주세요.';
  const r = rankOf(c); if (!r) return '같은 숫자끼리만 함께 낼 수 있어요.';
  if (pile && c.length !== pile.n) return `${pile.n}장을 내야 해요.`;
  if (pile && r >= pile.rank) return `${pile.rank}보다 낮은 숫자를 내야 해요.`;
  return null;
}
function begin(s: RanksState, rng: Rng) {
  const n = s.order.length, d = shuffle([JESTER, JESTER, ...Array.from({ length: 12 }, (_, i) => Array<number>(i + 1).fill(i + 1)).flat()], rng);
  s.hands = s.hands.map(() => []); d.forEach((c, i) => s.hands[s.order[i % n]].push(c)); s.hands.forEach((h) => h.sort((a, b) => a - b));
  s.pile = null; s.played = null; s.passes = 0; s.passed = Array(n).fill(false); s.out = []; s.turn = s.order[0]; s.tax = [];
  if (s.deal === 1) { s.phase = 'play'; return; } // 첫 판은 신분을 제비로 정해서 세금이 없다
  const r = s.hands.findIndex((h) => h.filter((c) => c === JESTER).length === 2);
  if (r >= 0) { s.phase = 'revolt'; s.turn = r; } else levy(s);
}
/** 낮은 신분은 가장 좋은 카드를 바치고, 높은 신분은 골라서 돌려준다 */
function levy(s: RanksState) {
  const o = s.order, n = o.length, pairs = [{ from: o[0], to: o[n - 1], n: 2 }, { from: o[1], to: o[n - 2], n: 1 }];
  for (const p of pairs) for (const c of s.hands[p.to].filter((x) => x !== JESTER).slice(0, p.n)) { s.hands[p.to].splice(s.hands[p.to].indexOf(c), 1); s.hands[p.from].push(c); s.hands[p.from].sort((a, b) => a - b); }
  s.tax = pairs; s.phase = 'tax'; s.turn = o[0]; say(s, `{${o[n - 1]}}, {${o[n - 2]}} 가장 좋은 카드를 세금으로 바쳤어요.`);
}
const nextAlive = (s: RanksState, from: number) => { const n = s.order.length, i = s.order.indexOf(from); for (let k = 1; k <= n; k++) { const q = s.order[(i + k) % n]; if (s.hands[q].length) return q; } return from; };
export const ranks: GameEngine<RanksState, RanksAction, RanksView> = {
  create(n, rng) { const s: RanksState = { hands: Array.from({ length: n }, () => []), order: shuffle(Array.from({ length: n }, (_, i) => i), rng), turn: 0, pile: null, played: null, passes: 0, passed: [], out: [], phase: 'play', tax: [], deal: 1, score: Array(n).fill(0), places: Array(n).fill(0), log: [], tick: 0, over: false }; begin(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'tax' ? s.tax.map((t) => t.from) : s.phase === 'end' ? s.order.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    const n = s.order.length;
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.deal++; say(s, `${s.deal}번째 판이에요. 신분이 바뀌었어요.`); begin(s, rng); }
    else if (s.phase === 'revolt') {
      if (a.t !== 'revolt') return '혁명을 일으킬지 골라 주세요.';
      if (a.yes === true) { const low = s.order[n - 1] === p; if (low) s.order.reverse(); say(s, `{${p}} ${low ? '대혁명! 신분이 모두 뒤집혔어요!' : '혁명! 이번 판은 세금이 없어요.'}`); s.phase = 'play'; s.turn = s.order[0]; } else levy(s);
    } else if (s.phase === 'tax') {
      const t = s.tax.find((x) => x.from === p)!, r = a.t === 'give' ? remove(s.hands[p], a.cards) : null;
      if (!r || a.t !== 'give' || a.cards.length !== t.n) return `돌려줄 카드 ${t.n}장을 골라 주세요.`;
      s.hands[p] = r; s.hands[t.to].push(...a.cards); s.hands[t.to].sort((x, y) => x - y); s.tax = s.tax.filter((x) => x !== t); say(s, `{${p}} 카드 ${t.n}장을 돌려줬어요.`);
      if (!s.tax.length) { s.phase = 'play'; s.turn = s.order[0]; }
    } else if (a.t === 'pass') {
      if (!s.pile) return '먼저 시작할 때는 꼭 내야 해요.';
      s.passes++; s.passed[p] = true; const lead = s.pile.seat, alive = s.hands.filter((h, i) => h.length && i !== lead).length;
      if (s.passes >= alive) { s.turn = s.hands[lead].length ? lead : nextAlive(s, lead); s.pile = null; s.passes = 0; s.passed.fill(false); say(s, `{${s.turn}} 새로 시작해요.`); } else s.turn = nextAlive(s, p);
    } else if (a.t === 'play') {
      const r = remove(s.hands[p], a.cards); if (!r) return '낼 카드를 골라 주세요.';
      const e = playError(s.pile, a.cards); if (e) return e;
      s.hands[p] = r; s.pile = { rank: rankOf(a.cards), n: a.cards.length, seat: p }; s.played = { seat: p, cards: [...a.cards].sort((x, y) => x - y) }; s.passes = 0; s.passed.fill(false);
      say(s, `{${p}} ${RANKS[s.pile.rank]}${s.pile.rank === JESTER ? '' : `(${s.pile.rank})`} ${a.cards.length}장`);
      if (!r.length) { s.out.push(p); say(s, `{${p}} ${s.out.length}등으로 다 털었어요!`); }
      const left = s.hands.flatMap((h, i) => (h.length ? [i] : []));
      if (left.length <= 1) {
        s.out.push(...left); s.out.forEach((q, k) => { s.score[q] += n - 1 - k; s.places[q] = k; }); s.order = [...s.out];
        if (s.deal >= HANDS) s.over = true; else s.phase = 'end';
      } else s.turn = nextAlive(s, p);
    } else return '카드를 내거나 넘겨 주세요.';
    s.tick++; return null;
  },
  view: ({ hands, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length) }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    if (v.phase === 'revolt') return { t: 'revolt', yes: v.order.indexOf(p) >= v.order.length / 2 };
    const g = new Map<number, number>(); for (const c of v.hand) g.set(c, (g.get(c) ?? 0) + 1);
    const wild = g.get(JESTER) ?? 0, own = [...g].filter(([r]) => r !== JESTER);
    if (v.phase === 'tax') { const n = v.tax.find((t) => t.from === p)!.n, l = own.sort((a, b) => a[1] - b[1] || b[0] - a[0]).filter(([r]) => r > 4), out: number[] = []; for (const [r, k] of l) for (let i = 0; i < k && out.length < n; i++) out.push(r); for (const c of [...v.hand].reverse()) if (out.length < n && out.filter((x) => x === c).length < g.get(c)!) out.push(c); return { t: 'give', cards: out }; }
    const make = (r: number, n: number) => { const k = Math.min(n, g.get(r)!); return [...Array(k).fill(r), ...Array(n - k).fill(JESTER)]; };
    if (!v.pile) { if (!own.length) return { t: 'play', cards: v.hand }; const [r, k] = own.sort((a, b) => b[0] + b[1] * 0.6 - a[0] - a[1] * 0.6)[0]; return { t: 'play', cards: own.length === 1 ? make(r, k + wild) : make(r, k) }; }
    const n = v.pile.n, short = v.hand.length <= 6 || Math.min(...v.counts.filter(Boolean)) <= 4;
    const can = own.filter(([r, k]) => r < v.pile!.rank && k + wild >= n).map(([r, k]) => ({ r, cost: (k > n ? (k - n) * 1.6 : 0) + Math.max(0, n - k) * (short ? 2 : 7) + (r <= 3 ? (4 - r) * 1.6 : 0) - r * 0.35 })).sort((a, b) => a.cost - b.cost)[0];
    return can && can.cost < (short ? 9 : 2.6) + rng() * 2 ? { t: 'play', cards: make(can.r, n) } : { t: 'pass' };
  },
  result(s) { if (!s.over) return null; const hi = Math.max(...s.score), tie = s.score.flatMap((x, i) => (x === hi ? [i] : [])), w = tie.sort((a, b) => s.places[a] - s.places[b])[0]; return { winners: [w], notes: s.score.map((x, i) => `${x}점 · 마지막 신분 ${placeName(s.places[i], s.score.length)}`) }; },
  botDelay: (v) => (v.phase === 'end' ? 6000 : v.phase === 'tax' ? 1500 : 1150),
};
