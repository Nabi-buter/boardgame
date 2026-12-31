/** 체스, 장기, 바둑, 윷놀이, 알까기, 도둑잡기 */
import * as THREE from 'three';
import { effect, untracked } from '@preact/signals';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { N, canPut, lands } from '../../../shared/games/baduk.ts';
import type { BadukState } from '../../../shared/games/baduk.ts';
import { WORTH, legal as chessMoves } from '../../../shared/games/chess.ts';
import type { ChessState } from '../../../shared/games/chess.ts';
import { HALF, R, roll } from '../../../shared/games/flick.ts';
import type { FlickState } from '../../../shared/games/flick.ts';
import { POINT as JANGGI_WORTH, legal as janggiMoves } from '../../../shared/games/janggi.ts';
import type { JanggiState } from '../../../shared/games/janggi.ts';
import type { ThiefView } from '../../../shared/games/thief.ts';
import { HOME, OUT, movable, route, stack } from '../../../shared/games/yut.ts';
import type { YutState } from '../../../shared/games/yut.ts';
import { sfx } from '../../sound.ts';
import { busy, omokGhost, sel } from '../../state.ts';
import { image } from '../assets.ts';
import { HANJA } from '../hanja.ts';
import { ring, sculpt, spot } from '../models.ts';
import { makeCard } from '../pieces.ts';
import { DISPLAY, GOLD, V, cancel, canvasTexture, ease, gloss, mesh, moveTo, rbox, surface, turnedSmooth, tween } from '../util.ts';
import type { Ctx } from '../util.ts';
import { LIE, LIT, TableView, drawn, label, plaque } from './table.ts';
import type { P3, Piece } from './table.ts';
import { GameView } from './view.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const wood = (c: Ctx, w: number, h: number, tone: string, tex = 'oak') => { c.drawImage(image(`tex/${tex}`), 0, 0, w, h); c.globalCompositeOperation = 'multiply'; c.fillStyle = tone; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; };
const slab = (w: number, h: number, d: number, top: THREE.Texture, tone: string, tex: 'oak' | 'walnut' = 'oak', rough = 0.42) => { const side = surface(tex, { color: tone, repeat: 1, repeatY: 0.12, rough: 0.45 }); return mesh(rbox(w, h, d, 0.05), [side, side, new THREE.MeshStandardMaterial({ map: top, roughness: rough }), side, side, side], 0, h / 2, 0); };

// ── 체스와 장기가 함께 쓰는 판 ───────────────────────
interface Man { o: THREE.Object3D; k: number }
interface Foe { b: number[]; last: { from: number; to: number } | null; taken: number[] }
abstract class DuelView<S extends Foe> extends GameView {
  protected men = new Map<number, Man>();
  protected all() { return [...this.men.values()].map((m) => m.o).concat(this.grave); }
  private dots: THREE.Object3D[] = [];
  private from = ring(0.36, '#ffcf2e'); private trail = [ring(0.32, '#ff8a3a'), ring(0.32, '#ff8a3a')]; protected warn = ring(0.42, '#ff3a2a');
  private grave: THREE.Object3D[] = [];
  private stop: () => void; private ready = false;
  constructor(s: Snap, send: Send) {
    super(s, send);
    for (const r of [this.from, this.warn, ...this.trail]) { r.visible = false; this.group.add(r); }
    this.stop = effectOn(() => { if (this.ready) this.showDots(); });
  }
  /** i번 칸의 자리. 내 진영이 늘 앞쪽이다 */
  abstract pos(i: number): THREE.Vector3;
  abstract cell(x: number, z: number): number | null;
  abstract make(k: number): THREE.Object3D;
  abstract moves(v: S): { from: number; to: number }[];
  abstract gravePos(k: number, n: number, p: number): THREE.Vector3;
  /** 잡은 말의 점수 */
  abstract worth(k: number): number;
  private sums: THREE.Object3D[] = [];
  protected abstract canMove(v: S): boolean;
  protected get v() { return this.snap.view as S; }
  protected get flip() { return this.base === 1; }
  private showDots() {
    const v = this.v, at = this.mine && this.canMove(v) ? (sel.value?.at as number | undefined) : undefined;
    this.dots.forEach((d) => d.removeFromParent()); this.dots = [];
    this.from.visible = at !== undefined;
    if (at === undefined) return;
    this.from.position.copy(this.pos(at)).y += 0.02;
    for (const m of new Map(this.moves(v).filter((q) => q.from === at).map((q) => [q.to, q])).values()) { const hit = v.b[m.to] !== 0, d = hit ? ring(0.36, '#ff4a3a') : spot(0.1, '#3ad07a'); d.position.copy(this.pos(m.to)).y += 0.015; if (!hit) d.traverse((o) => { const q = (o as THREE.Mesh).material as THREE.Material | undefined; if (q) { q.depthTest = false; o.renderOrder = 5; } }); /* 앞의 큰 말에 가려져도 보이게 */ this.dots.push(d); this.group.add(d); }
  }
  protected onView(_v: S, _first: boolean): void {}
  update(s: Snap, first: boolean) {
    this.snap = s; const v = this.v;
    this.onView(v, first);
    // 움직인 말을 먼저 옮기고, 나머지는 있어야 할 모습에 맞춘다
    const go = (from: number, to: number, hop: number) => { const m = this.men.get(from); if (!m || v.b[from]) return; const old = this.men.get(to); if (old) { this.men.delete(to); this.bury(old.o); } this.men.delete(from); this.men.set(to, m); moveTo(m.o, this.pos(to), 460, { arc: hop, done: sfx.stone }); };
    if (!first && v.last && v.b[v.last.to] && !v.b[v.last.from]) {
      go(v.last.from, v.last.to, 0.75);
      // 캐슬링에서 함께 옮겨지는 룩처럼, 같은 말이 다른 곳으로 간 경우
      const lost = [...this.men].filter(([i]) => !v.b[i]), fresh = v.b.flatMap((k, i) => (k && !this.men.has(i) ? [i] : []));
      for (const [i, m] of lost) { const to = fresh.find((q) => v.b[q] === m.k); if (to !== undefined) go(i, to, 0.4); }
    }
    for (const [i, m] of [...this.men]) if (!v.b[i]) { this.men.delete(i); if (first) m.o.removeFromParent(); else this.bury(m.o); }
    v.b.forEach((k, i) => {
      const m = this.men.get(i);
      if (!k || m?.k === k) return;
      const o = this.make(k), p = this.pos(i);
      if (m) { cancel(m.o); m.o.removeFromParent(); }
      o.position.copy(p); this.men.set(i, { o, k }); this.group.add(o);
      if (!first) { o.scale.setScalar(0.01); moveTo(o, p, 320, { scale: 1, ease: ease.back }); }
    });
    // 잡힌 말은 판 옆에 늘어놓는다
    const n = [0, 0], g = v.taken.map((k) => { const p = k > 0 ? 0 : 1, o = { k, p, i: n[p]++ }; return o; });
    if (this.grave.length !== g.length || first) {
      this.grave.forEach((o) => o.removeFromParent());
      this.grave = [0, 1].flatMap((p) => g.filter((q) => q.p === p).sort((a, b) => Math.abs(b.k) - Math.abs(a.k)).map((q, i) => { const o = this.make(q.k); o.scale.setScalar(0.62); o.position.copy(this.gravePos(i, n[p], p)); this.group.add(o); return o; }));
      // 잡은 말이 모인 곳 바로 아래에 점수 합계를 적는다
      this.sums.forEach((o) => { o.removeFromParent(); (o.userData.free as () => void)(); }); this.sums = [];
      for (const p of [0, 1]) if (n[p]) { const t = g.reduce((a, q) => a + (q.p === p ? this.worth(q.k) : 0), 0), near = (p === 0) === this.flip, a = this.gravePos(0, n[p], p), b = this.gravePos(1, n[p], p), z = near ? a.z + 0.44 : this.gravePos(n[p] - 1, n[p], p).z + 0.44, o = plaque('', 1.05, 0.4, (c, W, H) => { c.fillStyle = near ? '#1c3f8c' : '#3a2a20'; c.fillRect(0, 0, W, H); label(c, `${t}점`, W / 2, H / 2 + 2, 52, '#fff'); })(); o.rotation.x = LIE; o.position.set((a.x + b.x) / 2, 0.05, z); this.sums.push(o); this.group.add(o); }
    }
    this.trail.forEach((r, k) => { r.visible = !!v.last; if (v.last) r.position.copy(this.pos(k ? v.last.to : v.last.from)).y += 0.012; });
    this.ready = true; this.showDots();
  }
  private bury(o: THREE.Object3D) { cancel(o); moveTo(o, o.position.clone().setY(o.position.y + 0.5), 300, { scale: 0.01, delay: 260, done: () => o.removeFromParent() }); }
  override usable(hit: THREE.Intersection) { const i = this.cell(hit.point.x, hit.point.z); return this.mine && i !== null && (this.v.b[i] * (this.base ? -1 : 1) > 0 || this.moves(this.v).some((m) => m.from === sel.value?.at && m.to === i)); }
  /** 말을 눌렀으면 그 말의 칸, 아니면 판에서 누른 칸 */
  private touched(hit: THREE.Intersection) { for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) for (const [i, m] of this.men) if (m.o === o) return i; return this.cell(hit.point.x, hit.point.z); }
  /** 앞의 큰 말이 뒷칸을 가려도 누를 수 있게, 말을 뚫고 지나간 자리의 칸도 함께 본다 */
  private under(hit: THREE.Intersection) {
    const r = hit.object.userData.ray as THREE.Ray | undefined, y = this.pos(0).y, p = r?.intersectPlane(new THREE.Plane(V(0, 1, 0), -y), V(0, 0, 0)); if (!p) return null;
    const i = this.cell(p.x, p.z); return i !== null && this.pos(i).distanceTo(p) < 0.42 ? i : null;
  }
  override tap(hit: THREE.Intersection) {
    const v = this.v, ms0 = this.moves(v), sel0 = sel.value?.at as number | undefined, a = this.touched(hit), b = this.under(hit), own = (q: number | null): q is number => q !== null && v.b[q] * (this.base ? -1 : 1) > 0, to = (q: number | null) => sel0 !== undefined && ms0.some((m) => m.from === sel0 && m.to === q), free = (q: number | null) => own(q) && ms0.some((m) => m.from === q);
    const i = to(a) ? a : to(b) ? b : free(a) ? a : free(b) ? b : a;
    if (i === null || !this.mine || !this.canMove(v)) return false;
    const at = sel.value?.at as number | undefined, mine = v.b[i] * (this.base ? -1 : 1) > 0;
    if (at !== undefined && at !== i) {
      const ms = this.moves(v).filter((m) => m.from === at && m.to === i);
      if (ms.length === 1) { sel.value = null; this.send({ t: 'move', from: at, to: i }); return true; }
      if (ms.length) { sel.value = { at, up: i }; return true; }
    }
    sfx.step(); sel.value = mine && at !== i ? { at: i } : null;
    return true;
  }
  dispose() { this.stop(); }
}
const effectOn = (f: () => void) => effect(() => { void sel.value; untracked(f); });

