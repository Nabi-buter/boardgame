import * as THREE from 'three';

export const PLAYER_COLORS = ['#e4483b', '#2f6fe0', '#f2b01e', '#2ea66a', '#8b4fd8', '#f27a24', '#ee6fa5', '#2b2f3a'];
export const INK = '#14203c';
const PIECES: Record<string, string[]> = { omok: ['#14203c', '#fffdf6'], reversi: ['#14203c', '#fffdf6'], connect4: ['#e4483b', '#f6bd2b'] };
/** 돌 색이 정해진 게임에서는 이름표와 말도 그 색으로 보여준다 */
export const seatColor = (game: { id: string; seats: { color: number }[] }, seat: number) => PIECES[game.id]?.[seat] ?? PLAYER_COLORS[game.seats[seat].color];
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
interface Tween { start: number; dur: number; fn: (k: number) => void; ez: (t: number) => number; done?: () => void; key: unknown }
let tweens: Tween[] = [];
/** key가 같은 이전 움직임은 취소된다 */
export function tween(key: unknown, dur: number, fn: (k: number) => void, o: { ease?: (t: number) => number; delay?: number; done?: () => void } = {}) {
  tweens = tweens.filter((t) => t.key !== key);
  const q = reduced ? 0.25 : 1;
  tweens.push({ key, start: performance.now() + (o.delay ?? 0) * q, dur: dur * q, fn, ez: o.ease ?? ease.out, done: o.done });
}
export const cancel = (key: unknown) => { tweens = tweens.filter((t) => t.key !== key); };
export function stepTweens(now: number) {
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
export function woodTexture(base: string, dark: string, repeat = 1): THREE.CanvasTexture {
  const t = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    c.strokeStyle = dark;
    for (let i = 0; i < 90; i++) {
      const y = Math.random() * h, a = Math.random() * 6;
      c.globalAlpha = 0.05 + Math.random() * 0.13;
      c.lineWidth = 0.6 + Math.random() * 2.4;
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(w * 0.3, y + a, w * 0.6, y - a, w, y);
      c.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  return t;
}
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** 색이 같으면 재질을 함께 쓴다. 개별로 바꿀 재질은 직접 만들 것 */
export function paint(color: string, rough = 0.5, metal = 0): THREE.MeshStandardMaterial {
  const k = `${color}|${rough}|${metal}`;
  let m = mats.get(k);
  if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })));
  return m;
}
export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** 눌렀을 때 자세히 볼 수 있는 물건으로 표시 */
export interface Info { title: string; text: string }
export function inspectable<T extends THREE.Object3D>(o: T, title: string, text: string): T {
  o.userData.info = { title, text } satisfies Info;
  return o;
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
