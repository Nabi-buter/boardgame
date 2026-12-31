/** 바둑 AI의 눈. KataGo의 작은 신경망(client/assets/net)을 자바스크립트로 돌린다. 한 판을 보고 다음 수, 이길 확률, 집 차이, 땅 주인을 어림한다 */
const N = 19, A = N * N, C = 96;
export interface GoLook { /** 361칸과 마지막의 '쉬기'. 확률로 바꾸기 전 값 */ policy: Float32Array; /** 둘 차례인 쪽이 이길 확률 */ win: number; /** 둘 차례인 쪽에서 본 집 차이 */ lead: number; /** 1이면 둘 차례인 쪽 땅, -1이면 상대 땅 */ own: Float32Array }
export interface GoPos { b: ArrayLike<number>; /** 1 흑 2 백 */ me: number; ko: number; komi: number; /** 최근 수부터 다섯 수. 쉬었으면 361 */ trail: number[]; /** 한 수 전, 두 수 전의 판 */ prev: ArrayLike<number>[] }
interface Conv { k: number; i: number; o: number; w: Float32Array } interface Mat { i: number; o: number; w: Float32Array } interface Norm { s: Float32Array; b: Float32Array }

export class GoNet {
  private at = 0; private f: Float32Array; private raw: Int8Array;
  private c1: Conv; private gin: Mat; private blocks: ({ n1: Norm; a: Conv; n2: Norm; b: Conv; g?: { c: Conv; n: Norm; m: Mat } })[] = [];
  private tip: Norm; private p1: Conv; private g1: Conv; private gn: Norm; private gm: Mat; private pn: Norm; private p2: Conv; private pass: Mat;
  private v1: Conv; private vn: Norm; private v2: Mat; private v2b: Float32Array; private v3: Mat; private v3b: Float32Array; private sv: Mat; private svb: Float32Array; private vo: Conv;
  constructor(buf: ArrayBuffer) {
    this.f = new Float32Array(buf); this.raw = new Int8Array(buf);
    this.c1 = this.conv(5, 22, C); this.gin = this.mat(19, C);
    for (let i = 0; i < 6; i++) {
      const n1 = this.norm(C);
      if (i === 2 || i === 4) { const a = this.conv(3, C, 64), c = this.conv(3, C, 32), n = this.norm(32), m = this.mat(96, 64), n2 = this.norm(64); this.blocks.push({ n1, a, n2, b: this.conv(3, 64, C), g: { c, n, m } }); }
      else { const a = this.conv(3, C, C), n2 = this.norm(C); this.blocks.push({ n1, a, n2, b: this.conv(3, C, C) }); }
    }
    this.tip = this.norm(C); this.p1 = this.conv(1, C, 32); this.g1 = this.conv(1, C, 32); this.gn = this.norm(32); this.gm = this.mat(96, 32); this.pn = this.norm(32); this.p2 = this.conv(1, 32, 1); this.pass = this.mat(96, 1);
    this.v1 = this.conv(1, C, 32); this.vn = this.norm(32); this.v2 = this.mat(96, 64); this.v2b = this.take(64); this.v3 = this.mat(64, 3); this.v3b = this.take(3); this.sv = this.mat(64, 4); this.svb = this.take(4); this.vo = this.conv(1, 32, 1);
    if (this.at !== buf.byteLength) throw new Error('바둑 신경망 파일이 맞지 않아요');
  }
  private take(n: number) { const r = this.f.slice(this.at / 4, this.at / 4 + n); this.at += n * 4; return r; }
  private weights(n: number, o: number) { const s = this.take(o), w = new Float32Array(n * o); for (let k = 0; k < w.length; k++) w[k] = this.raw[this.at + k] * s[k % o]; this.at += (w.length + 3) & ~3; return w; }
  private conv(k: number, i: number, o: number): Conv { return { k, i, o, w: this.weights(k * k * i, o) }; }
  private mat(i: number, o: number): Mat { return { i, o, w: this.weights(i, o) }; }
  private norm(n: number): Norm { return { s: this.take(n), b: this.take(n) }; }
  /** 0인 입력은 건너뛰며 더한다. 활성화 뒤라 절반쯤이 0이다 */
  private run(c: Conv, x: Float32Array, out: Float32Array = new Float32Array(A * c.o)) {
    const { k, i: I, o: O, w } = c, r = k >> 1, kk = I * O;
    for (let p = 0; p < A; p++) {
      const X = p % N, Y = (p / N) | 0, q = p * O;
      for (let dy = -r; dy <= r; dy++) { const y = Y + dy; if (y < 0 || y >= N) continue;
        for (let dx = -r; dx <= r; dx++) { const xx = X + dx; if (xx < 0 || xx >= N) continue;
          const s = (y * N + xx) * I, base = ((dy + r) * k + dx + r) * kk;
          let i = 0;
          // 값이 있는 채널을 넷씩 묶어 한 번에 더한다
          while (i < I) {
            let a = 0, b = 0, d = 0, e = 0, wa = 0, wb = 0, wd = 0, we = 0;
            while (i < I && !(a = x[s + i])) i++; if (i >= I) break; wa = base + i++ * O;
            while (i < I && !(b = x[s + i])) i++; if (i < I) wb = base + i++ * O; else wb = wa;
            while (i < I && !(d = x[s + i])) i++; if (i < I) wd = base + i++ * O; else wd = wa;
            while (i < I && !(e = x[s + i])) i++; if (i < I) we = base + i++ * O; else we = wa;
            for (let o = 0; o < O; o++) out[q + o] += a * w[wa + o] + (b || 0) * w[wb + o] + (d || 0) * w[wd + o] + (e || 0) * w[we + o];
          }
        } }
    }
    return out;
  }
  private act(n: Norm, x: Float32Array) { const c = n.s.length, y = new Float32Array(x.length); for (let p = 0; p < x.length; p += c) for (let i = 0; i < c; i++) { const v = x[p + i] * n.s[i] + n.b[i]; if (v > 0) y[p + i] = v; } return y; }
  private mul(m: Mat, x: ArrayLike<number>): Float32Array<ArrayBuffer> { const y: Float32Array<ArrayBuffer> = new Float32Array(m.o); for (let i = 0; i < m.i; i++) if (x[i]) for (let o = 0; o < m.o; o++) y[o] += x[i] * m.w[i * m.o + o]; return y; }
  private pool(x: Float32Array, c: number) { const y = new Float32Array(c * 3), z = N - 14; y.fill(-1, 2 * c); for (let p = 0; p < A; p++) for (let i = 0; i < c; i++) { const v = x[p * c + i]; y[i] += v; if (v > y[2 * c + i]) y[2 * c + i] = v; } for (let i = 0; i < c; i++) { y[i] /= A; y[c + i] = y[i] * z * 0.1; } return y; }
  private add(x: Float32Array, b: Float32Array) { for (let p = 0; p < x.length; p += b.length) for (let i = 0; i < b.length; i++) x[p + i] += b[i]; return x; }

