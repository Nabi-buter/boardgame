/** 19줄 바둑. 둘 다 쉬면 끝나고, 죽은 돌은 가상 대국을 여러 번 돌려 판정한다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt } from '../engine.ts';

export const N = 19, A = N * N, KOMI = 6.5;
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
const empty = new Int32Array(A);
/** 끝까지 아무렇게나 두어 본 뒤 각 점의 주인을 센다 */
function playout(b: Uint8Array, turn: number, ko: number, rng: Rng, last: number): void {
  // 빈 점을 섞어 두고 차례로 살핀다
  let pass = 0, m = 0; for (let i = 0; i < A; i++) if (!b[i]) empty[m++] = i;
  for (let n = 0; n < A * 1.4 && pass < 2; n++) {
    let put = -1;
    // 방금 둔 돌 곁에서 단수에 몰린 돌을 먼저 살핀다
    if (last >= 0 && rng() < 0.7) for (const q of NEAR[last]) if (b[q]) { const l = oneLib(b, q); if (l >= 0 && l !== ko && !eye(b, l, turn) && place(b, l, turn, ko)) { put = l; break; } }
    if (put < 0 && last >= 0 && b[last] === 3 - turn) { const l = oneLib(b, last); if (l >= 0 && l !== ko && place(b, l, turn, ko)) put = l; }
    if (put < 0) { // 아무 데나. 따낸 자리가 생기거나 후보가 바닥나면 빈 점을 다시 모은다
      for (let again = 0; again < 2 && put < 0; again++) {
        let k = m; while (k > 0) { const j = Math.floor(rng() * k--), i = empty[j]; empty[j] = empty[k]; if (b[i]) { empty[k] = empty[--m]; continue; } empty[k] = i; if (i !== ko && !eye(b, i, turn) && place(b, i, turn, ko)) { put = i; empty[k] = empty[--m]; break; } }
        if (put < 0 && !again) { m = 0; for (let i = 0; i < A; i++) if (!b[i]) empty[m++] = i; }
      }
    }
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
export function forecast(b: number[], turn: number, rng: Rng, n = 160): number[] {
  const sum = Array(A).fill(0);
  for (let k = 0; k < n; k++) { const c = Uint8Array.from(b); playout(c, (turn + k) % 2 + 1, -1, rng, -1); for (let i = 0; i < A; i++) { const o = owner(c, i); sum[i] += o === 1 ? 1 : o === 2 ? -1 : 0; } }
  return sum.map((v) => v / n);
}
/** 죽은 돌을 가려내고 돌과 집을 센다 */
export function settle(b: number[], turn: number, rng: Rng) {
  const f = forecast(b, turn, rng), dead: number[] = [], done = new Set<number>();
  for (let i = 0; i < A; i++) if (b[i] && !done.has(i)) { const { stones } = group(b, i); stones.forEach((q) => done.add(q)); const v = stones.reduce((t, q) => t + f[q], 0) / stones.length; if ((b[i] === 1 ? v : -v) < -0.35) dead.push(...stones); }
  const c = b.map((v, i) => (dead.includes(i) ? 0 : v)), own = [...c], seen = new Set<number>();
  for (let i = 0; i < A; i++) if (!c[i] && !seen.has(i)) {
    const area = [i], edge = new Set<number>(); seen.add(i);
    for (let k = 0; k < area.length; k++) for (const q of NEAR[area[k]]) { if (c[q]) edge.add(c[q]); else if (!seen.has(q)) { seen.add(q); area.push(q); } }
    const o = edge.size === 1 ? [...edge][0] : 0; for (const q of area) own[q] = o;
  }
  return { dead, own, score: [own.filter((v) => v === 1).length, own.filter((v) => v === 2).length + KOMI] };
}
/** 방금 둔 돌 둘레에 단수에 몰린 돌이 있거나 바짝 맞붙었는지 */
const urgent = (b: number[], last: number) => [last, ...NEAR[last]].some((q) => b[q] && oneLib(b, q) >= 0) || NEAR[last].filter((q) => b[q] && b[q] !== b[last]).length > 1;
const CORNER = [[3, 3], [N - 4, 3], [3, N - 4], [N - 4, N - 4]], far = (b: number[], x: number, y: number, r: number) => { for (let j = Math.max(0, y - r); j <= Math.min(N - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(N - 1, x + r); i++) if (b[j * N + i]) return false; return true; };
function opening(b: number[], rng: Rng): number {
  const open = CORNER.filter(([x, y]) => far(b, x, y, 3)); if (open.length) { const [x, y] = open[Math.floor(rng() * open.length)], k = rng(); return (y + (k < 0.25 ? (y < 9 ? -1 : 1) : 0)) * N + x + (k > 0.75 ? (x < 9 ? -1 : 1) : 0); }
  const side: number[] = []; for (let k = 6; k < N - 6; k++) for (const [x, y] of [[k, 3], [k, N - 4], [3, k], [N - 4, k], [k, 2], [k, N - 3], [2, k], [N - 3, k]]) if (far(b, x, y, 3)) side.push(y * N + x);
  return side.length ? side[Math.floor(rng() * side.length)] : -1;
}
/** 눈대중 점수: 따내기, 도망, 단수, 끊기, 상대 돌 곁, 알맞은 줄 */
function hunch(b: number[], at: number, me: number, last: number | null): number {
  const x = at % N, y = (at / N) | 0, edge = Math.min(x, y, N - 1 - x, N - 1 - y); let h = [-1.5, 0, 0.9, 1, 0.5][Math.min(edge, 4)], mine = 0, foes = 0;
  const seen = new Set<number>();
  for (const q of NEAR[at]) { if (!b[q]) continue; if (b[q] === me) mine++; else foes++; if (seen.has(q)) continue; const g = group(b, q); g.stones.forEach((s) => seen.add(s)); const n = g.stones.length;
    if (b[q] === me) { if (g.libs === 1) h += 3 + n * 1.2; else if (g.libs === 2) h += 0.8; } else if (g.libs === 1) h += 4 + n * 1.5; else if (g.libs === 2) h += 1.4 + n * 0.25; else if (g.libs === 3) h += 0.4; }
  let near = 0; for (const q of SLANT[at]) if (b[q]) near += b[q] === me ? 0.45 : 0.35; for (const [a, c] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]]) { const i = x + a, j = y + c; if (i >= 0 && j >= 0 && i < N && j < N && b[j * N + i]) near += 0.18; }
  h += Math.min(1.6, near) + (mine && foes ? 0.8 : 0); if (mine >= 3) h -= 1.5;
  if (last !== null) { const d = Math.abs((last % N) - x) + Math.abs(((last / N) | 0) - y); h += d < 3 ? 1.6 : d < 5 ? 0.6 : 0; }
  // 스스로 단수에 들어가는 자리는 피한다
  const c = [...b]; place(c, at, me, -1); if (group(c, at).libs === 1) h -= 4;
  return h;
}
const spotName = (i: number) => `${'ABCDEFGHJKLMNOPQRST'[i % N]}${N - ((i / N) | 0)}`;

export const baduk: GameEngine<BadukState, BadukAction, BadukState> = {
  create: () => ({ b: Array(A).fill(0), turn: 0, ko: -1, passes: 0, last: null, caught: [0, 0], count: 0, over: '', winner: null, dead: [], own: [], score: [], log: ['{0} 흑, {1} 백이에요. 백은 덤 6집 반을 받아요.'] }),
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, seat, a, rng) {
    const say = (...t: string[]) => { s.log = [...s.log.slice(-298), ...t]; };
    if (a.t === 'resign') { s.over = 'resign'; s.winner = 1 - seat; say(`{${seat}} 기권했어요.`); return null; }
    if (a.t === 'pass') { s.passes++; s.ko = -1; s.last = null; say(`{${seat}} 한 수 쉬었어요.`); }
    else {
      if (a.t !== 'put' || !isInt(a.at, 0, A - 1)) return '잘못된 요청이에요.';
      if (s.b[a.at]) return '이미 돌이 있어요.';
      if (a.at === s.ko) return '패예요. 다른 곳에 한 번 둔 뒤에 되따낼 수 있어요.';
      const took = place(s.b, a.at, seat + 1, s.ko);
      if (!took) return '활로가 없어 둘 수 없는 자리예요.';
      s.ko = K[0]; s.caught[seat] += took.length; s.passes = 0; s.last = a.at;
      say(`{${seat}} ${spotName(a.at)}${took.length ? ` · ${took.length}점 따냄` : ''}`);
    }
    s.count++; s.turn = 1 - seat;
    if (s.passes >= 2 || s.count >= 700) {
      Object.assign(s, settle(s.b, s.turn, rng)); s.over = 'count'; s.winner = s.score[0] > s.score[1] ? 0 : 1;
      say(`흑 ${s.score[0]}집, 백 ${s.score[1]}집(덤 포함).`, `{${s.winner}} ${Math.abs(s.score[0] - s.score[1])}집 차이로 이겼어요!`);
    }
    return null;
  },
  view: (s) => s,
  bot(v, seat, rng) {
    const me = seat + 1, foe = 3 - me, stones = v.b.filter(Boolean).length;
    if (v.passes) { const s = settle(v.b, v.turn, rng); if (s.score[seat] > s.score[1 - seat] || v.count > 330) return { t: 'pass' }; }
    // 초반 포석: 빈 귀를 먼저 차지하고, 다음엔 넓은 변으로
    if (stones < 70 && (v.last === null || !urgent(v.b, v.last))) { const o = opening(v.b, rng); if (o >= 0 && canPut(v, o, seat)) return { t: 'put', at: o }; }
    const f = stones > 60 ? forecast(v.b, me === 1 ? 0 : 1, rng, 40) : null, all: { at: number; n: number; w: number; r: number; rn: number; h: number }[] = [];
    for (let i = 0; i < A; i++) {
      if (v.b[i] || eye(v.b, i, me) || !canPut(v, i, seat)) continue;
      const h = hunch(v.b, i, me, v.last) + rng() * 0.6;
      if (h < 5.5 && f && Math.abs(f[i]) > 0.8) continue; // 이미 주인이 정해진 땅
      all.push({ at: i, n: 0, w: 0, r: 0, rn: 0, h });
    }
    if (!all.length) return { t: 'pass' };
    if (f && v.count > 180) { const lead = f.reduce((a, b) => a + b, 0) - KOMI; if ((seat ? -lead : lead) < -85) return { t: 'resign' }; }
    all.sort((a, b) => b.h - a.h); const pick = all.slice(0, 26), top0 = pick[0].h || 1; let total = 0;
    // 가상 대국으로 후보를 견준다. 방장 화면이 멈춰 보이지 않을 만큼만 생각한다
    for (const until = Date.now() + 340; total < 2500 && ((total & 7) || Date.now() < until); total++) {
      let best = pick[0], top = -1;
      for (const m of pick) {
        const k = m.rn / (m.rn + m.n + m.rn * m.n * 0.004 + 1), rate = (m.n ? m.w / m.n : 0.5) * (1 - k) + (m.rn ? m.r / m.rn : 0.5) * k, u = rate + (0.35 * m.h) / top0 / (1 + m.n * 0.35) + 0.22 * Math.sqrt(Math.log(total + 1) / (m.n + 1));
        if (u > top) { top = u; best = m; }
      }
      const b = Uint8Array.from(v.b); place(b, best.at, me, v.ko); playout(b, foe, K[0], rng, best.at);
      let d = -KOMI; for (let i = 0; i < A; i++) { const o = owner(b, i); d += o === 1 ? 1 : o === 2 ? -1 : 0; }
      // 이긴 대국이라도 크게 이길수록 조금 더 쳐준다
      const lead = seat ? -d : d, win = (lead > 0 ? 0.8 : 0) + 0.2 / (1 + Math.exp(-lead / 25));
      best.n++; best.w += win; for (const m of pick) if (b[m.at] === me) { m.rn++; m.r += win; }
    }
    pick.sort((a, b) => b.n - a.n || b.h - a.h);
    const m = pick[0]; if (m.h < 1 && v.count > 200 && (m.w / m.n > 0.93 || m.w / m.n < 0.05)) return { t: 'pass' };
    return { t: 'put', at: m.at };
  },
  result: (s) => (s.over ? { winners: [s.winner!], notes: [0, 1].map((i) => (s.over === 'count' ? `${s.score[i]}집` : s.winner === i ? '불계승' : '')) } : null),
  botDelay: () => 900,
};
