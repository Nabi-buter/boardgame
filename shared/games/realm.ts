/** 작은 왕국: 두 칸짜리 땅을 골라 5×5 왕국을 채운다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const LAND = ['밀밭', '숲', '호수', '초원', '늪', '광산'], SIZE = 5, MID = 4, SPAN = 9;
/** [땅, 왕관, 땅, 왕관]. 번호가 클수록 좋은 땅 */
export const DOMINO: [number, number, number, number][] = [
  [0,0,0,0],[0,0,0,0],[1,0,1,0],[1,0,1,0],[1,0,1,0],[1,0,1,0],[2,0,2,0],[2,0,2,0],[2,0,2,0],[3,0,3,0],[3,0,3,0],[4,0,4,0],[0,0,1,0],[0,0,2,0],[0,0,3,0],[0,0,4,0],[1,0,2,0],[1,0,3,0],
  [0,1,1,0],[0,1,2,0],[0,1,3,0],[0,1,4,0],[0,1,5,0],[1,1,0,0],[1,1,0,0],[1,1,0,0],[1,1,0,0],[1,1,2,0],[1,1,3,0],[2,1,0,0],[2,1,0,0],[2,1,1,0],[2,1,1,0],[2,1,1,0],[2,1,1,0],
  [0,0,3,1],[2,0,3,1],[0,0,4,1],[3,0,4,1],[5,1,0,0],[0,0,3,2],[2,0,3,2],[0,0,4,2],[3,0,4,2],[5,2,0,0],[4,0,5,2],[4,0,5,2],[0,0,5,3],
];
/** 9×9 좌표. 가운데가 성이고 실제로는 5×5 안에만 놓인다 */
export type Realm = ({ k: number; c: number; d: number } | null)[];
export interface Offer { d: number; by: number | null }
export interface RealmState { realms: Realm[]; line: Offer[]; next: Offer[]; deck: number[]; phase: 'pick' | 'lay'; order: number[]; at: number; hold: number | null; lost: number[]; log: string[]; tick: number; over: boolean }
export interface RealmView extends Omit<RealmState, 'deck'> { deck: number }
export type RealmAction = { t: 'pick'; i: number } | { t: 'lay'; c: number; r: number } | { t: 'drop' };
const say = (s: RealmState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const CASTLE = MID * SPAN + MID;
/** r: 0 오른쪽, 1 아래, 2 왼쪽, 3 위로 두 번째 칸이 놓인다 */
export const second = (c: number, r: number) => { const x = (c % SPAN) + [1, 0, -1, 0][r], y = Math.floor(c / SPAN) + [0, 1, 0, -1][r]; return x < 0 || y < 0 || x >= SPAN || y >= SPAN ? -1 : y * SPAN + x; };
const around = (c: number) => [0, 1, 2, 3].map((r) => second(c, r)).filter((x) => x >= 0);
export function layError(m: Realm, d: number, c: number, r: number): string | null {
  const e = second(c, r); if (!isInt(c, 0, SPAN * SPAN - 1) || e < 0) return '왕국 밖이에요.';
  if (m[c] || m[e] || c === CASTLE || e === CASTLE) return '이미 땅이 있어요.';
  const cells = [CASTLE, c, e, ...m.flatMap((x, i) => (x ? [i] : []))], xs = cells.map((i) => i % SPAN), ys = cells.map((i) => Math.floor(i / SPAN));
  if (Math.max(...xs) - Math.min(...xs) >= SIZE || Math.max(...ys) - Math.min(...ys) >= SIZE) return '왕국은 가로세로 5칸까지예요.';
  const D = DOMINO[d], ok = (i: number, k: number, other: number) => around(i).some((q) => q !== other && (q === CASTLE || m[q]?.k === k));
  return ok(c, D[0], e) || ok(e, D[2], c) ? null : '같은 땅이나 성에 붙여야 해요.';
}
export function spots(m: Realm, d: number) { const out: { c: number; r: number }[] = []; for (let c = 0; c < SPAN * SPAN; c++) for (let r = 0; r < 4; r++) if (!layError(m, d, c, r)) out.push({ c, r }); return out; }
export function put(m: Realm, d: number, c: number, r: number): Realm { const q = [...m], D = DOMINO[d]; q[c] = { k: D[0], c: D[1], d }; q[second(c, r)] = { k: D[2], c: D[3], d }; return q; }
export function areas(m: Realm) {
  const seen = new Set<number>(), out: { k: number; n: number; crowns: number }[] = [];
  m.forEach((x, i) => { if (!x || seen.has(i)) return; const a = { k: x.k, n: 0, crowns: 0 }, go = [i]; seen.add(i); while (go.length) { const c = go.pop()!; a.n++; a.crowns += m[c]!.c; for (const q of around(c)) if (m[q]?.k === x.k && !seen.has(q)) { seen.add(q); go.push(q); } } out.push(a); });
  return out;
}
export const scoreOf = (m: Realm) => areas(m).reduce((a, x) => a + x.n * x.crowns, 0);
/** 성이 한가운데면 10점, 25칸을 다 채우면 5점 */
export function bonus(m: Realm) { const c = [CASTLE, ...m.flatMap((x, i) => (x ? [i] : []))], xs = c.map((i) => i % SPAN), ys = c.map((i) => Math.floor(i / SPAN)); const mid = Math.min(...xs) === MID - 2 && Math.max(...xs) === MID + 2 && Math.min(...ys) === MID - 2 && Math.max(...ys) === MID + 2; return { mid: mid ? 10 : 0, full: c.length === 25 ? 5 : 0 }; }
export const total = (m: Realm) => { const b = bonus(m); return scoreOf(m) + b.mid + b.full; };
const kings = (n: number) => (n === 3 ? 3 : 4);
const reveal = (s: RealmState): Offer[] => s.deck.splice(0, kings(s.realms.length)).sort((a, b) => a - b).map((d) => ({ d, by: null }));
/** 다음 왕의 차례로 넘긴다 */
function step(s: RealmState) {
  s.at++;
  if (s.at < s.order.length) { turn(s); return; }
  if (!s.next.length) { s.over = true; s.line = []; return; }
  s.line = s.next; s.order = s.line.map((o) => o.by!); s.next = reveal(s); s.at = 0; turn(s);
}
function turn(s: RealmState) {
  const o = s.line.length ? s.line[s.at] : null;
  s.hold = o ? o.d : null; s.phase = o ? 'lay' : 'pick';
}
export const realm: GameEngine<RealmState, RealmAction, RealmView> = {
  create(n, rng: Rng) {
    const deck = shuffle(DOMINO.map((_, i) => i), rng).slice(0, n * 12), order = shuffle(n === 2 ? [0, 0, 1, 1] : Array.from({ length: n }, (_, i) => i), rng);
    const s: RealmState = { realms: Array.from({ length: n }, () => Array(SPAN * SPAN).fill(null)), line: [], next: [], deck, phase: 'pick', order, at: 0, hold: null, lost: Array(n).fill(0), log: [], tick: 0, over: false };
    s.next = reveal(s); return s;
  },
  actors: (s) => (s.over ? [] : [s.order[s.at]]),
  act(s, p, a) {
    if (s.phase === 'lay') {
      const m = s.realms[p], d = s.hold!;
      if (a.t === 'drop') { if (spots(m, d).length) return '놓을 수 있는 자리가 있어요.'; s.lost[p]++; say(s, `{${p}} 놓을 자리가 없어 땅을 버렸어요.`); }
      else if (a.t === 'lay' && isInt(a.r, 0, 3)) { const e = layError(m, d, a.c, a.r); if (e) return e; s.realms[p] = put(m, d, a.c, a.r); say(s, `{${p}} ${LAND[DOMINO[d][0]]}${DOMINO[d][0] === DOMINO[d][2] ? '' : `·${LAND[DOMINO[d][2]]}`} 땅을 놓았어요.`); }
      else return '땅을 놓을 자리를 골라 주세요.';
      s.hold = null; if (s.next.length) s.phase = 'pick'; else step(s);
    } else {
      if (a.t !== 'pick' || !isInt(a.i, 0, s.next.length - 1) || s.next[a.i].by !== null) return '비어 있는 땅을 골라 주세요.';
      s.next[a.i].by = p; step(s);
    }
    s.tick++; return null;
  },
  view: ({ deck, ...s }) => ({ ...s, deck: deck.length }),
  bot(v, p, rng) {
    const m = v.realms[p];
    const rate = (q: Realm) => { let x = areas(q).reduce((a, r) => a + r.n * (r.crowns + 0.28), 0); const c = [CASTLE, ...q.flatMap((y, i) => (y ? [i] : []))]; for (let i = 0; i < 81; i++) if (!q[i] && i !== CASTLE && around(i).length === 4 && around(i).every((z) => z === CASTLE || q[z])) x -= 1.6; const xs = c.map((i) => i % SPAN), ys = c.map((i) => Math.floor(i / SPAN)); x -= (Math.abs(Math.min(...xs) + Math.max(...xs) - 8) + Math.abs(Math.min(...ys) + Math.max(...ys) - 8)) * 0.25; return x; };
    const best = (r: Realm, d: number) => { let top = -Infinity, o: { c: number; r: number } | null = null; for (const q of spots(r, d)) { const x = rate(put(r, d, q.c, q.r)) + rng() * 0.05; if (x > top) { top = x; o = q; } } return { top: o ? top : rate(r) - 6, o }; };
    if (v.phase === 'lay') { const { o } = best(m, v.hold!); return o ? { t: 'lay', ...o } : { t: 'drop' }; }
    return { t: 'pick', i: v.next.map((o, i) => (o.by === null ? [best(m, o.d).top - i * 0.25 + rng() * 0.3, i] : [-Infinity, i])).sort((a, b) => b[0] - a[0])[0][1] };
  },
  result(s) { if (!s.over) return null; const t = s.realms.map(total), k = s.realms.map((m, i) => t[i] * 10000 + Math.max(0, ...areas(m).map((a) => a.n)) * 100 + m.reduce((a, x) => a + (x?.c ?? 0), 0)), hi = Math.max(...k); return { winners: k.flatMap((x, i) => (x === hi ? [i] : [])), notes: s.realms.map((m, i) => { const b = bonus(m); return `${t[i]}점${b.mid ? ' · 가운데 성 +10' : ''}${b.full ? ' · 꽉 찬 왕국 +5' : ''}`; }) }; },
  botDelay: () => 1500,
};