  look(q: GoPos): GoLook {
    const { x, g } = features(q);
    const t = this.add(this.run(this.c1, x), this.mul(this.gin, g));
    for (const k of this.blocks) {
      const y = this.act(k.n1, t), r = this.run(k.a, y);
      if (k.g) this.add(r, this.mul(k.g.m, this.pool(this.act(k.g.n, this.run(k.g.c, y)), 32)));
      this.run(k.b, this.act(k.n2, r), t);
    }
    const y = this.act(this.tip, t), gp = this.pool(this.act(this.gn, this.run(this.g1, y)), 32);
    const p = this.run(this.p2, this.act(this.pn, this.add(this.run(this.p1, y), this.mul(this.gm, gp)))), policy = new Float32Array(A + 1); policy.set(p); policy[A] = this.mul(this.pass, gp)[0];
    const v = this.act(this.vn, this.run(this.v1, y)), mean = new Float32Array(96), z = N - 14;
    for (let s = 0; s < A; s++) for (let i = 0; i < 32; i++) mean[i] += v[s * 32 + i] / A;
    for (let i = 0; i < 32; i++) { mean[32 + i] = mean[i] * z * 0.1; mean[64 + i] = mean[i] * (z * z * 0.01 - 0.1); }
    const h = this.mul(this.v2, mean).map((a, i) => Math.max(0, a + this.v2b[i])), e = this.mul(this.v3, h).map((a, i) => Math.exp(a + this.v3b[i])), s = this.mul(this.sv, h).map((a, i) => a + this.svb[i]);
    return { policy, win: (e[0] + e[2] / 2) / (e[0] + e[1] + e[2]), lead: s[2] * 20, own: this.run(this.vo, v).map(Math.tanh) };
  }
}

