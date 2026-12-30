/** 새 게임에 쓰는 작은 3D 말과 건물 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import meshes from '../assets/room/meshes.json';
import { GOLD, gloss, mesh, paint, rbox, surface, turnedSmooth } from './util.ts';

const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.clearGroups(); return q.scale(s, s, s).rotateY(ry).translate(x, y, z); };
const ball = (r: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz);
const join = (...g: THREE.BufferGeometry[]) => mergeGeometries(g.map((x) => at(x)))!;
const group = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); return g; };
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };

export const path = (color: string, len: number) => group(mesh(rbox(len, 0.1, 0.13, 0.035), gloss(color, 0.4), 0, 0.05, 0));

/** 이동할 칸이나 지을 자리를 알려 주는 동그라미 */
export const spot = (r: number, color = '#ffcf2e') => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })); return group(m); };
export const ring = (r: number, color = '#ffcf2e') => group(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 10, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color })));

// ── Blender에서 만들어 온 말 (art/meshes.py) ──
interface Part { c: string; r: number; m: number; e: number; p: string; n: string; i: string }
const PARTS = meshes as unknown as Record<string, Part[]>, raw = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer, geos = new Map<string, THREE.BufferGeometry[]>();
const geosOf = (name: string) => { let g = geos.get(name); if (!g) geos.set(name, (g = PARTS[name].map((q) => { const b = new THREE.BufferGeometry(), p = new Int16Array(raw(q.p)), f = new Float32Array(p.length); for (let k = 0; k < p.length; k++) f[k] = p[k] / 8000; b.setAttribute('position', new THREE.BufferAttribute(f, 3)); b.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(raw(q.n)), 3, true)); b.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(q.i)), 1)); return b; }))); return g; };
/** 미리 만들어 둔 모델. 자홍색 부분은 플레이어 색으로 칠한다 */
export const sculpt = (name: string, color = '#ffffff', scale = 1) => { const g = group(...geosOf(name).map((b, k) => { const q = PARTS[name][k]; return mesh(b, q.m > 0.3 ? new THREE.MeshPhysicalMaterial({ color: q.c, roughness: Math.max(0.12, q.r), metalness: q.m * 0.8, clearcoat: 1 }) : q.c === '#ff00ff' ? gloss(color, q.r) : paint(q.c, q.r)); })); g.scale.setScalar(scale); return group(g); };
/** 육각 땅 위의 풍경: 숲, 벽돌밭, 양 떼, 밀밭, 산, 사막 */
export const scenery = (kind: number) => sculpt(`land${kind}`);
export const house = (color: string, big: boolean) => sculpt(big ? 'city' : 'hut', color, big ? 0.95 : 1.05);
export const robber = () => sculpt('robber', undefined, 0.36);
/** 별장, 빌딩, 호텔 */
export const estate = (level: number, color: string) => sculpt(['villa', 'building', 'hotel'][level - 1], color, [0.27, 0.27, 0.29][level - 1]);
export const woodPawn = (color: string) => sculpt('woodpawn', color, 0.44);
/** 쿼리도식 나무 벽 */
export const plank = (color: string) => group(mesh(rbox(1.74, 0.52, 0.13, 0.03), surface('oak', { repeat: 1, rough: 0.45, color }), 0, 0.26, 0));

const birdBody = lazy(() => join(ball(0.3, 1, 1.25, 0.92).translate(0, 0.36, 0), ball(0.23).translate(0, 0.72, 0.02), ball(0.17, 0.3, 1.25, 0.65).rotateZ(-0.3).translate(0.3, 0.38, 0), ball(0.17, 0.3, 1.25, 0.65).rotateZ(0.3).translate(-0.3, 0.38, 0)));
const birdWhite = lazy(() => join(ball(0.25, 0.95, 1.2, 0.8).translate(0, 0.32, 0.11), ball(0.11, 1, 1, 0.7).translate(0.08, 0.72, 0.16), ball(0.11, 1, 1, 0.7).translate(-0.08, 0.72, 0.16)));
const birdOrange = lazy(() => join(new THREE.ConeGeometry(0.055, 0.14, 12).rotateX(Math.PI / 2).translate(0, 0.68, 0.3), ball(0.1, 1, 0.4, 1.4).translate(0.12, 0.03, 0.12), ball(0.1, 1, 0.4, 1.4).translate(-0.12, 0.03, 0.12)));
const birdEye = lazy(() => join(ball(0.034).translate(0.08, 0.75, 0.24), ball(0.034).translate(-0.08, 0.75, 0.24)));
const scarf = lazy(() => join(new THREE.TorusGeometry(0.2, 0.06, 10, 28).rotateX(Math.PI / 2).translate(0, 0.55, 0.02), rbox(0.11, 0.24, 0.06, 0.02).translate(0.12, 0.43, 0.24)));
/** 몸과 목도리가 자리 색인 펭귄 */
export const penguin = (color: string) => group(mesh(birdBody(), gloss('#26304e', 0.4)), mesh(birdWhite(), paint('#ffffff', 0.5)), mesh(birdOrange(), paint('#ff9a1c', 0.4)), mesh(birdEye(), paint('#10121c', 0.1)), mesh(scarf(), gloss(color, 0.4)));
export const counterBell = () => group(mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.16, 48), gloss('#8a4a22', 0.35), 0, 0.08, 0), mesh(turnedSmooth([[0.68, 0.2], [0.72, 0.28], [0.66, 0.4], [0.56, 0.66], [0.26, 0.88], [0, 0.92]], 48, 40), new THREE.MeshStandardMaterial({ color: '#eef2f8', metalness: 1, roughness: 0.12 })), mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 20), GOLD(), 0, 0.97, 0), mesh(ball(0.15, 1.1, 0.7, 1.1), gloss('#e4283b'), 0, 1.09, 0));
