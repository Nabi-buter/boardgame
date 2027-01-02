/** 훌라: 모은 카드를 등록하고 붙여서 손을 먼저 비운다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const HANDS = 5;
/** 카드 번호: 무늬×13 + (A=0 … K=12) */
export const rk = (c: number) => (c % 13) + 1, st = (c: number) => Math.floor(c / 13);
export const hulaName = (c: number) => '♠♥♦♣'[st(c)] + (['', 'A'][rk(c)] ?? { 11: 'J', 12: 'Q', 13: 'K' }[rk(c)] ?? rk(c));
export const sumOf = (h: number[]) => h.reduce((a, c) => a + rk(c), 0);
/** 같은 숫자 3장 이상, 같은 무늬로 이어진 3장 이상. 7이 들어가면 한 장이나 두 장도 된다 */
export function isMeld(c: number[]): boolean {
  if (!c.length) return false; const seven = c.some((x) => rk(x) === 7); if (c.length < 3 && !seven) return false;
  if (c.every((x) => rk(x) === rk(c[0]))) return true;
  const r = c.map(rk).sort((a, b) => a - b); return c.every((x) => st(x) === st(c[0])) && r.every((x, i) => !i || x === r[i - 1] + 1);
}
const tidy = (c: number[]) => [...c].sort((a, b) => rk(a) - rk(b) || a - b);
export interface Meld { cards: number[]; seat: number }
export interface HulaEnd { kind: 'out' | 'hula' | 'stop' | 'deck'; seat: number | null; /** 스톱을 불렀다가 진 사람 */ trap: boolean; winners: number[]; sums: number[]; gain: number[] }
export interface HulaState { hands: number[][]; deck: number[]; drop: number[]; dropper: number; melds: Meld[]; reg: boolean[]; /** 이번 차례에 처음 등록했는지 */ fresh: boolean; turn: number; phase: 'draw' | 'play' | 'end'; got: number | null; score: number[]; round: number; end: HulaEnd | null; said: (string | null)[]; log: string[]; tick: number; over: boolean }
export interface HulaView extends Omit<HulaState, 'hands' | 'deck' | 'got'> { hand: number[]; counts: number[]; deck: number; got: number | null; shown: number[][] | null }
export type HulaAction = { t: 'draw' } | { t: 'thanks'; cards: number[]; meld?: number } | { t: 'meld'; cards: number[] } | { t: 'add'; card: number; meld: number } | { t: 'drop'; card: number } | { t: 'stop' } | { t: 'next' };
const say = (s: HulaState, t: string) => { s.log = [...s.log.slice(-299), t]; }, names = (c: number[]) => tidy(c).map(hulaName).join(' ');
function deal(s: HulaState, rng: Rng) {
  const n = s.score.length, d = shuffle(Array.from({ length: 52 }, (_, i) => i), rng); s.hands = s.score.map(() => tidy(d.splice(0, 7))); s.turn = s.end?.winners.length ? s.end.winners[0] : Math.floor(rng() * n); s.hands[s.turn] = tidy([...s.hands[s.turn], d.pop()!]);
  s.deck = d; s.drop = []; s.dropper = -1; s.melds = []; s.reg = s.score.map(() => false); s.fresh = false; s.phase = 'play'; s.got = null; s.end = null; s.said = s.score.map(() => null); say(s, `— ${s.round}번째 판 —`); say(s, `{${s.turn}} 여덟 장으로 먼저 시작해요`);
}
function finish(s: HulaState, kind: HulaEnd['kind'], p: number | null) {
  const sums = s.hands.map(sumOf), low = Math.min(...sums), trap = kind === 'stop' && sums[p!] > low, winners = kind === 'out' || kind === 'hula' ? [p!] : kind === 'stop' && !trap ? [p!] : sums.flatMap((x, i) => (x === low ? [i] : []));
  const gain = sums.map((x, i) => (winners.includes(i) ? 0 : x * (s.reg[i] ? 1 : 2) * (kind === 'hula' ? 2 : 1) * (trap && i === p ? 2 : 1))); s.score = s.score.map((x, i) => x + gain[i]); s.end = { kind, seat: p, trap, winners, sums, gain }; s.phase = 'end';
  say(s, kind === 'hula' ? `{${p}} 훌라! 한 번에 다 털었어요. 벌점 두 배` : kind === 'out' ? `{${p}} 손을 모두 비웠어요!` : kind === 'deck' ? '더미가 떨어져서 남은 카드를 견줘요' : trap ? `{${p}} 스톱을 불렀지만 더 낮은 사람이 있어요. 바가지!` : `{${p}} 스톱 성공!`);
  gain.forEach((g, i) => { if (g) say(s, `{${i}} 벌점 +${g}`); }); if (s.round >= HANDS) s.over = true;
}
export const fits = (m: Meld, c: number) => isMeld([...m.cards, c]);
export const hula: GameEngine<HulaState, HulaAction, HulaView> = {
  create(n, rng) { const s: HulaState = { hands: [], deck: [], drop: [], dropper: -1, melds: [], reg: [], fresh: false, turn: 0, phase: 'play', got: null, score: Array(n).fill(0), round: 1, end: null, said: [], log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.score.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    const h = s.hands[p], n = s.score.length, have = (c: unknown): c is number[] => Array.isArray(c) && new Set(c).size === c.length && c.every((x) => h.includes(x)), lose = (c: number[]) => { s.hands[p] = s.hands[p].filter((x) => !c.includes(x)); };
    const reg = () => { if (!s.reg[p]) { s.reg[p] = true; s.fresh = true; } }, out = () => { if (!s.hands[p].length) { finish(s, s.fresh ? 'hula' : 'out', p); return true; } return false; };
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.round++; deal(s, rng); s.tick++; return null; }
    if (s.phase === 'draw') {
      if (a.t === 'draw') { s.got = s.deck.pop()!; s.hands[p] = tidy([...h, s.got]); s.phase = 'play'; s.said[p] = null; }
      else if (a.t === 'stop') { if (!s.reg[p]) return '등록을 한 번은 해야 스톱을 부를 수 있어요.'; s.said[p] = '스톱!'; finish(s, 'stop', p); }
      else if (a.t === 'thanks') {
        const c = s.drop[s.drop.length - 1]; if (c === undefined || !have(a.cards)) return '가져올 카드가 없어요.';
        if (a.meld !== undefined) { const m = isInt(a.meld, 0, s.melds.length - 1) ? s.melds[a.meld] : undefined; if (!s.reg[p]) return '등록을 먼저 해야 붙일 수 있어요.'; if (!m || a.cards.length || !fits(m, c)) return '그 묶음에는 붙일 수 없어요.'; m.cards = tidy([...m.cards, c]); }
        else { if (!a.cards.length || !isMeld([...a.cards, c])) return '버린 카드와 함께 묶음이 되어야 해요.'; lose(a.cards); s.melds.push({ cards: tidy([...a.cards, c]), seat: p }); reg(); }
        s.drop.pop(); s.phase = 'play'; s.got = null; s.said[p] = '땡큐!'; say(s, `{${p}} 땡큐! {${s.dropper}} 버린 ${hulaName(c)}${[3, 6, 10, 11, 12, 13].includes(rk(c)) ? '으로' : '로'} ${a.meld === undefined ? `${names([...a.cards, c])} 등록` : '붙였어요'}`); out();
      } else return '카드를 먼저 가져와 주세요.';
    } else if (a.t === 'meld') { if (!have(a.cards) || !isMeld(a.cards)) return '같은 숫자 3장이나 같은 무늬로 이어진 3장이어야 해요.'; lose(a.cards); s.melds.push({ cards: tidy(a.cards), seat: p }); reg(); s.said[p] = '등록'; say(s, `{${p}} 등록 ${names(a.cards)}`); out(); }
    else if (a.t === 'add') { const m = isInt(a.meld, 0, s.melds.length - 1) ? s.melds[a.meld] : undefined; if (!s.reg[p]) return '등록을 먼저 해야 붙일 수 있어요.'; if (!have([a.card]) || !m || !fits(m, a.card)) return '그 묶음에는 붙일 수 없어요.'; lose([a.card]); m.cards = tidy([...m.cards, a.card]); s.said[p] = '붙이기'; say(s, `{${p}} ${hulaName(a.card)} 붙이기`); out(); }
    else if (a.t === 'drop') { if (!have([a.card])) return '버릴 카드를 골라 주세요.'; lose([a.card]); s.drop.push(a.card); s.dropper = p; s.got = null; say(s, `{${p}} ${hulaName(a.card)} 버리기`); if (!out()) { if (!s.deck.length) finish(s, 'deck', null); else { s.turn = (p + 1) % n; s.phase = 'draw'; s.fresh = false; s.said[s.turn] = null; } } }
    else return '등록하거나 붙이거나, 한 장을 버려 주세요.';
    s.tick++; return null;
  },
  view: ({ hands, deck, got, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, got: seat === s.turn ? got : null, shown: s.phase === 'end' ? hands : null }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const h = v.hand, reg = v.reg[p], top = v.drop[v.drop.length - 1];
    if (v.phase === 'draw') {
      if (reg && sumOf(h) <= 5 && v.counts.every((c, i) => i === p || c >= 3)) return { t: 'stop' };
      if (top !== undefined) { const g = melds([...h, top]).find((m) => m.includes(top) && m.length > 1); if (g) return { t: 'thanks', cards: g.filter((c) => c !== top) }; const m = reg ? v.melds.findIndex((x) => fits(x, top)) : -1; if (m >= 0 && sumOf(h) > 8) return { t: 'thanks', cards: [], meld: m }; }
      return { t: 'draw' };
    }
    const g = melds(h)[0]; if (g) return { t: 'meld', cards: g }; if (reg) for (const c of h) { const m = v.melds.findIndex((x) => fits(x, c)); if (m >= 0) return { t: 'add', card: c, meld: m }; }
    // 짝이 없고 큰 카드부터 버린다
    const near = (c: number) => h.reduce((a, x) => a + (x === c ? 0 : rk(x) === rk(c) ? 3.5 : st(x) === st(c) && Math.abs(rk(x) - rk(c)) <= 2 ? 3 : 0), 0), sc = (c: number) => rk(c) - near(c) - v.melds.filter((m) => fits(m, c)).length * 3 + rng(); return { t: 'drop', card: h.reduce((m, c) => (sc(c) > sc(m) ? c : m)) };
  },
  result(s) { if (!s.over) return null; const lo = Math.min(...s.score); return { winners: s.score.flatMap((x, i) => (x === lo ? [i] : [])), notes: s.score.map((x) => `벌점 ${x}`) }; },
  botDelay: (v) => (v.phase === 'end' ? 7000 : v.phase === 'play' && v.got === null && !v.said[v.turn] ? 1200 : 1100),
};
/** 손에서 바로 등록할 수 있는 묶음. 큰 것부터. 7 한 장짜리는 맨 뒤 */
export function melds(h: number[]): number[][] {
  const out: number[][] = []; for (let r = 1; r <= 13; r++) { const g = h.filter((c) => rk(c) === r); if (g.length >= 3 || (r === 7 && g.length)) out.push(g); }
  for (let s = 0; s < 4; s++) { const q = h.filter((c) => st(c) === s).sort((a, b) => a - b); let run: number[] = []; for (const c of [...q, -9]) { if (run.length && c === run[run.length - 1] + 1) run.push(c); else { if (run.length > 1 && isMeld(run)) out.push(run); run = [c]; } } }
  return out.sort((a, b) => b.length - a.length || sumOf(b) - sumOf(a));
}