// ── 신경망에 넣을 판의 모습 ─────────────────────────
const NEAR: number[][] = Array.from({ length: A }, (_, i) => { const x = i % N, y = (i / N) | 0; return [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1].filter((q) => q >= 0); });
function chain(b: ArrayLike<number>, at: number) { const c = b[at], seen = new Set([at]), libs = new Set<number>(), s = [at]; for (let k = 0; k < s.length; k++) for (const q of NEAR[s[k]]) if (!b[q]) libs.add(q); else if (b[q] === c && !seen.has(q)) { seen.add(q); s.push(q); } return { s, libs: [...libs] }; }
function put(b: number[], at: number, c: number): { ko: boolean } | null {
  if (b[at]) return null; b[at] = c; let took = 0;
  for (const q of NEAR[at]) if (b[q] === 3 - c) { const g = chain(b, q); if (!g.libs.length) { took += g.s.length; for (const s of g.s) b[s] = 0; } }
  const me = chain(b, at); if (!me.libs.length) { b[at] = 0; return null; }
  return { ko: took === 1 && me.s.length === 1 && me.libs.length === 1 };
}
/** 축으로 잡히는지. 쫓기는 쪽이 먼저 두고, 활로는 하나다 */
function caught(b: number[], at: number, ko: boolean, left: { n: number }, depth = 0): boolean {
  const g = chain(b, at), me = b[at]; if (g.libs.length > 1 || ko || depth > 90 || --left.n < 0) return false;
  const outs = new Set<number>(); for (const s of g.s) for (const q of NEAR[s]) if (b[q] === 3 - me) { const f = chain(b, q); if (f.libs.length === 1) outs.add(f.libs[0]); } outs.add(g.libs[0]);
  for (const o of outs) {
    const c = [...b]; if (!put(c, o, me)) continue;
    const libs = chain(c, at).libs; if (libs.length >= 3) return false; if (libs.length < 2) continue;
    if (!libs.some((l) => { const d = [...c], r = put(d, l, 3 - me); return !!r && caught(d, at, r.ko, left, depth + 1); })) return false;
  }
  return true;
}
function ladders(b: ArrayLike<number>, f: (stones: number[], works: number[]) => void) {
  const done = new Set<number>(), a = Array.from(b);
  for (let i = 0; i < A; i++) if (a[i] && !done.has(i)) {
    const g = chain(a, i); g.s.forEach((s) => done.add(s)); if (g.libs.length > 2) continue;
    if (g.libs.length === 1) { if (caught(a, i, false, { n: 300 })) f(g.s, []); }
    else { const works = g.libs.filter((l) => { const c = [...a], r = put(c, l, 3 - a[i]); return !!r && caught(c, i, r.ko, { n: 300 }); }); if (works.length) f(g.s, works); }
  }
}
function features({ b, me, ko, komi, trail, prev }: GoPos) {
  const x = new Float32Array(A * 22), g = new Float32Array(19), on = (p: number, k: number) => { x[p * 22 + k] = 1; }, done = new Set<number>();
  for (let i = 0; i < A; i++) { on(i, 0); if (!b[i]) continue; on(i, b[i] === me ? 1 : 2); if (done.has(i)) continue; const c = chain(b, i); c.s.forEach((s) => { done.add(s); if (c.libs.length < 4) on(s, 2 + c.libs.length); }); }
  if (ko >= 0) on(ko, 6);
  trail.slice(0, 5).forEach((m, k) => { if (m === A) g[k] = 1; else on(m, 9 + k); });
  ladders(b, (s, w) => { s.forEach((q) => on(q, 14)); if (b[s[0]] !== me) w.forEach((q) => on(q, 17)); });
  const p1 = prev[0] ?? b, p2 = prev[1] ?? p1; ladders(p1, (s) => s.forEach((q) => on(q, 15))); ladders(p2, (s) => s.forEach((q) => on(q, 16)));
  // 한국식 집 계산: 둔 돌 수만큼 덤을 고쳐 준다. 빅의 집은 세지 않는다
  g[5] = Math.max(-19, Math.min(19, komi / 20)); g[9] = 1; g[10] = 1; g[14] = trail[0] === A ? 1 : 0;
  return { x, g };
}
