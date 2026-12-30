/** 금광의 배신자: 굴을 이어 금을 찾는다. 광부들 사이에 배신자가 숨어 있다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

/** 길 카드: 위1 오른쪽2 아래4 왼쪽8, o는 가운데가 이어졌는지 */
export const PATHS: { m: number; o: boolean; n: number }[] = [{ m: 15, o: true, n: 5 }, { m: 11, o: true, n: 5 }, { m: 7, o: true, n: 5 }, { m: 5, o: true, n: 4 }, { m: 10, o: true, n: 3 }, { m: 6, o: true, n: 4 }, { m: 12, o: true, n: 5 }, { m: 15, o: false, n: 1 }, { m: 11, o: false, n: 1 }, { m: 7, o: false, n: 1 }, { m: 5, o: false, n: 1 }, { m: 10, o: false, n: 1 }, { m: 6, o: false, n: 1 }, { m: 12, o: false, n: 1 }, { m: 4, o: false, n: 1 }, { m: 8, o: false, n: 1 }];
export const TOOLS = ['등불', '수레', '곡괭이'], TOOL_ICON = ['s_lamp', 's_cart', 's_pick'];
/** 카드 번호: 0~15 길, 20+k 고장, 30+k 수리, 40~42 둘 중 하나 수리, 50 낙석, 51 지도 */
export const BREAK = 20, FIX = 30, FIX2 = 40, ROCK = 50, MAP = 51, PAIR = [[0, 1], [1, 2], [0, 2]], ROUNDS = 3, GX = 8, X0 = -1, X1 = 9, Y0 = -3, Y1 = 3;
export const fixes = (c: number) => (c >= FIX2 && c < FIX2 + 3 ? PAIR[c - FIX2] : c >= FIX && c < FIX + 3 ? [c - FIX] : []);
export const isPath = (c: number) => c < 16;
export const cardName = (c: number) => (isPath(c) ? (PATHS[c].o ? '이어진 길' : '막힌 길') : c < FIX ? `${TOOLS[c - BREAK]} 고장` : c === ROCK ? '낙석' : c === MAP ? '지도' : `${fixes(c).map((t) => TOOLS[t]).join('·')} 수리`);
export const turned = (m: number) => ((m & 3) << 2) | (m >> 2);
export interface Cell { x: number; y: number; m: number; o: boolean; c: number; r: number }
export interface Goal { y: number; gold: boolean | null; up: boolean; r: number }
const DIR: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]], SPIES = [0, 0, 0, 1, 1, 2, 2, 3, 3], CREW = [0, 0, 0, 3, 4, 4, 5, 5, 6];
export interface DigState { cells: Cell[]; goals: Goal[]; hands: number[][]; deck: number[]; spy: boolean[]; broken: boolean[][]; known: number[][]; gold: number[]; turn: number; round: number; phase: 'play' | 'end'; won: 'crew' | 'spy' | null; got: number[]; bad: number[]; last: { seat: number; card: number; at?: [number, number]; to?: number } | null; log: string[]; tick: number; over: boolean }
export interface DigView extends Omit<DigState, 'hands' | 'deck' | 'spy' | 'known'> { hand: number[]; counts: number[]; deck: number; me: boolean | null; spies: number; spy: boolean[] | null; known: number[] }
export type DigAction = { t: 'path'; i: number; x: number; y: number; flip: boolean } | { t: 'use'; i: number; to?: number; tool?: number; x?: number; y?: number } | { t: 'drop'; i: number } | { t: 'next' };
type Board = Pick<DigState, 'cells' | 'goals'>;
const say = (s: DigState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export const cellAt = (s: Board, x: number, y: number) => s.cells.find((c) => c.x === x && c.y === y);
/** 출발점에서 굴을 따라 닿는, 비어 있는 칸들 */
export function frontier(s: Board): Map<string, { x: number; y: number; need: number }> {
  const seen = new Set(['0,0']), q = [cellAt(s, 0, 0)!], out = new Map<string, { x: number; y: number; need: number }>();
  while (q.length) { const c = q.pop()!; if (!c.o) continue; DIR.forEach(([dx, dy], d) => { if (!(c.m & (1 << d))) return; const x = c.x + dx, y = c.y + dy, k = `${x},${y}`, t = cellAt(s, x, y); if (t) { if (!seen.has(k) && t.m & (1 << ((d + 2) % 4))) { seen.add(k); q.push(t); } } else if (x >= X0 && x <= X1 && y >= Y0 && y <= Y1) { const o = out.get(k); out.set(k, { x, y, need: (o?.need ?? 0) | (1 << ((d + 2) % 4)) }); } }); }
  return out;
}
export function pathError(s: Board, m: number, x: number, y: number, f = frontier(s)): string | null {
  const g = f.get(`${x},${y}`); if (!g || (x === GX && s.goals.some((q) => q.y === y))) return '출발점에서 이어진 자리에만 놓을 수 있어요.';
  if (!(m & g.need)) return '굴이 이어지지 않아요.';
  for (let d = 0; d < 4; d++) { const t = cellAt(s, x + DIR[d][0], y + DIR[d][1]); if (t && !!(t.m & (1 << ((d + 2) % 4))) !== !!(m & (1 << d))) return '옆 굴과 모양이 맞지 않아요.'; }
  return null;
}
function begin(s: DigState, rng: Rng) {
  const n = s.gold.length, k = shuffle([0, 1, 2], rng);
  s.cells = [{ x: 0, y: 0, m: 15, o: true, c: -1, r: 0 }]; s.goals = [-2, 0, 2].map((y, i) => ({ y, gold: k[i] === 0, up: false, r: 0 }));
  const d = shuffle([...PATHS.flatMap((p, i) => Array(p.n).fill(i)), ...[0, 1, 2].flatMap((t) => [...Array(3).fill(BREAK + t), FIX + t, FIX + t, FIX2 + t]), ROCK, ROCK, ROCK, ...Array(6).fill(MAP)] as number[], rng);
  s.hands = Array.from({ length: n }, () => d.splice(0, n < 6 ? 6 : n < 8 ? 5 : 4)); s.deck = d; const r = shuffle([...Array(SPIES[n]).fill(true), ...Array(CREW[n]).fill(false)] as boolean[], rng); s.spy = r.slice(0, n);
  s.broken = Array.from({ length: n }, () => [false, false, false]); s.known = Array.from({ length: n }, () => []); s.phase = 'play'; s.won = null; s.got = Array(n).fill(0); s.bad = Array(n).fill(0); s.last = null; s.turn = (s.round - 1) % n;
}
/** 새로 이어진 도착 카드를 뒤집는다. 금을 찾았으면 true */
function open(s: DigState): boolean {
  for (;;) { const f = frontier(s), g = s.goals.find((q) => !q.up && f.has(`${GX},${q.y}`)); if (!g) return false; g.up = true; const need = f.get(`${GX},${g.y}`)!.need; if (g.gold) { s.cells.push({ x: GX, y: g.y, m: 15, o: true, c: -2, r: 0 }); return true; } const m = [6, 12, 9, 3].find((q) => (q & need) === need) ?? [6, 12, 9, 3].find((q) => q & need)!; s.cells.push({ x: GX, y: g.y, m, o: true, c: -3, r: 0 }); say(s, '도착 카드를 열어 보니… 그냥 돌멩이예요.'); }
}
function close(s: DigState, won: 'crew' | 'spy', by: number, rng: Rng) {
  const n = s.gold.length; s.won = won;
  if (won === 'crew') { const pay = shuffle([...Array(16).fill(1), ...Array(8).fill(2), ...Array(4).fill(3)] as number[], rng).slice(0, n).sort((a, b) => b - a), crew = Array.from({ length: n }, (_, k) => (by - k + n) % n).filter((i) => !s.spy[i]); if (crew.length) pay.forEach((g, k) => (s.got[crew[k % crew.length]] += g)); }
  else { const l = s.spy.flatMap((x, i) => (x ? [i] : [])); l.forEach((i) => (s.got[i] = l.length === 1 ? 4 : 3)); }
  s.got.forEach((g, i) => (s.gold[i] += g)); say(s, won === 'crew' ? '금을 찾았어요! 광부들의 승리!' : '카드가 다 떨어졌어요. 배신자의 승리!');
  if (s.round >= ROUNDS) s.over = true; else s.phase = 'end';
}
export const dig: GameEngine<DigState, DigAction, DigView> = {
  create(n, rng) { const s = { gold: Array(n).fill(0), round: 1, log: [], tick: 0, over: false } as unknown as DigState; begin(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.gold.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.round++; begin(s, rng); say(s, `${s.round}번째 판이에요. 정체가 새로 정해졌어요.`); s.tick++; return null; }
    const n = s.gold.length, h = s.hands[p]; if (a.t === 'next' || !isInt(a.i, 0, h.length - 1)) return '카드를 골라 주세요.';
    const c = h[a.i]; let gold = false; s.last = s.last && { ...s.last };
    if (a.t === 'path') {
      if (!isPath(c)) return '길 카드를 골라 주세요.'; if (s.broken[p].some(Boolean)) return '도구가 고장 나서 길을 놓을 수 없어요.'; if (!isInt(a.x, X0, X1) || !isInt(a.y, Y0, Y1)) return '놓을 자리를 골라 주세요.';
      const m = a.flip ? turned(PATHS[c].m) : PATHS[c].m, e = pathError(s, m, a.x, a.y); if (e) return e;
      s.cells.push({ x: a.x, y: a.y, m, o: PATHS[c].o, c, r: a.flip ? 2 : 0 }); s.last = { seat: p, card: c, at: [a.x, a.y] }; if (!PATHS[c].o) s.bad[p] += 1.5; say(s, `{${p}} ${cardName(c)}을 놓았어요.`); gold = open(s);
    } else if (a.t === 'use') {
      if (c >= BREAK && c < FIX) { const t = c - BREAK; if (!isInt(a.to, 0, n - 1) || a.to === p) return '방해할 사람을 골라 주세요.'; if (s.broken[a.to][t]) return '이미 고장 난 도구예요.'; s.broken[a.to][t] = true; s.bad[p] += s.bad[a.to] >= 1.5 ? -0.5 : 1; s.last = { seat: p, card: c, to: a.to }; say(s, `{${p}} {${a.to}}의 ${TOOLS[t]}${t ? '를' : '을'} 망가뜨렸어요!`); }
      else if (fixes(c).length) { if (!isInt(a.to, 0, n - 1)) return '고쳐 줄 사람을 골라 주세요.'; const l = fixes(c).filter((t) => s.broken[a.to!][t]), t = l.includes(a.tool!) ? a.tool! : l[0]; if (t === undefined) return '이 카드로 고칠 도구가 없어요.'; s.broken[a.to][t] = false; s.last = { seat: p, card: c, to: a.to }; say(s, `{${p}} {${a.to}}의 ${TOOLS[t]}${t ? '를' : '을'} 고쳤어요.`); }
      else if (c === ROCK) { const k = s.cells.findIndex((q) => q.x === a.x && q.y === a.y && q.c >= 0); if (k < 0) return '무너뜨릴 길을 골라 주세요.'; s.bad[p] += s.cells[k].o ? 1.5 : -1; s.cells.splice(k, 1); s.last = { seat: p, card: c, at: [a.x!, a.y!] }; say(s, `{${p}} 낙석! 길 하나가 무너졌어요.`); }
      else if (c === MAP) { if (!isInt(a.to, 0, 2) || s.goals[a.to].up) return '몰래 볼 도착 카드를 골라 주세요.'; if (!s.known[p].includes(a.to)) s.known[p].push(a.to); s.last = { seat: p, card: c }; say(s, `{${p}} 지도로 도착 카드 하나를 몰래 봤어요.`); }
      else return '길 카드는 판에 놓아 주세요.';
    } else if (a.t === 'drop') { s.last = null; say(s, `{${p}} 카드 한 장을 버렸어요.`); } else return '잘못된 요청이에요.';
    h.splice(a.i, 1); if (s.deck.length) h.push(s.deck.pop()!);
    s.tick++; if (gold) { close(s, 'crew', p, rng); return null; }
    let q = p; for (let k = 0; k < n; k++) { q = (q + 1) % n; if (s.hands[q].length) { s.turn = q; return null; } }
    close(s, 'spy', p, rng); return null;
  },
  view: ({ hands, deck, spy, known, goals, ...s }, seat) => ({ ...s, goals: goals.map((g, i) => ({ ...g, gold: g.up || s.won || (seat !== null && known[seat].includes(i)) ? g.gold : null })), hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, me: seat === null ? null : spy[seat], spies: SPIES[hands.length], spy: s.won ? spy : null, known: seat === null ? [] : known[seat] }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const n = v.counts.length, H = v.hand, spy = !!v.me, f = frontier(v), left = v.goals.map((g, i) => ({ ...g, i })).filter((g) => !g.up && g.gold !== false), aim = left.find((g) => g.gold) ?? left.find((g) => g.y === 0) ?? left[0];
    const dist = (b: Board) => { let d = 99; for (const q of frontier(b).values()) d = Math.min(d, Math.abs(q.x - GX) + Math.abs(q.y - (aim?.y ?? 0))); return d; }, now = dist(v);
    let best: { a: DigAction; w: number } = { a: { t: 'drop', i: H.reduce((b, c, i) => { const w = (x: number) => (isPath(x) ? (PATHS[x].o ? (spy ? 0 : 3) : spy ? 4 : 0) : 2); return w(c) < w(H[b]) ? i : b; }, 0) }, w: 0.5 };
    const tryIt = (a: DigAction, w: number) => { w += rng() * 0.6; if (w > best.w) best = { a, w }; }, near = now <= 4;
    H.forEach((c, i) => {
      if (isPath(c)) { if (v.broken[p].some(Boolean)) return; for (const q of f.values()) for (const flip of [false, true]) { const m = flip ? turned(PATHS[c].m) : PATHS[c].m; if (pathError(v, m, q.x, q.y, f)) continue; const d = dist({ goals: v.goals, cells: [...v.cells, { x: q.x, y: q.y, m, o: PATHS[c].o, c, r: 0 }] }), gain = now - d; tryIt({ t: 'path', i, x: q.x, y: q.y, flip }, spy ? (near ? -gain * 2.5 + (PATHS[c].o ? 0 : 1.5) : gain > 0 ? 1 : 0.6 - gain * 0.4) : PATHS[c].o ? 1.2 + gain * 2 : 0); } }
      else if (c < FIX) { for (let q = 0; q < n; q++) if (q !== p && !v.broken[q][c - BREAK]) tryIt({ t: 'use', i, to: q }, spy ? 2.2 + (near ? 1.5 : 0) - v.bad[q] * 0.7 - (v.broken[q].some(Boolean) ? 1.5 : 0) : v.bad[q] >= 1.5 ? 1.5 + v.bad[q] : 0); }
      else if (fixes(c).length) { for (let q = 0; q < n; q++) for (const t of fixes(c)) if (v.broken[q][t]) tryIt({ t: 'use', i, to: q, tool: t }, q === p ? 5 : spy ? 0 : 2 - v.bad[q]); }
      else if (c === ROCK) { for (const q of v.cells) if (q.c >= 0) { const d = dist({ goals: v.goals, cells: v.cells.filter((x) => x !== q) }); tryIt({ t: 'use', i, x: q.x, y: q.y }, spy ? (near ? (d - now) * 1.3 : 0.2) : (now - d) * 1.6); } }
      else if (left.some((g) => g.gold === null) && !v.goals.some((g) => g.gold)) { const g = left.filter((x) => x.gold === null)[0]; tryIt({ t: 'use', i, to: g.i }, 2.6); }
    });
    return best.a;
  },
  result(s) { if (!s.over) return null; const hi = Math.max(...s.gold); return { winners: s.gold.flatMap((g, i) => (g === hi ? [i] : [])), notes: s.gold.map((g, i) => `금 ${g}개${s.spy[i] ? ' · 배신자였어요' : ''}`) }; },
  botDelay: (v) => (v.phase === 'end' ? 7000 : 1500),
};
