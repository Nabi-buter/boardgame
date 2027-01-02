/** 바다 위의 결투: 상대 바다에 숨은 배 다섯 척을 좌표를 불러 찾아 가라앉힌다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt } from '../engine.ts';

export const N = 10, SHIPS = [{ name: '항공모함', n: 5 }, { name: '전함', n: 4 }, { name: '순양함', n: 3 }, { name: '잠수함', n: 3 }, { name: '구축함', n: 2 }];
export interface Ship { x: number; y: number; /** 세로로 놓였는지 */ v: boolean }
export const cellsOf = (k: number, s: Ship) => Array.from({ length: SHIPS[k].n }, (_, i) => (s.y + (s.v ? i : 0)) * N + s.x + (s.v ? 0 : i));
export const place = (c: number) => `${'가나다라마바사아자차'[Math.floor(c / N)]}${(c % N) + 1}`;
/** 판 밖이거나 겹치면 false */
export function okFleet(f: Ship[]) { const seen = new Set<number>(); return Array.isArray(f) && f.length === 5 && f.every((s, k) => s && isInt(s.x, 0, s.v ? 9 : N - SHIPS[k].n) && isInt(s.y, 0, s.v ? N - SHIPS[k].n : 9) && cellsOf(k, s).every((c) => !seen.has(c) && !!seen.add(c))); }
export function randomFleet(rng: Rng): Ship[] { for (;;) { const f = SHIPS.map(({ n }) => { const v = rng() < 0.5; return { x: Math.floor(rng() * (v ? 10 : 11 - n)), y: Math.floor(rng() * (v ? 11 - n : 10)), v }; }); if (okFleet(f)) return f; } }
/** 0 모름, 1 물, 2 맞음 */
export interface SeaState { fleets: (Ship[] | null)[]; start: Ship[][]; shots: number[][]; turn: number; last: { seat: number; at: number; hit: boolean; sunk: number | null } | null; log: string[]; tick: number; winner: number | null }
export interface SeaView { mine: Ship[] | null; start: Ship[] | null; ready: boolean[]; /** shots[i]는 i의 바다에 떨어진 포탄 */ shots: number[][]; sunk: number[][]; /** 드러난 배 */ shown: (Ship | null)[][]; turn: number; last: SeaState['last']; log: string[]; tick: number; winner: number | null }
export type SeaAction = { t: 'set'; ships: Ship[] } | { t: 'fire'; at: number };
const sunkOf = (s: SeaState, i: number) => (s.fleets[i] ?? []).flatMap((f, k) => (cellsOf(k, f).every((c) => s.shots[i][c] === 2) ? [k] : []));
export const sea: GameEngine<SeaState, SeaAction, SeaView> = {
  create: (_n, rng) => ({ fleets: [null, null], start: [randomFleet(rng), randomFleet(rng)], shots: [0, 1].map(() => Array(N * N).fill(0)), turn: 0, last: null, log: [], tick: 0, winner: null }),
  actors: (s) => (s.winner !== null ? [] : s.fleets.some((f) => !f) ? s.fleets.flatMap((f, i) => (f ? [] : [i])) : [s.turn]),
  act(s, p, a) {
    if (!s.fleets[p]) { if (a.t !== 'set' || !okFleet(a.ships)) return '배가 겹치거나 바다 밖으로 나갔어요.'; s.fleets[p] = a.ships.map(({ x, y, v }) => ({ x, y, v: !!v })); s.log.push(`{${p}} 함대를 숨겼어요.`); }
    else {
      const o = 1 - p; if (a.t !== 'fire' || !isInt(a.at, 0, N * N - 1)) return '쏠 칸을 골라 주세요.';
      if (s.shots[o][a.at]) return '이미 쏜 칸이에요.';
      const k = s.fleets[o]!.findIndex((f, i) => cellsOf(i, f).includes(a.at)), hit = k >= 0; s.shots[o][a.at] = hit ? 2 : 1; const sunk = hit && cellsOf(k, s.fleets[o]![k]).every((c) => s.shots[o][c] === 2) ? k : null;
      s.last = { seat: p, at: a.at, hit, sunk }; s.log.push(`{${p}} ${place(a.at)} 발사! ${sunk !== null ? `${SHIPS[sunk].name} 격침!` : hit ? '명중!' : '빗나갔어요.'}`);
      if (sunkOf(s, o).length === 5) { s.winner = p; s.log.push(`{${p}} 상대 함대를 모두 가라앉혔어요!`); } else s.turn = o;
    }
    s.tick++; return null;
  },
  view(s, seat) { const sunk = [sunkOf(s, 0), sunkOf(s, 1)], end = s.winner !== null; return { mine: seat === null ? null : s.fleets[seat], start: seat === null ? null : s.start[seat], ready: s.fleets.map(Boolean), shots: s.shots, sunk, shown: s.fleets.map((f, i) => SHIPS.map((_, k) => (f && (end || sunk[i].includes(k)) ? f[k] : null))), turn: s.turn, last: s.last, log: s.log, tick: s.tick, winner: s.winner }; },
  bot(v, p, rng) {
    if (!v.ready[p]) return { t: 'set', ships: randomFleet(rng) };
    // 남은 배가 들어갈 수 있는 자리 수를 세어 가장 그럴듯한 칸을 쏜다
    const o = 1 - p, b = v.shots[o], dead = new Set(v.sunk[o].flatMap((k) => cellsOf(k, v.shown[o][k]!))), w = Array(N * N).fill(0) as number[];
    SHIPS.forEach((_, k) => { if (v.sunk[o].includes(k)) return; for (const vert of [false, true]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = { x, y, v: vert }; if ((vert ? y : x) + SHIPS[k].n > N) continue; const c = cellsOf(k, s); if (c.some((q) => b[q] === 1 || dead.has(q))) continue; const h = c.filter((q) => b[q] === 2).length; for (const q of c) if (!b[q]) w[q] += h ? 40 * h * h : 1; } });
    let at = -1, top = -1; w.forEach((x, i) => { if (!b[i]) { const q = x * (0.72 + rng() * 0.56); if (q > top) { top = q; at = i; } } }); return { t: 'fire', at };
  },
  result: (s) => (s.winner === null ? null : { winners: [s.winner], notes: [0, 1].map((i) => `가라앉힌 배 ${sunkOf(s, 1 - i).length}척`) }),
  botDelay: (v) => (v.last ? 1700 : 900),
};
