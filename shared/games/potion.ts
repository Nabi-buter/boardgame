/** 물약 공방: 재료를 모아 물약을 만들고, 만든 물약이 다음 물약을 싸게 해 주는 게임 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const INGREDIENTS = ['버섯', '이슬', '약초', '꽃잎', '달가루'], WILD = 5, GOAL = 15, LIMIT = 10, KEEP = 3;
export interface Potion { id: number; tier: number; color: number; points: number; cost: number[] }
// [점수, 자기 색에서 1~4칸 떨어진 재료 수, 자기 색]
const RECIPES: number[][][] = [
  [[0, 1, 1, 1, 1, 0], [0, 2, 0, 1, 0, 0], [0, 0, 2, 0, 2, 0], [0, 1, 0, 2, 1, 0], [0, 0, 0, 3, 0, 0], [1, 0, 4, 0, 0, 0]],
  [[1, 3, 2, 0, 2, 0], [1, 0, 3, 3, 0, 1], [2, 4, 0, 2, 1, 0], [2, 0, 5, 0, 0, 0], [3, 0, 0, 0, 0, 6]],
  [[3, 3, 5, 3, 3, 0], [4, 0, 7, 0, 0, 0], [4, 3, 6, 0, 0, 3], [5, 0, 7, 0, 0, 3]],
];
export const POTIONS: Potion[] = RECIPES.flatMap((list, tier) => list.flatMap(([points, ...c]) => INGREDIENTS.map((_, color) => ({ tier, color, points, cost: INGREDIENTS.map((_, i) => c[(i - color + 5) % 5 === 0 ? 4 : ((i - color + 5) % 5) - 1]) })))).map((p, id) => ({ id, ...p }));
/** 단골손님: 만든 물약 색이 조건을 채우면 저절로 찾아온다 */
export const GUESTS = [[3, 3, 3, 0, 0], [0, 3, 3, 3, 0], [0, 0, 3, 3, 3], [3, 0, 0, 3, 3], [3, 3, 0, 0, 3], [4, 0, 4, 0, 0], [0, 4, 0, 4, 0], [0, 0, 4, 0, 4]];
export interface PotionState { bank: number[]; tokens: number[][]; made: number[][]; /** 찜해 둔 물약 */ kept: number[][]; points: number[]; decks: number[][]; shop: (number | null)[][]; guests: number[]; hosted: number[][]; turn: number; round: number; last: boolean; over: boolean; log: string[]; tick: number }
export type PotionAction = { t: 'take'; c: number[] } | { t: 'keep'; id: number } | { t: 'buy'; id: number } | { t: 'pass' };
export interface PotionView extends Omit<PotionState, 'decks'> { decks: number[] }

