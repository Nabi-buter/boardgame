import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { texture } from './assets.ts';

export const PLAYER_COLORS = ['#e4483b', '#2f6fe0', '#f2b01e', '#2ea66a', '#8b4fd8', '#f27a24', '#ee6fa5', '#2b2f3a'];
export const INK = '#14203c';
const PIECES: Record<string, string[]> = { omok: ['#14203c', '#fffdf6'], reversi: ['#14203c', '#fffdf6'], connect4: ['#e4483b', '#f6bd2b'], chess: ['#f2dfb8', '#33241c'], janggi: ['#1f8f58', '#d8281c'], baduk: ['#14203c', '#fffdf6'], flick: ['#14203c', '#fffdf6', '#d8301c', '#1c55c8'] };
/** 편이 있는 게임의 칩 색 */
export const TEAMS = ['#1c5ad8', '#d8281c', '#1f9a4a'];
/** 돌 색이 정해진 게임에서는 이름표와 말도 그 색으로 보여준다 */
export const seatColor = (game: { id: string; seats: { color: number }[] }, seat: number) => (game.id === 'seq' ? TEAMS[seat % (game.seats.length === 3 ? 3 : 2)] : undefined) ?? PIECES[game.id]?.[seat] ?? PLAYER_COLORS[game.seats[seat].color];
export const DISPLAY = '"Black Han Sans", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const BODY = '"Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 움직임 ────────────────────────────────────
export const ease = {
  out: (t: number) => 1 - (1 - t) ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  bounce: (t: number) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};
/** 이 시각까지는 화면을 매번 새로 그린다. 그 뒤로는 쉬엄쉬엄 그려 기기가 뜨거워지지 않게 한다 */
export const pulse = { until: 0, shadow: true };
export const touch = (ms = 350, shadow = true) => { pulse.until = Math.max(pulse.until, performance.now() + ms); if (shadow) pulse.shadow = true; };
export const animating = (now: number) => tweens.some((t) => now >= t.start);
interface Tween { start: number; dur: number; fn: (k: number) => void; ez: (t: number) => number; done?: () => void; key: unknown }
let tweens: Tween[] = [];
/** key가 같은 이전 움직임은 취소된다 */
export function tween(key: unknown, dur: number, fn: (k: number) => void, o: { ease?: (t: number) => number; delay?: number; done?: () => void } = {}) {
  tweens = tweens.filter((t) => t.key !== key);
  const q = reduced ? 0.25 : 1;
  tweens.push({ key, start: performance.now() + (o.delay ?? 0) * q, dur: dur * q, fn, ez: o.ease ?? ease.out, done: o.done });
}
export const moving = (key: unknown) => tweens.some((t) => t.key === key);
export const cancel = (key: unknown) => { tweens = tweens.filter((t) => t.key !== key); };
export function stepTweens(now: number) {
  if (!tweens.length) return;
  for (const t of [...tweens]) {
    if (now < t.start || !tweens.includes(t)) continue;
    const k = Math.min(1, (now - t.start) / t.dur);
    t.fn(t.ez(k));
    if (k >= 1) { tweens = tweens.filter((x) => x !== t); t.done?.(); }
  }
}
export function moveTo(o: THREE.Object3D, to: THREE.Vector3, dur = 450, opt: { arc?: number; quat?: THREE.Quaternion; scale?: number; delay?: number; ease?: (t: number) => number; done?: () => void } = {}) {
  let p0: THREE.Vector3 | null = null, q0: THREE.Quaternion, s0: number;
  tween(o, dur, (k) => {
    if (!p0) { p0 = o.position.clone(); q0 = o.quaternion.clone(); s0 = o.scale.x; }
    o.position.lerpVectors(p0, to, k);
    if (opt.arc) o.position.y += Math.sin(Math.min(1, k) * Math.PI) * opt.arc;
    if (opt.quat) o.quaternion.slerpQuaternions(q0, opt.quat, Math.min(1, k));
    if (opt.scale !== undefined) o.scale.setScalar(s0 + (opt.scale - s0) * k);
  }, opt);
}

// ── 그림 ─────────────────────────────────────
export type Ctx = CanvasRenderingContext2D;
export function canvasTexture(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function fitText(c: Ctx, text: string, max: number, size: number, font = DISPLAY): number {
  do { c.font = `${size}px ${font}`; } while (c.measureText(text).width > max && (size -= 2) > 10);
  return size;
}
export function wrapText(c: Ctx, text: string, x: number, y: number, max: number, lh: number): number {
  let line = '';
  for (const word of text.split(' ')) {
    if (line && c.measureText(line + ' ' + word).width > max) { c.fillText(line, x, y); y += lh; line = word; }
    else line = line ? line + ' ' + word : word;
  }
  c.fillText(line, x, y);
  return y + lh;
}
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** 색이 같으면 재질을 함께 쓴다. 개별로 바꿀 재질은 직접 만들 것 */
export function paint(color: string, rough = 0.5, metal = 0): THREE.MeshStandardMaterial {
  const k = `${color}|${rough}|${metal}`;
  let m = mats.get(k);
  if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })));
  return m;
}
/** 래커를 바른 듯 반짝이는 재질 */
export function gloss(color: string, rough = 0.35): THREE.MeshPhysicalMaterial {
  const k = `gloss|${color}|${rough}`;
  let m = mats.get(k) as THREE.MeshPhysicalMaterial | undefined;
  if (!m) mats.set(k, (m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.08 })));
  return m;
}
/** 사진으로 만든 재질. walnut·oak·velvet·leather·grain·plaster */
export function surface(name: 'walnut' | 'oak' | 'velvet' | 'leather' | 'grain', o: { color?: string; repeat?: number; repeatY?: number; rough?: number; bump?: number; double?: boolean } = {}): THREE.MeshStandardMaterial {
  const k = `${name}|${JSON.stringify(o)}`;
  let m = mats.get(k);
  if (!m) {
    const r = o.repeat ?? 1, normal = name === 'walnut' || name === 'velvet' || name === 'leather';
    m = new THREE.MeshStandardMaterial({ map: texture(`tex/${name}`, r, o.repeatY ?? r), color: o.color ?? (name === 'walnut' ? '#9c6846' : '#ffffff'), roughness: o.rough ?? 0.5, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
    if (normal) { m.normalMap = texture(`tex/${name}_n`, r, o.repeatY ?? r, false); m.normalScale.setScalar(o.bump ?? 1); }
    mats.set(k, m);
  }
  return m;
}
export const GOLD = () => paint('#e2a736', 0.24, 1);
export const rbox = (w: number, h: number, d: number, r = 0.05, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);
/** [반지름, 높이] 점을 돌려 만든 모양. 점은 아래에서 위로 가야 바깥을 향한다 */
export const turned = (pts: [number, number][], seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** 점 사이를 부드럽게 이은 뒤 돌린다 */
export const turnedSmooth = (pts: [number, number][], seg = 48, n = 60) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => p.setX(Math.max(0, p.x))), seg);
export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 손에 든 카드가 뒤로 기운 정도 */
export const FAN = 0.72;
/**
 * 부채꼴로 편 카드 i의 자리. 겹친 카드가 같은 평면에 놓이면 화면이 떨리므로,
 * 휘는 것은 카드 면을 따라, 쌓이는 것은 면에 수직으로 한 장씩 띄운다
 */
export function fanned(x: number, i: number, y: number, z: number, tilt = FAN, lift = 0.014): [number, number, number] {
  const s = Math.sin(tilt), c = Math.cos(tilt), drop = Math.abs(x) * 0.03;
  return [x, y - drop * c + i * lift * s, z + drop * s + i * lift * c];
}
