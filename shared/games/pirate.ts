/** 해적왕: 몇 번 이길지 먼저 외치고, 딱 그만큼만 이겨야 한다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const ROUNDS = 10, DECK = 70, FLEE = 56, CREW = 61, TWIN = 66, SIREN = 67, KING = 69;
export const SUIT_NAME = ['앵무새', '보물 상자', '보물 지도', '검은 깃발'];
export type Kind = 'num' | 'flee' | 'crew' | 'twin' | 'siren' | 'king';
export const kindOf = (c: number): Kind => (c < FLEE ? 'num' : c < CREW ? 'flee' : c < TWIN ? 'crew' : c === TWIN ? 'twin' : c < KING ? 'siren' : 'king');
export const suitOf = (c: number) => (c < FLEE ? Math.floor(c / 14) : -1), valOf = (c: number) => (c % 14) + 1;
export const cardName = (c: number) => ({ num: `${SUIT_NAME[suitOf(c)]} ${valOf(c)}`, flee: '도망', crew: '해적', twin: '두 얼굴의 선장', siren: '인어', king: '해적왕' })[kindOf(c)];
export interface Play { seat: number; card: number; /** 두 얼굴의 선장을 도망으로 냈는지 */ flee?: boolean }
export interface PirateState { hands: number[][]; bids: (number | null)[]; won: number[]; bonus: number[]; score: number[]; gain: number[]; trick: Play[]; last: { plays: Play[]; winner: number } | null; lead: number; turn: number; round: number; size: number; phase: 'bid' | 'play' | 'end'; played: number; log: string[]; tick: number; over: boolean }
export interface PirateView extends Omit<PirateState, 'hands' | 'bids'> { hand: number[]; counts: number[]; bids: (number | null)[]; ready: boolean[] }
export type PirateAction = { t: 'bid'; n: number } | { t: 'play'; card: number; flee?: boolean } | { t: 'next' };
const say = (s: PirateState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const type = (p: Play): Kind => { const k = kindOf(p.card); return k === 'twin' ? (p.flee ? 'flee' : 'crew') : k; };
/** 따라 내야 하는 무늬. 도망 다음의 첫 숫자 카드가 정하고, 인물이 먼저 나오면 없다 */
export function leadSuit(t: Play[]) { for (const p of t) { const k = type(p); if (k === 'num') return suitOf(p.card); if (k !== 'flee') return -1; } return -1; }
export function canPlay(hand: number[], t: Play[], c: number) { const l = leadSuit(t); return l < 0 || suitOf(c) < 0 || suitOf(c) === l || !hand.some((x) => suitOf(x) === l); }
export function winner(t: Play[]): Play {
  const has = (k: Kind) => t.find((p) => type(p) === k), king = has('king'), crew = has('crew'), siren = has('siren');
  if (king) return siren ?? king; if (crew) return crew; if (siren) return siren;
  const l = leadSuit(t), nums = t.filter((p) => type(p) === 'num'); if (!nums.length) return t[0];
  const rank = (p: Play) => (suitOf(p.card) === 3 ? 100 : suitOf(p.card) === l ? 50 : 0) + valOf(p.card); return nums.reduce((a, p) => (rank(p) > rank(a) ? p : a));
}
const sortHand = (h: number[]) => h.sort((a, b) => a - b);
function deal(s: PirateState, rng: Rng) { const d = shuffle(Array.from({ length: DECK }, (_, i) => i), rng), n = s.score.length; s.size = Math.min(s.round, Math.floor(DECK / n)); s.hands = s.score.map(() => sortHand(d.splice(0, s.size))); s.bids = s.score.map(() => null); s.won = s.score.map(() => 0); s.bonus = s.score.map(() => 0); s.trick = []; s.last = null; s.phase = 'bid'; s.turn = s.lead = (s.round - 1) % n; }
/** 이긴 사람이 챙기는 덤 점수 */
function prize(t: Play[], w: Play) { let b = 0; for (const p of t) if (type(p) === 'num' && valOf(p.card) === 14) b += suitOf(p.card) === 3 ? 20 : 10; const k = type(w), n = (x: Kind) => t.filter((p) => type(p) === x).length; if (k === 'king') b += 30 * n('crew'); if (k === 'crew') b += 20 * n('siren'); if (k === 'siren' && n('king')) b += 40; return b; }
export const gainOf = (bid: number, won: number, size: number, bonus: number) => (bid === won ? (bid ? 20 * bid : 10 * size) + bonus : bid ? -10 * Math.abs(bid - won) : -10 * size);
export const pirate: GameEngine<PirateState, PirateAction, PirateView> = {
  create(n, rng) { const z = Array(n).fill(0) as number[], s: PirateState = { hands: [], bids: [], won: [], bonus: [], score: [...z], gain: [...z], trick: [], last: null, lead: 0, turn: 0, round: 1, size: 1, phase: 'bid', played: 0, log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'bid' ? s.bids.flatMap((b, i) => (b === null ? [i] : [])) : s.phase === 'end' ? s.score.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    const n = s.score.length;
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 라운드를 시작해 주세요.'; s.round++; deal(s, rng); }
    else if (s.phase === 'bid') {
      if (a.t !== 'bid' || !isInt(a.n, 0, s.size)) return '몇 번 이길지 골라 주세요.';
      s.bids[p] = a.n; if (s.bids.every((b) => b !== null)) { s.phase = 'play'; s.bids.forEach((b, i) => say(s, `{${i}} "${b}번 이긴다!"`)); }
    } else {
      if (a.t !== 'play' || !s.hands[p].includes(a.card)) return '낼 카드를 골라 주세요.';
      if (!canPlay(s.hands[p], s.trick, a.card)) return `${SUIT_NAME[leadSuit(s.trick)]} 카드를 내야 해요.`;
      s.hands[p] = s.hands[p].filter((c) => c !== a.card); const q: Play = { seat: p, card: a.card, ...(a.card === TWIN && { flee: !!a.flee }) }; s.trick.push(q); s.played++; say(s, `{${p}} ${cardName(a.card)}${a.card === TWIN ? (a.flee ? ' (도망)' : ' (해적)') : ''}`);
      if (s.trick.length < n) s.turn = (p + 1) % n;
      else {
        const w = winner(s.trick), b = prize(s.trick, w); s.won[w.seat]++; s.bonus[w.seat] += b; s.last = { plays: s.trick, winner: w.seat }; s.trick = []; s.turn = s.lead = w.seat; say(s, `{${w.seat}} 이겼어요! (${s.won[w.seat]}/${s.bids[w.seat]})${b ? ` 덤 ${b}점 후보` : ''}`);
        if (!s.hands[p].length) { s.gain = s.score.map((_, i) => gainOf(s.bids[i]!, s.won[i], s.size, s.bonus[i])); s.score = s.score.map((x, i) => x + s.gain[i]); s.gain.forEach((g, i) => say(s, `{${i}} ${s.bids[i]}번 외치고 ${s.won[i]}번 승, ${g >= 0 ? '+' : ''}${g}점`)); if (s.round >= ROUNDS) s.over = true; else s.phase = 'end'; }
      }
    }
    s.tick++; return null;
  },
  // 외친 수는 모두가 고른 뒤에 한꺼번에 보여 준다
  view: ({ hands, bids, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), ready: bids.map((b) => b !== null), bids: s.phase === 'bid' ? bids.map((b, i) => (i === seat ? b : null)) : bids }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const n = v.score.length, power = (c: number) => { const k = kindOf(c), x = valOf(c); return k === 'king' ? 0.93 : k === 'crew' ? 0.8 : k === 'twin' ? 0.7 : k === 'siren' ? 0.5 : k === 'flee' ? 0 : suitOf(c) === 3 ? Math.max(0.08, (x + 3) / 19) : Math.max(0, (x - 7) / 14); };
    if (v.phase === 'bid') { const e = v.hand.reduce((a, c) => a + power(c), 0) * Math.pow(4 / n, 0.35); return { t: 'bid', n: Math.max(0, Math.min(v.size, Math.round(e - 0.12 + (rng() - 0.5) * 0.4))) }; }
    const need = v.bids[p]! - v.won[p], ok = v.hand.filter((c) => canPlay(v.hand, v.trick, c)), wins = (c: number) => winner([...v.trick, { seat: p, card: c, flee: need <= 0 }]).seat === p && (v.trick.length > 0 || power(c) > 0.3), end = v.trick.length === n - 1;
    const by = (a: number[], up: boolean) => [...a].sort((x, y) => (up ? 1 : -1) * (power(x) - power(y)))[0], W = ok.filter(wins), L = ok.filter((c) => !wins(c));
    const card = need > 0 ? (W.length ? by(W, end) : by(L, true)) : L.length ? by(L, false) : by(ok, true);
    return { t: 'play', card, ...(card === TWIN && { flee: need <= 0 }) };
  },
  result(s) { if (!s.over) return null; const hi = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === hi ? [i] : [])), notes: s.score.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.phase === 'end' ? 7000 : v.phase === 'bid' ? 900 : v.trick.length ? 950 : v.last ? 2300 : 1200),
};
