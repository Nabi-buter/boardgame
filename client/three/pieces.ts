import * as THREE from 'three';
import { ensure, hasImage, texture, twin } from './assets.ts';
import { PIPS, backTexture, coverTexture, edgeTexture, freeBox, spineTexture } from './covers.ts';
import { BODY, INK, V, canvasTexture, gloss, mesh, paint, rbox, touch, turnedSmooth } from './util.ts';

// ── 게임 상자 ──────────────────────────────────
export const BOX = { w: 1.2, h: 1.64, d: 0.38 };
/** 면마다 나뉜 그리기 호출을 줄인다. parts는 [재질 번호, 면 개수] (오른쪽·왼쪽·위·아래·앞·뒤 순서) */
function regroup(g: THREE.BufferGeometry, parts: [number, number][]) {
  const face = (g.index ?? g.attributes.position).count / 6;
  let at = 0;
  g.clearGroups();
  for (const [m, n] of parts) { g.addGroup(at * face, n * face, m); at += n; }
  return g;
}
const lidGeo = regroup(rbox(BOX.w, BOX.h, BOX.d * 0.74, 0.018, 2), [[0, 2], [1, 2], [2, 1]]);
const trayGeo = regroup(rbox(BOX.w - 0.03, BOX.h - 0.03, BOX.d * 0.9, 0.012, 1), [[0, 5], [1, 1]]);
const shelfGeo = (() => { // 책등(왼쪽 18%)과 표지를 그림 한 장에서 잘라 쓴다
  const g = rbox(BOX.w, BOX.h, BOX.d * 0.96, 0.018, 2), uv = g.attributes.uv, n = uv.count / 6, k = 54 / 294;
  for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / n); uv.setXY(i, f === 4 ? k + uv.getX(i) * (1 - k) : uv.getX(i) * k, f === 2 || f === 3 ? 0.985 : uv.getY(i)); }
  g.clearGroups(); return g;
})();
/** 책장에 꽂힌 작은 상자. 미리 그려 둔 그림(art/boxes.cjs) 한 장만 쓴다 */
export function shelfBox(id: string): THREE.Group {
  const m = new THREE.MeshStandardMaterial({ color: '#8a7a66', roughness: 0.45 }), g = new THREE.Group(), key = `box/${id}`;
  const dress = () => { m.map = texture(key); m.color.set('#ffffff'); m.needsUpdate = true; touch(); };
  if (hasImage(key)) dress(); else ensure([key]).then(dress).catch(() => {});
  g.add(mesh(shelfGeo, m)); g.userData.game = id; return g;
}
/** fine이면 가까이서 볼 때 쓰는 코팅 재질 */
export function gameBox(id: string, fine = false): THREE.Group {
  // 천 무늬로 눌러 코팅한 종이 상자
  const m = (map: THREE.Texture, r = 5) => !fine ? new THREE.MeshStandardMaterial({ map, roughness: 0.45 }) : new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, normalMap: texture('tex/linen_n', r, r * 1.37, false), normalScale: new THREE.Vector2(0.16, 0.16), clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const side = m(spineTexture(id), 2), edge = m(edgeTexture(id), 2), kraft = paint('#cdb48c', 0.95);
  const g = new THREE.Group();
  g.add(mesh(lidGeo, [side, edge, m(coverTexture(id))], 0, 0, BOX.d * 0.13));
  g.add(mesh(trayGeo, [kraft, m(backTexture(id))], 0, 0, -BOX.d * 0.05));
  g.userData.game = id; g.userData.free = () => { freeBox(id); for (const c of g.children) for (const q of [(c as THREE.Mesh).material].flat()) q.dispose(); };
  return g;
}

// ── 주사위 ────────────────────────────────────
const FACE_VALUES = [2, 5, 1, 6, 3, 4]; // +x -x +y -y +z -z
const NORMALS = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
const UP = V(0, 1, 0);
/** 여섯 면 그림을 3×2칸 한 장에 모아 한 번에 그린다 */
const dieGeo = (() => {
  const g = rbox(1, 1, 1, 0.15, 4), uv = g.attributes.uv, n = uv.count / 6;
  for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / n); uv.setXY(i, ((f % 3) + 0.01 + uv.getX(i) * 0.98) / 3, (1 - Math.floor(f / 3) + 0.01 + uv.getY(i) * 0.98) / 2); }
  g.clearGroups();
  return g;
})();
const dieMaps = new Map<string, THREE.Texture>();
function dieFace(c: CanvasRenderingContext2D, v: number, color: string, pip: string) {
  c.fillStyle = color; c.fillRect(0, 0, 256, 256);
  const edge = c.createRadialGradient(128, 128, 90, 128, 128, 185); edge.addColorStop(0, 'rgba(120,80,30,0)'); edge.addColorStop(1, 'rgba(120,80,30,.16)'); c.fillStyle = edge; c.fillRect(0, 0, 256, 256);
  for (const [px, py] of PIPS[v]) { // 오목하게 파인 눈
    const x = 128 + px * 62, y = 128 + py * 62, r = v === 1 ? 37 : 25, g = c.createRadialGradient(x + r * 0.25, y + r * 0.35, r * 0.1, x, y, r), red = v === 1 && pip === INK;
    g.addColorStop(0, red ? '#ff6a50' : pip === INK ? '#4a5670' : '#ffffff'); g.addColorStop(0.75, red ? '#d8281c' : pip); g.addColorStop(1, red ? '#8a0f08' : pip === INK ? '#04060c' : '#c9bfa8');
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x, y + 3, r + 1.5, 0, 7); c.fill();
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
}
export function makeDie(size: number, color = '#fffdf6', pip = INK): THREE.Mesh {
  const key = color + pip;
  if (!dieMaps.has(key)) dieMaps.set(key, canvasTexture(768, 512, (c) => FACE_VALUES.forEach((v, i) => { c.save(); c.translate((i % 3) * 256, Math.floor(i / 3) * 256); dieFace(c, v, color, pip); c.restore(); })));
  const m = mesh(dieGeo, new THREE.MeshStandardMaterial({ map: dieMaps.get(key)!, roughness: 0.22 }));
  m.scale.setScalar(size);
  return m;
}
/** 눈 대신 그림이 있는 주사위. draw는 256×256 한 면을 그린다 */
export function makeArtDie(key: string, size: number, draw: (c: CanvasRenderingContext2D, v: number) => void): THREE.Mesh {
  if (!dieMaps.has(key)) dieMaps.set(key, canvasTexture(768, 512, (c) => FACE_VALUES.forEach((v, i) => { c.save(); c.translate((i % 3) * 256, Math.floor(i / 3) * 256); draw(c, v); c.restore(); })));
  const m = mesh(dieGeo, new THREE.MeshStandardMaterial({ map: dieMaps.get(key)!, roughness: 0.22 }));
  m.scale.setScalar(size);
  return m;
}
export function dieQuat(value: number, yaw = 0): THREE.Quaternion {
  const q = new THREE.Quaternion().setFromUnitVectors(NORMALS[FACE_VALUES.indexOf(value)], UP);
  return q.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw));
}
/** color로 빛나게 하거나, 'dim'이면 어둡게 */
export function glow(m: THREE.Mesh, color: string | null) {
  const dim = color === 'dim';
  if (dim) color = null;
  const x = m.material as THREE.MeshStandardMaterial;
  x.emissive.set(color ?? '#000000'); x.emissiveIntensity = color ? 0.55 : 0; x.color.set(dim ? '#8b8677' : '#ffffff');
}

