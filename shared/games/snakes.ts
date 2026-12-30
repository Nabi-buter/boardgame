import type { GameEngine } from '../engine.ts';
import { die } from '../engine.ts';

export const LADDERS: Record<number, number> = { 4: 23, 9: 31, 20: 42, 28: 74, 40: 59, 51: 67, 63: 81, 71: 91 };
export const SNAKES: Record<number, number> = { 17: 7, 54: 34, 62: 19, 64: 43, 87: 36, 93: 73, 95: 75, 98: 79 };

export interface SnakesState {
  pos: number[];
  turn: number;
  moveId: number;
  last: { seat: number; roll: number; path: number[]; slide: number | null } | null;
  winner: number | null;
}
export const snakes: GameEngine<SnakesState, { t: 'roll' }, SnakesState> = {
  create: (n) => ({ pos: Array(n).fill(0), turn: 0, moveId: 0, last: null, winner: null }),
  actors: (s) => (s.winner === null ? [s.turn] : []),
  act(s, seat, _a, rng) {
    const roll = die(rng), path: number[] = [];
    let p = s.pos[seat], dir = 1;
    for (let i = 0; i < roll; i++) {
      if (p === 100) dir = -1;
      p += dir;
      path.push(p);
    }
    const slide = LADDERS[p] ?? SNAKES[p] ?? null;
    s.pos[seat] = slide ?? p;
    s.last = { seat, roll, path, slide };
    s.moveId++;
    if (s.pos[seat] === 100) s.winner = seat;
    else if (roll !== 6) s.turn = (seat + 1) % s.pos.length;
    return null;
  },
  view: (s) => s,
  bot: () => ({ t: 'roll' }),
  result: (s) => (s.winner === null ? null : { winners: [s.winner], notes: s.pos.map((p) => `${p}번 칸`) }),
  // 주사위 + 한 칸씩 이동 + 뱀/사다리 연출이 끝날 때까지
  botDelay: (v) => (v.last ? 1900 + v.last.path.length * 230 + (v.last.slide ? 900 : 0) : 1200),
};
