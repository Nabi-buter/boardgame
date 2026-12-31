/** 성벽과 길: 타일을 이어 붙여 도시와 길을 만들고 일꾼을 세워 차지한다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export type FeatKind = 'C' | 'R' | 'M';
export interface Feat { k: FeatKind; e: number[]; s?: true }
const f = (k: FeatKind, e: number[], s?: true): Feat => (s ? { k, e, s } : { k, e });
/** 변은 0 위, 1 오른쪽, 2 아래, 3 왼쪽. s는 방패 */
export const TILES: { n: number; f: Feat[] }[] = [
  { n: 2, f: [f('M', []), f('R', [2])] }, { n: 4, f: [f('M', [])] }, { n: 1, f: [f('C', [0, 1, 2, 3], true)] }, { n: 4, f: [f('C', [0]), f('R', [1, 3])] },
  { n: 5, f: [f('C', [0])] }, { n: 2, f: [f('C', [1, 3], true)] }, { n: 1, f: [f('C', [1, 3])] }, { n: 3, f: [f('C', [1]), f('C', [3])] },
  { n: 2, f: [f('C', [0]), f('C', [1])] }, { n: 3, f: [f('C', [0]), f('R', [1, 2])] }, { n: 3, f: [f('C', [0]), f('R', [2, 3])] }, { n: 3, f: [f('C', [0]), f('R', [1]), f('R', [2]), f('R', [3])] },
  { n: 2, f: [f('C', [0, 3], true)] }, { n: 3, f: [f('C', [0, 3])] }, { n: 2, f: [f('C', [0, 3], true), f('R', [1, 2])] }, { n: 3, f: [f('C', [0, 3]), f('R', [1, 2])] },
  { n: 1, f: [f('C', [0, 1, 3], true)] }, { n: 3, f: [f('C', [0, 1, 3])] }, { n: 2, f: [f('C', [0, 1, 3], true), f('R', [2])] }, { n: 1, f: [f('C', [0, 1, 3]), f('R', [2])] },
  { n: 8, f: [f('R', [0, 2])] }, { n: 9, f: [f('R', [2, 3])] }, { n: 4, f: [f('R', [1]), f('R', [2]), f('R', [3])] }, { n: 1, f: [f('R', [0]), f('R', [1]), f('R', [2]), f('R', [3])] },
];
export const START = 3, MEN = 7;
export const FEAT_NAME: Record<FeatKind | 'F', string> = { C: '도시', R: '길', M: '수도원', F: '들판' };
/** 타일마다 들판 조각: h는 변을 반씩 나눈 자리(변 e의 앞 2e, 뒤 2e+1, 시계 방향), c는 닿아 있는 도시 */
export const FIELDS: { h: number[]; c: number[] }[][] = TILES.map(({ f: fs }) => {
  const isCity = (e: number) => fs.some((q) => q.k === 'C' && q.e.includes(e)), halves = [0, 1, 2, 3, 4, 5, 6, 7].filter((h) => !isCity(h >> 1)), ends = fs.filter((q) => q.k === 'R' && q.e.length === 1).flatMap((q) => q.e), big = fs.find((q) => q.k === 'C' && q.e.length === 3);
  // 들판을 가르는 것: 지나가는 길, 갈림길, 성문으로 들어가는 길, 두 변 넘게 뻗은 도시
  const roads = [...fs.filter((q) => q.k === 'R' && q.e.length > 1).map((q) => q.e), ...(ends.length > 2 ? [ends] : big && ends.length ? [[...ends, ...big.e]] : [])], walls = [...roads, ...fs.filter((q) => q.k === 'C' && q.e.length > 1).map((q) => q.e)];
  const gap = (w: number[], at: number) => w.filter((e) => e * 2 + 0.5 < at).length % w.length, out: { h: number[]; c: number[] }[] = [], keys: string[] = [];
  for (const h of halves) { const k = walls.map((w) => gap(w, h)).join(), i = keys.indexOf(k); if (i >= 0) out[i].h.push(h); else { keys.push(k); out.push({ h: [h], c: [] }); } }
  for (const p of out) fs.forEach((q, i) => { if (q.k === 'C' && q.e.some((e) => roads.every((w) => w.includes(e) || gap(w, e * 2 + 0.5) === gap(w, p.h[0])))) p.c.push(i); });
  return out;
});
/** 일꾼 자리 번호: 10부터는 들판 조각 */
export const FARM = 10;
/** 타일 q의 i번째 들판에 이어진 전체: 농부들과 닿아 있는 완성된 도시·짓는 중인 도시 수 */
export function meadow(b: Laid[], q: Laid, i: number): { men: { seat: number; tile: Laid }[]; done: number; open: number } {
  const seen = new Set<string>(), cities = new Map<string, boolean>(), men: { seat: number; tile: Laid }[] = [], go: [Laid, number][] = [[q, i]];
  while (go.length) {
    const [p, k] = go.pop()!, key = `${p.x},${p.y},${k}`; if (seen.has(key)) continue; seen.add(key);
    if (p.man?.f === FARM + k) men.push({ seat: p.man.seat, tile: p });
    for (const c of FIELDS[p.t][k].c) { const g = region(b, p, c); cities.set(g.id, !g.open); }
    for (const h0 of FIELDS[p.t][k].h) { const h = (h0 + p.r * 2) % 8, e = h >> 1, n = find(b, p.x + DX[e], p.y + DY[e]); if (!n) continue; const w = ((h ^ 1) + 4 - n.r * 2 + 8) % 8, j = FIELDS[n.t].findIndex((z) => z.h.includes(w)); if (j >= 0) go.push([n, j]); }
  }
  const l = [...cities.values()]; return { men, done: l.filter(Boolean).length, open: l.filter((x) => !x).length };
}
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export interface Laid { x: number; y: number; t: number; r: number; man: { seat: number; f: number } | null }
export interface CastleState { board: Laid[]; deck: number[]; tile: number; phase: 'tile' | 'man'; turn: number; score: number[]; men: number[]; gain: { seats: number[]; pts: number; kind: FeatKind; at: [number, number] }[]; log: string[]; tick: number; over: boolean }
export interface CastleView extends Omit<CastleState, 'deck'> { deck: number }
export type CastleAction = { t: 'lay'; x: number; y: number; r: number } | { t: 'man'; f: number } | { t: 'skip' };
type Board = Laid[];
const say = (s: CastleState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const find = (b: Board, x: number, y: number) => b.find((q) => q.x === x && q.y === y);
/** 타일 t를 r번 돌렸을 때 그 변의 종류 */
export const edgeOf = (t: number, r: number, e: number): FeatKind | 'F' => TILES[t].f.find((q) => q.e.includes((e - r + 4) % 4))?.k ?? 'F';
export function fits(b: Board, t: number, x: number, y: number, r: number): boolean {
  if (find(b, x, y)) return false;
  let near = 0;
  for (let e = 0; e < 4; e++) { const q = find(b, x + DX[e], y + DY[e]); if (!q) continue; near++; if (edgeOf(q.t, q.r, (e + 2) % 4) !== edgeOf(t, r, e)) return false; }
  return near > 0;
}
/** 놓을 수 있는 빈칸마다 가능한 방향들 */
export function places(b: Board, t: number): { x: number; y: number; rs: number[] }[] {
  const seen = new Set<string>(), out: { x: number; y: number; rs: number[] }[] = [];
  for (const q of b) for (let e = 0; e < 4; e++) { const x = q.x + DX[e], y = q.y + DY[e], k = `${x},${y}`; if (seen.has(k)) continue; seen.add(k); const rs = [0, 1, 2, 3].filter((r) => fits(b, t, x, y, r)); if (rs.length) out.push({ x, y, rs }); }
  return out;
}
export interface Region { kind: FeatKind; tiles: Laid[]; shields: number; open: number; men: { seat: number; tile: Laid }[]; /** 같은 곳인지 가리는 이름 */ id: string }
/** 타일 q의 fi번째 도시·길·수도원에 이어진 전체 */
export function region(b: Board, q: Laid, fi: number): Region {
  const kind = TILES[q.t].f[fi].k;
  if (kind === 'M') { let c = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (find(b, q.x + x, q.y + y)) c++; return { kind, tiles: Array(c).fill(q), shields: 0, open: 9 - c, men: q.man?.f === fi ? [{ seat: q.man.seat, tile: q }] : [], id: `${q.x},${q.y},${fi}` }; }
  const seen = new Set<string>(), tiles = new Set<Laid>(), men: Region['men'] = []; let shields = 0, open = 0;
  const go: [Laid, number][] = [[q, fi]];
  while (go.length) {
    const [p, i] = go.pop()!, key = `${p.x},${p.y},${i}`; if (seen.has(key)) continue; seen.add(key); tiles.add(p);
    const ft = TILES[p.t].f[i]; if (ft.s) shields++; if (p.man?.f === i) men.push({ seat: p.man.seat, tile: p });
    for (const e0 of ft.e) { const e = (e0 + p.r) % 4, n = find(b, p.x + DX[e], p.y + DY[e]); if (!n) { open++; continue; } go.push([n, TILES[n.t].f.findIndex((z) => z.e.includes((e + 2 - n.r + 4) % 4))]); }
  }
  return { kind, tiles: [...tiles], shields, open, men, id: [...seen].sort()[0] };
}
export const worth = (g: Region, end = false) => (g.kind === 'C' ? (g.tiles.length + g.shields) * (end ? 1 : 2) : g.tiles.length);
/** 방금 놓은 타일에서 일꾼을 세울 수 있는 곳 */
export const openFeats = (b: Board, q: Laid) => [...TILES[q.t].f.flatMap((_, i) => (region(b, q, i).men.length ? [] : [i])), ...FIELDS[q.t].flatMap((_, i) => (meadow(b, q, i).men.length ? [] : [FARM + i]))];
export const featName = (t: number, f: number) => FEAT_NAME[f >= FARM ? 'F' : TILES[t].f[f].k];
function owners(g: Pick<Region, 'men'>, n: number) { const c = Array(n).fill(0); for (const m of g.men) c[m.seat]++; const top = Math.max(...c); return top ? c.flatMap((k, i) => (k === top ? [i] : [])) : []; }
function settle(s: CastleState, g: Region, at: Laid, end = false) {
  const who = owners(g, s.score.length); if (!who.length) return;
  const pts = worth(g, end); for (const i of who) s.score[i] += pts;
  for (const m of g.men) { m.tile.man = null; s.men[m.seat]++; }
  if (!end) { s.gain.push({ seats: who, pts, kind: g.kind, at: [at.x, at.y] }); say(s, `${who.map((i) => `{${i}}`).join(', ')} ${FEAT_NAME[g.kind]} 완성! +${pts}점`); } else if (pts) say(s, `${who.map((i) => `{${i}}`).join(', ')} 남은 ${FEAT_NAME[g.kind]} +${pts}점`);
}
function next(s: CastleState, rng: Rng) {
  const q = s.board[s.board.length - 1];
  TILES[q.t].f.forEach((_, i) => { const g = region(s.board, q, i); if (!g.open) settle(s, g, q); });
  for (const m of s.board) if (m !== q && Math.abs(m.x - q.x) < 2 && Math.abs(m.y - q.y) < 2) TILES[m.t].f.forEach((ft, i) => { if (ft.k === 'M') { const g = region(s.board, m, i); if (!g.open) settle(s, g, m); } });
  s.turn = (s.turn + 1) % s.score.length; s.phase = 'tile'; draw(s, rng);
}
function draw(s: CastleState, _rng: Rng) {
  while (s.deck.length) { s.tile = s.deck.pop()!; if (places(s.board, s.tile).length) return; say(s, '놓을 곳이 없는 타일을 버렸어요.'); }
  s.tile = -1;
  say(s, '타일이 모두 떨어졌어요. 남은 일꾼의 점수를 더해요.');
  for (const q of s.board) if (q.man && q.man.f < FARM) settle(s, region(s.board, q, q.man.f), q, true);
  for (const q of s.board) if (q.man) { const g = meadow(s.board, q, q.man.f - FARM), who = owners(g, s.score.length); if (g.done) { for (const i of who) s.score[i] += g.done * 3; say(s, `${who.map((i) => `{${i}}`).join(', ')} 들판에 닿은 도시 ${g.done}곳 +${g.done * 3}점`); } for (const m of g.men) { m.tile.man = null; s.men[m.seat]++; } } s.over = true;
}
export const castle: GameEngine<CastleState, CastleAction, CastleView> = {
  create(n, rng) {
    const d = TILES.flatMap((t, i) => Array(t.n - (i === START ? 1 : 0)).fill(i) as number[]);
    const s: CastleState = { board: [{ x: 0, y: 0, t: START, r: 0, man: null }], deck: shuffle(d, rng), tile: -1, phase: 'tile', turn: 0, score: Array(n).fill(0), men: Array(n).fill(MEN), gain: [], log: [], tick: 0, over: false };
    draw(s, rng); return s;
  },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'tile') {
      if (a.t !== 'lay' || !isInt(a.x, -80, 80) || !isInt(a.y, -80, 80) || !isInt(a.r, 0, 3)) return '타일을 놓을 자리를 골라 주세요.';
      if (!fits(s.board, s.tile, a.x, a.y, a.r)) return '맞닿은 변끼리 모양이 이어져야 해요.';
      const q: Laid = { x: a.x, y: a.y, t: s.tile, r: a.r, man: null };
      s.gain = []; s.board.push(q); s.tile = -1; s.phase = 'man';
      if (!s.men[p] || !openFeats(s.board, q).length) next(s, rng);
    } else {
      const q = s.board[s.board.length - 1];
      if (a.t === 'man') { if (!openFeats(s.board, q).includes(a.f)) return '이미 일꾼이 있는 곳이에요.'; q.man = { seat: p, f: a.f }; s.men[p]--; say(s, `{${p}} ${featName(q.t, a.f)}에 ${a.f >= FARM ? '농부를 눕혔어요' : '일꾼을 세웠어요'}.`); } else if (a.t !== 'skip') return '일꾼을 세울 곳을 골라 주세요.';
      next(s, rng);
    }
    s.tick++; return null;
  },
  view: ({ deck, ...s }) => ({ ...s, deck: deck.length }),
  bot(v, p, rng) {
    const value = (b: Board, q: Laid, i: number) => { const g = region(b, q, i); if (g.kind === 'M') return g.tiles.length + Math.min(3, v.deck / 8); if (!g.open) return worth(g); const chance = Math.max(0, 1 - g.open * (g.kind === 'C' ? 0.24 : 0.2)) * Math.min(1, v.deck / 10); return worth(g, true) * 0.5 + worth(g) * chance * 0.5 + (g.kind === 'C' ? 0.8 : 0); };
    const manPick = (b: Board, q: Laid) => { let best = -1, top = v.men[p] > 2 ? 1.9 : v.men[p] === 2 ? 3 : 4.2; if (v.men[p]) for (const i of TILES[q.t].f.flatMap((_, k) => (region(b, q, k).men.length ? [] : [k]))) { const x = value(b, q, i); if (x > top) { top = x; best = i; } } return { best, top: best < 0 ? 0 : top }; };
    if (v.phase === 'man') { const { best } = manPick(v.board, v.board[v.board.length - 1]); 
      const q = v.board[v.board.length - 1]; let farm = -1, gain = best < 0 ? 4.5 : 7;
      if (v.men[p] > 2 || v.deck < 12) openFeats(v.board, q).forEach((f) => { if (f < FARM) return; const g = meadow(v.board, q, f - FARM), x = g.done * 2.4 + g.open * 0.9 * Math.min(1, v.deck / 30); if (x > gain) { gain = x; farm = f; } });
      return farm >= 0 ? { t: 'man', f: farm } : best < 0 ? { t: 'skip' } : { t: 'man', f: best }; }
    let out: CastleAction | null = null, top = -Infinity;
    for (const c of places(v.board, v.tile)) for (const r of c.rs) {
      const q: Laid = { x: c.x, y: c.y, t: v.tile, r, man: null }, b = [...v.board, q]; let score = rng() * 0.6 + manPick(b, q).top * 0.8;
      TILES[q.t].f.forEach((_, i) => { const g = region(b, q, i), who = owners(g, v.score.length); if (!who.length) return; const w = g.open ? value(b, q, i) * 0.45 : worth(g); score += who.includes(p) ? w * (g.open ? 1 : 1.5) : g.open && g.kind === 'C' ? -w * 0.15 + g.open * 0.3 : -w * 0.8; });
      for (const m of v.board) if (m.man && Math.abs(m.x - c.x) < 2 && Math.abs(m.y - c.y) < 2 && TILES[m.t].f[m.man.f]?.k === 'M') score += m.man.seat === p ? 1.6 : -0.6;
      if (score > top) { top = score; out = { t: 'lay', x: c.x, y: c.y, r }; }
    }
    return out!;
  },
  result(s) { if (!s.over) return null; const hi = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === hi ? [i] : [])), notes: s.score.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.phase === 'man' ? 900 : 1700),
};
