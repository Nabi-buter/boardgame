import * as THREE from 'three';
import { effect, untracked } from '@preact/signals';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { sfx } from '../../sound.ts';
import { rack, sel } from '../../state.ts';
import { image, texture } from '../assets.ts';
import { cardShape } from '../pieces.ts';
import { BODY, DISPLAY, FAN, INK, V, cancel, canvasTexture, ease, fanned, mesh, moveTo, moving, tween } from '../util.ts';
import type { Ctx } from '../util.ts';
import { GameView, findUp } from './view.ts';

export type P3 = [number, number, number];
/** 테이블 위 물건 하나. 게임은 '지금 있어야 할 물건 목록'만 돌려주고, 움직임은 여기서 이어 붙인다 */
export interface Piece {
  id: string;
  /** 생김새. 바뀌면 새로 만들어 제자리에서 바꿔 놓는다 */
  look: string;
  make: () => THREE.Object3D;
  pos: P3;
  rot?: P3;
  scale?: number;
  quat?: THREE.Quaternion;
  /** 처음 나타날 때 출발하는 곳 */
  from?: P3;
  /** 지나갈 칸들(마지막은 pos) */
  path?: P3[];
  delay?: number;
  tap?: () => void;
  lit?: string | false;
  dim?: boolean;
  /** 직접 굴리는 주사위 등, 움직임을 스스로 처리할 때 */
  still?: boolean;
}
interface Live { o: THREE.Object3D; spec: Piece; key: string; halo?: THREE.Mesh }
export const send1 = (send: (a: unknown) => void, a: unknown) => { sel.value = null; send(a); };

/** 물건 하나를 만들다 오류가 나도 나머지 판은 그린다 */
const build = (p: Piece) => { try { return p.make(); } catch (e) { console.error('물건 오류', p.id, e); return new THREE.Object3D(); } };

