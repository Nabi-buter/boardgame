/** 체스 AI. 정해진 시간 동안 점점 깊이 읽는다: 전치표, 널 무브, 늦은 수 줄이기, 잡는 수 끝까지 읽기 */
import type { Rng } from '../engine.ts';

// 판은 16칸짜리 줄 8개. (i & 0x88)이 0이 아니면 판 밖이다. 백은 1~6, 흑은 9~14
const P = 1, NN = 2, B = 3, R = 4, Q = 5, K = 6;
const KNIGHT = [31, 33, 14, 18, -31, -33, -14, -18], BISHOP = [15, 17, -15, -17], ROOK = [16, -16, 1, -1], KING = [...BISHOP, ...ROOK];
const VAL_M = [0, 82, 337, 365, 477, 1025, 0], VAL_E = [0, 100, 290, 310, 530, 950, 0], PHASE = [0, 0, 1, 1, 2, 4, 0];
const MATE = 30000, INF = 32000;
// ── 자리 값. x는 a~h, r은 자기 쪽에서 본 줄(0~7) ───────────
const mid = (x: number, r: number) => 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(r - 3.5)); // 0(가장자리)~3(가운데)
const near = (x: number) => 3.5 - Math.abs(x - 3.5);
function spotValue(k: number, x: number, r: number): [number, number] {
  switch (k) {
    case P: return [r === 0 || r === 7 ? 0 : [0, -4, 2, 10, 22, 44, 90][r] * 0.8 + (r === 3 && (x === 3 || x === 4) ? 22 : r === 2 && (x === 3 || x === 4) ? 8 : r === 3 && x === 2 ? 10 : 0) - (r === 1 && (x === 3 || x === 4) ? 20 : 0) - (x === 0 || x === 7 ? 6 : 0), r === 0 || r === 7 ? 0 : [0, 6, 8, 16, 34, 74, 130][r]];
    case NN: return [mid(x, r) * 16 - 36 + (r === 0 ? -14 : 0) + (r >= 3 && r <= 5 ? 10 : 0), mid(x, r) * 12 - 26];
    case B: return [mid(x, r) * 7 - 8 + (r === 0 ? -14 : 0) + (r === 1 && (x === 1 || x === 6) ? 12 : 0), mid(x, r) * 6 - 10];
    case R: return [near(x) * 4 - 6 + (r === 6 ? 26 : 0), r === 6 ? 14 : r > 3 ? 6 : 0];
    case Q: return [mid(x, r) * 3 - 6 - (r > 1 && r < 5 ? 4 : 0), mid(x, r) * 11 - 16];
    default: return [r === 0 ? [22, 34, 6, -8, 0, -10, 38, 26][x] : -22 * r - 12 - near(x) * 6, mid(x, r) * 20 - 34];
  }
}
const SM = new Int16Array(16 * 128), SE = new Int16Array(16 * 128);
for (let k = 1; k <= 6; k++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const [m, e] = spotValue(k, x, 7 - y), i = y * 16 + x, j = (7 - y) * 16 + x; SM[k * 128 + i] = Math.round(VAL_M[k] + m); SE[k * 128 + i] = Math.round(VAL_E[k] + e); SM[(k + 8) * 128 + j] = -SM[k * 128 + i]; SE[(k + 8) * 128 + j] = -SE[k * 128 + i]; }
// 판 모양의 번호. 늘 같은 수가 나오게 정해진 씨앗으로 만든다
let sd = 0x9e3779b9; const r32 = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return sd | 0; };
const Z1 = Int32Array.from({ length: 16 * 128 }, r32), Z2 = Int32Array.from({ length: 16 * 128 }, r32), ZS = [r32(), r32()], ZC = Array.from({ length: 32 }, r32), ZE = Array.from({ length: 128 }, r32);
// 전치표
const BITS = 19, SIZE = 1 << BITS, T1 = new Int32Array(SIZE), T2 = new Int32Array(SIZE), TM = new Int32Array(SIZE), TV = new Int16Array(SIZE), TD = new Int8Array(SIZE), TF = new Uint8Array(SIZE);

