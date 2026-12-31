/** 보석 상인: 보석 칩으로 카드를 사고, 산 카드가 다음 카드를 싸게 해 주는 게임 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const STONES = ['다이아몬드', '사파이어', '에메랄드', '루비', '오닉스'], WILD = 5, GOAL = 15, LIMIT = 10, KEEP = 3;
export interface Gems { id: number; tier: number; color: number; points: number; cost: number[] }
// 1단계 40장, 2단계 30장, 3단계 20장. [점수, 자기 색에서 1~4칸 떨어진 보석 수, 자기 색]
const RECIPES: number[][][] = [
  [[0, 3, 0, 0, 0, 0], [0, 0, 0, 2, 1, 0], [0, 1, 1, 1, 1, 0], [0, 2, 0, 0, 2, 0], [1, 0, 4, 0, 0, 0], [0, 1, 2, 1, 1, 0], [0, 2, 2, 0, 1, 0], [0, 1, 0, 0, 1, 3]],
  [[1, 0, 3, 2, 2, 0], [1, 3, 0, 3, 0, 2], [2, 0, 1, 4, 2, 0], [2, 0, 0, 5, 0, 0], [2, 0, 0, 5, 3, 0], [3, 0, 0, 0, 0, 6]],
  [[3, 3, 3, 5, 3, 0], [4, 0, 0, 0, 7, 0], [4, 0, 0, 3, 6, 3], [5, 0, 0, 0, 7, 3]],
];
export const JEWELS: Gems[] = RECIPES.flatMap((list, tier) => list.flatMap(([points, ...c]) => STONES.map((_, color) => ({ tier, color, points, cost: STONES.map((_, i) => c[(i - color + 5) % 5 === 0 ? 4 : ((i - color + 5) % 5) - 1]) })))).map((p, id) => ({ id, ...p }));
/** 귀족 10명: 산 카드의 보석이 조건을 채우면 저절로 찾아온다 */
export const NOBLES = [[3, 3, 3, 0, 0], [0, 3, 3, 3, 0], [0, 0, 3, 3, 3], [3, 0, 0, 3, 3], [3, 3, 0, 0, 3], [4, 4, 0, 0, 0], [0, 4, 4, 0, 0], [0, 0, 4, 4, 0], [0, 0, 0, 4, 4], [4, 0, 0, 0, 4]];
export interface GemsState { bank: number[]; tokens: number[][]; made: number[][]; /** 맡아 둔 카드. 남이 더미에서 가져간 카드는 -1-단계로만 보인다 */ kept: number[][]; blind: number[]; /** 칩이 10개를 넘어 돌려놓는 중 */ back: boolean; points: number[]; decks: number[][]; shop: (number | null)[][]; nobles: number[]; hosted: number[][]; turn: number; round: number; last: boolean; over: boolean; log: string[]; tick: number }
export type GemsAction = { t: 'take'; c: number[] } | { t: 'keep'; id: number } | { t: 'blind'; tier: number } | { t: 'drop'; c: number } | { t: 'buy'; id: number } | { t: 'pass' };
export interface GemsView extends Omit<GemsState, 'decks' | 'blind'> { decks: number[] }

