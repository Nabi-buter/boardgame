/** 대륙 횡단 열차: 미국 도시 사이에 철길을 놓고 비밀 노선표를 완성하는 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

/** 상상 속 산골 지도. 좌표는 -5~5 */
export const TOWNS = [
  ['시애틀', -4.6, -2.7], ['헬레나', -2.6, -3.1], ['덜루스', -0.3, -3.2], ['시카고', 2.1, -3.0], ['보스턴', 4.6, -2.6],
  ['샌프란시스코', -3.8, -0.8], ['솔트레이크시티', -1.5, -1.2], ['오마하', 0.9, -1.0], ['피츠버그', 3.3, -0.9],
  ['로스앤젤레스', -4.7, 1.3], ['덴버', -2.4, 0.9], ['캔자스시티', 0.0, 0.8], ['애틀랜타', 2.4, 1.1], ['워싱턴', 4.7, 0.9],
  ['피닉스', -3.2, 2.9], ['댈러스', -0.8, 2.8], ['뉴올리언스', 1.7, 3.0], ['마이애미', 4.0, 2.8],
] as const;
export const COLORS = ['빨강', '파랑', '노랑', '초록', '보라', '주황'], WILD = 6;
/** [도시, 도시, 길이, 색(-1은 아무 색)] */
export const ROUTES: [number, number, number, number][] = [
  [0, 1, 2, 0], [1, 2, 3, 1], [2, 3, 3, 2], [3, 4, 3, 3], [0, 5, 2, 4], [1, 5, 2, -1], [1, 6, 2, 5], [2, 6, 2, -1], [2, 7, 2, 4], [3, 7, 2, 0], [3, 8, 2, -1], [4, 8, 2, 1], [5, 6, 3, 3], [6, 7, 3, 2], [7, 8, 3, 5],
  [5, 9, 2, 1], [5, 10, 2, 2], [6, 10, 2, 0], [6, 11, 3, -1], [7, 11, 2, 1], [7, 12, 3, 3], [8, 12, 2, 4], [8, 13, 2, 2], [4, 13, 4, 0], [9, 10, 3, 5], [10, 11, 3, 4], [11, 12, 3, -1], [12, 13, 3, 1],
  [9, 14, 2, 3], [10, 14, 2, -1], [10, 15, 3, 1], [11, 15, 2, 5], [11, 16, 3, 0], [12, 16, 2, 2], [12, 17, 2, -1], [13, 17, 2, 5], [14, 15, 3, 0], [15, 16, 3, 3], [16, 17, 3, 4],
];
export const TRAINS = 20, ROUTE_POINTS = [0, 1, 2, 4, 7];
function paths(cost: (i: number) => number, from: number): { d: number[]; via: number[] } {
  const d = TOWNS.map(() => Infinity), via = TOWNS.map(() => -1), done = new Set<number>(); d[from] = 0;
  for (;;) { let u = -1; d.forEach((x, i) => { if (!done.has(i) && x < Infinity && (u < 0 || x < d[u])) u = i; }); if (u < 0) return { d, via }; done.add(u);
    ROUTES.forEach(([a, b], i) => { if (a !== u && b !== u) return; const w = a === u ? b : a, c = d[u] + cost(i); if (c < d[w]) { d[w] = c; via[w] = i; } }); }
}
export interface Ticket { a: number; b: number; points: number }
export const TICKETS: Ticket[] = TOWNS.flatMap((_, a) => { const { d } = paths((i) => ROUTES[i][2], a); return d.flatMap((x, b) => (b > a && x >= 5 && (a * 7 + b * 3) % 3 === 0 ? [{ a, b, points: x }] : [])); });
export const linked = (owner: number[], p: number, t: Ticket) => paths((i) => (owner[i] === p ? 0 : Infinity), t.a).d[t.b] === 0;
export interface RailState { owner: number[]; hands: number[][]; market: number[]; deck: number[]; pile: number[]; tickets: number[][]; tdeck: number[]; trains: number[]; score: number[]; turn: number; drawn: number; lastTurns: number; over: boolean; idle: number; log: string[]; tick: number }
export interface RailView extends Omit<RailState, 'hands' | 'deck' | 'pile' | 'tickets' | 'tdeck'> { hand: number[]; counts: number[]; deck: number; mine: number[]; ticketCounts: number[]; tdeck: number; all: number[][] | null }
export type RailAction = { t: 'draw'; from: number } | { t: 'claim'; route: number; color: number } | { t: 'ticket' } | { t: 'pass' };
const say = (s: RailState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 이 색으로 놓을 수 있는지 (모자라면 기관차 카드로 채운다) */
export const canClaim = (v: { owner: number[]; trains: number[] }, p: number, hand: number[], route: number, color: number) => { const [, , len, c] = ROUTES[route]; return v.owner[route] < 0 && v.trains[p] >= len && (c < 0 || c === color || color === WILD) && (color === WILD ? hand[WILD] >= len : hand[color] + hand[WILD] >= len); };
function take(s: RailState, rng: Rng): number | undefined { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } return s.deck.pop(); }
function refill(s: RailState, rng: Rng) { while (s.market.length < 5) { const c = take(s, rng); if (c === undefined) return; s.market.push(c); } }
function finish(s: RailState) {
  s.drawn = 0;
  if (s.lastTurns > 0) { if (!--s.lastTurns) s.over = true; } else if (s.trains[s.turn] <= 2 || s.owner.every((o) => o >= 0)) { s.lastTurns = s.trains.length; say(s, `{${s.turn}} 기차가 거의 떨어졌어요. 모두 한 번씩만 더!`); }
  if (s.idle >= s.trains.length * 2) s.over = true;
  if (s.over) { s.tickets.forEach((ts, p) => ts.forEach((t) => { s.score[p] += linked(s.owner, p, TICKETS[t]) ? TICKETS[t].points : -Math.ceil(TICKETS[t].points / 2); })); }
  s.turn = (s.turn + 1) % s.trains.length;
}
export const rail: GameEngine<RailState, RailAction, RailView> = {
  create(n, rng) {
    const deck = shuffle([...Array.from({ length: 72 }, (_, i) => i % 6), ...Array(14).fill(WILD)], rng), tdeck = shuffle(TICKETS.map((_, i) => i), rng);
    const s: RailState = { owner: ROUTES.map(() => -1), hands: Array.from({ length: n }, () => { const h = Array(7).fill(0); for (let k = 0; k < 4; k++) h[deck.pop()!]++; return h; }), market: [], deck, pile: [], tickets: Array.from({ length: n }, () => tdeck.splice(0, 2)), tdeck, trains: Array(n).fill(TRAINS), score: Array(n).fill(0), turn: 0, drawn: 0, lastTurns: 0, over: false, idle: 0, log: [], tick: 0 };
    refill(s, rng); return s;
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    const h = s.hands[p];
    if (a.t === 'draw') {
      if (!isInt(a.from, -1, 4)) return '가져올 카드를 골라 주세요.';
      let c: number | undefined;
      if (a.from < 0) c = take(s, rng); else { c = s.market[a.from]; if (c === WILD && s.drawn) return '두 번째로는 펼쳐진 기관차를 가져올 수 없어요.'; if (c !== undefined) { const x = take(s, rng); if (x === undefined) s.market.splice(a.from, 1); else s.market[a.from] = x; } }
      if (c === undefined) return '남은 카드가 없어요.';
      h[c]++; s.drawn += a.from >= 0 && c === WILD ? 2 : 1; s.idle = 0;
      if (s.drawn >= 2 || (!s.deck.length && !s.pile.length && !s.market.length)) { say(s, `{${p}} 카드를 가져갔어요.`); finish(s); }
    } else if (s.drawn && a.t !== 'pass') return '카드를 한 장 더 가져가야 해요.';
    else if (a.t === 'claim') {
      if (!isInt(a.route, 0, ROUTES.length - 1) || !isInt(a.color, 0, WILD)) return '철길을 골라 주세요.';
      if (!canClaim(s, p, h, a.route, a.color)) return '카드나 기차가 모자라거나, 이미 놓인 철길이에요.';
      const [x, y, len] = ROUTES[a.route], own = Math.min(len, h[a.color]); h[a.color] -= own; if (a.color !== WILD) h[WILD] -= len - own;
      for (let k = 0; k < len; k++) s.pile.push(k < own ? a.color : WILD);
      s.owner[a.route] = p; s.trains[p] -= len; s.score[p] += ROUTE_POINTS[len]; s.idle = 0; refill(s, rng);
      say(s, `{${p}} ${TOWNS[x][0]}–${TOWNS[y][0]} 철길 (+${ROUTE_POINTS[len]}점)`); finish(s);
    } else if (a.t === 'ticket') { const t = s.tdeck.pop(); if (t === undefined) return '남은 노선표가 없어요.'; if (s.tickets[p].length >= 6) return '노선표는 6장까지만 가질 수 있어요.'; s.tickets[p].push(t); s.idle = 0; say(s, `{${p}} 노선표를 한 장 더 받았어요.`); finish(s); }
    else if (a.t === 'pass') { if (!s.drawn && (s.deck.length || s.pile.length || s.market.length)) return '카드를 가져가거나 철길을 놓아 주세요.'; if (!s.drawn) s.idle++; finish(s); }
    else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ hands, deck, pile, tickets, tdeck, ...s }, seat) => ({ ...s, hand: seat === null ? Array(7).fill(0) : hands[seat], counts: hands.map((h) => h.reduce((a, b) => a + b, 0)), deck: deck.length + pile.length, mine: seat === null ? [] : tickets[seat], ticketCounts: tickets.map((t) => t.length), tdeck: tdeck.length, all: s.over ? tickets : null }),
  bot(v, p, rng) {
    const want = new Map<number, number>(), open = v.mine.map((t) => TICKETS[t]).filter((t) => !linked(v.owner, p, t));
    for (const t of open) { const { d, via } = paths((i) => (v.owner[i] === p ? 0 : v.owner[i] >= 0 ? Infinity : ROUTES[i][2] + 0.2), t.a); if (d[t.b] === Infinity || d[t.b] > v.trains[p] + 1) continue; for (let x = t.b; x !== t.a; ) { const r = via[x]; if (v.owner[r] < 0) want.set(r, (want.get(r) ?? 0) + t.points / d[t.b]); x = ROUTES[r][0] === x ? ROUTES[r][1] : ROUTES[r][0]; } }
    const stock = v.deck + v.market.length;
    if (!v.drawn) {
      let best: RailAction | null = null, top = -Infinity;
      ROUTES.forEach(([, , len], i) => { for (let c = 0; c < 6; c++) { if (!canClaim(v, p, v.hand, i, c)) continue; const wild = Math.max(0, len - v.hand[c]), g = (want.get(i) ?? 0) * 4 + ROUTE_POINTS[len] - wild * 0.9 + rng() * 0.4; if ((want.has(i) || !want.size || v.lastTurns || v.counts[p] > 14 || !stock) && g > top) { top = g; best = { t: 'claim', route: i, color: c }; } } });
      if (best) return best;
    }
    if (!stock) return { t: 'pass' };
    const need = [0, 1, 2, 3, 4, 5].map((c) => { let n = v.hand[c] * 0.15; for (const [r] of want) { const [, , len, rc] = ROUTES[r]; if (rc === c || (rc < 0 && v.hand[c] === Math.max(...v.hand.slice(0, 6)))) n += Math.max(0, len - v.hand[c]); } return n; });
    let from = -1, top = 0.9;
    v.market.forEach((c, i) => { const g = c === WILD ? (v.drawn ? -1 : 1.6) : need[c]; if (g > top) { top = g; from = i; } });
    if (from < 0 && !v.deck) from = v.market.findIndex((c) => c !== WILD || !v.drawn);
    return from < 0 && !v.deck ? { t: 'pass' } : { t: 'draw', from };
  },
  result(s) { if (!s.over) return null; const top = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x, i) => `${x}점 · 노선 ${s.tickets[i].filter((t) => linked(s.owner, i, TICKETS[t])).length}/${s.tickets[i].length}`) }; },
  botDelay: () => 1500,
};
