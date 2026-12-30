import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SUITS, attackOf, rankOf, suitOf } from '../../shared/games/onecard.ts';
import { PIPS, backTexture, coverTexture, edgeTexture, spineTexture } from './covers.ts';
import { BODY, DISPLAY, INK, V, canvasTexture, mesh, paint } from './util.ts';

// ── 게임 상자 ──────────────────────────────────
export const BOX = { w: 1.2, h: 1.64, d: 0.38 };
const lidGeo = new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d * 0.72);
const trayGeo = new THREE.BoxGeometry(BOX.w - 0.035, BOX.h - 0.035, BOX.d * 0.9);
export function gameBox(id: string): THREE.Group {
  const m = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
  const side = m(spineTexture(id)), edge = m(edgeTexture(id));
  const g = new THREE.Group();
  g.add(mesh(lidGeo, [side, side, edge, edge, m(coverTexture(id)), paint('#ffffff')], 0, 0, BOX.d * 0.14));
  const cardboard = paint('#e9dfca', 0.9);
  g.add(mesh(trayGeo, [cardboard, cardboard, cardboard, cardboard, cardboard, m(backTexture(id))], 0, 0, -BOX.d * 0.05));
  g.userData.game = id;
  return g;
}

// ── 주사위 ────────────────────────────────────
const FACE_VALUES = [2, 5, 1, 6, 3, 4]; // +x -x +y -y +z -z
const NORMALS = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
const UP = V(0, 1, 0);
const dieGeo = new RoundedBoxGeometry(1, 1, 1, 4, 0.14);
const dieMaps = new Map<string, THREE.Texture[]>();
export function makeDie(size: number, color = '#fffdf6', pip = INK): THREE.Mesh {
  const key = color + pip;
  if (!dieMaps.has(key)) dieMaps.set(key, FACE_VALUES.map((v) => canvasTexture(128, 128, (c) => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 128);
    c.fillStyle = v === 1 ? '#e4483b' : pip;
    for (const [x, y] of PIPS[v]) { c.beginPath(); c.arc(64 + x * 32, 64 + y * 32, v === 1 ? 18 : 12.5, 0, 7); c.fill(); }
  })));
  const m = mesh(dieGeo, dieMaps.get(key)!.map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.28 })));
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
  for (const x of m.material as THREE.MeshStandardMaterial[]) { x.emissive.set(color ?? '#000000'); x.emissiveIntensity = color ? 0.55 : 0; x.color.set(dim ? '#8b8677' : '#ffffff'); }
}