// 위에서 내려다볼 때는 말 대신 그림이 그려진 둥근 패를 보여 준다
const SHAPE: [string, [number, number, number][], string?][] = [['', []],
  ['M40 42H60L57 48C58 60 66 68 68 76H32C34 68 42 60 43 48Z', [[50, 30, 14]]],
  ['M34 76C34 60 50 56 48 44C42 50 36 52 30 56C24 58 19 52 22 46L37 27L37 14L47 21C67 23 75 44 70 76Z', []],
  ['M50 19C67 31 69 48 58 56H42C31 48 33 31 50 19ZM40 59H60L65 76H35Z', [[50, 14, 6]]],
  ['M27 20H38V29H45V20H55V29H62V20H73V39L64 45V69L70 76H30L36 69V45L27 39Z', []],
  ['M24 32L36 56L37 26L47 54L50 20L53 54L63 26L64 56L76 32L68 69L70 76H30L32 69Z', [[24, 30, 5], [37, 23, 5], [50, 17, 5], [63, 23, 5], [76, 30, 5]]],
  ['M46 8H54V14H60V21H54V31C62 25 80 29 75 47C73 56 66 62 66 69L68 76H32L34 69C34 62 27 56 25 47C20 29 38 25 46 31V21H40V14H46Z', []]];