// ── 사람 말 ───────────────────────────────────
const pawnGeo = turnedSmooth([[0.3, 0], [0.37, 0.02], [0.385, 0.07], [0.36, 0.12], [0.3, 0.15], [0.31, 0.18], [0.25, 0.24], [0.17, 0.38], [0.125, 0.56], [0.13, 0.64], [0.21, 0.67], [0.22, 0.7], [0.2, 0.73], [0.11, 0.76], [0, 0.77]], 32, 44);
const headGeo = new THREE.SphereGeometry(0.225, 28, 18);
export function makePawn(color: string, scale = 1): THREE.Group {
  const g = new THREE.Group(), m = gloss(color);
  g.add(mesh(pawnGeo, m), mesh(headGeo, m, 0, 0.92, 0));
  g.scale.setScalar(scale);
  return g;
}
/** 머리 위 이름표 */
export function nameTag(text: string, color: string): THREE.Sprite {
  let fill = 1;
  const map = canvasTexture(384, 96, (c, w, h) => {
    c.font = `700 44px ${BODY}`;
    const tw = Math.min(w - 12, c.measureText(text).width + 78);
    fill = tw / w; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect((w - tw) / 2, 12, tw, h - 24, 36); c.fill();
    c.fillStyle = color; c.beginPath(); c.arc((w - tw) / 2 + 36, h / 2, 14, 0, 7); c.fill();
    c.strokeStyle = 'rgba(20,32,60,.35)'; c.lineWidth = 3; c.stroke();
    c.fillStyle = INK; c.textBaseline = 'middle'; c.fillText(text, (w - tw) / 2 + 60, h / 2 + 2, tw - 78);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true }));
  s.renderOrder = 5; s.userData.fill = fill;
  s.scale.set(2.2, 0.55, 1);
  return s;
}

// ── 카드 ─────────────────────────────────────
export const CARD = { w: 0.92, h: 1.29 };
const shapes = new Map<string, THREE.ShapeGeometry>();
/** 모서리가 둥근 얇은 카드 모양 */
export function cardShape(cw: number, ch: number): THREE.ShapeGeometry {
  const key = `${cw}x${ch}`, old = shapes.get(key);
  if (old) return old;
  const w = cw / 2, h = ch / 2, r = 0.08, s = new THREE.Shape();
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / cw + 0.5, p.getY(i) / ch + 0.5);
  shapes.set(key, g);
  return g;
}
const cardGeo = cardShape(CARD.w, CARD.h);
const cardMaps = new Map<string, THREE.Texture>();
/** 카드 55장이 10×6칸으로 한 장에 들어 있다. 마지막 칸은 뒷면. plain은 원카드 설명이 없는 보통 트럼프 */
function cardMap(card: number, plain = false): THREE.Texture {
  const key = `${plain}${card}`;
  let t = cardMaps.get(key);
  if (t) return t;
  const i = card < 0 ? 54 : card;
  t = twin(texture(plain ? 'tex/cards_plain' : 'tex/cards'));
  t.repeat.set(1 / 10, 1 / 6); t.offset.set((i % 10) / 10, 1 - (Math.floor(i / 10) + 1) / 6);
  cardMaps.set(key, t);
  return t;
}
/** card가 -1이면 뒷면만 보이는 카드. 앞면은 +z */
export function makeCard(card: number, plain = false): THREE.Group {
  const g = new THREE.Group();
  const f = mesh(cardGeo, new THREE.MeshStandardMaterial({ map: cardMap(card, plain), roughness: 0.38 }), 0, 0, 0.004);
  const b = mesh(cardGeo, new THREE.MeshStandardMaterial({ map: cardMap(-1), roughness: 0.38 }), 0, 0, -0.004);
  b.rotation.y = Math.PI;
  g.add(f, b);
  g.userData.card = card;
  return g;
}
