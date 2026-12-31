/** 개척자의 섬: 육각 땅에서 자원을 모아 길과 마을을 넓혀 가는 개척 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt, shuffle } from '../engine.ts';

export const RES = ['나무', '벽돌', '양', '밀', '철'], GOAL = 10, BANK = 19, LIMIT = { path: 15, hut: 5, house: 4 };
/** 발전 카드 25장: 기사 14, 승점 5, 길 건설 2, 풍년 2, 독점 2 */
export const DEV = [
  { name: '기사', n: 14, text: '도둑을 옮기고, 그 땅의 한 사람에게서 자원 하나를 가져와요.' },
  { name: '승점', n: 5, text: '가지고만 있어도 1점이에요. 다른 사람에게는 보이지 않아요.' },
  { name: '길 건설', n: 2, text: '길 두 개를 공짜로 놓아요.' },
  { name: '풍년', n: 2, text: '은행에서 원하는 자원 두 개를 받아요.' },
  { name: '독점', n: 2, text: '자원 하나를 정하면 모두가 가진 그 자원을 다 가져와요.' },
];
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
/** 바닷가 항구 9곳. r이 -1이면 아무 자원 3:1, 아니면 그 자원 2:1. 종류는 판마다 섞는다 */
const COAST = EDGES.flatMap((e, i) => (HEX_VERTS.filter((h) => h.includes(e[0]) && h.includes(e[1])).length === 1 ? [i] : [])).sort((a, b) => { const g = (e: number) => Math.atan2(VERTS[EDGES[e][0]].y + VERTS[EDGES[e][1]].y, VERTS[EDGES[e][0]].x + VERTS[EDGES[e][1]].x); return g(a) - g(b); });
export const PORTS = [0, 3, 7, 10, 13, 17, 20, 23, 27].map((k) => COAST[k]);
const V_HEX = VERTS.map((_, v) => HEX_VERTS.flatMap((h, i) => (h.includes(v) ? [i] : [])));