// ── 사람 말 ───────────────────────────────────
const pawnGeo = new THREE.LatheGeometry([[0, 0], [0.36, 0], [0.37, 0.06], [0.34, 0.13], [0.24, 0.2], [0.16, 0.42], [0.13, 0.62], [0.2, 0.68], [0.2, 0.72], [0.12, 0.75], [0.0, 0.76]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
const headGeo = new THREE.SphereGeometry(0.225, 32, 24);
export function makePawn(color: string, scale = 1): THREE.Group {
  const g = new THREE.Group(), m = paint(color, 0.32);
  g.add(mesh(pawnGeo, m), mesh(headGeo, m, 0, 0.92, 0));
  g.scale.setScalar(scale);
  return g;
}
/** 머리 위 이름표 */
export function nameTag(text: string, color: string): THREE.Sprite {
  const map = canvasTexture(384, 96, (c, w, h) => {
    c.font = `700 44px ${BODY}`;
    const tw = Math.min(w - 12, c.measureText(text).width + 78);
    c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect((w - tw) / 2, 12, tw, h - 24, 36); c.fill();
    c.fillStyle = color; c.beginPath(); c.arc((w - tw) / 2 + 36, h / 2, 14, 0, 7); c.fill();
    c.strokeStyle = 'rgba(20,32,60,.35)'; c.lineWidth = 3; c.stroke();
    c.fillStyle = INK; c.textBaseline = 'middle'; c.fillText(text, (w - tw) / 2 + 60, h / 2 + 2, tw - 78);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true }));
  s.renderOrder = 5;
  s.scale.set(2.2, 0.55, 1);
  return s;
}

// ── 카드 ─────────────────────────────────────
export const CARD = { w: 0.92, h: 1.29 };
const cardGeo = (() => {
  const w = CARD.w / 2, h = CARD.h / 2, r = 0.08, s = new THREE.Shape();
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CARD.w + 0.5, p.getY(i) / CARD.h + 0.5);
  return g;
})();
const cardMaps = new Map<number, THREE.Texture>();
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const NOTE: Record<number, string> = { 7: '무늬 바꾸기', 11: '건너뛰기', 12: '방향 바꾸기', 13: '한 번 더' };
export const cardName = (c: number) => (c === 53 ? '컬러 조커' : c === 52 ? '흑백 조커' : `${SUITS[suitOf(c)]} ${RANKS[rankOf(c)]}`);
export const cardNote = (c: number) => (attackOf(c) ? `공격 카드예요. 다음 사람이 ${attackOf(c)}장을 먹어야 해요.` : NOTE[rankOf(c)] ? `특수 카드: ${NOTE[rankOf(c)]}` : '무늬나 숫자가 같을 때 낼 수 있어요.');
function cardMap(card: number): THREE.Texture {
  let t = cardMaps.get(card);
  if (t) return t;
  t = canvasTexture(256, 359, (c, w, h) => {
    if (card < 0) {
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2456c4'; c.fillRect(14, 14, w - 28, h - 28);
      c.fillStyle = '#f6bd2b';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) { c.beginPath(); c.arc(38 + x * 36, 48 + y * 38, 9, 0, 7); c.fill(); }
      return;
    }
    const joker = card >= 52, s = suitOf(card), r = rankOf(card), red = s === 1 || s === 2 || card === 53;
    c.fillStyle = joker ? (card === 53 ? '#f6bd2b' : '#d9dce4') : '#fffdf6'; c.fillRect(0, 0, w, h);
    c.fillStyle = red ? '#e0392c' : INK; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (joker) {
      c.font = `64px ${DISPLAY}`; c.fillText('조커', w / 2, h / 2 + 4);
      c.font = `170px ${BODY}`; c.globalAlpha = 0.16; c.fillText('★', w / 2, h / 2); c.globalAlpha = 1;
    } else {
      c.font = `82px ${DISPLAY}`; c.fillText(RANKS[r], 50, 56);
      c.font = `54px ${BODY}`; c.fillText(SUITS[s] + '\uFE0E', 50, 118);
      c.font = `150px ${BODY}`; c.fillText(SUITS[s] + '\uFE0E', w / 2 + 28, h / 2 + 34);
    }
    const label = attackOf(card) ? `+${attackOf(card)}장` : NOTE[r];
    if (label) {
      c.fillStyle = attackOf(card) ? '#e0392c' : '#2456c4'; c.fillRect(0, h - 54, w, 54);
      c.fillStyle = '#fff'; c.font = `700 32px ${BODY}`; c.fillText(label, w / 2, h - 26);
    }
  });
  cardMaps.set(card, t);
  return t;
}
/** card가 -1이면 뒷면만 보이는 카드. 앞면은 +z */
export function makeCard(card: number): THREE.Group {
  const g = new THREE.Group();
  const f = mesh(cardGeo, new THREE.MeshStandardMaterial({ map: cardMap(card), roughness: 0.6 }), 0, 0, 0.004);
  const b = mesh(cardGeo, new THREE.MeshStandardMaterial({ map: cardMap(-1), roughness: 0.6 }), 0, 0, -0.004);
  b.rotation.y = Math.PI;
  g.add(f, b);
  g.userData.card = card;
  g.userData.isCard = true;
  return g;
}
