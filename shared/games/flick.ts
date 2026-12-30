/** 알까기: 돌을 튕겨 상대 돌을 판 밖으로 떨어뜨린다. 사칙연산과 제곱근만 써서 어느 기기에서 계산해도 똑같이 굴러간다 */
import type { GameEngine, Rng } from '../engine.ts';

/** 판 절반 길이와 돌 반지름 */
export const HALF = 3, R = 0.21, MAX_POWER = 1, SHOTS = 40;
export interface Stone { x: number; z: number; seat: number; out: boolean }
export interface FlickState {
  turn: number; stones: Stone[]; before: Stone[]; shot: { i: number; dx: number; dz: number; seat: number } | null; count: number;
  fell: number[]; winner: number | null; over: boolean; log: string[];
}
export type FlickAction = { t: 'flick'; i: number; dx: number; dz: number };
const DT = 1 / 120, SPEED = 9.6, DRAG = 7.2;
/** 다 멈출 때까지 굴린다. each는 한 걸음마다 불린다 */
export function roll(from: Stone[], shot: { i: number; dx: number; dz: number }, each?: (s: Stone[], hits: number) => void): Stone[] {
  const s = from.map((q) => ({ ...q })), vx = s.map(() => 0), vz = s.map(() => 0);
  vx[shot.i] = shot.dx * SPEED; vz[shot.i] = shot.dz * SPEED;
  for (let step = 0; step < 720; step++) {
    let live = false, hits = 0;
    for (let i = 0; i < s.length; i++) {
      const v = Math.sqrt(vx[i] * vx[i] + vz[i] * vz[i]);
      if (s[i].out || v === 0) continue;
      const n = Math.max(0, v - DRAG * DT);
      vx[i] *= n / v; vz[i] *= n / v; s[i].x += vx[i] * DT; s[i].z += vz[i] * DT;
      if (Math.abs(s[i].x) > HALF || Math.abs(s[i].z) > HALF) { s[i].out = true; vx[i] = vz[i] = 0; } else if (n) live = true;
    }
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
      if (s[i].out || s[j].out) continue;
      const dx = s[j].x - s[i].x, dz = s[j].z - s[i].z, d2 = dx * dx + dz * dz;
      if (d2 >= 4 * R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, push = (2 * R - d) / 2, k = (vx[i] - vx[j]) * nx + (vz[i] - vz[j]) * nz;
      s[i].x -= nx * push; s[i].z -= nz * push; s[j].x += nx * push; s[j].z += nz * push;
      if (k > 0) { const p = k * 0.96; vx[i] -= p * nx; vz[i] -= p * nz; vx[j] += p * nx; vz[j] += p * nz; live = true; if (k > 0.3) hits = Math.max(hits, k); }
    }
    each?.(s, hits);
    if (!live) break;
  }
  return s;
}
/** 자리마다 판의 한 변에 늘어놓는다. 앞쪽 변이 0번 자리 */
function setup(n: number): Stone[] {
  const out: Stone[] = [], each = n === 2 ? 6 : 4, sides = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
  for (let p = 0; p < n; p++) for (let k = 0; k < each; k++) {
    const u = n === 2 ? (k - 2.5) * 0.85 : (k - 1.5) * 0.8, w = n === 2 ? 2.25 : 2.35, q = sides[p];
    const [x, z] = q === 0 ? [u, w] : q === 1 ? [-w, u] : q === 2 ? [-u, -w] : [w, -u];
    out.push({ x, z, seat: p, out: false });
  }
  return out;
}
export const alive = (s: Pick<FlickState, 'stones'>, seat: number) => s.stones.filter((q) => q.seat === seat && !q.out).length;
const seats = (s: FlickState) => 1 + Math.max(...s.stones.map((q) => q.seat));
/** 굴러가는 데 걸리는 시간(ms) */
export function rollTime(s: FlickState): number { if (!s.shot) return 0; let n = 0; roll(s.before, s.shot, () => n++); return n * DT * 1000; }