/** 살 때 모자라서 황금로 채워야 하는 수 */
export const missing = (v: { tokens: number[][]; made: number[][] }, p: number, id: number) => JEWELS[id].cost.reduce((a, n, i) => a + Math.max(0, n - v.made[p][i] - v.tokens[p][i]), 0);
export const canBuy = (v: { tokens: number[][]; made: number[][] }, p: number, id: number) => missing(v, p, id) <= v.tokens[p][WILD];
export function takeError(bank: number[], c: number[]): string | null {
  if (!Array.isArray(c) || !c.length || c.length > 3 || !c.every((x) => isInt(x, 0, 4))) return '보석을 골라 주세요.';
  if (c.length === 2 && c[0] === c[1]) return bank[c[0]] >= 4 ? null : '같은 보석 2개는 4개 이상 남아 있을 때만 돼요.';
  if (new Set(c).size !== c.length) return '서로 다른 보석 3개, 또는 같은 보석 2개만 돼요.';
  if (c.some((x) => !bank[x])) return '남은 칩이 없어요.';
  if (c.length < Math.min(3, bank.slice(0, 5).filter(Boolean).length)) return '다른 보석을 더 골라 3개를 채워 주세요.';
  return null;
}
const say = (s: GemsState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const gems: GameEngine<GemsState, GemsAction, GemsView> = {
  create(n, rng) {
    const decks = [0, 1, 2].map((t) => shuffle(JEWELS.filter((p) => p.tier === t).map((p) => p.id), rng)), k = [0, 0, 4, 5, 7][n];
    return { bank: [k, k, k, k, k, 5], tokens: Array.from({ length: n }, () => Array(6).fill(0)), made: Array.from({ length: n }, () => Array(5).fill(0)), points: Array(n).fill(0), shop: decks.map((d) => d.splice(0, 4)), decks, nobles: shuffle(NOBLES.map((_, i) => i), rng).slice(0, n + 1), kept: Array.from({ length: n }, () => []), blind: [], back: false, hosted: Array.from({ length: n }, () => []), turn: 0, round: 1, last: false, over: false, log: [], tick: 0 };
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a) {
    const mine = s.tokens[p];
    if (s.back) {
      if (a.t !== 'drop' || !isInt(a.c, 0, 5) || !mine[a.c]) return '돌려놓을 칩을 골라 주세요.';
      mine[a.c]--; s.bank[a.c]++;
    } else if (a.t === 'take') {
      const e = takeError(s.bank, a.c);
      if (e) return e;
      for (const c of a.c) { s.bank[c]--; mine[c]++; }
      say(s, `{${p}} 보석 칩: ${a.c.map((c) => STONES[c]).join(', ')}`);
    } else if (a.t === 'keep') {
      const row = s.shop.findIndex((r) => r.includes(a.id));
      if (!isInt(a.id, 0, JEWELS.length - 1) || row < 0) return '펼쳐져 있지 않은 카드예요.';
      if (s.kept[p].length >= KEEP) return '카드는 세 장까지만 맡아 둘 수 있어요.';
      s.kept[p].push(a.id); s.shop[row][s.shop[row].indexOf(a.id)] = s.decks[row].pop() ?? null;
      if (s.bank[WILD]) { s.bank[WILD]--; mine[WILD]++; }
      say(s, `{${p}} ${STONES[JEWELS[a.id].color]} 카드를 맡아 뒀어요.`);
    } else if (a.t === 'blind') {
      if (!isInt(a.tier, 0, 2) || !s.decks[a.tier].length) return '남은 카드가 없어요.';
      if (s.kept[p].length >= KEEP) return '카드는 세 장까지만 맡아 둘 수 있어요.';
      const id = s.decks[a.tier].pop()!; s.kept[p].push(id); s.blind.push(id);
      if (s.bank[WILD]) { s.bank[WILD]--; mine[WILD]++; }
      say(s, `{${p}} ${a.tier + 1}단계 더미에서 카드 한 장을 몰래 맡아 뒀어요.`);
    } else if (a.t === 'buy') {
      const row = s.shop.findIndex((r) => r.includes(a.id)), own = s.kept[p].includes(a.id);
      if (!isInt(a.id, 0, JEWELS.length - 1) || (row < 0 && !own)) return '펼쳐져 있지 않은 카드예요.';
      if (!canBuy(s, p, a.id)) return '보석이 모자라요.';
      const x = JEWELS[a.id];
      x.cost.forEach((n, i) => { const need = Math.max(0, n - s.made[p][i]), own = Math.min(need, mine[i]); mine[i] -= own; s.bank[i] += own; mine[WILD] -= need - own; s.bank[WILD] += need - own; });
      s.made[p][x.color]++; s.points[p] += x.points;
      if (own) s.kept[p] = s.kept[p].filter((k) => k !== a.id); else s.shop[row][s.shop[row].indexOf(a.id)] = s.decks[row].pop() ?? null;
      say(s, `{${p}} ${STONES[x.color]} 카드를 샀어요${x.points ? ` (+${x.points}점)` : ''}`);
      const g = s.nobles.find((k) => NOBLES[k].every((n, i) => s.made[p][i] >= n));
      if (g !== undefined) { s.nobles = s.nobles.filter((k) => k !== g); s.hosted[p].push(g); s.points[p] += 3; say(s, `{${p}} 귀족이 찾아왔어요! (+3점)`); }
    } else if (a.t !== 'pass') return '잘못된 요청이에요.';
    // 10개를 넘으면 넘친 만큼 직접 골라 돌려놓는다
    s.back = mine.reduce((x, y) => x + y, 0) > LIMIT; if (s.back) { s.tick++; return null; }
    if (s.points[p] >= GOAL) s.last = true;
    s.turn = (s.turn + 1) % s.points.length;
    if (!s.turn) { s.round++; if (s.last || s.round > 80) s.over = true; }
    s.tick++;
    return null;
  },
  view: ({ decks, blind, ...s }, seat) => ({ ...s, kept: s.kept.map((l, i) => (i === seat ? l : l.map((id) => (blind.includes(id) ? -1 - JEWELS[id].tier : id)))), decks: decks.map((d) => d.length) }),
  bot(v, p, rng) {
    const open = v.shop.flat().filter((x): x is number => x !== null), shop = [...open, ...v.kept[p]], total = v.made[p].reduce((a, b) => a + b, 0);
    const value = (id: number) => { const x = JEWELS[id]; return x.points * (1.2 + total * 0.12) + 1.6 - v.made[p][x.color] * 0.25 + v.nobles.reduce((a, g) => a + (NOBLES[g][x.color] > v.made[p][x.color] ? 0.5 : 0), 0) + rng() * 0.3; };
    const spare = v.tokens[p].findIndex(Boolean); if (v.back && !shop.length) return { t: 'drop', c: spare };
    const buy = v.back ? undefined : shop.filter((id) => canBuy(v, p, id)).sort((a, b) => value(b) - value(a))[0];
    if (buy !== undefined && (value(buy) > 1.4 || v.tokens[p].reduce((a, b) => a + b, 0) >= 8)) return { t: 'buy', id: buy };
    const goal = [...shop].sort((a, b) => value(b) / (missing(v, p, b) + 1.5) - value(a) / (missing(v, p, a) + 1.5))[0];
    if (goal === undefined) return { t: 'pass' };
    if (v.back) { const lack = JEWELS[goal].cost.map((n, i) => n - v.made[p][i] - v.tokens[p][i]); return { t: 'drop', c: [0, 1, 2, 3, 4].filter((i) => v.tokens[p][i]).sort((x, y) => lack[x] - lack[y])[0] ?? WILD }; }
    const need = JEWELS[goal].cost.map((n, i) => Math.max(0, n - v.made[p][i] - v.tokens[p][i]));
    // 거의 다 모은 비싼 카드는 빼앗기기 전에 맡아 둔다
    if (open.includes(goal) && JEWELS[goal].points >= 2 && v.kept[p].length < 2 && v.bank[WILD] && missing(v, p, goal) <= 3 && rng() < 0.5) return { t: 'keep', id: goal };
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
    // 동점이면 카드를 적게 산 쪽
    const k = s.points.map((x, i) => x * 100 - s.made[i].reduce((a, b) => a + b, 0)), top = Math.max(...k);
    return { winners: k.flatMap((x, i) => (x === top ? [i] : [])), notes: s.points.map((x, i) => `${x}점 · 카드 ${s.made[i].reduce((a, b) => a + b, 0)}장`) };
  },
  botDelay: () => 1700,
};
