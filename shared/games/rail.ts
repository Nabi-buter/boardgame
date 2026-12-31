/** 대륙 횡단 열차: 미국 도시 사이에 철길을 놓고 비밀 노선표를 완성하는 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

/** 북아메리카 도시 36곳. 좌표는 -4.7~4.7, -3.2~3.2 */
export const TOWNS = [
  ['밴쿠버', -4.72, -3.18], ['캘거리', -3.06, -3.25], ['위니펙', -0.09, -3.07], ['몬트리올', 4.04, -2.2], ['토론토', 3.18, -1.65], ['디트로이트', 2.27, -1.2], ['시애틀', -4.39, -2.21], ['포틀랜드', -4.67, -1.23],
  ['샌프란시스코', -4.54, 0.1], ['로스앤젤레스', -3.85, 1.26], ['라스베이거스', -3.21, 0.47], ['솔트레이크시티', -2.69, -0.68], ['빌링스', -2.09, -1.99], ['덴버', -1.39, -0.39], ['피닉스', -2.71, 1.52], ['엘패소', -1.71, 1.91],
  ['앨버커키', -1.72, 0.81], ['미니애폴리스', 0.59, -1.87], ['오마하', -0.14, -1.08], ['캔자스시티', 0.17, -0.11], ['오클라호마시티', -0.44, 0.71], ['댈러스', -0.12, 1.68], ['휴스턴', 0.36, 2.58], ['뉴올리언스', 1.33, 2.25],
  ['멤피스', 0.92, 1.01], ['세인트루이스', 1.19, -0.07], ['시카고', 1.25, -1.09], ['내슈빌', 2.01, 0.53], ['애틀랜타', 2.07, 1.55], ['잭슨빌', 2.82, 2.24], ['마이애미', 2.96, 3.25], ['샬럿', 2.97, 1.02], ['워싱턴', 3.66,
  0.26], ['피츠버그', 2.86, -0.37], ['뉴욕', 4.04, -0.68], ['보스턴', 4.72, -1.44],
] as const;
export const COLORS = ['빨강', '파랑', '노랑', '초록', '보라', '주황', '하양', '검정'], WILD = 8;
/** [도시, 도시, 길이, 색(-1은 아무 색)]. 같은 두 도시가 잇달아 두 번 나오면 겹길 */
export const ROUTES: [number, number, number, number][] = [
  [0, 1, 4, 2], [0, 6, 2, -1], [0, 6, 2, -1], [1, 2, 6, 5], [1, 6, 4, 2], [1, 12, 4, -1], [2, 12, 6, 6], [2, 17, 3, 2], [2, 18, 5, 0], [3, 4, 2, -1], [3, 34, 3, 4], [3, 35, 2, 3], [3, 35, 2,
  4], [4, 5, 2, -1], [4, 33, 3, 1], [4, 34, 3, 0], [5, 25, 3, 3], [5, 26, 2, -1], [5, 26, 2, -1], [5, 33, 2, 0], [6, 7, 2, -1], [6, 7, 2, -1], [6, 12, 6, 7], [7, 8, 3, 6], [7, 8, 3, 5], [7,
  11, 5, 4], [8, 9, 3, 7], [8, 9, 3, 2], [8, 10, 3, 3], [8, 11, 5, -1], [8, 11, 5, -1], [9, 10, 2, 5], [9, 10, 2, 7], [9, 14, 2, -1], [10, 11, 3, 4], [10, 14, 2, -1], [10, 16, 3, 0], [11, 12,
  3, 1], [11, 13, 3, 7], [11, 13, 3, 6], [11, 16, 4, 0], [12, 13, 4, 1], [12, 18, 5, 1], [13, 16, 2, -1], [13, 18, 3, 5], [13, 18, 3, 2], [13, 19, 4, 4], [13, 19, 4, 3], [13, 20, 3, 1], [14,
  15, 2, -1], [14, 16, 2, -1], [15, 16, 2, -1], [15, 20, 4, 5], [15, 21, 4, 6], [16, 20, 3, 3], [17, 18, 2, -1], [17, 18, 2, -1], [17, 26, 2, -1], [17, 26, 2, -1], [18, 19, 2, 6], [18, 19, 2,
  2], [18, 26, 3, 0], [19, 20, 2, 0], [19, 20, 2, 3], [19, 24, 3, 4], [19, 25, 2, -1], [19, 25, 2, -1], [19, 26, 3, 7], [20, 21, 2, -1], [20, 21, 2, -1], [20, 24, 3, -1], [21, 22, 2, -1], [21,
  22, 2, -1], [21, 23, 3, 6], [21, 24, 2, -1], [22, 23, 2, -1], [23, 24, 3, 5], [23, 28, 2, 4], [23, 29, 3, -1], [23, 30, 5, 3], [24, 25, 2, -1], [24, 27, 2, -1], [24, 28, 3, 2], [25, 26, 2,
  1], [25, 26, 2, 6], [25, 27, 2, -1], [25, 33, 4, 7], [27, 28, 2, 7], [27, 28, 2, 5], [27, 31, 2, -1], [27, 33, 2, 2], [28, 29, 2, -1], [28, 31, 2, -1], [28, 31, 2, -1], [29, 30, 2, 4], [29,
  31, 2, 3], [31, 32, 2, -1], [31, 32, 2, -1], [31, 33, 3, 1], [32, 33, 2, 0], [32, 34, 2, 5], [32, 34, 2, 1], [33, 34, 2, -1], [33, 34, 2, -1], [34, 35, 2, -1], [34, 35, 2, -1],
];
/** 겹길의 짝. 없으면 -1 */
export const TWIN = ROUTES.map(([a, b], i) => ROUTES.findIndex(([x, y], j) => j !== i && x === a && y === b));
export const TRAINS = 45, ROUTE_POINTS = [0, 1, 2, 4, 7, 10, 15];
function paths(cost: (i: number) => number, from: number): { d: number[]; via: number[] } {
  const d = TOWNS.map(() => Infinity), via = TOWNS.map(() => -1), done = new Set<number>(); d[from] = 0;
  for (;;) { let u = -1; d.forEach((x, i) => { if (!done.has(i) && x < Infinity && (u < 0 || x < d[u])) u = i; }); if (u < 0) return { d, via }; done.add(u);
    ROUTES.forEach(([a, b], i) => { if (a !== u && b !== u) return; const w = a === u ? b : a, c = d[u] + cost(i); if (c < d[w]) { d[w] = c; via[w] = i; } }); }
}
export interface Ticket { a: number; b: number; points: number }
/** 노선표 30장. 점수는 두 도시 사이의 가장 짧은 칸 수. 짧은 것부터 긴 것까지 고르게 뽑고, 한 도시가 너무 자주 나오지 않게 한다 */
export const TICKETS: Ticket[] = (() => {
  const all: Ticket[] = TOWNS.flatMap((_, a) => { const { d } = paths((i) => ROUTES[i][2], a); return d.flatMap((x, b) => (b > a ? [{ a, b, points: x }] : [])); }), used = TOWNS.map(() => 0), out: Ticket[] = [];
  for (const want of [4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 11, 11, 11, 12, 12, 13, 13, 14, 15, 16, 17, 18, 19, 20, 21]) { const k = all.filter((t) => t.points === want && !out.includes(t)).sort((x, y) => used[x.a] + used[x.b] - used[y.a] - used[y.b] || ((x.a * 31 + x.b * 17) % 23) - ((y.a * 31 + y.b * 17) % 23))[0]; if (k) { out.push(k); used[k.a]++; used[k.b]++; } }
  return out;
})();
/** 끊기지 않고 이어지는 가장 긴 철길의 칸 수 */
export function longest(owner: number[], p: number): number {
  const own = ROUTES.flatMap((_, i) => (owner[i] === p ? [i] : [])), at = new Map<number, number[]>(), used = new Set<number>(); let best = 0, n = 0;
  for (const r of own) for (const t of ROUTES[r].slice(0, 2)) at.set(t, [...(at.get(t) ?? []), r]);
  const walk = (t: number, len: number) => { if (len > best) best = len; if (n++ > 60000) return; for (const r of at.get(t)!) if (!used.has(r)) { used.add(r); walk(ROUTES[r][0] === t ? ROUTES[r][1] : ROUTES[r][0], len + ROUTES[r][2]); used.delete(r); } };
  for (const t of at.keys()) walk(t, 0); return best;
}
export const linked = (owner: number[], p: number, t: Ticket) => paths((i) => (owner[i] === p ? 0 : Infinity), t.a).d[t.b] === 0;
export interface RailState { owner: number[]; hands: number[][]; market: number[]; deck: number[]; pile: number[]; tickets: number[][]; /** 받아 놓고 아직 고르지 않은 노선표 */ offer: number[][]; begin: boolean; /** 가장 긴 철길 */ long: number[]; tdeck: number[]; trains: number[]; score: number[]; turn: number; drawn: number; lastTurns: number; over: boolean; idle: number; log: string[]; tick: number }
export interface RailView extends Omit<RailState, 'hands' | 'deck' | 'pile' | 'tickets' | 'tdeck' | 'offer'> { hand: number[]; counts: number[]; deck: number; mine: number[]; choose: number[]; ticketCounts: number[]; tdeck: number; all: number[][] | null }
export type RailAction = { t: 'draw'; from: number } | { t: 'claim'; route: number; color: number } | { t: 'ticket' } | { t: 'keep'; tickets: number[] } | { t: 'pass' };
const say = (s: RailState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 둘이나 셋이면 겹길 가운데 하나만 쓸 수 있고, 한 사람이 둘 다 가질 수는 없다 */
export const open = (v: { owner: number[]; trains: number[] }, p: number, r: number) => { const w = TWIN[r] >= 0 ? v.owner[TWIN[r]] : -1; return v.owner[r] < 0 && (w < 0 || (w !== p && v.trains.length > 3)); };
/** 이 색으로 놓을 수 있는지 (모자라면 기관차 카드로 채운다) */
export const canClaim = (v: { owner: number[]; trains: number[] }, p: number, hand: number[], route: number, color: number) => { const [, , len, c] = ROUTES[route]; return open(v, p, route) && v.trains[p] >= len && (c < 0 || c === color || color === WILD) && (color === WILD ? hand[WILD] >= len : hand[color] + hand[WILD] >= len); };
function take(s: RailState, rng: Rng): number | undefined { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } return s.deck.pop(); }
function refill(s: RailState, rng: Rng) {
  // 기관차가 석 장 이상 펼쳐지면 다섯 장을 모두 새로 편다
  for (let k = 0; k < 6; k++) { while (s.market.length < 5) { const c = take(s, rng); if (c === undefined) return; s.market.push(c); } if (s.market.filter((c) => c === WILD).length < 3) return; s.pile.push(...s.market.splice(0)); }
}
function finish(s: RailState) {
  s.drawn = 0;
  if (s.lastTurns > 0) { if (!--s.lastTurns) s.over = true; } else if (s.trains[s.turn] <= 2 || s.trains.every((_, p) => ROUTES.every((_r, i) => !open(s, p, i)))) { s.lastTurns = s.trains.length; say(s, `{${s.turn}} 기차가 거의 떨어졌어요. 모두 한 번씩만 더!`); }
  if (s.idle >= s.trains.length * 2) s.over = true;
  if (s.over) { s.tickets.forEach((ts, p) => ts.forEach((t) => { s.score[p] += linked(s.owner, p, TICKETS[t]) ? TICKETS[t].points : -TICKETS[t].points; })); s.long = s.trains.map((_, p) => longest(s.owner, p)); const top = Math.max(...s.long); s.long.forEach((x, p) => { if (x === top && top) { s.score[p] += 10; say(s, `{${p}} 가장 긴 철길 ${x}칸! +10점`); } }); }
  s.turn = (s.turn + 1) % s.trains.length;
}
export const rail: GameEngine<RailState, RailAction, RailView> = {
  create(n, rng) {
    const deck = shuffle([...Array.from({ length: 96 }, (_, i) => i % 8), ...Array(14).fill(WILD)], rng), tdeck = shuffle(TICKETS.map((_, i) => i), rng);
    const s: RailState = { owner: ROUTES.map(() => -1), hands: Array.from({ length: n }, () => { const h = Array(9).fill(0); for (let k = 0; k < 4; k++) h[deck.pop()!]++; return h; }), market: [], deck, pile: [], tickets: Array.from({ length: n }, () => []), offer: Array.from({ length: n }, () => tdeck.splice(0, 3)), begin: true, long: [], tdeck, trains: Array(n).fill(TRAINS), score: Array(n).fill(0), turn: 0, drawn: 0, lastTurns: 0, over: false, idle: 0, log: [], tick: 0 };
    refill(s, rng); return s;
  },
  actors: (s) => (s.over ? [] : s.offer.some((o) => o.length) ? s.offer.flatMap((o, i) => (o.length ? [i] : [])) : [s.turn]),
  act(s, p, a, rng) {
    const h = s.hands[p];
    if (s.offer[p].length) {
      const k = a.t === 'keep' && Array.isArray(a.tickets) ? [...new Set(a.tickets)] : [];
      if (k.length < (s.begin ? 2 : 1) || !k.every((t) => s.offer[p].includes(t))) return `노선표를 ${s.begin ? '두' : '한'} 장 이상 골라 주세요.`;
      s.tickets[p].push(...k); s.tdeck.unshift(...s.offer[p].filter((t) => !k.includes(t))); s.offer[p] = []; say(s, `{${p}} 노선표 ${k.length}장을 골랐어요.`);
      if (s.begin) { if (s.offer.every((o) => !o.length)) s.begin = false; } else finish(s);
      s.tick++; return null;
    }
    if (s.begin) return '모두 노선표를 고를 때까지 기다려 주세요.';
    if (a.t === 'draw') {
      if (!isInt(a.from, -1, 4)) return '가져올 카드를 골라 주세요.';
      let c: number | undefined;
      if (a.from < 0) c = take(s, rng); else { c = s.market[a.from]; if (c === WILD && s.drawn) return '두 번째로는 펼쳐진 기관차를 가져올 수 없어요.'; if (c !== undefined) { const x = take(s, rng); if (x === undefined) s.market.splice(a.from, 1); else s.market[a.from] = x; refill(s, rng); } }
      if (c === undefined) return '남은 카드가 없어요.';
      h[c]++; s.drawn += a.from >= 0 && c === WILD ? 2 : 1; s.idle = 0;
      if (s.drawn >= 2 || (!s.deck.length && !s.pile.length && !s.market.length)) { say(s, `{${p}} 카드 ${s.drawn > 1 && c === WILD && a.from >= 0 ? '기관차 한 장을' : '두 장을'} 가져갔어요.`); finish(s); }
    } else if (s.drawn && a.t !== 'pass') return '카드를 한 장 더 가져가야 해요.';
    else if (a.t === 'claim') {
      if (!isInt(a.route, 0, ROUTES.length - 1) || !isInt(a.color, 0, WILD)) return '철길을 골라 주세요.';
      if (!canClaim(s, p, h, a.route, a.color)) return '카드나 기차가 모자라거나, 이미 놓인 철길이에요.';
      const [x, y, len] = ROUTES[a.route], own = Math.min(len, h[a.color]); h[a.color] -= own; if (a.color !== WILD) h[WILD] -= len - own;
      for (let k = 0; k < len; k++) s.pile.push(k < own ? a.color : WILD);
      s.owner[a.route] = p; s.trains[p] -= len; s.score[p] += ROUTE_POINTS[len]; s.idle = 0; refill(s, rng);
      say(s, `{${p}} ${TOWNS[x][0]}–${TOWNS[y][0]} 철길 (+${ROUTE_POINTS[len]}점)`); finish(s);
    } else if (a.t === 'ticket') { if (!s.tdeck.length) return '남은 노선표가 없어요.'; s.offer[p] = s.tdeck.splice(-3); s.idle = 0; }
    else if (a.t === 'pass') { if (!s.drawn && (s.deck.length || s.pile.length || s.market.length)) return '카드를 가져가거나 철길을 놓아 주세요.'; if (!s.drawn) s.idle++; finish(s); }
    else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ hands, deck, pile, tickets, tdeck, offer, ...s }, seat) => ({ ...s, hand: seat === null ? Array(9).fill(0) : hands[seat], counts: hands.map((h) => h.reduce((a, b) => a + b, 0)), deck: deck.length + pile.length, mine: seat === null ? [] : tickets[seat], choose: seat === null ? [] : offer[seat], ticketCounts: tickets.map((t) => t.length), tdeck: tdeck.length, all: s.over ? tickets : null }),
  bot(v, p, rng) {
    if (v.choose.length) {
      const near = (t: number) => { const k = TICKETS[t], { d } = paths((i) => (v.owner[i] === p ? 0 : open(v, p, i) ? ROUTES[i][2] : Infinity), k.a); return d[k.b]; }, least = v.begin ? 2 : 1, room = v.trains[p] * 0.8, l = [...v.choose].sort((x, y) => near(x) / TICKETS[x].points - near(y) / TICKETS[y].points || near(x) - near(y)), out: number[] = []; let sum = 0;
      for (const t of l) { const c = near(t); if (out.length < least || sum + c * 0.7 < room * (v.begin ? 0.75 : 0.6)) { out.push(t); sum += c * 0.7; } }
      return { t: 'keep', tickets: out };
    }
    const want = new Map<number, number>(), todo = v.mine.map((t) => TICKETS[t]).filter((t) => !linked(v.owner, p, t));
    for (const t of todo) { const { d, via } = paths((i) => (v.owner[i] === p ? 0 : !open(v, p, i) ? Infinity : ROUTES[i][2] + 0.2), t.a); if (d[t.b] === Infinity || d[t.b] > v.trains[p] + 1) continue; for (let x = t.b; x !== t.a; ) { const r = via[x]; if (v.owner[r] < 0) want.set(r, (want.get(r) ?? 0) + t.points / d[t.b]); x = ROUTES[r][0] === x ? ROUTES[r][1] : ROUTES[r][0]; } }
    const stock = v.deck + v.market.length;
    if (!v.drawn) {
      let best: RailAction | null = null, top = -Infinity;
      ROUTES.forEach(([, , len], i) => { for (let c = 0; c < 8; c++) { if (!canClaim(v, p, v.hand, i, c)) continue; const wild = Math.max(0, len - v.hand[c]), g = (want.get(i) ?? 0) * 4 + ROUTE_POINTS[len] - wild * 0.9 + rng() * 0.4; if ((want.has(i) || !want.size || v.lastTurns || v.counts[p] > 22 || !stock) && g > top) { top = g; best = { t: 'claim', route: i, color: c }; } } });
      if (best) return best;
    }
    if (!stock) return { t: 'pass' };
    if (!v.drawn && !todo.length && v.tdeck && v.trains[p] > 18 && !v.lastTurns && rng() < 0.6) return { t: 'ticket' };
    const need = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => { let n = v.hand[c] * 0.15; for (const [r] of want) { const [, , len, rc] = ROUTES[r]; if (rc === c || (rc < 0 && v.hand[c] === Math.max(...v.hand.slice(0, 8)))) n += Math.max(0, len - v.hand[c]); } return n; });
    let from = -1, top = 0.9;
    v.market.forEach((c, i) => { const g = c === WILD ? (v.drawn ? -1 : 1.6) : need[c]; if (g > top) { top = g; from = i; } });
    if (from < 0 && !v.deck) from = v.market.findIndex((c) => c !== WILD || !v.drawn);
    return from < 0 && !v.deck ? { t: 'pass' } : { t: 'draw', from };
  },
  result(s) { if (!s.over) return null; const top = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x, i) => `${x}점${s.long[i] === Math.max(...s.long) ? ' · 가장 긴 철길' : ''} · 노선 ${s.tickets[i].filter((t) => linked(s.owner, i, TICKETS[t])).length}/${s.tickets[i].length}`) }; },
  botDelay: () => 1500,
};
