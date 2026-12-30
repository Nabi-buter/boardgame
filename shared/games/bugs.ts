/** 바퀴벌레 떠넘기기: 카드를 엎어 건네며 정체를 말한다. 참말일까 거짓말일까? */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const BUGS = [{ name: '바퀴벌레', icon: 'b_roach' }, { name: '박쥐', icon: 'b_bat' }, { name: '파리', icon: 'b_fly' }, { name: '두꺼비', icon: 'b_toad' }, { name: '전갈', icon: 'b_scorp' }, { name: '거미', icon: 'r_spider' }, { name: '쥐', icon: 'b_rat' }, { name: '노린재', icon: 'b_stink' }], MANY = 4;
export const itIs = (k: number) => BUGS[k].name + (k === 4 ? '이야' : '야');
export interface BugsState { hands: number[][]; open: number[][]; turn: number; phase: 'give' | 'face' | 'pass'; card: number | null; from: number; to: number; claim: number; seen: number[]; reveal: { card: number; claim: number; from: number; to: number; said: boolean; right: boolean } | null; loser: number | null; why: string; log: string[]; tick: number }
export interface BugsView extends Omit<BugsState, 'hands' | 'card'> { hand: number[]; counts: number[]; card: number | null }
export type BugsAction = { t: 'give'; card: number; to: number; claim: number } | { t: 'say'; yes: boolean } | { t: 'peek' } | { t: 'pass'; to: number; claim: number };
const say = (s: BugsState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 아직 이 카드를 보지 않아 건네받을 수 있는 사람 */
export const targets = (v: { open: number[][]; seen: number[]; phase: string }, p: number) => v.open.map((_, i) => i).filter((i) => i !== p && (v.phase === 'give' || !v.seen.includes(i)));
export const bugs: GameEngine<BugsState, BugsAction, BugsView> = {
  create(n, rng) { const d = shuffle(Array.from({ length: 64 }, (_, i) => i % 8), rng); if (n === 2) d.splice(0, 10); const hands: number[][] = Array.from({ length: n }, () => []); d.forEach((c, i) => hands[i % n].push(c)); hands.forEach((h) => h.sort((a, b) => a - b)); return { hands, open: hands.map(() => Array(8).fill(0)), turn: 0, phase: 'give', card: null, from: 0, to: 0, claim: 0, seen: [], reveal: null, loser: null, why: '', log: [], tick: 0 }; },
  actors: (s) => (s.loser !== null ? [] : [s.phase === 'give' ? s.turn : s.to]),
  act(s, p, a) {
    if (s.phase === 'give') {
      if (a.t !== 'give' || !s.hands[p].includes(a.card)) return '건넬 카드를 골라 주세요.';
      if (!targets(s, p).includes(a.to) || !isInt(a.claim, 0, 7)) return '받을 사람과 말할 이름을 골라 주세요.';
      s.hands[p].splice(s.hands[p].indexOf(a.card), 1); s.card = a.card; s.from = p; s.to = a.to; s.claim = a.claim; s.seen = [p]; s.reveal = null; s.phase = 'face'; say(s, `{${p}} → {${a.to}} "이건 ${itIs(a.claim)}."`);
    } else if (s.phase === 'pass') {
      if (a.t !== 'pass' || !targets(s, p).includes(a.to) || !isInt(a.claim, 0, 7)) return '넘길 사람과 말할 이름을 골라 주세요.';
      s.from = p; s.to = a.to; s.claim = a.claim; s.phase = 'face'; say(s, `{${p}} → {${a.to}} "이건 ${itIs(a.claim)}."`);
    } else if (a.t === 'peek') {
      if (!s.open.some((_, i) => i !== p && !s.seen.includes(i))) return '넘길 사람이 없어요. 참인지 거짓인지 골라 주세요.';
      s.seen.push(p); s.phase = 'pass'; say(s, `{${p}} 카드를 몰래 봤어요.`);
    } else if (a.t === 'say' && typeof a.yes === 'boolean') {
      const c = s.card!, right = (c === s.claim) === a.yes, got = right ? s.from : p; s.open[got][c]++; s.reveal = { card: c, claim: s.claim, from: s.from, to: p, said: a.yes, right }; s.card = null; s.phase = 'give'; s.turn = got;
      say(s, `{${p}} "${a.yes ? '참말' : '거짓말'}!" ${right ? '맞혔어요' : '틀렸어요'}. {${got}} ${BUGS[c].name} 카드를 받아요.`);
      if (s.open[got][c] >= MANY) { s.loser = got; s.why = `${BUGS[c].name} ${MANY}마리`; } else if (!s.hands[got].length) { s.loser = got; s.why = '건넬 카드가 없음'; }
    } else return '참말인지 거짓말인지 골라 주세요.';
    s.tick++; return null;
  },
  view: ({ hands, card, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), card: seat !== null && s.seen.includes(seat) ? card : null }),
  bot(v, p, rng) {
    const lie = (c: number) => { if (rng() < 0.5) return c; const o = [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => x !== c); return o[Math.floor(rng() * o.length)]; };
    const aim = () => { const t = targets(v, p); return t.map((i) => ({ i, w: Math.max(...v.open[i]) * 0.7 + rng() * 2.2 })).sort((a, b) => b.w - a.w)[0].i; };
    if (v.phase === 'give') { const to = aim(), c = [...v.hand].map((x) => ({ x, w: v.open[to][x] * 1.2 - v.open[p][x] * 0.7 + rng() * 2 })).sort((a, b) => b.w - a.w)[0].x; return { t: 'give', card: c, to, claim: lie(c) }; }
    if (v.phase === 'pass') return { t: 'pass', to: aim(), claim: lie(v.card!) };
    const can = v.open.some((_, i) => i !== p && !v.seen.includes(i)), known = v.hand.filter((c) => c === v.claim).length + v.open.reduce((a, o) => a + o[v.claim], 0);
    if (can && rng() < 0.28 + (v.open[p][v.claim] >= 2 ? 0.25 : 0)) return { t: 'peek' };
    return { t: 'say', yes: known >= 8 ? false : rng() < 0.62 - known * 0.075 };
  },
  result(s) { return s.loser === null ? null : { winners: s.hands.flatMap((_, i) => (i === s.loser ? [] : [i])), notes: s.open.map((o, i) => (i === s.loser ? `졌어요: ${s.why}` : `벌레 ${o.reduce((a, b) => a + b, 0)}마리`)) }; },
  botDelay: (v) => (v.phase === 'give' && v.reveal ? 3200 : 1900),
};