// 수: from | to << 7 | 승격 << 14 | 특별(1 두 칸, 2 앙파상, 3 캐슬링) << 17
const b = new Uint8Array(128), kings = [0, 0];
let side = 0, castle = 0, ep = -1, h1 = 0, h2 = 0, sm = 0, se = 0, phase = 0, nodes = 0, until = 0, stopped = false, ply = 0;
const back: number[][] = Array.from({ length: 256 }, () => []); let top = 0;
const path = new Int32Array(1024), halfs = new Int32Array(1024);
const set = (i: number, p: number) => { b[i] = p; const z = p * 128 + i; h1 ^= Z1[z]; h2 ^= Z2[z]; sm += SM[z]; se += SE[z]; phase += PHASE[p & 7]; if ((p & 7) === K) kings[p >> 3] = i; };
const clr = (i: number) => { const p = b[i], z = p * 128 + i; b[i] = 0; h1 ^= Z1[z]; h2 ^= Z2[z]; sm -= SM[z]; se -= SE[z]; phase -= PHASE[p & 7]; };
export function attackedBy(sq: number, s: number): boolean {
  const me = s << 3, d = s ? -16 : 16; let q = sq + d - 1; // 백 폰은 위로 간다
  if (!(q & 0x88) && b[q] === (me | P)) return true; q = sq + d + 1; if (!(q & 0x88) && b[q] === (me | P)) return true;
  for (const o of KNIGHT) { q = sq + o; if (!(q & 0x88) && b[q] === (me | NN)) return true; }
  for (let i = 0; i < 8; i++) { const o = KING[i]; q = sq + o; let first = true; while (!(q & 0x88)) { const p = b[q]; if (p) { if (p >> 3 === s) { const k = p & 7; if (k === Q || k === (i < 4 ? B : R) || (first && k === K)) return true; } break; } q += o; first = false; } }
  return false;
}
const inCheck = (s: number) => attackedBy(kings[s], 1 - s);
function gen(caps: boolean): number[] {
  const out: number[] = [], me = side << 3, d = side ? 16 : -16;
  for (let i = 0; i < 128; i++) {
    if (i & 8) { i += 7; continue; }
    const p = b[i]; if (!p || p >> 3 !== side) continue; const k = p & 7;
    if (k === P) {
      const y = i >> 4, last = y === (side ? 6 : 1); let t = i + d;
      if (!b[t]) { if (last) { out.push(i | (t << 7) | (Q << 14)); if (!caps) out.push(i | (t << 7) | (NN << 14), i | (t << 7) | (R << 14), i | (t << 7) | (B << 14)); } else if (!caps) { out.push(i | (t << 7)); if (y === (side ? 1 : 6) && !b[t + d]) out.push(i | ((t + d) << 7) | (1 << 17)); } }
      for (const s of [-1, 1]) { t = i + d + s; if (t & 0x88) continue; if (b[t] && b[t] >> 3 !== side) { if (last) { out.push(i | (t << 7) | (Q << 14)); if (!caps) out.push(i | (t << 7) | (NN << 14), i | (t << 7) | (R << 14), i | (t << 7) | (B << 14)); } else out.push(i | (t << 7)); } else if (t === ep) out.push(i | (t << 7) | (2 << 17)); }
      continue;
    }
    const slide = k === B || k === R || k === Q;
    for (const o of k === NN ? KNIGHT : k === B ? BISHOP : k === R ? ROOK : KING) for (let t = i + o; !(t & 0x88); t += o) { const q = b[t]; if (q) { if (q >> 3 !== side) out.push(i | (t << 7)); break; } if (!caps) out.push(i | (t << 7)); if (!slide) break; }
  }
  if (!caps) {
    const h = side ? 4 : 116; // e8, e1
    if (castle & (side ? 4 : 1) && !b[h + 1] && !b[h + 2] && b[h] === (me | K) && b[h + 3] === (me | R) && !attackedBy(h, 1 - side) && !attackedBy(h + 1, 1 - side) && !attackedBy(h + 2, 1 - side)) out.push(h | ((h + 2) << 7) | (3 << 17));
    if (castle & (side ? 8 : 2) && !b[h - 1] && !b[h - 2] && !b[h - 3] && b[h] === (me | K) && b[h - 4] === (me | R) && !attackedBy(h, 1 - side) && !attackedBy(h - 1, 1 - side) && !attackedBy(h - 2, 1 - side)) out.push(h | ((h - 2) << 7) | (3 << 17));
  }
  return out;
}
const keep = new Int32Array(128).fill(15); keep[116] = 12; keep[119] = 14; keep[112] = 13; keep[4] = 3; keep[7] = 11; keep[0] = 7;
let half = 0;
/** 두어 본다. 왕이 잡히는 수면 되돌리고 false */
function make(m: number): boolean {
  const f = m & 127, t = (m >> 7) & 127, up = (m >> 14) & 7, x = m >> 17, p = b[f], took = b[t], u = back[top];
  u[0] = m; u[1] = took; u[2] = castle; u[3] = ep; u[4] = h1; u[5] = h2; u[6] = half; path[top] = h1; halfs[top] = half; top++;
  if (took) clr(t); clr(f); set(t, up ? (side << 3) | up : p);
  if (x === 2) clr(t + (side ? -16 : 16)); else if (x === 3) { const r = t > f ? t + 1 : t - 2, q = b[r]; clr(r); set(t > f ? t - 1 : t + 1, q); }
  half = took || (p & 7) === P ? 0 : half + 1;
  if (ep >= 0) h1 ^= ZE[ep]; ep = x === 1 ? (f + t) >> 1 : -1; if (ep >= 0) h1 ^= ZE[ep];
  h1 ^= ZC[castle]; castle &= keep[f] & keep[t]; h1 ^= ZC[castle];
  side ^= 1; h1 ^= ZS[0]; h2 ^= ZS[1];
  if (inCheck(side ^ 1)) { unmake(); return false; }
  return true;
}
function unmake() {
  const u = back[--top], m = u[0], f = m & 127, t = (m >> 7) & 127, up = (m >> 14) & 7, x = m >> 17; side ^= 1;
  const p = up ? (side << 3) | P : b[t]; clr(t); set(f, p); if (u[1]) set(t, u[1]);
  if (x === 2) set(t + (side ? -16 : 16), ((1 - side) << 3) | P); else if (x === 3) { const r = t > f ? t + 1 : t - 2, q = t > f ? t - 1 : t + 1, o = b[q]; clr(q); set(r, o); }
  castle = u[2]; ep = u[3]; h1 = u[4]; h2 = u[5]; half = u[6];
}
const low = [new Int8Array(8), new Int8Array(8)], cnt = [new Int8Array(8), new Int8Array(8)], high = [new Int8Array(8), new Int8Array(8)];
/** 둘 차례인 쪽에서 본 점수 */
function evaluate(): number {
  let m = sm, e = se; for (const a of [0, 1]) { low[a].fill(9); high[a].fill(-1); cnt[a].fill(0); }
  const bishops = [0, 0], ps: number[] = [];
  for (let i = 0; i < 128; i++) { if (i & 8) { i += 7; continue; } const p = b[i]; if (!p) continue; const k = p & 7, s = p >> 3; if (k === P) { const x = i & 7, y = s ? i >> 4 : 7 - (i >> 4); cnt[s][x]++; if (y < low[s][x]) low[s][x] = y; if (y > high[s][x]) high[s][x] = y; } else if (k === B) bishops[s]++; ps.push(i); }
  for (const i of ps) {
    const p = b[i], k = p & 7, s = p >> 3, g = s ? -1 : 1, x = i & 7, r = s ? i >> 4 : 7 - (i >> 4), foe = 1 - s;
    if (k === P) {
      let free = true; for (let f = Math.max(0, x - 1); f <= Math.min(7, x + 1); f++) if (cnt[foe][f] && 7 - low[foe][f] > r) free = false; // 앞을 막을 상대 폰이 없음
      if (free && high[s][x] === r) { m += g * [0, 4, 8, 16, 34, 62, 100, 0][r]; e += g * [0, 10, 16, 34, 66, 116, 180, 0][r]; }
      if ((!x || !cnt[s][x - 1]) && (x === 7 || !cnt[s][x + 1])) { m -= g * 12; e -= g * 14; }
      if (cnt[s][x] > 1 && high[s][x] === r) { m -= g * 10; e -= g * 20; }
    } else if (k === K) {
      if (r < 2) { let sh = 0; for (let f = Math.max(0, x - 1); f <= Math.min(7, x + 1); f++) sh += cnt[s][f] ? (low[s][f] <= r + 1 ? 12 : low[s][f] <= r + 2 ? 6 : -4) : -20; m += g * sh; }
    } else {
      let n = 0; const o = k === NN ? KNIGHT : k === B ? BISHOP : k === R ? ROOK : KING;
      for (const d of o) for (let t = i + d; !(t & 0x88); t += d) { const q = b[t]; if (q && q >> 3 === s) break; n++; if (q || k === NN) break; }
      m += g * (k === NN ? (n - 4) * 4 : k === B ? (n - 6) * 5 : k === R ? (n - 6) * 3 : (n - 12)); e += g * (k === NN ? (n - 4) * 3 : k === B ? (n - 6) * 5 : k === R ? (n - 6) * 5 : (n - 12) * 2);
      if (k === R && !cnt[s][x]) { m += g * (cnt[foe][x] ? 12 : 26); e += g * 10; }
      // 상대 왕 가까이 있는 말
      const kq = kings[foe], d = Math.max(Math.abs((kq & 7) - x), Math.abs((kq >> 4) - (i >> 4))); if (k !== R) m += g * Math.max(0, 5 - d) * (k === Q ? 5 : 3);
    }
  }
  for (const s of [0, 1]) if (bishops[s] > 1) { m += s ? -28 : 28; e += s ? -42 : 42; }
  const w = Math.min(24, phase); let v = (m * w + e * (24 - w)) / 24;
  if (w < 10) { // 끝내기에서 앞선 쪽은 상대 왕을 구석으로 몰고 자기 왕을 붙인다
    const a = v > 0 ? 0 : 1, kf = kings[1 - a], ko = kings[a], far = 3 - mid(kf & 7, kf >> 4), d = Math.max(Math.abs((kf & 7) - (ko & 7)), Math.abs((kf >> 4) - (ko >> 4))); if (Math.abs(v) > 250) v += (a ? -1 : 1) * (far * 12 + (7 - d) * 5);
  }
  return Math.round((side ? -v : v) + 12);
}
const hist = new Int32Array(16 * 128), kill = Array.from({ length: 128 }, () => [0, 0]);
function order(ms: number[], best: number, ks: number[]): number[] {
  const s = ms.map((m) => { const t = b[(m >> 7) & 127], p = b[m & 127]; return m === best ? 1e9 : t || m >> 14 & 7 ? 1e8 + VAL_M[t & 7] * 16 - VAL_M[p & 7] + ((m >> 14) & 7 ? 9000 : 0) : m >> 17 === 2 ? 1e8 : m === ks[0] ? 9e7 : m === ks[1] ? 8e7 : hist[p * 128 + ((m >> 7) & 127)]; });
  return ms.map((_, i) => i).sort((x, y) => s[y] - s[x]).map((i) => ms[i]);
}
const tick = () => { if ((++nodes & 1023) === 0 && Date.now() > until) stopped = true; return stopped; };
function quiet(a: number, z: number, depth: number): number {
  if (tick()) return 0; const chk = depth > -4 && inCheck(side);
  let v = -INF; if (!chk) { v = evaluate(); if (v >= z || ply > 100) return v; if (v > a) a = v; }
  let any = false; const stand = v;
  for (const m of order(gen(!chk), 0, kill[127])) {
    const t = b[(m >> 7) & 127] & 7; if (!chk && !((m >> 14) & 7) && stand + VAL_M[t || P] + 180 < a) continue;
    if (!make(m)) continue; any = true; ply++; const w = -quiet(-z, -a, depth - 1); ply--; unmake(); if (stopped) return 0;
    if (w > v) { v = w; if (w > a) { a = w; if (a >= z) break; } }
  }
  return chk && !any ? -MATE + ply : v;
}
const drawn = () => { if (half >= 100) return true; for (let i = top - 2; i >= Math.max(0, top - half); i -= 2) if (path[i] === h1) return true; return false; };
function search(depth: number, a: number, z: number, nul: boolean): number {
  if (drawn()) return 0; const chk = inCheck(side); if (chk) depth++; if (depth <= 0) return quiet(a, z, 0); if (tick()) return 0; if (ply > 100) return evaluate();
  const pv = z - a > 1, slot = h1 & (SIZE - 1); let best = 0;
  if (T1[slot] === h1 && T2[slot] === h2) { best = TM[slot]; if (!pv && TD[slot] >= depth) { let v = TV[slot]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; const f = TF[slot]; if (f === 0 || (f === 1 && v >= z) || (f === 2 && v <= a)) return v; } }
  const still = !chk && !pv ? evaluate() : 0;
  if (!chk && !pv) {
    if (depth < 4 && still - 110 * depth >= z && Math.abs(z) < MATE - 200) return still;
    if (nul && depth > 2 && still >= z && phase > 6) { // 한 번 쉬어도 좋으면 더 볼 것 없다
      const e = ep, u = back[top]; u[4] = h1; path[top] = h1; const h = half; top++; half = 0; if (ep >= 0) h1 ^= ZE[ep]; ep = -1; side ^= 1; h1 ^= ZS[0]; h2 ^= ZS[1]; ply++;
      const v = -search(depth - 3 - (depth > 6 ? 1 : 0), -z, 1 - z, false); ply--; side ^= 1; h2 ^= ZS[1]; top--; h1 = u[4]; ep = e; half = h; if (stopped) return 0; if (v >= z) return v > MATE - 200 ? z : v;
    }
  }
  const a0 = a, ks = kill[ply]; let v = -INF, n = 0, pick = 0;
  for (const m of order(gen(false), best, ks)) {
    const calm = !b[(m >> 7) & 127] && !((m >> 14) & 7);
    if (calm && !pv && !chk && n > 3 && depth < 4 && (still + 120 * depth < a || n > 6 + depth * depth * 3) && v > 200 - MATE) continue;
    const id = b[m & 127] * 128 + ((m >> 7) & 127); if (!make(m)) continue; n++; ply++;
    let w: number, cut = 0; if (n > 3 && depth > 2 && calm && !chk) { cut = 1 + (n > 8 ? 1 : 0) + (depth > 6 && n > 16 ? 1 : 0) - (pv ? 1 : 0); }
    if (n === 1) w = -search(depth - 1, -z, -a, true);
    else { w = -search(depth - 1 - cut, -a - 1, -a, true); if (w > a && cut) w = -search(depth - 1, -a - 1, -a, true); if (w > a && w < z) w = -search(depth - 1, -z, -a, true); }
    ply--; unmake(); if (stopped) return 0;
    if (w > v) { v = w; pick = m; if (w > a) { a = w; if (a >= z) { if (calm) { if (ks[0] !== m) { ks[1] = ks[0]; ks[0] = m; } hist[id] += depth * depth; if (hist[id] > 5e7) for (let i = 0; i < hist.length; i++) hist[i] >>= 1; } break; } } }
  }
  if (!n) return chk ? -MATE + ply : 0;
  T1[slot] = h1; T2[slot] = h2; TM[slot] = pick; TD[slot] = depth; TF[slot] = v >= z ? 1 : v > a0 ? 0 : 2; TV[slot] = v > MATE - 200 ? v + ply : v < 200 - MATE ? v - ply : v;
  return v;
}
export interface ChessPos { b: number[]; turn: number; castle: boolean[]; ep: number; half: number }
function load(p: ChessPos) {
  b.fill(0); h1 = h2 = sm = se = phase = top = ply = 0; side = p.turn; half = p.half;
  p.b.forEach((v, i) => { if (v) set((i >> 3) * 16 + (i % 8), v > 0 ? v : 8 - v); });
  castle = p.castle.reduce((t, on, i) => t | (on ? 1 << i : 0), 0); ep = p.ep >= 0 ? (p.ep >> 3) * 16 + (p.ep % 8) : -1;
  h1 ^= ZC[castle]; if (ep >= 0) h1 ^= ZE[ep]; if (side) { h1 ^= ZS[0]; h2 ^= ZS[1]; }
}
const cell = (i: number) => (i >> 4) * 8 + (i & 7);
export interface Found { from: number; to: number; up?: number; score: number }
/** ms 동안 생각해 가장 좋은 수를 고른다. bad가 돌려주는 값만큼 그 수를 깎는다(같은 모양 되풀이) */
export function ponder(p: ChessPos, ms: number, rng: Rng, bad: (from: number, to: number, up?: number) => number = () => 0, info?: { depth: number; nodes: number }): Found {
  load(p); nodes = 0; stopped = false; until = Date.now() + ms; hist.fill(0); kill.forEach((k) => { k[0] = k[1] = 0; });
  // 초반에는 비슷하게 좋은 수를 섞어 둔다
  const early = p.b.filter(Boolean).length > 28 ? 14 : 3;
  let list = gen(false).filter((m) => { if (!make(m)) return false; unmake(); return true; }).map((m) => { const f = cell(m & 127), t = cell((m >> 7) & 127), up = (m >> 14) & 7 || undefined; return { m, f, t, up, v: 0, pen: bad(f, t, up) + rng() * early }; });
  list = order(list.map((x) => x.m), 0, kill[127]).map((m) => list.find((x) => x.m === m)!); let done = list[0];
  if (list.length === 1) return { from: done.f, to: done.t, ...(done.up && { up: done.up }), score: 0 };
  for (let d = 1; d <= 40; d++) {
    let a = -INF, best = list[0];
    for (let i = 0; i < list.length; i++) {
      const x = list[i], pen = Math.round(x.pen); make(x.m); ply = 1; let v: number;
      if (i === 0) v = -search(d - 1, -INF, INF, true); else { const lo = a + pen; v = -search(d - 1 - (i > 5 && d > 3 ? 1 : 0), -lo - 1, -lo, true); if (v > lo && !stopped) v = -search(d - 1, -INF, -lo, true); }
      unmake(); if (stopped) break; v -= pen; x.v = v; if (v > a) { a = v; best = x; done = x; }
    }
    if (stopped) break; if (info) { info.depth = d; info.nodes = nodes; }
    list = [best, ...list.filter((x) => x !== best)]; if (a > MATE - 200 || Date.now() - (until - ms) > ms * 0.6) break;
  }
  return { from: done.f, to: done.t, ...(done.up && { up: done.up }), score: done.v };
}
/** 검사용: 갈 수 있는 수를 깊이만큼 세어 본다 */
export function perft(p: ChessPos, d: number): number { load(p); const go = (n: number): number => { if (!n) return 1; let t = 0; for (const m of gen(false)) if (make(m)) { t += go(n - 1); unmake(); } return t; }; return go(d); }