const badge = (k: number) => drawn(`chess${k}`, 200, 200, (c, w) => {
  const white = k > 0, kind = Math.abs(k), ink = white ? '#2a1a12' : '#fff3d6', paper = white ? '#fff6e0' : '#2a1d18'; c.fillStyle = paper; c.fillRect(0, 0, w, w); c.strokeStyle = white ? '#b88a48' : '#e8c078'; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 9, 0, 7); c.stroke();
  c.translate(w * 0.11, w * 0.1); c.scale(w * 0.0078, w * 0.0078); c.fillStyle = ink; c.fill(new Path2D(SHAPE[kind][0])); for (const [x, y, r] of SHAPE[kind][1]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.beginPath(); c.roundRect(25, 79, 50, 10, 4); c.fill();
  c.strokeStyle = c.fillStyle = paper; c.lineWidth = 4; if (kind === 2) { c.beginPath(); c.arc(42, 34, 3.2, 0, 7); c.fill(); } if (kind === 3) { c.beginPath(); c.moveTo(50, 28); c.lineTo(50, 46); c.moveTo(43, 37); c.lineTo(57, 37); c.stroke(); } if (kind === 5 || kind === 6) { c.beginPath(); c.moveTo(35, 67); c.lineTo(65, 67); c.stroke(); }
});
export class ChessView extends DuelView<ChessState> {
  private legal: { from: number; to: number; up?: number }[] = [];
  constructor(s: Snap, send: Send) {
    super(s, send);
    this.frame = { half: 4.5, tilt: 0.6, lookY: 0.2 }; this.mySpot = V(-1.6, 0, 4.7); this.zone = [3.6, -3.6, 3.6];
    const flip = this.flip, top = canvasTexture(1200, 1200, (c, w) => {
      wood(c, w, w, '#7a4426', 'walnut'); const m = 88, g = (w - 2 * m) / 8;
      c.save(); c.beginPath(); c.rect(m, m, g * 8, g * 8); c.clip(); wood(c, w, w, '#fff0d0'); c.restore();
      for (let i = 0; i < 64; i++) if (((i % 8) + (i >> 3)) % 2) { c.save(); c.beginPath(); c.rect(m + (i % 8) * g, m + (i >> 3) * g, g, g); c.clip(); c.drawImage(image('tex/walnut'), ((i * 53) % 5) * -40, ((i * 31) % 7) * -30, w * 1.3, w * 1.3); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#c08a62'; c.fillRect(0, 0, w, w); c.restore(); }
      c.strokeStyle = '#e8c078'; c.lineWidth = 5; c.strokeRect(m - 7, m - 7, g * 8 + 14, g * 8 + 14);
      c.fillStyle = '#f4dcb0'; c.font = `40px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < 8; i++) { const f = 'abcdefgh'[flip ? 7 - i : i], r = `${flip ? i + 1 : 8 - i}`; c.fillText(f, m + (i + 0.5) * g, w - 40); c.fillText(r, 40, m + (i + 0.5) * g); c.fillText(r, w - 40, m + (i + 0.5) * g); }
    });
    this.group.add(slab(7.0, 0.3, 7.0, top, '#8a5030', 'walnut', 0.35));
  }
  private C = 0.7473;
  pos(i: number) { const k = this.flip ? 63 - i : i; return V(((k % 8) - 3.5) * this.C, 0.3, ((k >> 3) - 3.5) * this.C); }
  cell(x: number, z: number) { const X = Math.floor(x / this.C + 4), Y = Math.floor(z / this.C + 4); if (X < 0 || Y < 0 || X > 7 || Y > 7) return null; const k = Y * 8 + X; return this.flip ? 63 - k : k; }
  private top = false;
  private dress = (o: THREE.Object3D) => { o.children[0].visible = !this.top; o.children[1].visible = this.top; };
  make(k: number) {
    const o = new THREE.Group(), man = sculpt(`cm${Math.abs(k)}`, k > 0 ? '#f2dfb8' : '#33241c', 0.93), coin = new THREE.Group(), face = mesh(new THREE.CircleGeometry(0.325, 48).rotateX(LIE), new THREE.MeshStandardMaterial({ map: badge(k), roughness: 0.5 }), 0, 0.122, 0);
    man.rotation.y = (k > 0) === !this.flip ? 0 : Math.PI; coin.add(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 48), gloss(k > 0 ? '#e8d2a0' : '#1c1410', 0.4), 0, 0.06, 0), face); o.add(man, coin); this.dress(o); return o;
  }
  worth(k: number) { return WORTH[Math.abs(k)]; }
  override tick(_t: number, cam?: THREE.Camera) {
    if (!cam) return; const up = -cam.getWorldDirection(this.look).y, top = up > (this.top ? 0.93 : 0.955); if (top === this.top) return; // 경계에서 깜빡이지 않게 문턱을 둘로 둔다
    this.top = top; this.all().forEach(this.dress);
  }
  private look = V(0, 0, 0);
  moves() { return this.legal; }
  protected canMove(v: ChessState) { return !v.over; }
  gravePos(k: number, _n: number, p: number) { const near = (p === 0) === this.flip; return V((near ? 1 : -1) * (3.88 + (k % 2) * 0.4), 0.01, (near ? 1 : -1) * (2.9 - Math.floor(k / 2) * 0.42)); }
  protected override onView(v: ChessState) { this.legal = v.over ? [] : chessMoves(v); this.warn.visible = v.check; if (v.check) this.warn.position.copy(this.pos(v.b.indexOf(v.turn ? -6 : 6))).y += 0.02; }
}

// ── 장기 ─────────────────────────────────────
const GLYPH = [['', '卒', '士', '象', '馬', '包', '車', '楚'], ['', '兵', '士', '象', '馬', '包', '車', '漢']], TONE = ['#0a5a32', '#b81410'];
const SIZE = [0, 0.265, 0.265, 0.32, 0.32, 0.32, 0.32, 0.385];
/** 장기 말의 한자를 그린다 */
export function hanja(c: Ctx, side: number, kind: number, x: number, y: number, s: number) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fill(new Path2D(HANJA[GLYPH[side][kind]])); c.restore(); }
const tileTop = (side: number, kind: number) => drawn(`janggi${side}${kind}`, 256, 256, (c, w) => {
  c.fillStyle = '#fbeccb'; c.fillRect(0, 0, w, w); c.globalAlpha = 0.16; c.drawImage(image('tex/oak'), 0, 0, w, w); c.globalAlpha = 1; c.strokeStyle = TONE[side]; c.lineWidth = 8;
  c.beginPath(); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; c.lineTo(w / 2 + Math.cos(a) * 109, w / 2 + Math.sin(a) * 109); } c.closePath(); c.stroke();
  c.fillStyle = 'rgba(70,40,10,.35)'; hanja(c, side, kind, w / 2 + 2, w / 2 + 3, 142); c.fillStyle = TONE[side]; hanja(c, side, kind, w / 2, w / 2, 142);
});
export class JanggiView extends DuelView<JanggiState> {
  private legal: { from: number; to: number }[] = [];
  private CX = 0.76; private CY = 0.7;
  constructor(s: Snap, send: Send) {
    super(s, send);
    this.frame = { half: 4.45, tilt: 0.52, lookY: 0.2 }; this.mySpot = V(-1.6, 0, 4.9); this.zone = [3.6, -3.7, 3.7];
    const W = 7.0, D = 7.1, top = canvasTexture(1200, Math.round((1200 * D) / W), (c, w, h) => {
      wood(c, w, h, '#e8a854'); const k = w / W, X = (i: number) => w / 2 + (i - 4) * this.CX * k, Y = (i: number) => h / 2 + (i - 4.5) * this.CY * k;
      c.strokeStyle = '#3a2208'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i < 9; i++) { c.moveTo(X(i), Y(0)); c.lineTo(X(i), Y(9)); } for (let i = 0; i < 10; i++) { c.moveTo(X(0), Y(i)); c.lineTo(X(8), Y(i)); }
      for (const y of [0, 7]) { c.moveTo(X(3), Y(y)); c.lineTo(X(5), Y(y + 2)); c.moveTo(X(5), Y(y)); c.lineTo(X(3), Y(y + 2)); } c.stroke();
      c.lineWidth = 7; c.strokeRect(X(0) - 9, Y(0) - 9, X(8) - X(0) + 18, Y(9) - Y(0) + 18);
      c.lineWidth = 4; for (const [i, j] of [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]]) { c.beginPath(); c.moveTo(X(i) - 9, Y(j) - 9); c.lineTo(X(i) + 9, Y(j) + 9); c.moveTo(X(i) + 9, Y(j) - 9); c.lineTo(X(i) - 9, Y(j) + 9); c.stroke(); }
    });
    this.group.add(slab(W, 0.42, D, top, '#d89a4c'));
  }
  pos(i: number) { const k = this.flip ? 89 - i : i; return V(((k % 9) - 4) * this.CX, 0.42, (Math.floor(k / 9) - 4.5) * this.CY); }
  cell(x: number, z: number) { const X = Math.round(x / this.CX + 4), Y = Math.round(z / this.CY + 4.5); if (X < 0 || Y < 0 || X > 8 || Y > 9) return null; const k = Y * 9 + X; return this.flip ? 89 - k : k; }
  make(k: number) {
    const kind = Math.abs(k), side = k > 0 ? 0 : 1, r = SIZE[kind], h = kind === 7 ? 0.2 : kind < 3 ? 0.14 : 0.17, body = surface('oak', { color: '#fff0cc', repeat: 0.5, rough: 0.4 });
    // 위아래가 살짝 좁은 팔각 나무 말
    const cut = Math.PI / 8, m = mesh(new THREE.LatheGeometry([[0, 0], [r * 0.93, 0], [r, h * 0.22], [r, h * 0.78], [r * 0.93, h]].map(([x, y]) => new THREE.Vector2(x, y)), 8, cut).toNonIndexed(), body); m.geometry.computeVertexNormals();
    const t = mesh(new THREE.CircleGeometry(r * 0.93, 8, cut).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tileTop(side, kind), roughness: 0.45 }), 0, h + 0.001, 0), g = new THREE.Group();
    g.add(m, t); return g; // 글자는 언제나 내 쪽에서 바로 보이게 둔다
  }
  moves() { return this.legal; }
  worth(k: number) { return JANGGI_WORTH[Math.abs(k)]; }
  protected canMove(v: JanggiState) { return !v.over && v.phase === 'play'; }
  gravePos(k: number, _n: number, p: number) { const near = (p === 0) === this.flip; return V((near ? 1 : -1) * (3.86 + (k % 2) * 0.46), 0.01, (near ? 1 : -1) * (3.0 - Math.floor(k / 2) * 0.46)); }
  protected override onView(v: JanggiState) { this.legal = v.over || v.phase === 'setup' ? [] : janggiMoves(v); this.warn.visible = v.check; if (v.check) this.warn.position.copy(this.pos(v.b.indexOf(v.turn ? -7 : 7))).y += 0.02; }
}

// ── 바둑 ─────────────────────────────────────
const BLACK = '#0c101c', WHITE = '#fffdf6';
const goBoard = (w: number, lines: number, cell: number) => canvasTexture(1500, 1500, (c, W) => {
  wood(c, W, W, '#ffcf78'); const k = W / w, P = (i: number) => W / 2 + (i - (lines - 1) / 2) * cell * k; c.strokeStyle = '#33220c'; c.lineWidth = lines > 15 ? 2.4 : 3.4; c.beginPath();
  for (let i = 0; i < lines; i++) { c.moveTo(P(i), P(0)); c.lineTo(P(i), P(lines - 1)); c.moveTo(P(0), P(i)); c.lineTo(P(lines - 1), P(i)); } c.stroke();
  c.fillStyle = '#33220c'; const a = lines === 9 ? 2 : 3, z = lines - 1 - a, m = (lines - 1) / 2; for (const [x, y] of [[a, a], [a, z], [z, a], [z, z], [m, m], ...(lines > 15 ? [[a, m], [m, a], [z, m], [m, z]] : [])]) { c.beginPath(); c.arc(P(x), P(y), 9, 0, 7); c.fill(); }
});
const MID = (N - 1) / 2;
export class BadukView extends GameView {
  private C = 0.352; private stones = new Map<number, { m: THREE.Mesh; c: number }>(); private lands: THREE.Object3D[] = [];
  private pads = [BLACK, WHITE].map((c, k) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.352, 0.352).rotateX(LIE), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: k ? 0.62 : 0.5, depthWrite: false }), N * N); m.count = 0; return m; });
  private bits = [BLACK, WHITE].map((c) => { const m = new THREE.InstancedMesh(rbox(0.15, 0.05, 0.15, 0.015), gloss(c, 0.4), N * N); m.count = 0; m.castShadow = true; return m; });
  private geo = new THREE.SphereGeometry(0.168, 24, 14).scale(1, 0.42, 1); private mark = ring(0.07, '#e4483b');
  private ghost = [BLACK, WHITE].map((c) => { const m = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.6 })); m.visible = false; return m; });
  private stop: () => void; private lids: THREE.Mesh[][] = [[], []]; private lid: THREE.Vector3[] = [];
  constructor(s: Snap, send: Send) {
    super(s, send);
    this.frame = { half: 4.4, tilt: 0.55, lookY: 0.2 }; this.mySpot = V(-1.6, 0, 4.6); this.zone = [3.5, -3.5, 3.5];
    this.group.add(slab(6.8, 0.5, 6.8, goBoard(6.8, N, this.C), '#e0a552'), this.mark, ...this.ghost, ...this.pads, ...this.bits); for (const m of [...this.pads, ...this.bits]) m.frustumCulled = false; this.mark.visible = false;
    [BLACK, WHITE].forEach((c, i) => { // 돌통과, 따낸 돌을 담는 뚜껑
      const d = i === this.base ? 1 : -1, bowl = mesh(turnedSmooth([[0.3, -0.26], [0.42, -0.25], [0.62, -0.05], [0.68, 0.14], [0.62, 0.27], [0.55, 0.27], [0.56, 0.16], [0, 0.12]], 48, 60), surface('walnut', { repeat: 2, rough: 0.3 }), d * 4.2, 0.26, d * 2.3); bowl.scale.setScalar(0.86);
      for (let k = 0; k < 12; k++) { const st = mesh(this.geo, gloss(c, 0.3), Math.cos(k * 2.4) * 0.11 * Math.sqrt(k), 0.25 + (k % 3) * 0.06, Math.sin(k * 2.4) * 0.11 * Math.sqrt(k)); st.scale.setScalar(1.3); bowl.add(st); }
      const lid = mesh(turnedSmooth([[0, 0.02], [0.4, 0.03], [0.5, 0.1], [0.52, 0.16], [0.57, 0.16], [0.56, 0.04], [0.4, 0], [0, 0]], 40, 40), surface('walnut', { repeat: 2, rough: 0.3, double: true }), d * 4.2, 0.01, d * 0.95); this.lid[i] = lid.position.clone();
      this.group.add(bowl, lid);
    });
    this.stop = effect(() => { const i = omokGhost.value; this.ghost.forEach((g, k) => { g.visible = i !== null && k === this.snap.mySeat && this.mine; if (i !== null) g.position.copy(this.pos(i)); }); });
  }
  private pos(i: number) { return V(((i % N) - MID) * this.C, 0.56, (Math.floor(i / N) - MID) * this.C); }
  private at9(h: THREE.Intersection) { const x = Math.round(h.point.x / this.C + MID), y = Math.round(h.point.z / this.C + MID); return x < 0 || y < 0 || x >= N || y >= N ? null : y * N + x; }
  update(s: Snap, first: boolean) {
    this.snap = s; const v = s.view as BadukState;
    for (const [i, q] of this.stones) if (v.b[i] !== q.c) { this.stones.delete(i); if (first) q.m.removeFromParent(); else moveTo(q.m, this.lid[2 - q.c].clone().setY(0.5), 420, { arc: 0.8, scale: 1, delay: 260, done: () => q.m.removeFromParent() }); }
    v.b.forEach((c, i) => { if (!c || this.stones.has(i)) return; const m = mesh(this.geo, gloss(c === 1 ? BLACK : WHITE, 0.3)), p = this.pos(i); m.position.copy(p); this.stones.set(i, { m, c }); this.group.add(m); if (!first) { m.position.y += 1.5; moveTo(m, p, 240, { ease: (t) => t * t, done: sfx.stone }); } });
    v.caught.forEach((n, p) => { const l = this.lids[p]; while (l.length > n) l.pop()!.removeFromParent(); while (l.length < n) { const k = l.length, m = mesh(this.geo, gloss(p ? BLACK : WHITE, 0.3)); m.scale.setScalar(1.1); m.position.copy(this.lid[p]).add(V(Math.cos(k * 2.4) * 0.1 * Math.sqrt(k % 12), 0.1 + Math.floor(k / 12) * 0.14 + (k % 2) * 0.03, Math.sin(k * 2.4) * 0.1 * Math.sqrt(k % 12))); l.push(m); this.group.add(m); } });
    this.mark.visible = v.last !== null && !v.over && !v.mark; if (v.last !== null) this.mark.position.copy(this.pos(v.last)).y += 0.075;
    // 끝나면 집을 흑백으로 칠하고 덩어리마다 몇 집인지 적는다. 죽은 돌은 흐리게 한다
    this.lands.forEach((o) => { o.removeFromParent(); (o.userData.free as () => void)(); }); this.lands = [];
    const end = !!v.mark || v.over === 'count', n = [0, 0], M = new THREE.Matrix4(), dead = new Set(end ? v.dead : []);
    for (const [i, q] of this.stones) { const gone = dead.has(i), old = q.m.userData.gone as boolean | undefined; if (gone !== !!old) { q.m.userData.gone = gone; q.m.material = gone ? new THREE.MeshStandardMaterial({ color: q.c === 1 ? '#3a4050' : '#e0dccf', transparent: true, opacity: 0.45 }) : gloss(q.c === 1 ? BLACK : WHITE, 0.3); q.m.castShadow = !gone; } }
    if (end) {
      v.own.forEach((o, i) => { if (!o) return; const p = this.pos(i), k = o - 1; this.pads[k].setMatrixAt(n[k], M.makeTranslation(p.x, 0.508, p.z)); this.bits[k].setMatrixAt(n[k]++, M.makeTranslation(p.x, dead.has(i) ? 0.66 : 0.53, p.z)); });
      for (const { c, at } of lands(v.own, v.b, v.dead)) {
        if (at.length < 4) continue; const cx = at.reduce((t, i) => t + (i % N), 0) / at.length, cy = at.reduce((t, i) => t + Math.floor(i / N), 0) / at.length, far = (i: number) => Math.hypot((i % N) - cx, Math.floor(i / N) - cy), i = at.reduce((a, q) => (far(q) < far(a) ? q : a));
        const o = plaque('', 0.86, 0.36, (x, W, H) => { x.fillStyle = c === 1 ? '#10141f' : '#fffdf6'; x.fillRect(0, 0, W, H); x.strokeStyle = c === 1 ? '#ffd76a' : '#a8782c'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); label(x, `${at.length}집`, W / 2, H / 2 + 2, 54, c === 1 ? '#fff' : '#10141f'); })();
        o.rotation.x = LIE; o.position.copy(this.pos(i)).y = 0.8; this.lands.push(o); this.group.add(o);
      }
    }
    [this.pads, this.bits].forEach((l) => l.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }));
    omokGhost.value = null;
  }
  private ok(h: THREE.Intersection | null) { const i = h && this.mine ? this.at9(h) : null, v = this.snap.view as BadukState; if (v.mark) return i !== null && v.b[i] ? i : null; return i !== null && canPut(this.snap.view, i, this.snap.mySeat!) ? i : null; }
  override hover(h: THREE.Intersection | null) { omokGhost.value = (this.snap.view as BadukState).mark ? null : this.ok(h); }
  override usable(h: THREE.Intersection) { return this.ok(h) !== null; }
  override tap(h: THREE.Intersection, touch: boolean) {
    const i = this.ok(h); if (i === null) return false;
    if ((this.snap.view as BadukState).mark) this.send({ t: 'mark', at: i }); else if (touch && omokGhost.value !== i) omokGhost.value = i; else this.send({ t: 'put', at: i });
    return true;
  }
  dispose() { this.stop(); }
}

// ── 윷놀이 ────────────────────────────────────
const YB = 2.08, YZ = -1.12; // 말판 절반 길이와 가운데 z
/** 말판 29자리. 오른쪽 아래가 참먹이이고 시계 반대 방향으로 돈다 */
export function yutSpot(i: number): [number, number] {
  if (i < 5) return [YB, YB - (i * YB * 2) / 5]; if (i < 10) return [YB - ((i - 5) * YB * 2) / 5, -YB]; if (i < 15) return [-YB, -YB + ((i - 10) * YB * 2) / 5]; if (i < 20) return [-YB + ((i - 15) * YB * 2) / 5, YB];
  const t = YB / 3; if (i === 22) return [0, 0]; if (i === 20 || i === 21) { const d = YB - (i - 19) * t; return [d, -d]; } if (i === 23 || i === 24) { const d = (i - 22) * t; return [-d, d]; }
  if (i === 25 || i === 26) { const d = YB - (i - 24) * t; return [-d, -d]; } const d = (i - 26) * t; return [d, d];
}
const yutBoard = () => drawn('yutboard', 1100, 1100, (c, w) => {
  c.fillStyle = '#f6ecd2'; c.fillRect(0, 0, w, w); c.globalAlpha = 0.18; c.drawImage(image('tex/plaster'), 0, 0, w, w); c.globalAlpha = 1;
  const k = w / 5.4, P = (i: number) => yutSpot(i).map((q) => w / 2 + q * k) as [number, number];
  c.strokeStyle = '#b8201c'; c.lineWidth = 10; c.strokeRect(26, 26, w - 52, w - 52); c.strokeStyle = '#1c4a9a'; c.lineWidth = 4; c.strokeRect(42, 42, w - 84, w - 84);
  c.strokeStyle = '#3a2c1c'; c.lineWidth = 6; c.beginPath(); for (const [a, b] of [[0, 5], [5, 10], [10, 15], [15, 0], [5, 15], [10, 0]]) { c.moveTo(...P(a)); c.lineTo(...P(b)); } c.stroke();
  for (let i = 0; i < 29; i++) { const [x, y] = P(i), big = i % 5 === 0 && i < 20 || i === 22, r = big ? 50 : 32; c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = big ? 9 : 6; c.strokeStyle = i === 0 ? '#b8201c' : big ? '#1c4a9a' : '#3a2c1c'; c.stroke(); if (big) { c.lineWidth = 4; c.beginPath(); c.arc(x, y, r - 13, 0, 7); c.stroke(); } }
  c.fillStyle = '#b8201c'; c.font = `40px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const [x, y] = P(0); c.fillText('출발', x, y + 2);
});
let stickGeo: THREE.BufferGeometry[] | null = null;
/** 반달 모양으로 깎은 윷가락. 평평한 배가 +y */
function makeStick(back: boolean) {
  const L = 1.5, r = 0.135;
  if (!stickGeo) {
    const slim = (g: THREE.BufferGeometry) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.abs(p.getX(i)) / (L / 2), s = 1 - 0.3 * t ** 5; p.setXYZ(i, p.getX(i), p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; };
    stickGeo = [slim(new THREE.CylinderGeometry(r, r, L, 24, 20, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2)), slim(new THREE.PlaneGeometry(L, r * 2, 20, 1).rotateX(-Math.PI / 2))];
    // 둥근 등이 아래를 보게
    stickGeo[0].computeBoundingBox(); if (stickGeo[0].boundingBox!.max.y > 0.05) stickGeo[0].rotateX(Math.PI);
  }
  const bark = drawn('yutback', 512, 128, (c, w, h) => { wood(c, w, h, '#b06a34', 'walnut'); c.strokeStyle = '#3a1c08'; c.lineWidth = 9; c.lineCap = 'round'; for (const x of [0.32, 0.5, 0.68]) for (const y of [0.25, 0.75]) { const X = x * w, Y = y * h; c.beginPath(); c.moveTo(X - 14, Y - 14); c.lineTo(X + 14, Y + 14); c.moveTo(X + 14, Y - 14); c.lineTo(X - 14, Y + 14); c.stroke(); } });
  const belly = drawn(`yutflat${back}`, 512, 92, (c, w, h) => { wood(c, w, h, '#ffe6b8'); if (back) { c.strokeStyle = c.fillStyle = '#c01c14'; c.lineWidth = 9; c.beginPath(); c.moveTo(w * 0.62, h / 2); c.lineTo(w * 0.4, h / 2); c.stroke(); c.beginPath(); c.moveTo(w * 0.34, h / 2); c.lineTo(w * 0.42, h * 0.24); c.lineTo(w * 0.42, h * 0.76); c.fill(); } });
  const g = new THREE.Group(); g.add(mesh(stickGeo[0], new THREE.MeshStandardMaterial({ map: bark, roughness: 0.5, side: THREE.DoubleSide })), mesh(stickGeo[1], new THREE.MeshStandardMaterial({ map: belly, roughness: 0.55 }))); return g;
}
/** 지금 고른 윷 결과와 말. 움직일 말이 하나뿐이면 저절로 골라 준다 */
export function yutPick(v: YutState, seat: number, s: { k?: number; mal?: number } | null) { let k = Math.max(0, Math.min(s?.k ?? 0, v.pool.length - 1)); if (!movable(v, seat, k).length) k = Math.max(0, v.pool.findIndex((_, i) => movable(v, seat, i).length > 0)); const can = movable(v, seat, k), groups = can.filter((i) => stack(v, seat, i)[0] === i); return { k, can, mal: s?.mal !== undefined && can.includes(s.mal) ? s.mal : groups.length === 1 ? groups[0] : undefined }; }
export class YutTable extends TableView<YutState> {
  private sticks = [0, 1, 2, 3].map((k) => { const g = makeStick(k === 0); g.scale.setScalar(0.92); return g; }); private seen = -1; private aim: THREE.Object3D[] = [];
  constructor(s: Snap, send: Send) {
    super(s, send);
    this.frame = { half: 4.95, tilt: 0.62, lookY: 0.2 }; this.mySpot = V(-3.55, 0, 3.7); this.zone = [2.9, -3.9, 1.6];
    const cloth = canvasTexture(900, 480, (c, w, h) => { c.fillStyle = '#d8b878'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,80,30,.35)'; c.lineWidth = 2; for (let x = 0; x < w; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.strokeStyle = 'rgba(255,240,200,.35)'; for (let y = 0; y < h; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = '#7a2418'; c.lineWidth = 30; c.strokeRect(0, 0, w, h); });
    this.group.add(slab(5.4, 0.12, 5.4, yutBoard(), '#c08a4a').translateZ(YZ), mesh(rbox(4.6, 0.06, 2.0, 0.02), new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.95 }), 0, 0.03, 2.74), ...this.sticks);
  }
  private rest(k: number, flat: boolean, seed: number) { const j = (n: number) => { const x = Math.sin(seed * 12.9 + k * 78.2 + n * 37.7) * 43758.5; return x - Math.floor(x) - 0.5; }; return { p: V((k % 2 ? 0.86 : -0.86) + j(1) * 0.3, flat ? 0.06 + 0.128 : 0.075, 2.42 + Math.floor(k / 2) * 0.62 + j(2) * 0.12), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(flat ? 0 : Math.PI, j(3) * 0.75, 0, 'YXZ')) }; }
  protected override onState(v: YutState, first: boolean) {
    if (this.seen === v.thrown && !first) return;
    const toss = !first && v.thrown > this.seen; this.seen = v.thrown;
    this.sticks.forEach((o, k) => {
      const { p, q } = this.rest(k, v.sticks[k], v.thrown); cancel(o);
      if (!toss) { o.position.copy(p); o.quaternion.copy(q); return; }
      const p0 = this.at(v.by, 3.6, 0.6).add(V((k - 1.5) * 0.2, 0, 0)), spin = V(Math.cos(k * 2.1 + v.thrown), 0.35, Math.sin(k * 1.7)).normalize(), turns = (2 + (k % 2)) * Math.PI * 2;
      busy.value = true;
      tween(o, 950 + k * 40, (t) => { o.position.lerpVectors(p0, p, t); o.position.y += Math.sin(Math.min(1, t * 1.12) * Math.PI) * 2.1 * (t < 0.9 ? 1 : 0) + (t > 0.9 ? Math.sin((t - 0.9) * 10 * Math.PI) * 0.1 : 0); o.quaternion.setFromAxisAngle(spin, (1 - Math.min(1, t * 1.1)) * turns).multiply(q); }, { ease: (t) => t, done: k === 3 ? () => { busy.value = false; } : sfx.chip });
    });
    if (toss) { sfx.dice(); setTimeout(() => (busy.value = false), 1400); }
  }
  private place(at: number): P3 { const [x, z] = yutSpot(at); return [x, 0.12, YZ + z]; }
  /** 기다리는 말과 난 말의 자리 */
  private yard(seat: number, k: number, done: boolean): P3 { const n = this.snap.seats.length, a = Math.round((this.angle(seat) / (Math.PI * 2)) * n); if (a === 0) return [(done ? -1.5 : 0.9) + k * 0.5, 0, 4.45]; const side = n === 2 ? 0 : a === 1 ? -1 : a === n - 1 ? 1 : 0; return side ? [side * (3.2 + (k % 2) * 0.5), 0, (done ? 0.95 : -1.5) + Math.floor(k / 2) * 0.55] : [(done ? -2.45 : 0.85) + k * 0.5, 0, -4.25]; }
  layout(v: YutState): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, { k, mal: picked, can } = this.my && v.phase === 'move' ? yutPick(v, me!, sel.value) : { k: 0, mal: undefined, can: [] as number[] };
    v.mals.forEach((ms, p) => { let h = 0, d = 0; ms.forEach((m, i) => {
      let pos: P3, scale = 0.8;
      if (m.at === HOME) pos = this.yard(p, h++, false); else if (m.at === OUT) { pos = this.yard(p, d++, true); scale = 0.62; }
      else { const same = ms.flatMap((q, j) => (q.at === m.at ? [j] : [])), j = same.indexOf(i), [x, y, z] = this.place(m.at), n = same.length; pos = [x + (n > 1 ? ((j % 2) - 0.5) * 0.34 : 0), y, z + (n > 2 ? (Math.floor(j / 2) - 0.5) * 0.34 : 0)]; if (n > 1) scale = 0.66; }
      const grp = can.length ? stack(v, p, i) : [i], ok = p === me && grp.some((q) => can.includes(q)), lead = ok ? grp.find((q) => can.includes(q))! : i, l = v.last;
      const mv = l && l.seat === p && l.ids.includes(i) && m.at !== HOME, path = mv ? l.path.filter((q) => q !== OUT).map((q) => this.place(q)) : undefined;
      if (path) { if (m.at === OUT) path.push(pos); else path[path.length - 1] = pos; }
      const color = this.color(p);
      out.push({ id: `m${p}-${i}`, look: color, make: () => { const o = sculpt('cm2', color); o.rotation.y = -0.5; const g = new THREE.Group(); g.add(o); g.userData.size = [0.26, 0.26, 'ring']; return g; }, pos, scale, path, lit: ok && (picked === undefined || grp.includes(picked)) && LIT, tap: ok ? () => (sel.value = { k, mal: lead }) : undefined });
    }); });
    if (picked !== undefined && can.includes(picked)) { const r = route(v.mals[me!][picked], v.pool[k]), to = r[r.length - 1], pos: P3 = to === OUT ? [YB + 0.75, 0.05, YZ + YB + 0.1] : this.place(to); out.push({ id: `aim${to}`, look: 'aim', still: true, pos: [pos[0], pos[1] + 0.02, pos[2]], make: () => { const g = new THREE.Group(); g.add(ring(0.27, '#ff4a3a'), spot(0.2, '#ff8a5a')); return g; }, tap: () => this.act({ t: 'move', mal: picked, k }) }); }
    return out;
  }
}

