/** 섯다: 화투 두 장의 족보로 겨룬다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';
import { betBot, inHand, move, newBets, nextSeat, openHand, openRound, pay, seek, share } from './bets.ts';
import type { BetMove, Bets } from './bets.ts';

export const HANDS = 15;
/** 카드 번호 0~19: 월 = floor/2 + 1. 짝수 번호가 광(1·3·8월)이나 열끗, 홀수 번호가 띠(8월은 열끗) */
export const mon = (c: number) => Math.floor(c / 2) + 1;
const main = (c: number) => c % 2 === 0;
export interface Hand { name: string; /** 클수록 세다 */ power: number; kind?: 'judge' | 'catch' | 'nine' | 'nine2' }
const PAIR: Record<string, [string, number]> = { '1,2': ['알리', 26], '1,4': ['독사', 25], '1,9': ['구삥', 24], '1,10': ['장삥', 23], '4,10': ['장사', 22], '4,6': ['세륙', 21] };
/** 상대를 보기 전의 족보 */
export function seotdaHand(a: number, b: number): Hand {
  const [x, y] = mon(a) < mon(b) ? [a, b] : [b, a], m = mon(x), n = mon(y), both = main(x) && main(y), k = `${m},${n}`;
  if (both && k === '3,8') return { name: '38광땡', power: 50 }; if (both && (k === '1,3' || k === '1,8')) return { name: `1${n}광땡`, power: 45 };
  if (m === n) return { name: m === 10 ? '장땡' : `${m}땡`, power: 30 + m };
  if (both && k === '4,7') return { name: '암행어사', power: 1, kind: 'judge' }; if (both && k === '3,7') return { name: '땡잡이', power: 0, kind: 'catch' };
  if (k === '4,9') return both ? { name: '멍텅구리 구사', power: 3, kind: 'nine2' } : { name: '구사', power: 3, kind: 'nine' };
  if (PAIR[k]) return { name: PAIR[k][0], power: PAIR[k][1] };
  const e = (m + n) % 10; return { name: e === 9 ? '갑오' : e === 0 ? '망통' : `${e}끗`, power: e };
}
/** 겨루는 사람들의 센 정도. null이면 구사로 다시 한다 */
export function settle(h: Hand[]): number[] | null {
  const top = Math.max(...h.map((x) => x.power)), p = h.map((x) => (x.kind === 'judge' && top === 45 ? 46 : x.kind === 'catch' && top >= 31 && top <= 39 ? 40 - 0.5 : x.power)), best = Math.max(...p);
  if (h.some((x) => x.kind === 'nine') && best <= 26) return null; if (h.some((x) => x.kind === 'nine2') && best < 40) return null; return p;
}
export interface SeotdaState { b: Bets; cards: number[][]; deck: number[]; first: number; round: 1 | 2; hand: number; ante: number; again: number; phase: 'bet' | 'end'; open: boolean; win: { won: number[]; seats: number[]; names: (string | null)[] } | null; out: number[]; log: string[]; tick: number; over: boolean }
export interface SeotdaView extends Omit<SeotdaState, 'deck' | 'cards'> { cards: (number[] | null)[] }
export type SeotdaAction = BetMove | { t: 'next' };
const say = (s: SeotdaState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 한 장씩 돌리고 첫 번째 걸기 */
function hand1(s: SeotdaState, rng: Rng) { const b = s.b; s.deck = shuffle(Array.from({ length: 20 }, (_, i) => i), rng); s.cards = b.fold.map((f) => (f ? [] : [s.deck.pop()!])); s.round = 1; openRound(b, s.ante); b.turn = seek(b, s.first); }
function deal(s: SeotdaState, rng: Rng) {
  const b = s.b; s.ante = 1 + Math.floor((s.hand - 1) / 4); openHand(b, s.ante); s.first = s.win ? (b.stack[s.win.seats[0]] > 0 ? s.win.seats[0] : nextSeat(b, s.win.seats[0])) : nextSeat(b, s.first); s.phase = 'bet'; s.open = false; s.win = null; s.again = 0;
  say(s, `— ${s.hand}번째 판 · 참가비 ${s.ante} —`); for (const i of inHand(b)) pay(b, i, s.ante); hand1(s, rng); flow(s, rng);
}
function flow(s: SeotdaState, rng: Rng) {
  const b = s.b;
  while (b.turn < 0) {
    const live = inHand(b); if (live.length < 2) return finish(s, null);
    if (s.round === 1) { for (const i of live) s.cards[i].push(s.deck.pop()!); s.round = 2; openRound(b, s.ante); say(s, '두 번째 카드를 받았어요'); if (live.filter((i) => b.stack[i] > 0).length > 1) b.turn = seek(b, s.first); continue; }
    const p = settle(live.map((i) => seotdaHand(s.cards[i][0], s.cards[i][1])));
    // 구사: 건 칩은 두고 카드만 다시 받는다
    if (!p && s.again < 3) { s.again++; say(s, `${live.map((i) => `{${i}} ${seotdaHand(s.cards[i][0], s.cards[i][1]).name}`).join(', ')} → 구사! 판돈을 두고 다시 해요`); hand1(s, rng); continue; }
    return finish(s, p ?? live.map((i) => seotdaHand(s.cards[i][0], s.cards[i][1]).power));
  }
}
function finish(s: SeotdaState, p: number[] | null) {
  const b = s.b, live = inHand(b), pw = (i: number) => (p ? p[live.indexOf(i)] : 0), top = (who: number[]) => { const m = Math.max(...who.map(pw)); return who.filter((i) => pw(i) === m); }, won = share(b, top), seats = top(live);
  s.win = { won, seats, names: s.cards.map((c, i) => (p && !b.fold[i] ? seotdaHand(c[0], c[1]).name : null)) }; s.open = !!p;
  if (p) for (const i of live) if (!won[i]) say(s, `{${i}} ${s.win.names[i]}`); for (const i of live) if (won[i]) say(s, `{${i}} ${s.win.names[i] ? `${s.win.names[i]}, ` : '모두 죽어서 '}칩 ${won[i]}개를 가져가요`);
  b.stack.forEach((x, i) => { if (!x && !s.out.includes(i)) { s.out.push(i); say(s, `{${i}} 칩을 모두 잃었어요`); } }); b.turn = -1; s.phase = 'end'; if (b.stack.filter((x) => x > 0).length < 2 || s.hand >= HANDS) s.over = true;
}
export const seotda: GameEngine<SeotdaState, SeotdaAction, SeotdaView> = {
  create(n, rng) { const s: SeotdaState = { b: newBets(n), cards: [], deck: [], first: Math.floor(rng() * n), round: 1, hand: 1, ante: 1, again: 0, phase: 'bet', open: false, win: null, out: [], log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.b.stack.map((_, i) => i) : [s.b.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.hand++; deal(s, rng); }
    else { if (a.t === 'next') return '아직 판이 끝나지 않았어요.'; const e = move(s.b, p, a); if (e) return e; say(s, `{${p}} ${s.b.said[p]}`); s.b.turn = seek(s.b, (p + 1) % s.b.stack.length); flow(s, rng); }
    s.tick++; return null;
  },
  view: ({ deck: _d, cards, ...s }, seat) => ({ ...s, cards: cards.map((c, i) => (!c.length ? [] : i === seat || (s.open && !s.b.fold[i]) ? c : null)) }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const my = v.cards[p]!, foes = inHand(v.b).length - 1, rest = Array.from({ length: 20 }, (_, i) => i).filter((c) => !my.includes(c)); let w = 0; const N = 150;
    for (let k = 0; k < N; k++) { shuffle(rest, rng); let j = 0; const h = [seotdaHand(my[0], my[1] ?? rest[j++])]; for (let f = 0; f < foes; f++) h.push(seotdaHand(rest[j++], rest[j++])); const q = settle(h); if (!q) { w += 1 / (foes + 1); continue; } const m = Math.max(...q); if (q[0] === m) w += 1 / q.filter((x) => x === m).length; }
    return betBot(v.b, p, w / N, rng);
  },
  result(s) { if (!s.over) return null; const x = s.b.stack, hi = Math.max(...x); return { winners: x.flatMap((n, i) => (n === hi ? [i] : [])), notes: x.map((n) => (n ? `칩 ${n}개` : '탈락')) }; },
  botDelay: (v) => (v.phase === 'end' ? 7000 : 1400),
};
