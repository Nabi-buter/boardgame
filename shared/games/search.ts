/** 체스와 장기가 함께 쓰는 수읽기. 왕을 잡는 수까지 만들어 보고, 정해진 만큼만 살핀다 */
import type { Rng } from '../engine.ts';

export interface Move { from: number; to: number; /** 체스의 승격 */ up?: number }
export interface Rules<S> {
  moves(s: S, caps: boolean): Move[];
  make(s: S, m: Move): () => void;
  /** 둘 차례인 쪽에서 본 점수 */
  score(s: S): number;
  /** 잡히는 말의 값. 왕이면 KING 이상 */
  gain(s: S, m: Move): number;
}
export const KING = 20000;
/** nodes개까지만 살펴 가장 좋은 수를 고른다. slack 안쪽의 비슷한 수는 섞어 둔다 */
export function think<S>(r: Rules<S>, s: S, legal: Move[], rng: Rng, nodes: number, slack: number, extra: (m: Move) => number = () => 0): Move {
  let left = nodes;
  const order = (ms: Move[]) => ms.map((m) => [m, r.gain(s, m)] as const).sort((a, b) => b[1] - a[1]);
  const quiet = (a: number, b: number, deep: number): number => {
    left--;
    const stand = r.score(s);
    if (stand >= b || !deep) return stand;
    if (stand > a) a = stand;
    for (const [m, g] of order(r.moves(s, true))) {
      if (g >= KING) return KING + deep;
      if (stand + g + 80 < a) break;
      const undo = r.make(s, m), v = -quiet(-b, -a, deep - 1);
      undo();
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return a;
  };
  const look = (d: number, a: number, b: number): number => {
    if (d <= 0) return quiet(a, b, 6);
    left--;
    let best = -KING * 2;
    for (const [m, g] of order(r.moves(s, false))) {
      if (g >= KING) return KING + d * 100;
      const undo = r.make(s, m), v = -look(d - 1, -b, -Math.max(a, best));
      undo();
      if (v > best) best = v;
      if (best >= b || left < 0) break;
    }
    return best === -KING * 2 ? 0 : best;
  };
  let list = legal.map((m) => ({ m, v: r.gain(s, m) + rng() }));
  for (let d = 1; d <= 6 && left > 0; d++) {
    list.sort((a, b) => b.v - a.v);
    const next: typeof list = [];
    let top = -KING * 3;
    for (const { m } of list) {
      const undo = r.make(s, m), v = -look(d - 1, -KING * 3, -(top - slack)) + extra(m);
      undo();
      if (left < 0 && d > 1) break;
      next.push({ m, v });
      if (v > top) top = v;
    }
    // 시간이 모자라 다 보지 못한 깊이는, 본 것 중 가장 좋은 수가 이전 1등일 때만 믿는다
    if (left < 0 && d > 1) { if (next.length > 1) { const best = next.reduce((a, b) => (b.v > a.v ? b : a)); list = [best, ...list.filter((x) => x.m !== best.m).map((x) => ({ ...x, v: -KING * 4 }))]; } break; }
    list = next;
    if (top >= KING / 2) break;
  }
  const top = Math.max(...list.map((x) => x.v)), good = list.filter((x) => x.v >= top - (top > KING / 2 ? 0 : slack));
  return good[Math.floor(rng() * good.length)].m;
}
