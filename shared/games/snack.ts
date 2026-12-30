/** 분식 한 상: 접시를 하나 고르고 나머지를 옆으로 돌리는 드래프트 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const DISHES = [
  { name: '떡볶이', n: 16, text: '라운드마다 고추가 가장 많으면 7점, 두 번째는 3점.' },
  { name: '튀김', n: 15, text: '2개마다 5점. 하나만 있으면 0점.' },
  { name: '순대', n: 14, text: '3개마다 11점. 모자라면 0점.' },
  { name: '만두', n: 14, text: '1·2·3·4·5개에 1·3·6·10·15점.' },
  { name: '김밥', n: 14, text: '하나에 3점.' },
  { name: '치즈', n: 9, text: '다음에 고르는 김밥 하나가 9점이 돼요.' },
  { name: '식혜', n: 12, text: '게임이 끝날 때 가장 많으면 +7점, 가장 적으면 -5점.' },
] as const;
export const TTEOK = 0, FRY = 1, SUNDAE = 2, MANDU = 3, GIMBAP = 4, CHEESE = 5, SIKHYE = 6, ROUNDS = 3;
const START = DISHES.map((_, k) => DISHES.slice(0, k).reduce((a, d) => a + d.n, 0)), DECK = DISHES.reduce((a, d) => a + d.n, 0);
export const dishOf = (c: number) => { let k = 0; while (k < DISHES.length - 1 && c >= START[k + 1]) k++; return k; };
/** 떡볶이 카드마다 고추 1~3개 */
export const chili = (c: number) => (dishOf(c) === TTEOK ? 1 + (c % 3) : 0);
export interface SnackState { hands: number[][]; plates: number[][]; picks: (number | null)[]; drinks: number[]; score: number[]; round: number; deck: number[]; lastRound: number[] | null; over: boolean; log: string[]; tick: number }
export interface SnackView extends Omit<SnackState, 'hands' | 'picks' | 'deck'> { hand: number[]; left: number; picked: boolean[]; mine: number | null }
export type SnackAction = { t: 'pick'; card: number };
/** 접시만으로 정해지는 점수(떡볶이 순위 제외) */
export function plateScore(p: number[]): number {
  const n = (k: number) => p.filter((c) => dishOf(c) === k).length;
  let cheese = 0, s = Math.floor(n(FRY) / 2) * 5 + Math.floor(n(SUNDAE) / 3) * 11 + [0, 1, 3, 6, 10, 15][Math.min(5, n(MANDU))];
  for (const c of p) { const k = dishOf(c); if (k === CHEESE) cheese++; if (k === GIMBAP) { s += cheese ? 9 : 3; if (cheese) cheese--; } }
  return s;
}
/** 순위 점수. 동점이면 나눠 갖는다 */
export function rankScore(v: number[], prize: number[]): number[] {
  const out = v.map(() => 0), lv = [...new Set(v)].filter((x) => x > 0).sort((a, b) => b - a);
  let i = 0;
  for (const x of lv) { if (i >= prize.length) break; const who = v.flatMap((y, k) => (y === x ? [k] : [])); for (const k of who) out[k] = Math.floor(prize[i] / who.length); i += who.length; }
  return out;
}
function deal(s: SnackState, rng: Rng) { if (!s.deck.length) s.deck = shuffle(Array.from({ length: DECK }, (_, i) => i), rng); const k = [0, 0, 9, 8, 7, 6][s.score.length]; s.hands = s.score.map(() => s.deck.splice(0, k)); }
export const snack: GameEngine<SnackState, SnackAction, SnackView> = {
  create(n, rng) { const s: SnackState = { hands: [], plates: Array.from({ length: n }, () => []), picks: Array(n).fill(null), drinks: Array(n).fill(0), score: Array(n).fill(0), round: 1, deck: [], lastRound: null, over: false, log: [], tick: 0 }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.picks.flatMap((x, i) => (x === null ? [i] : []))),
  act(s, p, a, rng) {
    if (a.t !== 'pick' || !s.hands[p].includes(a.card)) return '접시를 하나 골라 주세요.';
    s.picks[p] = a.card;
    if (s.picks.every((x) => x !== null)) {
      const n = s.score.length;
      if (!s.plates.some((x) => x.length)) s.lastRound = null;
      s.picks.forEach((c, i) => { s.plates[i].push(c!); s.hands[i] = s.hands[i].filter((x) => x !== c); });
      s.hands = s.hands.map((_, i) => s.hands[(i + n - 1) % n]); s.picks = s.picks.map(() => null);
      if (!s.hands[0].length) {
        const hot = rankScore(s.plates.map((x) => x.reduce((q, c) => q + chili(c), 0)), [7, 3]), pts = s.plates.map((x, i) => plateScore(x) + hot[i]);
        s.lastRound = pts; s.score = s.score.map((x, i) => x + pts[i]); s.drinks = s.drinks.map((x, i) => x + s.plates[i].filter((c) => dishOf(c) === SIKHYE).length);
        s.log = [...s.log.slice(-4), `${s.round}라운드: ${pts.map((x, i) => `{${i}} +${x}`).join(', ')}`];
        if (s.round >= ROUNDS) {
          const hi = rankScore(s.drinks, [7]), lo = Math.min(...s.drinks), few = s.drinks.filter((d) => d === lo).length;
          s.score = s.score.map((x, i) => x + hi[i] - (s.drinks[i] === lo && lo !== Math.max(...s.drinks) ? Math.floor(5 / few) : 0)); s.over = true;
        } else { s.round++; s.plates = s.plates.map(() => []); deal(s, rng); }
      }
    }
    s.tick++;
    return null;
  },
  view: ({ hands, picks, deck: _d, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], left: hands[0]?.length ?? 0, picked: picks.map((x) => x !== null), mine: seat === null ? null : picks[seat] }),
  bot(v, p, rng) {
    const my = v.plates[p], n = (k: number) => my.filter((c) => dishOf(c) === k).length, left = v.hand.length;
    const val = (c: number) => { const k = dishOf(c); switch (k) {
      case TTEOK: return 1.1 * chili(c) + 0.4; case FRY: return n(FRY) % 2 ? 5 : left > 3 ? 2.4 : 0.8; case SUNDAE: return [2.6, 3.4, 11][n(SUNDAE) % 3] * (left > 3 || n(SUNDAE) % 3 === 2 ? 1 : 0.3);
      case MANDU: return n(MANDU) + 1.4; case GIMBAP: return n(CHEESE) > n(GIMBAP) ? 9 : 3; case CHEESE: return left > 3 ? 3.2 : 0.5; default: return 2.3 + (v.round === 3 ? 0.6 : 0); } };
    return { t: 'pick', card: [...v.hand].map((c) => [val(c) + rng(), c]).sort((a, b) => b[0] - a[0])[0][1] };
  },
  result(s) { if (!s.over) return null; const top = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x, i) => `${x}점 · 식혜 ${s.drinks[i]}잔`) }; },
  botDelay: (v) => (v.picked.some(Boolean) ? 350 : 1500),
};