// ── 알까기 ────────────────────────────────────
export const FLICK_HEX = ['#0c101c', '#fffdf6', '#d8301c', '#1c55c8'];
export class FlickView extends GameView {
  private S = 1.08; private stones: THREE.Mesh[] = []; private seen = -1; private arrow = new THREE.Group(); private pick = ring(0.3, '#ffcf2e'); private stop: () => void; private pull: { i: number } | null = null; private turn = 0;
  constructor(s: Snap, send: Send) {
    super(s, send);
    const n = s.seats.length; this.turn = n === 2 ? (this.base ? Math.PI : 0) : n === 3 ? [0, 1, 2][this.base] * (Math.PI / 2) : this.base * (Math.PI / 2);
    this.frame = { half: s.seats.length > 2 ? 5.9 : 3.9, tilt: 0.6, lookY: 0.2 }; this.mySpot = V(-1.8, 0, 4.7); this.zone = [3.5, -3.5, 3.5];
    this.group.add(slab(HALF * 2 * this.S, 0.5, HALF * 2 * this.S, goBoard(HALF * 2 * this.S, 19, 0.335), '#e0a552'));
    const geo = new THREE.SphereGeometry(R * this.S, 32, 18).scale(1, 0.5, 1);
    for (const q of (s.view as FlickState).stones) { const m = mesh(geo, gloss(FLICK_HEX[q.seat], 0.28)); this.stones.push(m); this.group.add(m); }
    const mat = new THREE.MeshBasicMaterial({ color: '#ff4a2a' }); this.arrow.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 1).translate(0, 0, 0.5), mat), new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 20).rotateX(Math.PI / 2), mat)); this.arrow.visible = this.pick.visible = false; this.group.add(this.arrow, this.pick);
    this.stop = effect(() => { const q = sel.value as FlickSel | null; untracked(() => this.aim(q)); });
  }
  /** 판 좌표를 화면 좌표로. 내 돌이 늘 앞쪽에 온다 */
  private out(x: number, z: number, y = 0.5 + R * 0.5 * this.S) { return V(x * this.S, y, z * this.S).applyAxisAngle(V(0, 1, 0), this.turn); }
  private back(p: THREE.Vector3) { const q = p.clone().applyAxisAngle(V(0, 1, 0), -this.turn); return [q.x / this.S, q.z / this.S] as const; }
  private aim(q: FlickSel | null) {
    const v = this.snap.view as FlickState, s = q && this.mine ? v.stones[q.i] : null; this.pick.visible = !!s; this.arrow.visible = !!s && !!(q!.dx || q!.dz); if (!s) return;
    this.pick.position.copy(this.out(s.x, s.z, 0.53)); if (!this.arrow.visible) return;
    const p = this.out(s.x, s.z, 0.72), d = V(q!.dx, 0, q!.dz).applyAxisAngle(V(0, 1, 0), this.turn), len = 0.5 + q!.p * 1.9; this.arrow.position.copy(p); this.arrow.rotation.y = Math.atan2(d.x, d.z); this.arrow.children[0].scale.z = len; this.arrow.children[1].position.z = len + 0.1;
  }
  update(s: Snap, first: boolean) {
    this.snap = s; const v = s.view as FlickState, set = (o: THREE.Mesh, q: { x: number; z: number; out: boolean }) => { o.visible = !q.out; o.position.copy(this.out(q.x, q.z)); };
    this.pull = null; this.aim(sel.value);
    if (v.count === this.seen && !first) return;
    const play = !first && v.count > this.seen && !!v.shot; this.seen = v.count; cancel(this);
    if (!play) { this.stones.forEach((o, i) => set(o, v.stones[i])); return; }
    // 서버와 똑같은 계산을 다시 돌려 한 걸음씩 보여 준다
    const N = v.stones.length, at: Float32Array[] = [], hits: number[] = [], gone = Array(N).fill(-1) as number[], drift: THREE.Vector3[] = [];
    roll(v.before, v.shot!, (q, h) => { const f = new Float32Array(N * 2); q.forEach((x, i) => { f[i * 2] = x.x; f[i * 2 + 1] = x.z; if (x.out && !v.before[i].out && gone[i] < 0) { gone[i] = at.length; const p = at[at.length - 1]; drift[i] = p ? this.out(x.x - p[i * 2], x.z - p[i * 2 + 1], 0) : V(0, 0, 0); } }); at.push(f); if (h) hits.push(at.length - 1); });
    let last = -1; const total = at.length + 70; busy.value = true;
    tween(this, (total / 120) * 1000, (t) => {
      const k = Math.min(at.length - 1, Math.floor(t * total)), f = at[k];
      this.stones.forEach((o, i) => {
        if (v.before[i].out) { o.visible = false; return; } o.visible = true; o.position.copy(this.out(f[i * 2], f[i * 2 + 1]));
        if (gone[i] >= 0 && t * total > gone[i]) { const q = t * total - gone[i], y = Math.max(0.1, o.position.y - (q / 120) ** 2 * 9); o.position.add(drift[i].clone().multiplyScalar(Math.min(q, 34) * 0.8)); o.position.y = y; o.rotation.x = q * 0.09 * (y > 0.11 ? 1 : 0); if (q > 60) o.visible = false; }
      });
      while (hits.length && hits[0] <= k) { const h = hits.shift()!; if (h > last + 3) { sfx.stone(); last = h; } }
    }, { ease: (t) => t, done: () => { this.stones.forEach((o, i) => { o.rotation.x = 0; set(o, v.stones[i]); }); busy.value = false; } });
    setTimeout(() => { busy.value = false; }, (total / 120) * 1000 + 300);
  }
  private mineAt(p: THREE.Vector3) { const v = this.snap.view as FlickState, [x, z] = this.back(p); let best = -1, d = 0.45; v.stones.forEach((q, i) => { if (q.out || q.seat !== this.snap.mySeat) return; const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; best = i; } }); return best; }
  override usable(h: THREE.Intersection) { return this.mine && !busy.value && this.mineAt(h.point) >= 0; }
  /** 돌을 잡고 뒤로 당겼다 놓으면 튕긴다 */
  grab(h: THREE.Intersection) { if (!this.mine || busy.value) return false; const i = this.mineAt(h.point); if (i < 0) return false; this.pull = { i }; return true; }
  drag(p: THREE.Vector3) { if (!this.pull) return; const s = (this.snap.view as FlickState).stones[this.pull.i], [x, z] = this.back(p), dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz); sel.value = d < 0.25 ? { i: this.pull.i, dx: 0, dz: 0, p: 0.7 } : { i: this.pull.i, dx: dx / d, dz: dz / d, p: Math.min(1, (d - 0.2) / 2) }; }
  release(moved: boolean) { const q = sel.value as FlickSel | null, on = this.pull; this.pull = null; if (!on || !moved) return; if (q && (q.dx || q.dz) && q.p > 0.06) { sel.value = null; this.send({ t: 'flick', i: q.i, dx: q.dx * q.p, dz: q.dz * q.p }); } }
  override tap(h: THREE.Intersection) {
    if (!this.mine || busy.value) return false;
    const i = this.mineAt(h.point), q = sel.value as FlickSel | null; sfx.step();
    if (i >= 0) { sel.value = q?.i === i ? null : { i, dx: 0, dz: 0, p: 0.7 }; return true; }
    if (!q) return false;
    const s = (this.snap.view as FlickState).stones[q.i], [x, z] = this.back(h.point), d = Math.hypot(x - s.x, z - s.z); if (d < 0.1) return false;
    sel.value = { ...q, dx: (x - s.x) / d, dz: (z - s.z) / d }; return true;
  }
  dispose() { this.stop(); cancel(this); busy.value = false; }
}
export interface FlickSel { i: number; dx: number; dz: number; p: number }

