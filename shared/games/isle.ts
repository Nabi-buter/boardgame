/** 개척자의 섬: 육각 땅에서 자원을 모아 길과 마을을 넓혀 가는 개척 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt, shuffle } from '../engine.ts';

export const RES = ['나무', '벽돌', '양', '밀', '철'], GOAL = 9, RATE = 3;
export const COST = { path: [1, 1, 0, 0, 0], hut: [1, 1, 1, 1, 0], house: [0, 0, 0, 2, 2], card: [0, 0, 1, 1, 1] };
// ── 지형: 육각 19칸, 꼭짓점 54개, 변 72개 ──
export interface Pt { x: number; y: number }
export const HEXES: Pt[] = [];
for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q + r) <= 2) HEXES.push({ x: Math.sqrt(3) * (q + r / 2), y: 1.5 * r });
export const VERTS: Pt[] = [];
export const HEX_VERTS = HEXES.map((h) => [0, 1, 2, 3, 4, 5].map((k) => {
  const a = (Math.PI / 180) * (60 * k - 30), p = { x: h.x + Math.cos(a), y: h.y + Math.sin(a) };
  const i = VERTS.findIndex((v) => Math.hypot(v.x - p.x, v.y - p.y) < 0.01);
  return i >= 0 ? i : VERTS.push(p) - 1;
}));
export const EDGES: [number, number][] = [];
for (const hv of HEX_VERTS) hv.forEach((a, k) => { const b = hv[(k + 1) % 6]; if (!EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) EDGES.push([a, b]); });
const V_EDGES = VERTS.map((_, v) => EDGES.flatMap((e, i) => (e.includes(v) ? [i] : [])));
const other = (e: number, v: number) => (EDGES[e][0] === v ? EDGES[e][1] : EDGES[e][0]);
const V_HEX = VERTS.map((_, v) => HEX_VERTS.flatMap((h, i) => (h.includes(v) ? [i] : [])));

export interface IsleState {
  land: number[]; nums: number[]; robber: number; huts: { seat: number; lv: number }[]; paths: number[]; res: number[][]; bonus: number[]; longest: number;
  turn: number; phase: 'hut' | 'path' | 'roll' | 'main' | 'robber' | 'gain'; setup: number; from: number; gain: number; dice: [number, number]; rollId: number; turns: number; log: string[]; tick: number;
}
export interface IsleView extends Omit<IsleState, 'res'> { mine: number[]; counts: number[] }
export type IsleAction = { t: 'hut' | 'path' | 'house' | 'robber'; at: number } | { t: 'roll' } | { t: 'card' } | { t: 'trade'; give: number; get: number } | { t: 'gain'; r: number } | { t: 'end' };
type Pub = Pick<IsleState, 'huts' | 'paths'>;
export const afford = (r: number[], c: number[]) => c.every((n, i) => r[i] >= n);
export const freeVert = (s: Pub, v: number) => !s.huts[v].lv && V_EDGES[v].every((e) => !s.huts[other(e, v)].lv);
export const hutOk = (s: Pub, p: number, v: number, setup: boolean) => freeVert(s, v) && (setup || V_EDGES[v].some((e) => s.paths[e] === p));
export const pathOk = (s: Pub, p: number, e: number, from = -1) => s.paths[e] < 0 && (from >= 0 ? EDGES[e].includes(from) : EDGES[e].some((v) => (s.huts[v].lv && s.huts[v].seat === p) || ((!s.huts[v].lv || s.huts[v].seat === p) && V_EDGES[v].some((x) => s.paths[x] === p))));
/** 이어진 길의 최대 길이. 상대 집에서 끊긴다 */
export function longestPath(s: Pub, p: number): number {
  let best = 0; const used = new Set<number>();
  const walk = (v: number, n: number) => { best = Math.max(best, n); if (n && s.huts[v].lv && s.huts[v].seat !== p) return; for (const e of V_EDGES[v]) if (s.paths[e] === p && !used.has(e)) { used.add(e); walk(other(e, v), n + 1); used.delete(e); } };
  VERTS.forEach((_, v) => { if (V_EDGES[v].some((e) => s.paths[e] === p)) walk(v, 0); });
  return best;
}
export const points = (s: Pick<IsleState, 'huts' | 'bonus' | 'longest'>, p: number) => s.huts.reduce((a, h) => a + (h.lv && h.seat === p ? h.lv : 0), 0) + s.bonus[p] + (s.longest === p ? 2 : 0);
const say = (s: IsleState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const pips = (n: number) => (n ? 6 - Math.abs(7 - n) : 0);
export const vertValue = (v: { land: number[]; nums: number[] }, i: number) => V_HEX[i].reduce((a, h) => a + pips(v.nums[h]), 0) + new Set(V_HEX[i].map((h) => v.land[h]).filter((x) => x < 5)).size * 0.8;
function takeRandom(r: number[], rng: Rng): number { let k = Math.floor(rng() * sum(r)); for (let i = 0; i < 5; i++) { if (k < r[i]) { r[i]--; return i; } k -= r[i]; } return -1; }
function checkLongest(s: IsleState) {
  const l = s.res.map((_, p) => longestPath(s, p)), hold = s.longest >= 0 ? l[s.longest] : 4, top = Math.max(...l);
  if (s.longest >= 0 && hold < 5) s.longest = -1;
  if (top >= 5 && top > (s.longest >= 0 ? hold : 4)) { const w = l.flatMap((x, i) => (x === top ? [i] : [])); if (w.length === 1 && w[0] !== s.longest) { s.longest = w[0]; say(s, `{${w[0]}} 가장 긴 길 ${top}칸! (+2점)`); } }
}
const pay = (r: number[], c: number[]) => c.forEach((n, i) => { r[i] -= n; });
export const isle: GameEngine<IsleState, IsleAction, IsleView> = {
  create(n, rng) {
    const land = shuffle([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5], rng), ns = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12], rng);
    return { land, nums: land.map((l) => (l === 5 ? 0 : ns.pop()!)), robber: land.indexOf(5), huts: VERTS.map(() => ({ seat: -1, lv: 0 })), paths: EDGES.map(() => -1), res: Array.from({ length: n }, () => [0, 0, 0, 0, 0]), bonus: Array(n).fill(0), longest: -1, turn: 0, phase: 'hut', setup: 0, from: -1, gain: 0, dice: [1, 1], rollId: 0, turns: 0, log: [], tick: 0 };
  },
  actors: (s) => (isle.result(s) ? [] : [s.turn]),
  act(s, p, a, rng) {
    const r = s.res[p], n = s.res.length, at = 'at' in a ? a.at : -1;
    if (s.phase === 'hut') {
      if (a.t !== 'hut' || !isInt(at, 0, VERTS.length - 1) || !hutOk(s, p, at, true)) return '마을은 다른 마을과 두 칸 이상 떨어진 모퉁이에 지어요.';
      s.huts[at] = { seat: p, lv: 1 }; s.from = at; s.phase = 'path';
      if (s.setup >= n) for (const h of V_HEX[at]) if (s.land[h] < 5) r[s.land[h]]++;
    } else if (s.phase === 'path') {
      if (a.t !== 'path' || !isInt(at, 0, EDGES.length - 1) || !pathOk(s, p, at, s.from)) return '방금 지은 마을에 이어지는 길을 골라 주세요.';
      s.paths[at] = p; s.from = -1; s.setup++;
      if (s.setup >= n * 2) { s.phase = 'roll'; s.turn = 0; } else { s.phase = 'hut'; s.turn = s.setup < n ? s.setup : n * 2 - 1 - s.setup; }
    } else if (s.phase === 'roll') {
      if (a.t !== 'roll') return '주사위를 굴려 주세요.';
      s.dice = [die(rng), die(rng)]; s.rollId++; const d = s.dice[0] + s.dice[1];
      if (d === 7) {
        s.res.forEach((x, i) => { const c = sum(x); if (c > 7) { for (let k = 0; k < c >> 1; k++) takeRandom(x, rng); say(s, `{${i}} 자원이 많아 ${c >> 1}개를 도둑에게 잃었어요.`); } });
        s.phase = 'robber'; say(s, `{${p}} 7! 도둑이 나타났어요.`);
      } else {
        const got = s.res.map(() => 0);
        s.nums.forEach((x, h) => { if (x === d && h !== s.robber) for (const v of HEX_VERTS[h]) { const b = s.huts[v]; if (b.lv) { s.res[b.seat][s.land[h]] += b.lv; got[b.seat] += b.lv; } } });
        s.phase = 'main'; const g = got.flatMap((x, i) => (x ? [`{${i}} +${x}`] : [])); say(s, `주사위 ${d}: ${g.length ? g.join(', ') : '아무도 못 받았어요'}`);
      }
    } else if (s.phase === 'robber') {
      if (a.t !== 'robber' || !isInt(at, 0, 18) || at === s.robber) return '도둑을 옮길 다른 땅을 골라 주세요.';
      s.robber = at; s.phase = 'main';
      const v = [...new Set(HEX_VERTS[at].map((x) => (s.huts[x].lv ? s.huts[x].seat : -1)))].filter((x) => x >= 0 && x !== p && sum(s.res[x])).sort((x, y) => sum(s.res[y]) - sum(s.res[x]))[0];
      if (v !== undefined) { r[takeRandom(s.res[v], rng)]++; say(s, `{${p}} 도둑으로 {${v}}의 자원 하나를 가져왔어요.`); }
    } else if (s.phase === 'gain') {
      if (a.t !== 'gain' || !isInt(a.r, 0, 4)) return '받을 자원을 골라 주세요.';
      r[a.r]++; if (!--s.gain) s.phase = 'main';
    } else if (a.t === 'end') { s.turn = (p + 1) % n; s.phase = 'roll'; s.turns++; }
    else if (a.t === 'trade') {
      if (!isInt(a.give, 0, 4) || !isInt(a.get, 0, 4) || a.give === a.get || r[a.give] < RATE) return `같은 자원 ${RATE}개가 있어야 바꿀 수 있어요.`;
      r[a.give] -= RATE; r[a.get]++; say(s, `{${p}} ${RES[a.give]} ${RATE}개 → ${RES[a.get]} 1개`);
    } else if (a.t === 'card') {
      if (!afford(r, COST.card)) return '자원이 모자라요.';
      pay(r, COST.card); const k = rng();
      if (k < 0.36) { s.bonus[p]++; say(s, `{${p}} 발전 카드: 승점 (+1점)`); } else if (k < 0.68) { s.phase = 'gain'; s.gain = 2; say(s, `{${p}} 발전 카드: 풍년! 원하는 자원 2개`); } else { s.phase = 'robber'; say(s, `{${p}} 발전 카드: 기사! 도둑을 쫓아내요`); }
    } else if (a.t === 'path') { if (!isInt(at, 0, EDGES.length - 1) || !pathOk(s, p, at)) return '내 길이나 마을에 이어지는 곳에만 놓을 수 있어요.'; if (!afford(r, COST.path)) return '자원이 모자라요.'; pay(r, COST.path); s.paths[at] = p; checkLongest(s); }
    else if (a.t === 'hut') { if (!isInt(at, 0, VERTS.length - 1) || !hutOk(s, p, at, false)) return '내 길에 닿고, 다른 마을과 두 칸 이상 떨어져야 해요.'; if (!afford(r, COST.hut)) return '자원이 모자라요.'; pay(r, COST.hut); s.huts[at] = { seat: p, lv: 1 }; say(s, `{${p}} 마을을 지었어요.`); checkLongest(s); }
    else if (a.t === 'house') { if (!isInt(at, 0, VERTS.length - 1) || s.huts[at].seat !== p || s.huts[at].lv !== 1) return '내 마을을 골라 주세요.'; if (!afford(r, COST.house)) return '자원이 모자라요.'; pay(r, COST.house); s.huts[at].lv = 2; say(s, `{${p}} 도시로 키웠어요.`); }
    else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ res, ...s }, seat) => ({ ...s, mine: seat === null ? [0, 0, 0, 0, 0] : res[seat], counts: res.map(sum) }),
  bot(v, p, rng) {
    const best = (xs: number[], f: (i: number) => number) => xs.map((i) => [f(i) + rng() * 0.3, i]).sort((a, b) => b[0] - a[0])[0]?.[1];
    const vs = VERTS.map((_, i) => i), es = EDGES.map((_, i) => i), r = v.mine;
    // 이 변 너머에 집 지을 만한 자리가 얼마나 좋은지
    const pathValue = (e: number) => Math.max(...EDGES[e].map((x) => (V_EDGES[x].some((y) => v.paths[y] === p) ? 0 : (freeVert(v, x) ? vertValue(v, x) * 1.6 : 0) + Math.max(0, ...V_EDGES[x].map((y) => (freeVert(v, other(y, x)) ? vertValue(v, other(y, x)) : 0))))));
    if (v.phase === 'hut') return { t: 'hut', at: best(vs.filter((i) => hutOk(v, p, i, true)), (i) => vertValue(v, i)) };
    if (v.phase === 'path') return { t: 'path', at: best(es.filter((e) => pathOk(v, p, e, v.from)), pathValue) };
    if (v.phase === 'roll') return { t: 'roll' };
    if (v.phase === 'robber') return { t: 'robber', at: best(HEXES.flatMap((_, h) => (h === v.robber ? [] : [h])), (h) => HEX_VERTS[h].reduce((a, x) => a + (v.huts[x].lv ? (v.huts[x].seat === p ? -3 : 1 + points(v, v.huts[x].seat) * 0.15) * v.huts[x].lv : 0), 0) * pips(v.nums[h])) };
    const huts = vs.filter((i) => hutOk(v, p, i, false)), paths = es.filter((e) => pathOk(v, p, e)), up = vs.filter((i) => v.huts[i].seat === p && v.huts[i].lv === 1);
    const plan = huts.length ? 'hut' : up.length && (r[4] >= 1 || rng() < 0.4) ? 'house' : 'path', lack = (c: number[]) => c.map((n, i) => Math.max(0, n - r[i]));
    if (v.phase === 'gain') { const l = lack(COST[plan]); return { t: 'gain', r: l.findIndex((x) => x > 0) >= 0 ? l.findIndex((x) => x > 0) : best([0, 1, 2, 3, 4], (i) => -r[i]) }; }
    if (up.length && afford(r, COST.house)) return { t: 'house', at: best(up, (i) => vertValue(v, i)) };
    if (huts.length && afford(r, COST.hut)) return { t: 'hut', at: best(huts, (i) => vertValue(v, i)) };
    if (!huts.length && paths.length && afford(r, COST.path) && v.paths.filter((x) => x === p).length < 15) return { t: 'path', at: best(paths, pathValue) };
    if (!huts.length && afford(r, COST.card)) return { t: 'card' };
    const c = COST[plan], l = lack(c), get = l.findIndex((x) => x > 0), give = [0, 1, 2, 3, 4].find((i) => r[i] - c[i] >= RATE && i !== get);
    if (get >= 0 && give !== undefined) return { t: 'trade', give, get };
    if (sum(r) > 7 && afford(r, COST.card)) return { t: 'card' };
    return { t: 'end' };
  },
  result(s) {
    const pt = s.res.map((_, p) => points(s, p)), top = Math.max(...pt);
    if (top < GOAL && s.turns < 160) return null;
    return { winners: pt.flatMap((x, i) => (x === top ? [i] : [])), notes: pt.map((x, i) => `${x}점${s.longest === i ? ' · 가장 긴 길' : ''}`) };
  },
  botDelay: (v) => (v.phase === 'roll' ? 1100 : 1700),
};