export abstract class TableView<S = any> extends GameView {
  protected live = new Map<string, Live>();
  private stop: () => void;
  private ready = false;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.stop = effect(() => { void sel.value; void rack.value; if (this.ready) untracked(() => this.sync(false)); });
  }
  protected get v(): S { return this.snap.view as S; }
  /** 내가 지금 할 일이 있는 상태 */
  protected get my() { return this.mine; }
  protected act(a: unknown) { send1(this.send, a); }
  abstract layout(v: S): Piece[];
  /** 물건 배치 말고 따로 할 연출 */
  protected onState(_v: S, _first: boolean): void {}
  update(s: GameSnapshot, first: boolean) { untracked(() => { this.snap = s; this.onState(s.view as S, first); this.ready = true; this.sync(first); }); }
  protected redraw() { if (this.ready) this.sync(false); }
  private sync(first: boolean) {
    const want = this.layout(this.v), ids = new Set(want.map((p) => p.id));
    let moved = 0;
    for (const p of want) {
      let l = this.live.get(p.id);
      const key = `${p.pos}|${p.rot ?? ''}|${p.scale ?? 1}`, scale = p.scale ?? 1, to = V(...p.pos), quat = p.quat ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0]), 'YXZ'));
      if (l && l.spec.look !== p.look) { // 뒤집히거나 바뀐 물건
        const o = build(p); o.position.copy(l.o.position); o.quaternion.copy(l.o.quaternion); o.scale.copy(l.o.scale); l.o.removeFromParent(); l.o.userData.free?.();
        // 가던 길에 모양이 바뀌면 새 물건이 마저 가야 한다
        const key0 = moving(l.o) || moving(l) ? '' : l.key; cancel(l.o); cancel(l);
        this.group.add(o); l = { o, spec: p, key: key0 }; this.live.set(p.id, l);
        if (!first && l.key === key && !p.still) tween(l, 320, (k) => { o.position.y = to.y + Math.sin(k * Math.PI) * 0.4; });
      }
      if (!l) {
        const o = build(p); this.group.add(o); l = { o, spec: p, key: '' }; this.live.set(p.id, l);
        if (first || !p.from) { o.position.copy(to); o.quaternion.copy(quat); o.scale.setScalar(scale); l.key = key; if (!first && !p.still) { o.scale.setScalar(0.01); moveTo(o, to, 320, { scale, ease: ease.back, delay: p.delay }); } }
        else { o.position.set(...p.from); o.quaternion.copy(quat); o.scale.setScalar(scale * 0.8); }
      }
      if (l.key !== key && p.still) { l.o.position.copy(to); l.o.quaternion.copy(quat); l.o.scale.setScalar(scale); }
      else if (l.key !== key) {
        moved++;
        if (first) { l.o.position.copy(to); l.o.quaternion.copy(quat); l.o.scale.setScalar(scale); }
        else if (p.path && p.path.length > 1) this.hop(l.o, p.path, p.delay ?? 0, scale, quat);
        else moveTo(l.o, to, 420, { quat, scale, arc: l.o.position.distanceTo(to) > 1.2 ? 0.7 : 0, delay: p.delay });
      }
      l.key = key; l.spec = p;
      l.o.userData.piece = p.id;
      this.light(l, p);
    }
    for (const [id, l] of this.live) if (!ids.has(id)) { this.live.delete(id); if (first || l.spec.still) { l.o.removeFromParent(); l.o.userData.free?.(); } else moveTo(l.o, l.o.position.clone().add(V(0, 0.4, 0)), 260, { scale: 0.01, done: () => { l.o.removeFromParent(); l.o.userData.free?.(); } }); }
    if (moved && !first) sfx.card();
  }
  private hop(o: THREE.Object3D, path: P3[], delay: number, scale: number, quat: THREE.Quaternion) {
    const s0 = o.scale.x, q0 = o.quaternion.clone();
    const p = [o.position.clone(), ...path.map((x) => V(...x))], n = p.length - 1;
    let last = 0;
    tween(o, Math.min(2200, 190 * n), (k) => {
      const f = Math.min(n - 1e-6, k * n), i = Math.floor(f), t = f - i;
      if (i !== last) { last = i; sfx.step(); }
      o.position.lerpVectors(p[i], p[i + 1], t); o.position.y += Math.sin(t * Math.PI) * Math.min(0.32, p[i].distanceTo(p[i + 1]));
      o.quaternion.slerpQuaternions(q0, quat, Math.min(1, f));
      o.scale.setScalar(s0 + (scale - s0) * k);
      if (k >= 1) o.position.copy(p[n]);
    }, { delay, ease: (t) => t });
  }
  private light(l: Live, p: Piece) {
    const size = l.o.userData.size as [number, number, string?] | undefined;
    if (p.lit && size) {
      if (!l.halo) { l.halo = new THREE.Mesh(haloGeo(size), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false })); const back = size[2]; if (back === 'ring') { l.halo.rotation.x = -Math.PI / 2; l.halo.position.y = 0.012; } else l.halo.position.z = -0.012; l.o.add(l.halo); }
      (l.halo.material as THREE.MeshBasicMaterial).color.set(p.lit); l.halo.visible = true;
    } else if (l.halo) l.halo.visible = false;
    const face = l.o.userData.face as THREE.MeshStandardMaterial | undefined;
    // 손에 든 카드는 빛을 정면으로 받아 글자가 뿌옇게 떠 보여서 광택을 없앤다
    if (face && p.rot && p.rot[0] > -1 && p.rot[0] < 0) { face.roughness = 1; face.envMapIntensity = 0.3; }
    if (face) face.color.set(p.dim ? '#7f8698' : p.rot && p.rot[0] > -1 && p.rot[0] < 0 ? '#c2c2c6' : '#ffffff');
  }
  override tap(hit: THREE.Intersection) {
    const id = findUp<string>(hit.object, 'piece'), l = id !== undefined ? this.live.get(id) : undefined;
    if (l?.spec.tap) { sfx.step(); l.spec.tap(); return true; }
    return this.tapAt(hit.point.x, hit.point.z);
  }
  /** 물건이 아닌 판을 눌렀을 때 */
  protected tapAt(_x: number, _z: number): boolean { return false; }
  override usable(hit: THREE.Intersection) { const id = findUp<string>(hit.object, 'piece'); return id !== undefined && !!this.live.get(id)?.spec.tap; }
  dispose() { this.stop(); for (const l of this.live.values()) l.o.userData.free?.(); }
  /** 손에 든 카드 i번째 자리 */
  protected fan(i: number, n: number, up = false, wide = 6.6, w = 0.98): { pos: P3; rot: P3 } {
    // 카드가 많으면 양옆 말과 이름표를 비켜 펼친다
    const m = this.snap.seats.length, gap = Math.min(w, Math.min(wide, m > 6 ? 6 : m === 6 ? 6.6 : 6.8) / Math.max(n, 1)), x = (i - (n - 1) / 2) * gap + (m === 6 && gap < w ? 0.6 : 0);
    return { pos: fanned(x, i, 0.72 + (up ? 0.3 : 0), 4.25), rot: [-FAN, 0, -x * 0.03] };
  }
  /** seat 자리 앞의 점. (x, z)는 그 사람이 보는 방향 기준 */
  protected near(seat: number, r: number, x = 0, y = 0): P3 { const a = this.angle(seat), p = V(x, y, r).applyAxisAngle(V(0, 1, 0), -a); return [p.x, p.y, p.z]; }
  protected face(seat: number) { return -this.angle(seat); }
}
function haloGeo([w, h, kind]: [number, number, string?]) {
  if (kind === 'ring') return new THREE.RingGeometry(w * 0.96, w * 1.22, 40);
  const s = new THREE.Shape(), a = w / 2 + 0.055, b = h / 2 + 0.055, r = 0.12;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  return new THREE.ShapeGeometry(s, 4);
}