// ── 도둑잡기 ───────────────────────────────────
export class ThiefTable extends TableView<ThiefView> {
  constructor(s: Snap, send: Send) {
    super(s, send);
    this.frame = { half: 5.2, tilt: 0.7, lookY: 0.2 }; this.mySpot = V(-4.3, 0, 3.6);
    this.group.add(mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.04, 90), surface('velvet', { color: '#7a1c2c', repeat: 3, rough: 0.95 }), 0, 0.02, -0.4), mesh(new THREE.TorusGeometry(3.0, 0.035, 10, 100).rotateX(Math.PI / 2).scale(1, 0.12, 1), GOLD(), 0, 0.041, -0.4));
  }
  layout(v: ThiefView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = this.snap.seats.length, over = v.loser !== null, card = (c: number) => ({ look: `${c}`, make: () => { const g = makeCard(c === 52 ? 53 : c, true); g.userData.size = [0.92, 1.29]; return g; } });
    // 가운데: 뽑힐 사람의 패를 뒷면으로 펼친다
    const back = card(-1), spread = (k: number, m: number): Pick<Piece, 'pos' | 'rot' | 'scale'> => { const per = m > 9 ? Math.ceil(m / 2) : m, row = Math.floor(k / per), cnt = row ? m - per : per, gap = Math.min(0.98, 5.0 / cnt); return { pos: [((k % per) - (cnt - 1) / 2) * gap, 0.06 + (k % per) * 0.012, (m > 9 ? -1.0 : -0.2) + row * 1.05], rot: [LIE, 0, 0], scale: m > 9 ? 0.72 : 0.92 }; };
    v.counts.forEach((c, i) => {
      if (over && v.hands) { v.hands[i].forEach((q, k) => out.push({ id: `h${q}`, ...card(q), pos: [(k - (c - 1) / 2) * 1.0, 0.07, -0.4], rot: [LIE, 0, 0], scale: 1.25, lit: LIT })); return; }
      if (i === me) return;
      const show = i === v.from && me !== v.from; for (let k = 0; k < c; k++) { const lying = show ? spread(k, c) : (() => { const p = this.at(i, n > 6 ? (Math.cos(this.angle(i)) > 0.5 ? 3.5 : 4.0) : 4.15), a = this.angle(i), gap = Math.min(0.26, 1.7 / c), u = (k - (c - 1) / 2) * gap; return { pos: [p.x + Math.cos(a) * u, 0.05 + k * 0.012, p.z + Math.sin(a) * u] as P3, rot: [LIE, -a, 0] as P3, scale: 0.6 }; })(); out.push({ id: `b${i}-${k}`, ...back, ...lying, lit: show && this.my && sel.value?.at === k && LIT, tap: show && this.my ? () => (sel.value?.at === k ? this.act({ t: 'draw', at: k }) : (sel.value = { at: k })) : undefined }); }
    });
    if (me !== null && !over) v.hand.forEach((c, i) => out.push({ id: `h${c}`, ...card(c), ...this.fan(i, v.hand.length, v.last?.seat === me && v.last.card === c), from: [0, 0.4, -0.3], lit: v.last?.seat === me && v.last.card === c && '#ffb03a' }));
    // 버린 짝: 마지막 두 장만 앞면이 잘 보이게
    const top = v.pile.slice(-6); top.forEach((c, k) => { const fresh = k >= top.length - 2; out.push({ id: `p${c}`, ...card(c), pos: [(k % 2 ? 0.42 : -0.42) + (fresh ? 0 : ((c % 5) - 2) * 0.05), 0.05 + k * 0.012, -2.35], rot: [LIE, ((c % 7) - 3) * 0.05, 0], scale: 0.72, from: v.last ? this.near(v.last.seat, 3.6, 0, 0.6) : undefined }); });
    return out;
  }
}
