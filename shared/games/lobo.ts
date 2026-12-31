/** 폭탄 77: 카드를 내며 합계를 올린다. 11의 배수를 만들거나 77을 넘기면 목숨을 잃는다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const DOUBLE = 200, TURN = 201, LIMIT = 77, LIVES = 3;
const DECK = [...[0, -10, DOUBLE].flatMap((c) => Array(4).fill(c)), ...Array(5).fill(TURN), 76, ...Array(8).fill(10), ...[2, 3, 4, 5, 6, 7, 8, 9].flatMap((c) => Array(3).fill(c)), 11, 22, 33, 44, 55, 66] as number[];
export const cardText = (c: number) => (c === DOUBLE ? '두 번' : c === TURN ? '거꾸로' : c < 0 ? `−${-c}` : `${c}`);
export const after = (total: number, c: number) => (c === DOUBLE || c === TURN ? total : Math.max(0, total + c));
export const boom = (total: number, c: number) => { const t = after(total, c); return t >= LIMIT ? 2 : t !== total && t > 0 && t % 11 === 0 ? 1 : 0; };
export interface LoboState { hands: number[][]; deck: number[]; pile: number[]; total: number; turn: number; dir: 1 | -1; need: number; lives: number[]; hit: { seat: number; total: number; big: boolean } | null; log: string[]; tick: number; round: number; phase: 'play' | 'end'; next: number; by: number; piled: number }
export interface LoboView extends Omit<LoboState, 'hands' | 'deck' | 'pile'> { hand: number[]; counts: number[]; deck: number; pile: number[] }
export type LoboAction = { t: 'play'; card: number } | { t: 'next' };
const say = (s: LoboState, t: string) => { s.log = [...s.log.slice(-299), t]; }, alive = (s: { lives: number[] }) => s.lives.flatMap((l, i) => (l >= 0 ? [i] : []));
function deal(s: LoboState, rng: Rng) { s.deck = shuffle([...DECK], rng); s.pile = []; s.total = 0; s.dir = 1; s.need = 1; s.hands = s.lives.map((l) => (l >= 0 ? s.deck.splice(0, 5) : [])); s.phase = 'play'; s.turn = s.next; }
const step = (s: LoboState, from: number) => { const n = s.lives.length; let p = from; do p = (p + s.dir + n) % n; while (s.lives[p] < 0); return p; };
export const lobo: GameEngine<LoboState, LoboAction, LoboView> = {
  create(n, rng) { const s: LoboState = { hands: [], deck: [], pile: [], total: 0, turn: 0, dir: 1, need: 1, lives: Array(n).fill(LIVES), hit: null, log: [], tick: 0, round: 1, phase: 'play', next: 0, by: 0, piled: 0 }; deal(s, rng); return s; },
  actors: (s) => (alive(s).length < 2 ? [] : s.phase === 'end' ? s.lives.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.round++; s.hit = null; deal(s, rng); s.tick++; return null; }
    if (a.t !== 'play' || !s.hands[p].includes(a.card)) return '낼 카드를 골라 주세요.';
    const c = a.card, b = boom(s.total, c), t = after(s.total, c); s.hands[p].splice(s.hands[p].indexOf(c), 1); s.pile.push(c); s.by = p; s.piled++; s.total = t; s.hit = null;
    if (!s.deck.length) s.deck = shuffle(s.pile.splice(0, s.pile.length - 1), rng); if (s.deck.length) s.hands[p].push(s.deck.pop()!);
    say(s, `{${p}} ${cardText(c)} → 합계 ${t}`);
    if (b) { s.lives[p]--; s.hit = { seat: p, total: t, big: b === 2 }; say(s, `{${p}} ${b === 2 ? `펑! ${LIMIT}을 넘겼어요.` : `${t}${/[2459]$/.test(String(t)) ? '는' : '은'} 11의 배수!`} ${s.lives[p] < 0 ? '탈락했어요.' : `남은 목숨 ${s.lives[p]}`}`); }
    if (c === TURN) s.dir = s.dir === 1 ? -1 : 1;
    if (alive(s).length < 2) { s.tick++; return null; }
    if (b === 2) { s.next = s.lives[p] >= 0 ? p : step(s, p); s.phase = 'end'; }
    else if (s.lives[p] < 0) { s.hands[p] = []; s.need = 1; s.turn = step(s, p); }
    else if (c === DOUBLE) { s.need = 2; s.turn = step(s, p); }
    else if (s.need > 1) s.need--;
    else s.turn = step(s, p);
    s.tick++; return null;
  },
  view: ({ hands, deck, pile, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, pile: pile.slice(-5) }),
  bot(v, _p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const cost = (c: number) => { const b = boom(v.total, c), t = after(v.total, c); return b * 100 + (c === 0 || c === TURN || c === DOUBLE || c < 0 ? (t > 60 ? 1 : 14) : 6 - Math.min(5, c / 3)) + (c === 76 && !b ? -8 : 0) + rng() * 4; };
    return { t: 'play', card: [...v.hand].sort((a, b) => cost(a) - cost(b))[0] };
  },
  result(s) { const a = alive(s); return a.length > 1 ? null : { winners: a, notes: s.lives.map((l) => (l < 0 ? '탈락' : `목숨 ${l}개 남음`)) }; },
  botDelay: (v) => (v.phase === 'end' ? 4200 : v.hit ? 2200 : 1200),
};
