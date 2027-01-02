/** 블랙잭: 모두 함께 딜러와 겨룬다. 21을 넘지 않으면서 딜러보다 크게 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const ROUNDS = 10, START = 100, MIN = 5;
/** 카드 번호 0~51 네 벌. 무늬×13 + (A=0 … K=12) */
export const cardOf = (c: number) => c % 52;
const val = (c: number) => Math.min(10, (c % 52 % 13) + 1);
export function count(cards: number[]): { n: number; soft: boolean } { let n = cards.reduce((a, c) => a + val(c), 0); const soft = cards.some((c) => val(c) === 1) && n + 10 <= 21; if (soft) n += 10; return { n, soft }; }
export const natural = (h: number[]) => h.length === 2 && count(h).n === 21;
export interface Box { cards: number[]; bet: number; done: boolean; doubled?: boolean; split?: boolean }
export interface JackState { stack: number[]; boxes: Box[][]; /** 이번 판에 걸 칩. 아직이면 null */ bets: (number | null)[]; dealer: number[]; shoe: number[]; turn: number; at: number; round: number; phase: 'bet' | 'play' | 'end'; gain: number[]; said: (string | null)[]; out: number[]; log: string[]; tick: number; over: boolean }
export interface JackView extends Omit<JackState, 'shoe'> { /** 딜러의 뒤집힌 카드는 -1 */ dealer: number[] }
export type JackAction = { t: 'bet'; n: number } | { t: 'hit' } | { t: 'stand' } | { t: 'double' } | { t: 'split' } | { t: 'next' };
const say = (s: JackState, t: string) => { s.log = [...s.log.slice(-299), t]; }, SUIT = '♠♥♦♣', NAME = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const jackName = (c: number) => SUIT[Math.floor(cardOf(c) / 13)] + NAME[cardOf(c) % 13];
const open = (s: JackState) => { s.boxes = s.stack.map(() => []); s.bets = s.stack.map((x) => (x > 0 ? null : 0)); s.dealer = []; s.phase = 'bet'; s.turn = -1; s.at = 0; s.said = s.stack.map(() => null); s.gain = s.stack.map(() => 0); say(s, `— ${s.round}번째 판 —`); };
export const canDouble = (v: Pick<JackState, 'stack'>, p: number, b: Box) => b.cards.length === 2 && v.stack[p] >= b.bet, canSplit = (v: Pick<JackState, 'stack' | 'boxes'>, p: number, b: Box) => b.cards.length === 2 && v.boxes[p].length === 1 && val(b.cards[0]) === val(b.cards[1]) && v.stack[p] >= b.bet;
function next(s: JackState) {
  for (; s.turn < s.stack.length; s.turn++, s.at = 0) for (; s.at < s.boxes[s.turn].length; s.at++) { const b = s.boxes[s.turn][s.at]; if (count(b.cards).n >= 21) b.done = true; if (!b.done) return; }
  // 딜러 차례: 17 이상이 될 때까지 받는다. 모두 터졌거나 블랙잭이면 받지 않는다
  if (s.boxes.flat().some((b) => count(b.cards).n <= 21 && !(natural(b.cards) && !b.split))) while (count(s.dealer).n < 17) s.dealer.push(s.shoe.pop()!);
  const d = count(s.dealer).n, dn = natural(s.dealer); say(s, `딜러 ${dn ? '블랙잭' : d > 21 ? `${d}, 터졌어요` : d}`);
  s.boxes.forEach((bs, p) => {
    if (!bs.length) return; let g = 0; const words: string[] = [];
    for (const b of bs) { const n = count(b.cards).n, mine = natural(b.cards) && !b.split, r = n > 21 ? -1 : mine ? (dn ? 0 : 1.5) : dn ? -1 : d > 21 || n > d ? 1 : n === d ? 0 : -1, w = Math.ceil(b.bet * r); g += w; s.stack[p] += b.bet + w; words.push(n > 21 ? '버스트' : mine && !dn ? '블랙잭!' : r > 0 ? '승리' : r ? '패배' : '비김'); }
    s.gain[p] = g; s.said[p] = words.join(' · '); say(s, `{${p}} ${s.said[p]} ${g > 0 ? `칩 +${g}개` : g ? `칩 ${g}개` : '칩 그대로'}`);
  });
  s.stack.forEach((x, i) => { if (!x && !s.out.includes(i)) { s.out.push(i); say(s, `{${i}} 칩을 모두 잃었어요`); } });
  s.phase = 'end'; s.turn = -1; if (s.round >= ROUNDS || s.stack.filter((x) => x > 0).length < (s.stack.length > 1 ? 2 : 1)) s.over = true;
}
export const blackjack: GameEngine<JackState, JackAction, JackView> = {
  create(n, rng) { const s: JackState = { stack: Array(n).fill(START), boxes: [], bets: [], dealer: [], shoe: shuffle(Array.from({ length: 208 }, (_, i) => i), rng), turn: -1, at: 0, round: 1, phase: 'bet', gain: [], said: [], out: [], log: [], tick: 0, over: false }; open(s); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'bet' ? s.bets.flatMap((b, i) => (b === null ? [i] : [])) : s.phase === 'end' ? s.stack.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'bet') {
      if (a.t !== 'bet' || !isInt(a.n, Math.min(MIN, s.stack[p]), s.stack[p])) return `${Math.min(MIN, s.stack[p])}개부터 ${s.stack[p]}개까지 걸 수 있어요.`;
      s.bets[p] = a.n; say(s, `{${p}} 칩 ${a.n}개를 걸었어요`);
      if (s.bets.every((b) => b !== null)) {
        if (s.shoe.length < 60) { s.shoe = shuffle(Array.from({ length: 208 }, (_, i) => i), rng); say(s, '카드를 새로 섞었어요'); }
        s.boxes = s.bets.map((b, i) => { if (!b) return []; s.stack[i] -= b; return [{ cards: [s.shoe.pop()!, s.shoe.pop()!], bet: b, done: false }]; }); s.dealer = [s.shoe.pop()!, s.shoe.pop()!]; s.phase = 'play'; s.turn = 0; s.at = 0;
        s.boxes.forEach((b, i) => { if (b.length && natural(b[0].cards)) { s.said[i] = '블랙잭!'; say(s, `{${i}} 블랙잭!`); } });
        // 딜러가 블랙잭이면 더 받지 않고 바로 가린다
        if (natural(s.dealer)) s.boxes.flat().forEach((b) => { b.done = true; }); next(s);
      }
    } else if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.round++; open(s); }
    else {
      const b = s.boxes[p][s.at];
      if (a.t === 'hit') { const c = s.shoe.pop()!; b.cards.push(c); const n = count(b.cards).n; s.said[p] = n > 21 ? '버스트' : `히트 ${n}`; say(s, `{${p}} 히트 ${jackName(c)} → ${n}${n > 21 ? ', 터졌어요' : ''}`); if (n >= 21) b.done = true; }
      else if (a.t === 'stand') { b.done = true; s.said[p] = `스탠드 ${count(b.cards).n}`; say(s, `{${p}} ${s.said[p]}`); }
      else if (a.t === 'double') { if (!canDouble(s, p, b)) return '두 장일 때, 건 만큼 칩이 더 있어야 해요.'; s.stack[p] -= b.bet; b.bet *= 2; b.doubled = true; const c = s.shoe.pop()!; b.cards.push(c); b.done = true; const n = count(b.cards).n; s.said[p] = n > 21 ? '버스트' : `더블 ${n}`; say(s, `{${p}} 더블 다운 ${jackName(c)} → ${n}${n > 21 ? ', 터졌어요' : ''}`); }
      else if (a.t === 'split') { if (!canSplit(s, p, b)) return '같은 값 두 장이고, 건 만큼 칩이 더 있어야 해요.'; s.stack[p] -= b.bet; const ace = val(b.cards[0]) === 1; s.boxes[p] = b.cards.map((c) => ({ cards: [c, s.shoe.pop()!], bet: b.bet, done: ace, split: true })); s.said[p] = '스플릿'; say(s, `{${p}} 스플릿! 두 묶음으로 나눴어요`); }
      else return '히트나 스탠드를 골라 주세요.';
      next(s);
    }
    s.tick++; return null;
  },
  view: ({ shoe: _s, ...s }) => ({ ...s, dealer: s.phase === 'play' ? [s.dealer[0], -1] : s.dealer }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    if (v.phase === 'bet') { const x = v.stack[p], late = v.round >= ROUNDS - 1, top = Math.max(...v.stack.filter((_, i) => i !== p)); return { t: 'bet', n: Math.max(Math.min(MIN, x), Math.min(x, late && x < top ? Math.min(x, top - x + 5) : Math.max(5, Math.round((x * (0.08 + rng() * 0.14)) / 5) * 5))) }; }
    const b = v.boxes[p][v.at], { n, soft } = count(b.cards), d = count([v.dealer[0]]).n, up = d === 11 ? 11 : d, weak = up >= 2 && up <= 6, pair = val(b.cards[0]);
    if (canSplit(v, p, b) && (pair === 1 || pair === 8 || (weak && [2, 3, 6, 7, 9].includes(pair)))) return { t: 'split' };
    if (canDouble(v, p, b) && ((n === 11 && up < 11) || (n === 10 && up < 10) || (n === 9 && up >= 3 && weak))) return { t: 'double' };
    if (soft) return { t: n >= 19 || (n === 18 && up < 9) ? 'stand' : 'hit' };
    return { t: n >= 17 || (n >= 13 && weak) || (n === 12 && up >= 4 && weak) ? 'stand' : 'hit' };
  },
  result(s) { if (!s.over) return null; const x = s.stack, hi = Math.max(...x); return { winners: hi ? x.flatMap((n, i) => (n === hi ? [i] : [])) : [], notes: x.map((n) => (n ? `칩 ${n}개` : '탈락')) }; },
  botDelay: (v) => (v.phase === 'end' ? 7000 : v.phase === 'bet' ? 900 : 1300),
};
