/** 다섯 줄 카드: 손에 든 카드와 같은 칸에 칩을 놓아 다섯 개를 잇는다. 넷이면 마주 앉은 두 사람이 한편 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';
import { rankOf, suitOf, SUITS } from './onecard.ts';

/** 판의 칸 → 카드. 네 귀퉁이는 -1(누구나 쓰는 칸) */
export const GRID: number[] = (() => {
  const g = Array(100).fill(-2) as number[], cards = [0, 1, 2, 3].flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 0].map((r) => s * 13 + r)), two = [...cards, ...cards.slice(24), ...cards.slice(0, 24)]; for (const c of [0, 9, 90, 99]) g[c] = -1;
  let t = 0, b = 9, l = 0, r = 9, k = 0; const put = (y: number, x: number) => { if (g[y * 10 + x] === -2) g[y * 10 + x] = two[k++]; };
  while (t <= b && l <= r) { for (let x = l; x <= r; x++) put(t, x); t++; for (let y = t; y <= b; y++) put(y, r); r--; for (let x = r; x >= l; x--) put(b, x); b--; for (let y = b; y >= t; y--) put(y, l); l++; }
  return g;
})();
const LINES: number[][] = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const u = x + a * 4, w = y + b * 4; if (u >= 0 && u < 10 && w < 10) LINES.push([0, 1, 2, 3, 4].map((k) => (y + b * k) * 10 + x + a * k)); }
const THROUGH = GRID.map((_, c) => LINES.filter((l) => l.includes(c)));
/** ♦J ♣J는 아무 데나 놓기, ♠J ♥J는 상대 칩 떼기 */
export const wild = (c: number) => rankOf(c) === 11 && suitOf(c) >= 2, knife = (c: number) => rankOf(c) === 11 && suitOf(c) < 2;
export const cardText = (c: number) => `${SUITS[suitOf(c)]}${['', 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][rankOf(c)]}`;
export const teamsOf = (n: number) => (n === 3 ? 3 : 2), teamOf = (seat: number, n: number) => seat % teamsOf(n), goalOf = (n: number) => (n === 3 ? 1 : 2);
export interface SeqState { hands: number[][]; deck: number[]; waste: number[]; b: number[]; rows: { team: number; cells: number[] }[]; turn: number; swapped: boolean; last: { seat: number; card: number; at: number; cut: boolean } | null; count: number; winner: number | null; over: boolean; log: string[] }
export interface SeqView extends Omit<SeqState, 'hands' | 'deck' | 'waste'> { hand: number[]; counts: number[]; deck: number }
export type SeqAction = { t: 'play'; card: number; at: number } | { t: 'swap'; card: number };
const locked = (s: Pick<SeqState, 'rows'>, c: number) => s.rows.some((r) => r.cells.includes(c));
/** 이 카드로 칩을 놓거나 뗄 수 있는 칸 */
export function spotsFor(s: Pick<SeqState, 'b' | 'rows'>, team: number, card: number): number[] {
  if (knife(card)) return s.b.flatMap((t, i) => (t >= 0 && t !== team && !locked(s, i) ? [i] : []));
  return s.b.flatMap((t, i) => (t < 0 && GRID[i] >= 0 && (wild(card) || GRID[i] === card) ? [i] : []));
}
const HAND = [0, 0, 7, 6, 6];
export const seq: GameEngine<SeqState, SeqAction, SeqView> = {
  create(n, rng) { const d = shuffle(Array.from({ length: 104 }, (_, i) => i % 52), rng); return { hands: Array.from({ length: n }, () => d.splice(0, HAND[n]).sort((a, b) => a - b)), deck: d, waste: [], b: Array(100).fill(-1), rows: [], turn: 0, swapped: false, last: null, count: 0, winner: null, over: false, log: [] }; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    const n = s.hands.length, team = teamOf(p, n), i = s.hands[p].indexOf(a.card); if (i < 0) return '카드를 골라 주세요.';
    const draw = () => { if (!s.deck.length) s.deck = shuffle(s.waste.splice(0), rng); const c = s.deck.pop(); if (c !== undefined) s.hands[p] = [...s.hands[p], c].sort((x, y) => x - y); };
    const say = (t: string) => { s.log = [...s.log.slice(-299), t]; };
    if (a.t === 'swap') {
      if (spotsFor(s, team, a.card).length) return '아직 쓸 수 있는 카드예요.';
      if (s.swapped && s.hands[p].some((c) => spotsFor(s, team, c).length)) return '한 차례에 한 장만 바꿀 수 있어요.';
      s.hands[p].splice(i, 1); s.waste.push(a.card); draw(); s.swapped = true; say(`{${p}} 쓸 곳이 없는 ${cardText(a.card)} 카드를 바꿨어요.`); s.count++; if (s.count > 600) s.over = true; return null;
    }
    if (a.t !== 'play' || !isInt(a.at, 0, 99) || !spotsFor(s, team, a.card).includes(a.at)) return '그 칸에는 쓸 수 없어요.';
    const cut = knife(a.card); s.hands[p].splice(i, 1); s.waste.push(a.card); s.b[a.at] = cut ? -1 : team; s.last = { seat: p, card: a.card, at: a.at, cut }; s.count++; say(`{${p}} ${cardText(a.card)}${cut ? '로 상대 칩을 뗐어요.' : wild(a.card) ? '로 원하는 칸에 놓았어요.' : ' 칸에 놓았어요.'}`);
    if (!cut) for (const l of THROUGH[a.at]) if (l.every((c) => s.b[c] === team || GRID[c] === -1) && s.rows.filter((r) => r.team === team).every((r) => r.cells.filter((c) => l.includes(c)).length <= 1)) { s.rows.push({ team, cells: l }); say(`{${p}} 다섯 개를 이었어요! ${s.rows.filter((r) => r.team === team).length}/${goalOf(n)}줄`); }
    draw(); s.swapped = false; s.turn = (p + 1) % n;
    if (s.rows.filter((r) => r.team === team).length >= goalOf(n)) { s.winner = team; s.over = true; } else if (s.count > 600 || s.b.every((t, k) => t >= 0 || GRID[k] < 0)) s.over = true;
    return null;
  },
  view: ({ hands, deck, waste: _, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length }),
  bot(v, p, rng) {
    const n = v.counts.length, team = teamOf(p, n), W = [1, 3, 12, 60, 900]; let best: SeqAction | null = null, top = -Infinity;
    const val = (c: number, t: number) => { let s = 0; for (const l of THROUGH[c]) { let k = 0, bad = false; for (const q of l) { if (q === c || GRID[q] === -1) { if (q !== c) k++; continue; } if (v.b[q] === t) k++; else if (v.b[q] >= 0) bad = true; } if (!bad && v.rows.filter((r) => r.team === t).every((r) => r.cells.filter((q) => l.includes(q)).length <= 1)) s += W[k]; } return s; };
    const foes = Array.from({ length: teamsOf(n) }, (_, t) => t).filter((t) => t !== team);
    for (const c of new Set(v.hand)) { const S = spotsFor(v, team, c); if (!S.length && !v.swapped) return { t: 'swap', card: c }; for (const at of S) { let s = (knife(c) ? Math.max(...foes.map((t) => val(at, t))) * 0.9 - 40 : val(at, team) + Math.max(...foes.map((t) => val(at, t))) * 0.75) - (wild(c) ? 45 : 0) + rng() * 4; if (s > top) { top = s; best = { t: 'play', card: c, at }; } } }
    return best ?? { t: 'swap', card: v.hand[0] };
  },
  result(s) { if (!s.over) return null; const n = s.hands.length; return { winners: s.winner === null ? [] : s.hands.flatMap((_, i) => (teamOf(i, n) === s.winner ? [i] : [])), notes: s.hands.map((_, i) => `${s.rows.filter((r) => r.team === teamOf(i, n)).length}줄`) }; },
  botDelay: () => 1400,
};