// ── 카드·판 그리기 ──────────────────────────────
const maps = new Map<string, THREE.Texture>();
export function drawn(key: string, w: number, h: number, draw: (c: Ctx, w: number, h: number) => void): THREE.Texture {
  let t = maps.get(key);
  if (!t) maps.set(key, (t = canvasTexture(w, h, draw)));
  return t;
}
const PX = 230;
/** 앞면은 +z. front가 null이면 양쪽 모두 뒷면 */
export function flat(front: THREE.Texture | null, back: THREE.Texture, w = 0.92, h = 1.29): THREE.Group {
  const g = new THREE.Group(), geo = cardShape(w, h), face = new THREE.MeshStandardMaterial({ map: front ?? back, roughness: 0.4 });
  const f = mesh(geo, face, 0, 0, 0.004), b = mesh(geo, new THREE.MeshStandardMaterial({ map: back, roughness: 0.4 }), 0, 0, -0.004);
  b.rotation.y = Math.PI;
  g.add(f, b); g.userData = { size: [w, h], face };
  return g;
}
export const cardTex = (key: string, w: number, h: number, draw: (c: Ctx, w: number, h: number) => void) => drawn(key, Math.round(w * PX), Math.round(h * PX), (c, W, H) => { c.save(); c.scale(W / 200, W / 200); draw(c, 200, (200 * h) / w); c.restore(); });
/** 가로 200 기준 좌표로 그린 바탕. top 색에서 bottom 색으로 */
export function sheet(c: Ctx, w: number, h: number, top: string, bottom: string, border = '#fffaf0', b = 9) {
  c.fillStyle = border; c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.beginPath(); c.roundRect(b, b, w - 2 * b, h - 2 * b, 12); c.fill();
}
export function icon(c: Ctx, name: string, x: number, y: number, s: number, shadow = true) {
  c.save(); if (shadow) { c.shadowColor = 'rgba(10,16,40,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 4; }
  c.drawImage(image(`icons/${name}`), x - s / 2, y - s / 2, s, s); c.restore();
}
export function label(c: Ctx, text: string, x: number, y: number, size: number, color = INK, o: { font?: string; max?: number; align?: CanvasTextAlign; stroke?: string } = {}) {
  c.font = `${o.font ? '700 ' : ''}${size}px ${o.font ?? DISPLAY}`; c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle';
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = size * 0.22; c.strokeStyle = o.stroke; c.strokeText(text, x, y, o.max); }
  c.fillStyle = color; c.fillText(text, x, y, o.max);
}
export { BODY, DISPLAY, INK, texture };
/** 무늬가 있는 카드 뒷면 */
export const backTex = (key: string, a: string, b: string, ic: string, w = 0.92, h = 1.29) => cardTex(`back:${key}`, w, h, (c, W, H) => {
  sheet(c, W, H, a, b);
  c.save(); c.beginPath(); c.roundRect(9, 9, W - 18, H - 18, 12); c.clip(); c.globalAlpha = 0.14; c.fillStyle = '#fff';
  for (let y = 0; y < H + 30; y += 30) for (let x = (y / 30) % 2 ? 15 : 0; x < W + 30; x += 30) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-6, -6, 12, 12); c.restore(); }
  c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.roundRect(19, 19, W - 38, H - 38, 8); c.stroke();
  icon(c, ic, W / 2, H / 2, Math.min(W, H) * 0.56);
});
/** 자리마다 놓는 작은 정보판. 글자가 항상 내 쪽을 향한다 */
export const plaque = (_key: string, w: number, h: number, draw: (c: Ctx, w: number, h: number) => void) => () => {
  // 수치가 바뀔 때마다 새로 그리므로 쌓아 두지 않고, 치울 때 메모리에서도 지운다
  const t = canvasTexture(Math.round(w * PX), Math.round(h * PX), (c, W) => { c.save(); c.scale(W / 200, W / 200); draw(c, 200, (200 * h) / w); c.restore(); });
  const g = flat(t, cardTex('plaque-back', 1, 1, (c, W, H) => { c.fillStyle = '#c9a47a'; c.fillRect(0, 0, W, H); }), w, h); g.userData.free = () => t.dispose(); return g;
};
export const LIE = -Math.PI / 2;
export const LIT = '#ffcf2e', BAD = '#ff4a3a', GOOD = '#4be08a';