export interface IsleState {
  land: number[]; nums: number[]; robber: number; huts: { seat: number; lv: number }[]; paths: number[]; res: number[][]; /** 발전 카드: 가진 것, 이번 차례에 산 것 */ dev: number[][]; fresh: number[]; pile: number[]; played: boolean; knights: number[]; army: number; ports: number[]; bank: number[]; toss: number[]; back: 'roll' | 'main'; deal: { give: number[]; get: number[]; say: (boolean | null)[] } | null; deals: number; longest: number;
  turn: number; phase: 'hut' | 'path' | 'roll' | 'main' | 'robber' | 'steal' | 'toss' | 'free' | 'gain' | 'mono' | 'deal'; setup: number; from: number; gain: number; dice: [number, number]; rollId: number; turns: number; log: string[]; tick: number;
}
export interface IsleView extends Omit<IsleState, 'res' | 'dev' | 'pile'> { mine: number[]; counts: number[]; cards: number[]; devs: number[]; pile: number; /** 끝났을 때만 모두의 승점 카드 */ vp: number[] }
export type IsleAction = { t: 'hut' | 'path' | 'house' | 'robber'; at: number } | { t: 'roll' } | { t: 'card' } | { t: 'trade'; give: number; get: number } | { t: 'gain'; r: number } | { t: 'play'; k: number } | { t: 'steal'; who: number } | { t: 'toss'; give: number[] } | { t: 'offer'; give: number[]; get: number[] } | { t: 'yes' } | { t: 'no' } | { t: 'with'; who: number } | { t: 'end' };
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
/** 모두에게 보이는 점수. 승점 카드는 따로 */
export const points = (s: Pick<IsleState, 'huts' | 'army' | 'longest'>, p: number) => s.huts.reduce((a, h) => a + (h.lv && h.seat === p ? h.lv : 0), 0) + (s.army === p ? 2 : 0) + (s.longest === p ? 2 : 0);
const full = (s: IsleState, p: number) => points(s, p) + s.dev[p][1];
/** 은행이나 항구에서 자원 r 하나를 얻으려면 몇 개를 내야 하는지 */
export const rate = (s: Pick<IsleState, 'huts' | 'ports'>, p: number, r: number) => { let n = 4; PORTS.forEach((e, i) => { if (EDGES[e].some((v) => s.huts[v].lv && s.huts[v].seat === p)) { if (s.ports[i] === r) n = Math.min(n, 2); else if (s.ports[i] < 0) n = Math.min(n, 3); } }); return n; };
export const left = (s: Pub, p: number, k: 'path' | 'hut' | 'house') => LIMIT[k] - (k === 'path' ? s.paths.filter((x) => x === p).length : s.huts.filter((h) => h.seat === p && h.lv === (k === 'hut' ? 1 : 2)).length);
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
const pay = (s: IsleState, p: number, c: readonly number[]) => c.forEach((n, i) => { s.res[p][i] -= n; s.bank[i] += n; });
const list = (c: number[]) => c.flatMap((n, i) => (n ? [`${RES[i]} ${n}`] : [])).join(', ');
const five = (a: unknown): a is number[] => Array.isArray(a) && a.length === 5 && a.every((n) => isInt(n, 0, 19));
const enough = (v: { counts: number[] }, i: number) => v.counts[i] > 0;
/** 6과 8은 서로 이웃하지 않게 */
const calm = (nums: number[]) => HEXES.every((a, i) => (nums[i] !== 6 && nums[i] !== 8) || HEXES.every((b, j) => j <= i || (nums[j] !== 6 && nums[j] !== 8) || Math.hypot(a.x - b.x, a.y - b.y) > 1.8));
const canFree = (s: IsleState, p: number) => left(s, p, 'path') > 0 && EDGES.some((_, e) => pathOk(s, p, e));
/** 도둑이 선 땅에 집이 있고 자원을 가진 상대 */
export const victims = (s: { huts: IsleState['huts']; robber: number } & ({ res: number[][] } | { counts: number[] }), p: number) => [...new Set(HEX_VERTS[s.robber].map((x) => (s.huts[x].lv ? s.huts[x].seat : -1)))].filter((x) => x >= 0 && x !== p && ('res' in s ? sum(s.res[x]) > 0 : enough(s, x)));
function steal(s: IsleState, p: number, who: number, rng: Rng) { s.res[p][takeRandom(s.res[who], rng)]++; say(s, `{${p}} → {${who}} 도둑이 자원 하나를 가져왔어요.`); }
export const isle: GameEngine<IsleState, IsleAction, IsleView> = {
  create(n, rng) {
    const land = shuffle([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5], rng); let nums: number[] = [];
    for (let k = 0; k < 400; k++) { const ns = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12], rng); nums = land.map((l) => (l === 5 ? 0 : ns.pop()!)); if (calm(nums)) break; }
    return { land, nums, robber: land.indexOf(5), huts: VERTS.map(() => ({ seat: -1, lv: 0 })), paths: EDGES.map(() => -1), res: Array.from({ length: n }, () => [0, 0, 0, 0, 0]), dev: Array.from({ length: n }, () => [0, 0, 0, 0, 0]), fresh: [0, 0, 0, 0, 0], pile: shuffle(DEV.flatMap((d, i) => Array(d.n).fill(i) as number[]), rng), played: false, knights: Array(n).fill(0), army: -1, ports: shuffle([-1, -1, -1, -1, 0, 1, 2, 3, 4], rng), bank: Array(5).fill(BANK), toss: Array(n).fill(0), back: 'main', deal: null, deals: 0, longest: -1, turn: 0, phase: 'hut', setup: 0, from: -1, gain: 0, dice: [1, 1], rollId: 0, turns: 0, log: [], tick: 0 };
  },
  actors: (s) => (isle.result(s) ? [] : s.phase === 'toss' ? s.toss.flatMap((n, i) => (n ? [i] : [])) : s.phase === 'deal' && s.deal!.say.includes(null) ? s.deal!.say.flatMap((x, i) => (x === null ? [i] : [])) : [s.turn]),
  act(s, p, a, rng) {
    const r = s.res[p], n = s.res.length, at = 'at' in a ? a.at : -1;
    if (s.phase === 'toss') {
      if (a.t !== 'toss' || !five(a.give) || !s.toss[p] || sum(a.give) !== s.toss[p] || !afford(r, a.give)) return `버릴 자원 ${s.toss[p]}개를 골라 주세요.`;
      pay(s, p, a.give); s.toss[p] = 0; say(s, `{${p}} 자원이 많아 ${list(a.give)} 버림`); if (s.toss.every((x) => !x)) s.phase = 'robber';
      s.tick++; return null;
    }
    if (s.phase === 'deal') {
      const d = s.deal!;
      if (d.say.includes(null)) {
        if (d.say[p] !== null || (a.t !== 'yes' && a.t !== 'no')) return '교환할지 골라 주세요.';
        if (a.t === 'yes' && !afford(r, d.get)) return '줄 자원이 모자라요.';
        d.say[p] = a.t === 'yes'; if (!d.say.includes(null) && !d.say.some((x, i) => x && i !== s.turn)) { say(s, '아무도 교환하지 않았어요.'); s.deal = null; s.phase = 'main'; }
      } else if (a.t === 'no') { s.deal = null; s.phase = 'main'; say(s, `{${p}} 교환을 그만뒀어요.`); }
      else { if (a.t !== 'with' || !isInt(a.who, 0, n - 1) || a.who === p || !d.say[a.who]) return '교환할 사람을 골라 주세요.'; d.give.forEach((x, i) => { const y = d.get[i]; r[i] += y - x; s.res[a.who][i] += x - y; }); say(s, `{${p}} ↔ {${a.who}} ${list(d.give)} 주고 ${list(d.get)} 받음`); s.deal = null; s.phase = 'main'; }
      s.tick++; return null;
    }
    if (a.t === 'play') {
      const k = a.k; if ((s.phase !== 'main' && s.phase !== 'roll') || !isInt(k, 0, 4) || k === 1) return '지금은 쓸 수 없는 카드예요.';
      if (s.phase === 'roll' && k) return '주사위를 굴리기 전에는 기사만 쓸 수 있어요.';
      if (s.played) return '발전 카드는 한 차례에 한 장만 쓸 수 있어요.';
      if (s.dev[p][k] - s.fresh[k] < 1) return s.dev[p][k] ? '이번 차례에 산 카드는 다음 차례부터 쓸 수 있어요.' : '그 카드가 없어요.';
      if (k === 2 && !canFree(s, p)) return '길을 놓을 곳이 없어요.';
      s.dev[p][k]--; s.played = true; s.back = s.phase; say(s, `{${p}} 발전 카드: ${DEV[k].name}!`);
      if (k === 0) { s.knights[p]++; s.phase = 'robber'; const h = s.army < 0 ? 2 : s.knights[s.army]; if (s.army !== p && s.knights[p] > h) { s.army = p; say(s, `{${p}} 가장 강한 기사단 ${s.knights[p]}명! (+2점)`); } }
      else if (k === 2) { s.phase = 'free'; s.gain = 2; } else if (k === 3) { s.phase = 'gain'; s.gain = Math.min(2, sum(s.bank)); if (!s.gain) s.phase = 'main'; } else s.phase = 'mono';
      s.tick++; return null;
    }
    if (s.phase === 'hut') {
      if (a.t !== 'hut' || !isInt(at, 0, VERTS.length - 1) || !hutOk(s, p, at, true)) return '마을은 다른 마을과 두 칸 이상 떨어진 모퉁이에 지어요.';
      s.huts[at] = { seat: p, lv: 1 }; s.from = at; s.phase = 'path';
      if (s.setup >= n) for (const h of V_HEX[at]) if (s.land[h] < 5) { r[s.land[h]]++; s.bank[s.land[h]]--; }
    } else if (s.phase === 'path') {
      if (a.t !== 'path' || !isInt(at, 0, EDGES.length - 1) || !pathOk(s, p, at, s.from)) return '방금 지은 마을에 이어지는 길을 골라 주세요.';
      s.paths[at] = p; s.from = -1; s.setup++;
      if (s.setup >= n * 2) { s.phase = 'roll'; s.turn = 0; } else { s.phase = 'hut'; s.turn = s.setup < n ? s.setup : n * 2 - 1 - s.setup; }
    } else if (s.phase === 'roll') {
      if (a.t !== 'roll') return '주사위를 굴려 주세요.';
      s.dice = [die(rng), die(rng)]; s.rollId++; const d = s.dice[0] + s.dice[1];
      if (d === 7) {
        s.toss = s.res.map((x) => (sum(x) > 7 ? sum(x) >> 1 : 0)); s.back = 'main'; say(s, `{${p}} 주사위 7! 도둑이 나타났어요.`); s.phase = s.toss.some(Boolean) ? 'toss' : 'robber';
      } else {
        const due = s.res.map(() => [0, 0, 0, 0, 0]);
        s.nums.forEach((x, h) => { if (x === d && h !== s.robber) for (const v of HEX_VERTS[h]) { const b = s.huts[v]; if (b.lv) due[b.seat][s.land[h]] += b.lv; } });
        // 은행에 모자란 자원은 여럿이 받을 차례면 아무도 못 받고, 혼자면 남은 만큼만 받는다
        for (let k = 0; k < 5; k++) { const who = due.flatMap((x, i) => (x[k] ? [i] : [])), need = who.reduce((t, i) => t + due[i][k], 0); if (need > s.bank[k]) { for (const i of who) due[i][k] = who.length === 1 ? s.bank[k] : 0; say(s, `은행에 남은 ${RES[k]} 자원이 모자라요.`); } for (const i of who) { s.res[i][k] += due[i][k]; s.bank[k] -= due[i][k]; } }
        s.phase = 'main'; say(s, `{${p}} 주사위 ${d}`); due.forEach((x, i) => { if (sum(x)) say(s, `{${i}} ${list(x)} 받음`); }); if (!due.some(sum)) say(s, '아무도 자원을 받지 못했어요.');
      }
    } else if (s.phase === 'robber') {
      if (a.t !== 'robber' || !isInt(at, 0, 18) || at === s.robber) return '도둑을 옮길 다른 땅을 골라 주세요.';
      s.robber = at; const who = victims(s, p); if (who.length > 1) s.phase = 'steal'; else { if (who.length) steal(s, p, who[0], rng); s.phase = s.back; }
    } else if (s.phase === 'steal') {
      if (a.t !== 'steal' || !victims(s, p).includes(a.who)) return '자원을 가져올 사람을 골라 주세요.'; steal(s, p, a.who, rng); s.phase = s.back;
    } else if (s.phase === 'gain') {
      if (a.t !== 'gain' || !isInt(a.r, 0, 4)) return '받을 자원을 골라 주세요.'; if (!s.bank[a.r]) return '은행에 없는 자원이에요.';
      r[a.r]++; s.bank[a.r]--; say(s, `{${p}} ${RES[a.r]} 1 받음`); if (!--s.gain) s.phase = 'main';
    } else if (s.phase === 'mono') {
      if (a.t !== 'gain' || !isInt(a.r, 0, 4)) return '독점할 자원을 골라 주세요.'; let got = 0; s.res.forEach((x, i) => { if (i !== p) { got += x[a.r]; x[a.r] = 0; } }); r[a.r] += got; say(s, `{${p}} ${RES[a.r]} 독점! 모두에게서 ${got}개`); s.phase = 'main';
    } else if (s.phase === 'free') {
      if (a.t === 'end') { s.phase = 'main'; s.gain = 0; }
      else { if (a.t !== 'path' || !isInt(at, 0, EDGES.length - 1) || !pathOk(s, p, at)) return '길을 놓을 변을 골라 주세요.'; s.paths[at] = p; checkLongest(s); if (!--s.gain || !canFree(s, p)) { s.phase = 'main'; s.gain = 0; } }
    } else if (a.t === 'end') { s.fresh = [0, 0, 0, 0, 0]; s.played = false; s.deals = 0; s.turn = (p + 1) % n; s.phase = 'roll'; s.turns++; }
    else if (a.t === 'trade') {
      if (!isInt(a.give, 0, 4) || !isInt(a.get, 0, 4) || a.give === a.get) return '바꿀 자원을 골라 주세요.'; const k = rate(s, p, a.give);
      if (r[a.give] < k) return `${RES[a.give]} ${k}개가 있어야 바꿀 수 있어요.`; if (!s.bank[a.get]) return '은행에 없는 자원이에요.';
      r[a.give] -= k; s.bank[a.give] += k; r[a.get]++; s.bank[a.get]--; say(s, `{${p}} ${k < 4 ? '항구' : '은행'}에 ${RES[a.give]} ${k} → ${RES[a.get]} 1`);
    } else if (a.t === 'offer') {
      if (!five(a.give) || !five(a.get) || !sum(a.give) || !sum(a.get) || a.give.some((x, i) => x && a.get[i])) return '주고받을 자원을 다시 골라 주세요.'; if (!afford(r, a.give)) return '줄 자원이 모자라요.'; if (s.deals >= 5) return '교환 제안은 한 차례에 다섯 번까지예요.';
      s.deals++; s.deal = { give: a.give, get: a.get, say: s.res.map((x, i) => (i === p || !afford(x, a.get) ? false : null)) }; say(s, `{${p}} 제안: ${list(a.give)} 줄게, ${list(a.get)} 줘`);
      if (s.deal.say.includes(null)) s.phase = 'deal'; else { s.deal = null; say(s, '바꿔 줄 수 있는 사람이 없어요.'); }
    } else if (a.t === 'card') {
      if (!afford(r, COST.card)) return '자원이 모자라요.'; const k = s.pile.pop(); if (k === undefined) return '발전 카드가 다 떨어졌어요.';
      pay(s, p, COST.card); s.dev[p][k]++; s.fresh[k]++; say(s, `{${p}} 발전 카드를 한 장 샀어요.`);
    } else if (a.t === 'path') { if (!isInt(at, 0, EDGES.length - 1) || !pathOk(s, p, at)) return '내 길이나 마을에 이어지는 곳에만 놓을 수 있어요.'; if (!left(s, p, 'path')) return '길 15개를 모두 썼어요.'; if (!afford(r, COST.path)) return '자원이 모자라요.'; pay(s, p, COST.path); s.paths[at] = p; say(s, `{${p}} 길을 놓았어요.`); checkLongest(s); }
    else if (a.t === 'hut') { if (!isInt(at, 0, VERTS.length - 1) || !hutOk(s, p, at, false)) return '내 길에 닿고, 다른 마을과 두 칸 이상 떨어져야 해요.'; if (!left(s, p, 'hut')) return '마을 다섯 개를 모두 썼어요. 도시로 키우면 돌아와요.'; if (!afford(r, COST.hut)) return '자원이 모자라요.'; pay(s, p, COST.hut); s.huts[at] = { seat: p, lv: 1 }; say(s, `{${p}} 마을을 지었어요.`); checkLongest(s); }
    else if (a.t === 'house') { if (!isInt(at, 0, VERTS.length - 1) || s.huts[at].seat !== p || s.huts[at].lv !== 1) return '내 마을을 골라 주세요.'; if (!left(s, p, 'house')) return '도시 네 개를 모두 썼어요.'; if (!afford(r, COST.house)) return '자원이 모자라요.'; pay(s, p, COST.house); s.huts[at].lv = 2; say(s, `{${p}} 도시로 키웠어요.`); }
    else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ res, dev, pile, ...s }, seat) => ({ ...s, fresh: seat === s.turn ? s.fresh : [0, 0, 0, 0, 0], pile: pile.length, cards: seat === null ? [0, 0, 0, 0, 0] : dev[seat], devs: dev.map(sum), vp: isle.result({ res, dev, pile, ...s }) ? dev.map((d) => d[1]) : dev.map(() => 0), mine: seat === null ? [0, 0, 0, 0, 0] : res[seat], counts: res.map(sum) }),
  bot(v, p, rng) {
    const best = (xs: number[], f: (i: number) => number) => xs.map((i) => [f(i) + rng() * 0.3, i]).sort((a, b) => b[0] - a[0])[0]?.[1];
    const vs = VERTS.map((_, i) => i), es = EDGES.map((_, i) => i), r = v.mine;
    // 이 변 너머에 집 지을 만한 자리가 얼마나 좋은지
    const pathValue = (e: number) => Math.max(...EDGES[e].map((x) => (V_EDGES[x].some((y) => v.paths[y] === p) ? 0 : (freeVert(v, x) ? vertValue(v, x) * 1.6 : 0) + Math.max(0, ...V_EDGES[x].map((y) => (freeVert(v, other(y, x)) ? vertValue(v, other(y, x)) : 0))))));
    if (v.phase === 'hut') return { t: 'hut', at: best(vs.filter((i) => hutOk(v, p, i, true)), (i) => vertValue(v, i)) };
    if (v.phase === 'path') return { t: 'path', at: best(es.filter((e) => pathOk(v, p, e, v.from)), pathValue) };
    const plan0 = () => { const huts = left(v, p, 'hut') ? vs.filter((i) => hutOk(v, p, i, false)) : []; return huts.length ? COST.hut : left(v, p, 'house') && v.huts.some((h) => h.seat === p && h.lv === 1) && r[4] ? COST.house : COST.path; };
    if (v.phase === 'toss') { const c = plan0(), give = [0, 0, 0, 0, 0], rest = [...r]; for (let k = 0; k < v.toss[p]; k++) { const i = best([0, 1, 2, 3, 4].filter((x) => rest[x]), (x) => rest[x] - c[x] * 1.5); rest[i]--; give[i]++; } return { t: 'toss', give }; }
    if (v.phase === 'deal') {
      const d = v.deal!;
      if (d.say.includes(null)) { const c = plan0(), gain = d.give.reduce((t, n, i) => t + n * (r[i] < c[i] ? 1.6 : 0.8), 0), loss = d.get.reduce((t, n, i) => t + n * (r[i] - n < c[i] ? 1.8 : 0.7), 0); return { t: afford(r, d.get) && gain > loss && points(v, v.turn) < GOAL - 2 ? 'yes' : 'no' }; }
      return { t: 'with', who: best(d.say.flatMap((x, i) => (x ? [i] : [])), (i) => -points(v, i)) };
    }
    if (v.phase === 'steal') return { t: 'steal', who: best(victims(v, p), (i) => points(v, i) * 2 + v.counts[i]) };
    if (v.phase === 'free') return { t: 'path', at: best(es.filter((e) => pathOk(v, p, e)), pathValue) };
    if (v.phase === 'mono') { const c = plan0(); return { t: 'gain', r: best([0, 1, 2, 3, 4], (i) => Math.max(0, c[i] - r[i]) * 3 - r[i]) }; }
    const ready = (k: number) => !v.played && v.cards[k] - v.fresh[k] > 0, harm = HEX_VERTS[v.robber].some((x) => v.huts[x].lv && v.huts[x].seat === p);
    if (v.phase === 'roll') return ready(0) && harm ? { t: 'play', k: 0 } : { t: 'roll' };
    if (v.phase === 'robber') return { t: 'robber', at: best(HEXES.flatMap((_, h) => (h === v.robber ? [] : [h])), (h) => HEX_VERTS[h].reduce((a, x) => a + (v.huts[x].lv ? (v.huts[x].seat === p ? -3 : 1 + points(v, v.huts[x].seat) * 0.15) * v.huts[x].lv : 0), 0) * pips(v.nums[h])) };
    const huts = left(v, p, 'hut') ? vs.filter((i) => hutOk(v, p, i, false)) : [], paths = left(v, p, 'path') ? es.filter((e) => pathOk(v, p, e)) : [], up = left(v, p, 'house') ? vs.filter((i) => v.huts[i].seat === p && v.huts[i].lv === 1) : [];
    const plan = huts.length ? 'hut' : up.length && (r[4] >= 1 || rng() < 0.4) ? 'house' : 'path', lack = (c: number[]) => c.map((n, i) => Math.max(0, n - r[i]));
    if (v.phase === 'gain') { const l = lack(COST[plan]); return { t: 'gain', r: best([0, 1, 2, 3, 4].filter((i) => v.bank[i]), (i) => l[i] * 5 - r[i]) }; }
    if (ready(0) && (harm || v.cards[0] > 1 || rng() < 0.5)) return { t: 'play', k: 0 };
    if (ready(2) && paths.length && left(v, p, 'path') > 1) return { t: 'play', k: 2 };
    if (ready(3) && sum(lack(COST[plan])) > 0 && sum(lack(COST[plan])) <= 2 && sum(v.bank) > 1) return { t: 'play', k: 3 };
    if (ready(4) && sum(v.counts) - v.counts[p] > 6 && sum(lack(COST[plan])) > 0) return { t: 'play', k: 4 };
    if (up.length && afford(r, COST.house)) return { t: 'house', at: best(up, (i) => vertValue(v, i)) };
    if (huts.length && afford(r, COST.hut)) return { t: 'hut', at: best(huts, (i) => vertValue(v, i)) };
    if (!huts.length && paths.length && afford(r, COST.path) ) return { t: 'path', at: best(paths, pathValue) };
    if (!huts.length && v.pile && afford(r, COST.card)) return { t: 'card' };
    const c = COST[plan], l = lack(c), get = l.findIndex((x) => x > 0), give = [0, 1, 2, 3, 4].find((i) => i !== get && r[i] - c[i] >= rate(v, p, i));
    if (get >= 0 && give !== undefined && v.bank[get]) return { t: 'trade', give, get };
    const spare = [0, 1, 2, 3, 4].filter((i) => i !== get && r[i] > c[i]);
    if (get >= 0 && spare.length && !v.deals && sum(l) <= 2 && rng() < 0.45) { const g = best(spare, (i) => r[i] - c[i]); return { t: 'offer', give: [0, 1, 2, 3, 4].map((i) => +(i === g)), get: [0, 1, 2, 3, 4].map((i) => +(i === get)) }; }
    if (sum(r) > 6 && v.pile && afford(r, COST.card)) return { t: 'card' };
    return { t: 'end' };
  },
  result(s) {
    if (s.setup < s.res.length * 2) return null;
    const pt = s.res.map((_, p) => full(s, p)), top = Math.max(...pt), done = pt[s.turn] >= GOAL;
    if (!done && s.turns < 260) return null;
    return { winners: done ? [s.turn] : pt.flatMap((x, i) => (x === top ? [i] : [])), notes: pt.map((x, i) => `${x}점${s.dev[i][1] ? ` · 승점 카드 ${s.dev[i][1]}` : ''}${s.longest === i ? ' · 가장 긴 길' : ''}${s.army === i ? ' · 기사단' : ''}`) };
  },
  botDelay: (v) => (v.phase === 'roll' ? 1100 : v.phase === 'deal' || v.phase === 'toss' ? 1000 : 1500),
};
