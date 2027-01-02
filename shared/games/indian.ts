/** 인디언 포커: 내 카드만 못 본다. 남의 카드와 표정을 보고 걸거나 접는다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';
import { betBot, inHand, move, newBets, nextSeat, openHand, pay, seek, share } from './bets.ts';
import type { BetMove, Bets } from './bets.ts';

export const HANDS = 20, TOP = 10, PENALTY = 5;
/** 카드 번호 0~39 → 숫자 1~10 (네 장씩) */
export const numOf = (c: number) => (c % 10) + 1;
export interface IndianState { b: Bets; card: number[]; deck: number[]; used: number[]; first: number; hand: number; ante: number; phase: 'bet' | 'end'; open: boolean; win: { won: number[]; seats: number[]; fine: number[] } | null; out: number[]; log: string[]; tick: number; over: boolean }
export interface IndianView extends Omit<IndianState, 'deck' | 'card'> { card: (number | null)[]; left: number }
export type IndianAction = BetMove | { t: 'next' };
const say = (s: IndianState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function deal(s: IndianState, rng: Rng) {
  const b = s.b, n = b.stack.length; s.ante = 1 + Math.floor((s.hand - 1) / 5); openHand(b, s.ante); const live = inHand(b);
  if (s.deck.length < live.length) { s.deck = shuffle(Array.from({ length: 40 }, (_, i) => i), rng); s.used = []; say(s, '카드 40장을 다시 섞었어요'); }
  s.card = Array(n).fill(-1); for (const i of live) { s.card[i] = s.deck.pop()!; } s.phase = 'bet'; s.open = false; s.win = null; s.first = nextSeat(b, s.first); say(s, `— ${s.hand}번째 판 · 참가비 ${s.ante} —`);
  const first = s.first; for (const i of live) pay(b, i, s.ante); b.bet = Array(n).fill(0); b.high = 0; b.turn = seek(b, first); if (b.turn < 0) finish(s);
}
function finish(s: IndianState) {
  const b = s.b, live = inHand(b), show = live.length > 1, hi = Math.max(...live.map((i) => numOf(s.card[i]))), fine = b.stack.map(() => 0);
  // 가장 센 10을 들고 접으면 벌칙
  b.fold.forEach((f, i) => { if (f && s.card[i] >= 0 && numOf(s.card[i]) === TOP) { fine[i] = Math.min(PENALTY, b.stack[i]); b.stack[i] -= fine[i]; } });
  const won = share(b, (who) => { const m = Math.max(...who.map((i) => numOf(s.card[i]))); return show ? who.filter((i) => numOf(s.card[i]) === m) : who; }), seats = show ? live.filter((i) => numOf(s.card[i]) === hi) : live, extra = fine.reduce((a, x) => a + x, 0);
  if (extra) { won[seats[0]] += extra; b.stack[seats[0]] += extra; }
  s.win = { won, seats, fine }; s.open = true; for (const i of live) if (won[i]) say(s, `{${i}} ${show ? `숫자 ${numOf(s.card[i])}, ` : '모두 접어서 '}칩 ${won[i]}개를 가져가요`);
  fine.forEach((x, i) => { if (x) say(s, `{${i}} 10을 들고 접어서 벌칙 ${x}개`); }); b.stack.forEach((x, i) => { if (!x && !s.out.includes(i)) { s.out.push(i); say(s, `{${i}} 칩을 모두 잃었어요`); } });
  s.used.push(...s.card.filter((c) => c >= 0)); b.turn = -1; s.phase = 'end'; if (b.stack.filter((x) => x > 0).length < 2 || s.hand >= HANDS) s.over = true;
}
export const indian: GameEngine<IndianState, IndianAction, IndianView> = {
  create(n, rng) { const s: IndianState = { b: newBets(n), card: [], deck: [], used: [], first: Math.floor(rng() * n), hand: 1, ante: 1, phase: 'bet', open: false, win: null, out: [], log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.b.stack.map((_, i) => i) : [s.b.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.hand++; deal(s, rng); }
    else { if (a.t === 'next') return '아직 판이 끝나지 않았어요.'; const e = move(s.b, p, a); if (e) return e; say(s, `{${p}} ${s.b.said[p]}`); s.b.turn = seek(s.b, (p + 1) % s.b.stack.length); if (s.b.turn < 0) finish(s); }
    s.tick++; return null;
  },
  // 내 카드만 가린다. 접은 뒤에도 판이 끝날 때까지 모른다
  view: ({ deck, card, ...s }, seat) => ({ ...s, left: deck.length, card: card.map((c, i) => (c < 0 ? -1 : s.open || (seat !== null && i !== seat) ? c : null)) }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const live = inHand(v.b).filter((i) => i !== p), m = Math.max(...live.map((i) => numOf(v.card[i]!))), seen = new Set([...v.used, ...v.card.filter((c): c is number => c !== null && c >= 0)]), pool = Array.from({ length: 40 }, (_, i) => i).filter((c) => !seen.has(c));
    let w = pool.reduce((a, c) => a + (numOf(c) > m ? 1 : numOf(c) === m ? 0.5 : 0), 0) / (pool.length || 1);
    // 상대가 세게 나오면 내 카드가 낮아 보인다는 뜻
    w *= 1 - Math.min(0.3, v.b.high / 120); return betBot(v.b, p, w, rng);
  },
  result(s) { if (!s.over) return null; const x = s.b.stack, hi = Math.max(...x); return { winners: x.flatMap((n, i) => (n === hi ? [i] : [])), notes: x.map((n) => (n ? `칩 ${n}개` : '탈락')) }; },
  botDelay: (v) => (v.phase === 'end' ? 6000 : 1400),
};
