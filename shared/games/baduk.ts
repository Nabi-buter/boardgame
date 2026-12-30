/** 9줄 바둑. 둘 다 쉬면 끝나고, 죽은 돌은 가상 대국을 여러 번 돌려 판정한다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt } from '../engine.ts';

export const N = 9, KOMI = 6.5;
export interface BadukState {
  /** 0 빈 곳, 1 흑, 2 백 */
  b: number[]; turn: number; ko: number; passes: number; last: number | null; caught: number[]; count: number;
  over: '' | 'count' | 'resign'; winner: number | null; dead: number[]; own: number[]; score: number[]; log: string[];
}
export type BadukAction = { t: 'put'; at: number } | { t: 'pass' } | { t: 'resign' };
const NEAR: number[][] = Array.from({ length: N * N }, (_, i) => { const x = i % N, y = (i / N) | 0; return [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1].filter((q) => q >= 0); });
const SLANT: number[][] = Array.from({ length: N * N }, (_, i) => { const x = i % N, y = (i / N) | 0; return [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => (x + a >= 0 && x + a < N && y + b >= 0 && y + b < N ? [(y + b) * N + x + a] : [])); });
const mark = new Int32Array(N * N); let stamp = 0;
const heap: number[] = [];
/** i가 속한 돌 무리. 활로가 있으면 null */
function captured(b: ArrayLike<number>, i: number): number[] | null {
  const c = b[i]; stamp++; heap.length = 0; heap.push(i); mark[i] = stamp;
  for (let k = 0; k < heap.length; k++) for (const q of NEAR[heap[k]]) { if (!b[q]) return null; if (b[q] === c && mark[q] !== stamp) { mark[q] = stamp; heap.push(q); } }
  return heap.slice();
}
export function group(b: ArrayLike<number>, i: number): { stones: number[]; libs: number } {
  const c = b[i], seen = new Set([i]), libs = new Set<number>(), out = [i];
  for (let k = 0; k < out.length; k++) for (const q of NEAR[out[k]]) { if (!b[q]) libs.add(q); else if (b[q] === c && !seen.has(q)) { seen.add(q); out.push(q); } }
  return { stones: out, libs: libs.size };
}
/** 놓아 본다. 둘 수 없으면 null, 되면 따낸 돌들. ko를 돌려받으려면 K[0]을 본다 */
const K = [-1];
function place(b: number[] | Uint8Array, at: number, c: number, ko: number): number[] | null {
  if (b[at] || at === ko) return null;
  b[at] = c; const took: number[] = [];
  for (const q of NEAR[at]) if (b[q] === 3 - c) { const g = captured(b, q); if (g) { for (const s of g) b[s] = 0; took.push(...g); } }
  if (!took.length && captured(b, at)) { b[at] = 0; return null; }
  K[0] = took.length === 1 && NEAR[at].every((q) => b[q] !== c) && NEAR[at].filter((q) => !b[q]).length === 1 ? took[0] : -1;
  return took;
}
export const canPut = (s: Pick<BadukState, 'b' | 'ko'>, at: number, seat: number) => !s.b[at] && place([...s.b], at, seat + 1, s.ko) !== null;
/** 자기 집 눈인지. 메우면 손해라 두지 않는다 */
function eye(b: ArrayLike<number>, i: number, c: number) {
  for (const q of NEAR[i]) if (b[q] !== c) return false;
  let bad = 0; for (const q of SLANT[i]) if (b[q] === 3 - c) bad++;
  return bad < (SLANT[i].length < 4 ? 1 : 2);
}
/** 끝까지 아무렇게나 두어 본 뒤 각 점의 주인을 센다 */
function playout(b: Uint8Array, turn: number, ko: number, rng: Rng, last: number): void {
  let pass = 0;
  for (let n = 0; n < 130 && pass < 2; n++) {
    let put = -1;
    // 방금 둔 돌 곁에서 단수에 몰린 돌을 먼저 살핀다
    if (last >= 0 && rng() < 0.7) for (const q of NEAR[last]) if (b[q]) { const l = oneLib(b, q); if (l >= 0 && l !== ko && !eye(b, l, turn) && place(b, l, turn, ko)) { put = l; break; } }
    if (put < 0 && last >= 0 && b[last] === 3 - turn) { const l = oneLib(b, last); if (l >= 0 && l !== ko && place(b, l, turn, ko)) put = l; }
    if (put < 0) { const from = Math.floor(rng() * 81); for (let k = 0; k < 81; k++) { const i = (from + k * 23) % 81; if (!b[i] && i !== ko && !eye(b, i, turn) && place(b, i, turn, ko)) { put = i; break; } } }
    if (put < 0) { pass++; ko = -1; last = -1; } else { pass = 0; ko = K[0]; last = put; }
    turn = 3 - turn;
  }
}
/** 활로가 하나뿐이면 그 자리, 아니면 -1 */
function oneLib(b: ArrayLike<number>, i: number): number {
  const c = b[i]; let lib = -1; stamp++; heap.length = 0; heap.push(i); mark[i] = stamp;
  for (let k = 0; k < heap.length; k++) for (const q of NEAR[heap[k]]) { if (!b[q]) { if (lib >= 0 && lib !== q) return -1; lib = q; } else if (b[q] === c && mark[q] !== stamp) { mark[q] = stamp; heap.push(q); } }
  return lib;
}
const owner = (b: ArrayLike<number>, i: number) => b[i] || (NEAR[i].every((q) => b[q] === 1) ? 1 : NEAR[i].every((q) => b[q] === 2) ? 2 : 0);
/** 각 점이 흑 집이 될 정도(-1 백 ~ 1 흑) */
export function forecast(b: number[], turn: number, rng: Rng, n = 240): number[] {
  const sum = Array(81).fill(0);
  for (let k = 0; k < n; k++) { const c = Uint8Array.from(b); playout(c, (turn + k) % 2 + 1, -1, rng, -1); for (let i = 0; i < 81; i++) { const o = owner(c, i); sum[i] += o === 1 ? 1 : o === 2 ? -1 : 0; } }
  return sum.map((v) => v / n);
}
/** 죽은 돌을 가려내고 돌과 집을 센다 */
export function settle(b: number[], turn: number, rng: Rng) {
  const f = forecast(b, turn, rng), dead: number[] = [], done = new Set<number>();
  for (let i = 0; i < 81; i++) if (b[i] && !done.has(i)) { const { stones } = group(b, i); stones.forEach((q) => done.add(q)); const v = stones.reduce((t, q) => t + f[q], 0) / stones.length; if ((b[i] === 1 ? v : -v) < -0.35) dead.push(...stones); }
  const c = b.map((v, i) => (dead.includes(i) ? 0 : v)), own = [...c], seen = new Set<number>();
  for (let i = 0; i < 81; i++) if (!c[i] && !seen.has(i)) {
    const area = [i], edge = new Set<number>(); seen.add(i);
    for (let k = 0; k < area.length; k++) for (const q of NEAR[area[k]]) { if (c[q]) edge.add(c[q]); else if (!seen.has(q)) { seen.add(q); area.push(q); } }
    const o = edge.size === 1 ? [...edge][0] : 0; for (const q of area) own[q] = o;
  }
  return { dead, own, score: [own.filter((v) => v === 1).length, own.filter((v) => v === 2).length + KOMI] };
}
const spotName = (i: number) => `${'ABCDEFGHJ'[i % N]}${N - ((i / N) | 0)}`;

