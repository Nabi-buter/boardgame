/** 황소 줄 세우기: 모두 동시에 카드를 내고, 여섯 번째 카드를 놓는 사람이 줄을 통째로 떠안는다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const MAX_CARD = 104, ROW = 5, LIMIT = 66, HAND = 10;
/** 황소 머리(벌점) */
export const heads = (n: number) => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1);
export const rowHeads = (r: number[]) => r.reduce((a, n) => a + heads(n), 0);
export interface HerdState { hands: number[][]; rows: number[][]; score: number[]; picks: (number | null)[]; queue: { seat: number; card: number }[]; choosing: number | null; deal: number; last: { seat: number; card: number; row: number; took: number }[]; log: string[]; tick: number; over: boolean }
export interface HerdView extends Omit<HerdState, 'hands' | 'picks'> { hand: number[]; counts: number[]; picked: boolean[]; mine: number | null; shown: (number | null)[] }
export type HerdAction = { t: 'pick'; card: number } | { t: 'row'; row: number };
const say = (s: HerdState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const rowFor = (rows: number[][], card: number) => { let b = -1; rows.forEach((r, i) => { const e = r[r.length - 1]; if (e < card && (b < 0 || e > rows[b][rows[b].length - 1])) b = i; }); return b; };
function deal(s: HerdState, rng: Rng) {
  const d = shuffle(Array.from({ length: MAX_CARD }, (_, i) => i + 1), rng);
  s.hands = s.score.map(() => d.splice(0, HAND).sort((a, b) => a - b)); s.rows = [0, 1, 2, 3].map(() => d.splice(0, 1)).sort((a, b) => a[0] - b[0]);
}
function resolve(s: HerdState, rng: Rng) {
  while (s.queue.length) {
    const { seat, card } = s.queue[0], r = rowFor(s.rows, card);
    if (r < 0) { s.choosing = seat; return; }
    s.queue.shift();
    let took = 0;
    if (s.rows[r].length >= ROW) { took = rowHeads(s.rows[r]); s.score[seat] += took; s.rows[r] = [card]; say(s, `{${seat}} ${card}번이 여섯 번째! 황소 머리 +${took}개`); } else s.rows[r].push(card);
    s.last.push({ seat, card, row: r, took });
  }
  s.picks = s.picks.map(() => null);
  if (!s.hands[0].length) { if (s.score.some((x) => x >= LIMIT)) s.over = true; else { s.deal++; deal(s, rng); say(s, `${s.deal}번째 판을 새로 나눴어요.`); } }
}
export const herd: GameEngine<HerdState, HerdAction, HerdView> = {
  create(n, rng) { const s: HerdState = { hands: [], rows: [], score: Array(n).fill(0), picks: Array(n).fill(null), queue: [], choosing: null, deal: 1, last: [], log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.choosing !== null ? [s.choosing] : s.picks.flatMap((p, i) => (p === null ? [i] : []))),
  act(s, p, a, rng) {
    if (s.choosing !== null) {
      if (a.t !== 'row' || !isInt(a.row, 0, 3)) return '가져갈 줄을 골라 주세요.';
      const { card } = s.queue.shift()!, took = rowHeads(s.rows[a.row]);
      s.score[p] += took; s.rows[a.row] = [card]; s.choosing = null; s.last.push({ seat: p, card, row: a.row, took });
      say(s, `{${p}} ${card}번을 놓으며 한 줄을 가져갔어요. 황소 머리 +${took}개`);
      resolve(s, rng);
    } else {
      if (a.t !== 'pick' || !s.hands[p].includes(a.card)) return '낼 카드를 골라 주세요.';
      s.picks[p] = a.card; s.hands[p] = s.hands[p].filter((c) => c !== a.card);
      if (s.picks.every((x) => x !== null)) { s.last = []; s.queue = s.picks.map((card, seat) => ({ seat, card: card! })).sort((x, y) => x.card - y.card); resolve(s, rng); }
    }
    s.tick++;
    return null;
  },
  view: ({ hands, picks, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), picked: picks.map((x) => x !== null), mine: seat === null ? null : picks[seat], shown: s.choosing !== null ? picks : picks.map(() => null) }),
  bot(v, _p, rng) {
    if (v.choosing !== null) return { t: 'row', row: v.rows.map((r, i) => [rowHeads(r), i]).sort((a, b) => a[0] - b[0])[0][1] };
    let best = v.hand[0], top = Infinity;
    for (const c of v.hand) {
      const r = rowFor(v.rows, c), n = v.counts.length;
      let risk: number;
      if (r < 0) risk = Math.min(...v.rows.map(rowHeads)) + 1.5;
      else { const gap = c - v.rows[r][v.rows[r].length - 1], room = ROW - v.rows[r].length, crowd = Math.min(n - 1, (gap - 1) * (n * 0.1)); risk = room <= 0 ? rowHeads(v.rows[r]) : crowd >= room ? rowHeads(v.rows[r]) * 0.6 : crowd * 0.25; }
      risk += rng() * 0.8;
      if (risk < top) { top = risk; best = c; }
    }
    return { t: 'pick', card: best };
  },
  result(s) { if (!s.over) return null; const lo = Math.min(...s.score); return { winners: s.score.flatMap((x, i) => (x === lo ? [i] : [])), notes: s.score.map((x) => `황소 머리 ${x}개`) }; },
  botDelay: (v) => (v.choosing !== null ? 2200 : v.picked.some(Boolean) ? 350 : 2200),
};
