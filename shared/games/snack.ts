/** 회전 초밥: 접시를 하나 고르고 나머지를 옆으로 돌리는 드래프트 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const DISHES = [
  { name: '김말이', n: 16, text: '라운드마다 김말이 표시가 가장 많으면 7점, 두 번째는 3점.' },
  { name: '튀김', n: 15, text: '2개마다 5점. 하나만 있으면 0점.' },
  { name: '회', n: 14, text: '3개마다 11점. 모자라면 0점.' },
  { name: '교자', n: 14, text: '1·2·3·4·5개에 1·3·6·10·15점.' },
  { name: '초밥', n: 14, text: '하나에 3점. 고추냉이 다음에 고르면 9점.' },
  { name: '고추냉이', n: 9, text: '다음에 고르는 초밥 하나가 9점이 돼요.' },
  { name: '푸딩', n: 12, text: '게임이 끝날 때 가장 많으면 +7점, 가장 적으면 -5점.' },
] as const;
export const MAKI = 0, TEMPURA = 1, SASHIMI = 2, GYOZA = 3, NIGIRI = 4, WASABI = 5, PUDDING = 6, ROUNDS = 3;
const START = DISHES.map((_, k) => DISHES.slice(0, k).reduce((a, d) => a + d.n, 0)), DECK = DISHES.reduce((a, d) => a + d.n, 0);
export const dishOf = (c: number) => { let k = 0; while (k < DISHES.length - 1 && c >= START[k + 1]) k++; return k; };
/** 김말이 카드마다 표시 1~3개 */
export const rolls = (c: number) => (dishOf(c) === MAKI ? 1 + (c % 3) : 0);
export interface SnackState { hands: number[][]; plates: number[][]; picks: (number | null)[]; puddings: number[]; score: number[]; round: number; deck: number[]; lastRound: number[] | null; over: boolean; log: string[]; tick: number }
export interface SnackView extends Omit<SnackState, 'hands' | 'picks' | 'deck'> { hand: number[]; left: number; picked: boolean[]; mine: number | null }
export type SnackAction = { t: 'pick'; card: number };
/** 접시만으로 정해지는 점수(김말이 순위 제외) */
export function plateScore(p: number[]): number {
  const n = (k: number) => p.filter((c) => dishOf(c) === k).length;
  let wasabi = 0, s = Math.floor(n(TEMPURA) / 2) * 5 + Math.floor(n(SASHIMI) / 3) * 11 + [0, 1, 3, 6, 10, 15][Math.min(5, n(GYOZA))];
  for (const c of p) { const k = dishOf(c); if (k === WASABI) wasabi++; if (k === NIGIRI) { s += wasabi ? 9 : 3; if (wasabi) wasabi--; } }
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
  create(n, rng) { const s: SnackState = { hands: [], plates: Array.from({ length: n }, () => []), picks: Array(n).fill(null), puddings: Array(n).fill(0), score: Array(n).fill(0), round: 1, deck: [], lastRound: null, over: false, log: [], tick: 0 }; deal(s, rng); return s; },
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
        const hot = rankScore(s.plates.map((x) => x.reduce((q, c) => q + rolls(c), 0)), [7, 3]), pts = s.plates.map((x, i) => plateScore(x) + hot[i]);
        s.lastRound = pts; s.score = s.score.map((x, i) => x + pts[i]); s.puddings = s.puddings.map((x, i) => x + s.plates[i].filter((c) => dishOf(c) === PUDDING).length);
        s.log = [...s.log.slice(-299), `${s.round}라운드: ${pts.map((x, i) => `{${i}} +${x}`).join(', ')}`];
        if (s.round >= ROUNDS) {
          const hi = rankScore(s.puddings, [7]), lo = Math.min(...s.puddings), few = s.puddings.filter((d) => d === lo).length;
          s.score = s.score.map((x, i) => x + hi[i] - (s.puddings[i] === lo && lo !== Math.max(...s.puddings) ? Math.floor(5 / few) : 0)); s.over = true;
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
      case MAKI: return 1.1 * rolls(c) + 0.4; case TEMPURA: return n(TEMPURA) % 2 ? 5 : left > 3 ? 2.4 : 0.8; case SASHIMI: return [2.6, 3.4, 11][n(SASHIMI) % 3] * (left > 3 || n(SASHIMI) % 3 === 2 ? 1 : 0.3);
      case GYOZA: return n(GYOZA) + 1.4; case NIGIRI: return n(WASABI) > n(NIGIRI) ? 9 : 3; case WASABI: return left > 3 ? 3.2 : 0.5; default: return 2.3 + (v.round === 3 ? 0.6 : 0); } };
    return { t: 'pick', card: [...v.hand].map((c) => [val(c) + rng(), c]).sort((a, b) => b[0] - a[0])[0][1] };
  },
  result(s) { if (!s.over) return null; const top = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x, i) => `${x}점 · 식혜 ${s.puddings[i]}잔`) }; },
  botDelay: (v) => (v.picked.some(Boolean) ? 350 : 1500),
};
