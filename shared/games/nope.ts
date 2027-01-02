/** 사양할게요: 벌점 카드를 가져가거나, 칩 하나를 내고 다음 사람에게 미룬다 */
import type { GameEngine } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const chipsFor = (n: number) => (n >= 7 ? 7 : n === 6 ? 9 : 11);
export interface NopeState { deck: number[]; card: number; pot: number; chips: number[]; cards: number[][]; turn: number; last: { seat: number; took: number | null; got: number } | null; log: string[]; tick: number; over: boolean }
export interface NopeView extends Omit<NopeState, 'deck' | 'chips'> { deck: number; /** 남의 칩은 게임이 끝날 때까지 모른다 */ chips: (number | null)[] }
export type NopeAction = { t: 'take' } | { t: 'no' };
/** 이어진 숫자는 가장 낮은 것만 벌점이다 */
export const pain = (c: number[]) => { const s = new Set(c); return c.reduce((a, n) => a + (s.has(n - 1) ? 0 : n), 0); };
const say = (s: NopeState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const nope: GameEngine<NopeState, NopeAction, NopeView> = {
  create(n, rng) { const d = shuffle(Array.from({ length: 33 }, (_, i) => i + 3), rng).slice(0, 24); return { card: d.pop()!, deck: d, pot: 0, chips: Array(n).fill(chipsFor(n)), cards: Array.from({ length: n }, () => []), turn: 0, last: null, log: [], tick: 0, over: false }; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a) {
    if (a.t === 'no') {
      if (!s.chips[p]) return '칩이 없어서 카드를 가져가야 해요.';
      s.chips[p]--; s.pot++; s.last = { seat: p, took: null, got: 0 }; s.turn = (p + 1) % s.chips.length; say(s, `{${p}} 사양했어요. 칩 1개를 냈어요.`);
    } else if (a.t === 'take') {
      s.cards[p] = [...s.cards[p], s.card].sort((x, y) => x - y); s.chips[p] += s.pot; say(s, `{${p}} ${s.card}번 카드를 가져갔어요.${s.pot ? ` 칩 +${s.pot}개` : ''}`); s.last = { seat: p, took: s.card, got: s.pot }; s.pot = 0;
      if (s.deck.length) s.card = s.deck.pop()!; else s.over = true;
    } else return '잘못된 요청이에요.';
    s.tick++; return null;
  },
  view: ({ deck, chips, ...s }, seat) => ({ ...s, deck: deck.length, chips: chips.map((c, i) => (i === seat || s.over ? c : null)) }),
  bot(v, p, rng) {
    const me = v.chips[p]!; if (!me) return { t: 'take' };
    const add = (i: number) => pain([...v.cards[i], v.card]) - pain(v.cards[i]), cost = add(p) - v.pot, mine = v.cards[p].some((c) => Math.abs(c - v.card) <= 2);
    // 남이 바로 집어 갈 만큼 좋은 카드가 아니면 한 바퀴 더 돌려 칩을 불린다
    const risk = v.cards.some((_, i) => i !== p && add(i) - v.pot <= 2);
    if (cost <= 0) return { t: me > 3 && !risk && cost > -4 && rng() < 0.7 ? 'no' : 'take' };
    return { t: cost < (me <= 2 ? 11 : mine ? 9 : 6) + rng() * 3 ? 'take' : 'no' };
  },
  result(s) { if (!s.over) return null; const p = s.cards.map((c, i) => pain(c) - s.chips[i]), lo = Math.min(...p); return { winners: p.flatMap((x, i) => (x === lo ? [i] : [])), notes: p.map((x, i) => `${x}점 (카드 ${pain(s.cards[i])} - 칩 ${s.chips[i]})`) }; },
  botDelay: (v) => (v.last?.took ? 1500 : 850),
};