/** 살 때 모자라서 만능 재료로 채워야 하는 수 */
export const missing = (v: { tokens: number[][]; made: number[][] }, p: number, id: number) => POTIONS[id].cost.reduce((a, n, i) => a + Math.max(0, n - v.made[p][i] - v.tokens[p][i]), 0);
export const canBuy = (v: { tokens: number[][]; made: number[][] }, p: number, id: number) => missing(v, p, id) <= v.tokens[p][WILD];
export function takeError(bank: number[], c: number[]): string | null {
  if (!Array.isArray(c) || !c.length || c.length > 3 || !c.every((x) => isInt(x, 0, 4))) return '재료를 골라 주세요.';
  if (c.length === 2 && c[0] === c[1]) return bank[c[0]] >= 4 ? null : '같은 재료 2개는 4개 이상 남아 있을 때만 돼요.';
  if (new Set(c).size !== c.length) return '서로 다른 재료 3개, 또는 같은 재료 2개만 돼요.';
  if (c.some((x) => !bank[x])) return '남은 재료가 없어요.';
  if (c.length < Math.min(3, bank.slice(0, 5).filter(Boolean).length)) return '다른 재료를 더 골라 3개를 채워 주세요.';
  return null;
}
const say = (s: PotionState, t: string) => { s.log = [...s.log.slice(-5), t]; };
export const potion: GameEngine<PotionState, PotionAction, PotionView> = {
  create(n, rng) {
    const decks = [0, 1, 2].map((t) => shuffle(POTIONS.filter((p) => p.tier === t).map((p) => p.id), rng)), k = [0, 0, 4, 5, 7][n];
    return { bank: [k, k, k, k, k, 5], tokens: Array.from({ length: n }, () => Array(6).fill(0)), made: Array.from({ length: n }, () => Array(5).fill(0)), points: Array(n).fill(0), shop: decks.map((d) => d.splice(0, 4)), decks, guests: shuffle(GUESTS.map((_, i) => i), rng).slice(0, n + 1), kept: Array.from({ length: n }, () => []), hosted: Array.from({ length: n }, () => []), turn: 0, round: 1, last: false, over: false, log: [], tick: 0 };
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a) {
    const mine = s.tokens[p];
    if (a.t === 'take') {
      const e = takeError(s.bank, a.c);
      if (e) return e;
      for (const c of a.c) { s.bank[c]--; mine[c]++; }
      say(s, `{${p}} 재료: ${a.c.map((c) => INGREDIENTS[c]).join(', ')}`);
    } else if (a.t === 'keep') {
      const row = s.shop.findIndex((r) => r.includes(a.id));
      if (!isInt(a.id, 0, POTIONS.length - 1) || row < 0) return '진열대에 없는 물약이에요.';
      if (s.kept[p].length >= KEEP) return '찜은 세 장까지만 할 수 있어요.';
      s.kept[p].push(a.id); s.shop[row][s.shop[row].indexOf(a.id)] = s.decks[row].pop() ?? null;
      if (s.bank[WILD]) { s.bank[WILD]--; mine[WILD]++; }
      say(s, `{${p}} ${INGREDIENTS[POTIONS[a.id].color]} 물약을 찜했어요.`);
    } else if (a.t === 'buy') {
      const row = s.shop.findIndex((r) => r.includes(a.id)), own = s.kept[p].includes(a.id);
      if (!isInt(a.id, 0, POTIONS.length - 1) || (row < 0 && !own)) return '진열대에 없는 물약이에요.';
      if (!canBuy(s, p, a.id)) return '재료가 모자라요.';
      const x = POTIONS[a.id];
      x.cost.forEach((n, i) => { const need = Math.max(0, n - s.made[p][i]), own = Math.min(need, mine[i]); mine[i] -= own; s.bank[i] += own; mine[WILD] -= need - own; s.bank[WILD] += need - own; });
      s.made[p][x.color]++; s.points[p] += x.points;
      if (own) s.kept[p] = s.kept[p].filter((k) => k !== a.id); else s.shop[row][s.shop[row].indexOf(a.id)] = s.decks[row].pop() ?? null;
      say(s, `{${p}} ${INGREDIENTS[x.color]} 물약 완성${x.points ? ` (+${x.points}점)` : ''}`);
      const g = s.guests.find((k) => GUESTS[k].every((n, i) => s.made[p][i] >= n));
      if (g !== undefined) { s.guests = s.guests.filter((k) => k !== g); s.hosted[p].push(g); s.points[p] += 3; say(s, `{${p}} 단골손님이 찾아왔어요! (+3점)`); }
    } else if (a.t !== 'pass') return '잘못된 요청이에요.';
    // 10개를 넘으면 가장 많은 재료부터 돌려놓는다
    while (mine.reduce((x, y) => x + y, 0) > LIMIT) { const keep = a.t === 'take' ? a.c : [], pool = [0, 1, 2, 3, 4].filter((i) => mine[i] && !keep.includes(i)), from = pool.length ? pool : [0, 1, 2, 3, 4].filter((i) => mine[i]); const i = from.length ? from.reduce((x, y) => (mine[y] > mine[x] ? y : x)) : WILD; mine[i]--; s.bank[i]++; }
    if (s.points[p] >= GOAL) s.last = true;
    s.turn = (s.turn + 1) % s.points.length;
    if (!s.turn) { s.round++; if (s.last || s.round > 60) s.over = true; }
    s.tick++;
    return null;
  },
  view: ({ decks, ...s }) => ({ ...s, decks: decks.map((d) => d.length) }),
  bot(v, p, rng) {
    const open = v.shop.flat().filter((x): x is number => x !== null), shop = [...open, ...v.kept[p]], total = v.made[p].reduce((a, b) => a + b, 0);
    const value = (id: number) => { const x = POTIONS[id]; return x.points * (1.2 + total * 0.12) + 1.6 - v.made[p][x.color] * 0.25 + v.guests.reduce((a, g) => a + (GUESTS[g][x.color] > v.made[p][x.color] ? 0.5 : 0), 0) + rng() * 0.3; };
    const buy = shop.filter((id) => canBuy(v, p, id)).sort((a, b) => value(b) - value(a))[0];
    if (buy !== undefined && (value(buy) > 1.4 || v.tokens[p].reduce((a, b) => a + b, 0) >= 8)) return { t: 'buy', id: buy };
    const goal = [...shop].sort((a, b) => value(b) / (missing(v, p, b) + 1.5) - value(a) / (missing(v, p, a) + 1.5))[0];
    if (goal === undefined) return { t: 'pass' };
    const need = POTIONS[goal].cost.map((n, i) => Math.max(0, n - v.made[p][i] - v.tokens[p][i]));
    // 거의 다 모은 비싼 물약은 빼앗기기 전에 찜한다
    if (open.includes(goal) && POTIONS[goal].points >= 2 && v.kept[p].length < 2 && v.bank[WILD] && missing(v, p, goal) <= 3 && rng() < 0.5) return { t: 'keep', id: goal };
    const two = need.findIndex((n, i) => n >= 2 && v.bank[i] >= 4);
    if (two >= 0 && need.filter(Boolean).length === 1) return { t: 'take', c: [two, two] };
    const c = [0, 1, 2, 3, 4].filter((i) => v.bank[i]).sort((a, b) => need[b] - need[a] || rng() - 0.5).slice(0, 3);
    if (c.length && c.some((i) => need[i])) return { t: 'take', c };
    const wish = [...open].sort((a, b) => value(b) - value(a))[0];
    if (v.kept[p].length < KEEP && wish !== undefined) return { t: 'keep', id: wish };
    return buy !== undefined ? { t: 'buy', id: buy } : c.length ? { t: 'take', c } : { t: 'pass' };
  },
  result(s) {
    if (!s.over) return null;
    // 동점이면 물약을 적게 만든 쪽
    const k = s.points.map((x, i) => x * 100 - s.made[i].reduce((a, b) => a + b, 0)), top = Math.max(...k);
    return { winners: k.flatMap((x, i) => (x === top ? [i] : [])), notes: s.points.map((x, i) => `${x}점 · 물약 ${s.made[i].reduce((a, b) => a + b, 0)}병`) };
  },
  botDelay: () => 1700,
};