export const baduk: GameEngine<BadukState, BadukAction, BadukState> = {
  create: () => ({ b: Array(81).fill(0), turn: 0, ko: -1, passes: 0, last: null, caught: [0, 0], count: 0, over: '', winner: null, dead: [], own: [], score: [], log: ['{0} 흑, {1} 백이에요. 백은 덤 6집 반을 받아요.'] }),
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, seat, a, rng) {
    const say = (...t: string[]) => { s.log = [...s.log.slice(-298), ...t]; };
    if (a.t === 'resign') { s.over = 'resign'; s.winner = 1 - seat; say(`{${seat}} 기권했어요.`); return null; }
    if (a.t === 'pass') { s.passes++; s.ko = -1; s.last = null; say(`{${seat}} 한 수 쉬었어요.`); }
    else {
      if (a.t !== 'put' || !isInt(a.at, 0, 80)) return '잘못된 요청이에요.';
      if (s.b[a.at]) return '이미 돌이 있어요.';
      if (a.at === s.ko) return '패예요. 다른 곳에 한 번 둔 뒤에 되따낼 수 있어요.';
      const took = place(s.b, a.at, seat + 1, s.ko);
      if (!took) return '활로가 없어 둘 수 없는 자리예요.';
      s.ko = K[0]; s.caught[seat] += took.length; s.passes = 0; s.last = a.at;
      say(`{${seat}} ${spotName(a.at)}${took.length ? ` · ${took.length}점 따냄` : ''}`);
    }
    s.count++; s.turn = 1 - seat;
    if (s.passes >= 2 || s.count >= 260) {
      Object.assign(s, settle(s.b, s.turn, rng)); s.over = 'count'; s.winner = s.score[0] > s.score[1] ? 0 : 1;
      say(`흑 ${s.score[0]}집, 백 ${s.score[1]}집(덤 포함).`, `{${s.winner}} ${Math.abs(s.score[0] - s.score[1])}집 차이로 이겼어요!`);
    }
    return null;
  },
  view: (s) => s,
  bot(v, seat, rng) {
    const me = seat + 1, all: { at: number; n: number; w: number; r: number; rn: number }[] = [];
    // 초반에 가장자리부터 두지 않게, 근처에 돌이 없는 1선은 뺀다
    for (let i = 0; i < 81; i++) {
      if (v.b[i] || eye(v.b, i, me) || !canPut(v, i, seat)) continue;
      const x = i % N, y = (i / N) | 0, edge = Math.min(x, y, 8 - x, 8 - y);
      if (edge === 0 && ![...NEAR[i], ...SLANT[i]].some((q) => v.b[q])) continue;
      if (v.count < 8 && edge < 2) continue;
      all.push({ at: i, n: 0, w: 0, r: 0, rn: 0 });
    }
    const quit = (): BadukAction | null => { const s = settle(v.b, v.turn, rng), lead = s.score[seat] - s.score[1 - seat]; return v.passes ? (lead > 0 ? { t: 'pass' } : null) : null; };
    if (!all.length) return { t: 'pass' };
    if (v.passes) { const q = quit(); if (q) return q; }
    let total = 0;
    for (const until = Date.now() + 320; total < 3500 && ((total & 31) || Date.now() < until); total++) {
      let best = all[0], top = -1;
      for (const m of all) { // 많이 이긴 자리와, 가상 대국에서 내가 차지한 채 이긴 자리를 함께 본다
        const k = m.rn / (m.rn + m.n + m.rn * m.n * 0.004 + 1), rate = (m.n ? m.w / m.n : 0.5) * (1 - k) + (m.rn ? m.r / m.rn : 0.5) * k, u = m.n ? rate + 0.35 * Math.sqrt(Math.log(total + 1) / m.n) : rate + 0.6 + rng() * 0.1;
        if (u > top) { top = u; best = m; }
      }
      const b = Uint8Array.from(v.b); place(b, best.at, me, v.ko); playout(b, 3 - me, K[0], rng, best.at);
      let d = -KOMI; for (let i = 0; i < 81; i++) { const o = owner(b, i); d += o === 1 ? 1 : o === 2 ? -1 : 0; }
      const win = (d > 0 ? 0 : 1) === seat ? 1 : 0;
      best.n++; best.w += win;
      for (const m of all) if (b[m.at] === me) { m.rn++; m.r += win; }
    }
    all.sort((a, b) => b.n - a.n);
    const m = all[0], rate = m.w / m.n;
    if (rate < 0.04 && v.count > 40) return { t: 'pass' };
    if (rate > 0.97 && v.count > 36) { // 더 둘 곳이 남았는지: 앞으로의 집이 거의 정해졌으면 쉰다
      const f = forecast(v.b, v.turn, rng, 120), open = f.filter((x, i) => !v.b[i] && Math.abs(x) < 0.55).length;
      if (!open) return { t: 'pass' };
    }
    return { t: 'put', at: m.at };
  },
  result: (s) => (s.over ? { winners: [s.winner!], notes: [0, 1].map((i) => (s.over === 'count' ? `${s.score[i]}집` : s.winner === i ? '불계승' : '')) } : null),
  botDelay: () => 900,
};