export const flick: GameEngine<FlickState, FlickAction, FlickState> = {
  create: (n) => { const stones = setup(n); return { turn: 0, stones, before: stones.map((q) => ({ ...q })), shot: null, count: 0, fell: [], winner: null, over: false, log: ['{0} 먼저 튕겨요.'] }; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, seat, a) {
    if (a.t !== 'flick' || !Number.isInteger(a.i) || !Number.isFinite(a.dx) || !Number.isFinite(a.dz)) return '잘못된 요청이에요.';
    const q = s.stones[a.i];
    if (!q || q.out || q.seat !== seat) return '내 돌을 골라 주세요.';
    let { dx, dz } = a; const p = Math.sqrt(dx * dx + dz * dz);
    if (p < 0.05) return '조금 더 세게 튕겨 주세요.';
    if (p > MAX_POWER) { dx *= MAX_POWER / p; dz *= MAX_POWER / p; }
    s.before = s.stones.map((x) => ({ ...x })); s.shot = { i: a.i, dx, dz, seat };
    s.stones = roll(s.before, s.shot); s.count++;
    s.fell = s.stones.flatMap((x, i) => (x.out && !s.before[i].out ? [i] : []));
    const n = seats(s), lost = Array.from({ length: n }, (_, k) => s.fell.filter((i) => s.stones[i].seat === k).length), hit = lost.reduce((t, v, k) => t + (k === seat ? 0 : v), 0);
    s.log = [...s.log.slice(-297), `{${seat}} ${hit ? `상대 돌 ${hit}개를 떨어뜨렸어요!` : '튕겼어요.'}${lost[seat] ? ` 내 돌도 ${lost[seat]}개 떨어졌어요.` : ''}`];
    const left = Array.from({ length: n }, (_, k) => alive(s, k)), still = left.flatMap((v, k) => (v ? [k] : []));
    if (still.length < 2 || s.count >= SHOTS * n) {
      s.over = true; const top = Math.max(...left), best = left.flatMap((v, k) => (v === top && v ? [k] : []));
      s.winner = best.length === 1 ? best[0] : null; s.log.push(s.winner === null ? '비겼어요.' : `{${s.winner}} 이겼어요!`);
    } else do s.turn = (s.turn + 1) % n; while (!left[s.turn]);
    return null;
  },
  view: (s) => s,
  bot(v, seat, rng: Rng) {
    const n = seats(v), mine = v.stones.flatMap((q, i) => (q.seat === seat && !q.out ? [i] : [])), foes = v.stones.flatMap((q, i) => (q.seat !== seat && !q.out ? [i] : []));
    let best: FlickAction = { t: 'flick', i: mine[0], dx: 0, dz: 0.4 }, top = -Infinity;
    for (let k = 0; k < 70; k++) {
      const i = mine[Math.floor(rng() * mine.length)], f = v.stones[foes[Math.floor(rng() * foes.length)]], q = v.stones[i];
      const x = f.x - q.x + (rng() - 0.5) * 0.3, z = f.z - q.z + (rng() - 0.5) * 0.3, d = Math.sqrt(x * x + z * z) || 1, p = 0.45 + rng() * 0.55;
      const end = roll(v.stones, { i, dx: (x / d) * p, dz: (z / d) * p });
      let w = rng() * 0.3; end.forEach((s, j) => { if (s.out && !v.stones[j].out) w += s.seat === seat ? -1.3 : 1 + (n > 2 ? 0 : 0.1); });
      if (w > top) { top = w; best = { t: 'flick', i, dx: (x / d) * p, dz: (z / d) * p }; }
    }
    // 사람처럼 조금씩 빗나간다
    const e = (rng() + rng() - 1) * 0.16, g = 1 + (rng() - 0.5) * 0.12;
    return { ...best, dx: (best.dx - best.dz * e) * g, dz: (best.dz + best.dx * e) * g };
  },
  result: (s) => (s.over ? { winners: s.winner === null ? [] : [s.winner], notes: Array.from({ length: seats(s) }, (_, i) => `남은 돌 ${alive(s, i)}개`) } : null),
  botDelay: (v) => rollTime(v) + 1500,
};
