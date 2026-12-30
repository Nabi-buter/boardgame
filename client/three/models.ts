/** 새 게임에 쓰는 작은 3D 말과 건물 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GOLD, gloss, mesh, paint, rbox, turnedSmooth } from './util.ts';

const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.clearGroups(); return q.scale(s, s, s).rotateY(ry).translate(x, y, z); };
const ball = (r: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz);
const join = (...g: THREE.BufferGeometry[]) => mergeGeometries(g.map((x) => at(x)))!;
const prism = (pts: [number, number][], d: number) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
const group = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); return g; };
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };

const rabbitBody = lazy(() => join(ball(0.3, 1, 0.95, 1.05).translate(0, 0.28, -0.02), ball(0.25).translate(0, 0.66, 0.05), ball(0.2, 0.36, 1.2, 0.3).rotateZ(-0.16).translate(0.11, 1.0, 0), ball(0.2, 0.36, 1.2, 0.3).rotateZ(0.16).translate(-0.11, 1.0, 0), ball(0.1, 0.8, 0.6, 1.3).translate(0.14, 0.07, 0.24), ball(0.1, 0.8, 0.6, 1.3).translate(-0.14, 0.07, 0.24), ball(0.09).translate(0, 0.22, -0.34)));
const rabbitEye = lazy(() => join(ball(0.035).translate(0.09, 0.71, 0.275), ball(0.035).translate(-0.09, 0.71, 0.275)));
const rabbitPink = lazy(() => join(ball(0.14, 0.3, 1.1, 0.2).rotateZ(-0.16).translate(0.11, 1.0, 0.045), ball(0.14, 0.3, 1.1, 0.2).rotateZ(0.16).translate(-0.11, 1.0, 0.045), ball(0.03).translate(0, 0.63, 0.295)));
export const rabbit = (color: string) => group(mesh(rabbitBody(), gloss(color, 0.5)), mesh(rabbitEye(), paint('#10121c', 0.1)), mesh(rabbitPink(), paint('#ffb3c0', 0.6)));

const houseBody = lazy(() => prism([[-0.19, 0], [0.19, 0], [0.19, 0.24], [0, 0.42], [-0.19, 0.24]], 0.34));
const houseRoof = lazy(() => join(new THREE.BoxGeometry(0.34, 0.045, 0.42).rotateZ(-0.76).translate(0.12, 0.35, 0), new THREE.BoxGeometry(0.34, 0.045, 0.42).rotateZ(0.76).translate(-0.12, 0.35, 0)));
const bigBody = lazy(() => join(houseBody(), new THREE.BoxGeometry(0.3, 0.56, 0.34).translate(0.3, 0.28, 0), new THREE.BoxGeometry(0.09, 0.2, 0.09).translate(-0.1, 0.46, -0.06)));
const bigRoof = lazy(() => join(houseRoof(), new THREE.ConeGeometry(0.28, 0.26, 4).rotateY(Math.PI / 4).translate(0.3, 0.69, 0)));
export const house = (color: string, big: boolean) => group(mesh(big ? bigBody() : houseBody(), paint('#fff1d2', 0.6)), mesh(big ? bigRoof() : houseRoof(), gloss(color, 0.35)));
export const path = (color: string, len: number) => group(mesh(rbox(len, 0.1, 0.13, 0.035), gloss(color, 0.4), 0, 0.05, 0));

export const dome = (color: string) => group(mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.05, 24), gloss(color), 0, 0.025, 0), mesh(new THREE.SphereGeometry(0.135, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color, roughness: 0.1, clearcoat: 1, emissive: color, emissiveIntensity: 0.25 }), 0, 0.05, 0));

const moleBody = lazy(() => join(ball(0.26, 1, 1.2, 1).translate(0, 0.32, 0)));
const mound = lazy(() => turnedSmooth([[0.42, 0], [0.36, 0.1], [0.22, 0.17], [0, 0.18]], 28, 20));
export const mole = () => group(mesh(mound(), paint('#8a5a34', 0.95)), mesh(moleBody(), paint('#6a4a3a', 0.8)), mesh(join(ball(0.075).translate(0, 0.36, 0.26), ball(0.07, 1, 0.6, 0.8).translate(0.2, 0.18, 0.18), ball(0.07, 1, 0.6, 0.8).translate(-0.2, 0.18, 0.18)), paint('#ffa090', 0.4)), mesh(join(ball(0.028).translate(0.08, 0.46, 0.22), ball(0.028).translate(-0.08, 0.46, 0.22)), paint('#10121c', 0.1)), mesh(turnedSmooth([[0.3, 0.5], [0.26, 0.54], [0.2, 0.66], [0, 0.71]], 24, 16), gloss('#ffc92e')));

const picket = (len: number) => { const g: THREE.BufferGeometry[] = [new THREE.BoxGeometry(len, 0.07, 0.05).translate(0, 0.16, 0), new THREE.BoxGeometry(len, 0.07, 0.05).translate(0, 0.36, 0)], n = 7; for (let i = 0; i < n; i++) g.push(prism([[-0.075, 0], [0.075, 0], [0.075, 0.46], [0, 0.56], [-0.075, 0.46]], 0.07).translate((i / (n - 1) - 0.5) * (len - 0.15), 0, 0)); return join(...g); };
const picketGeo = lazy(() => picket(1.72));
export const fencing = (color: string) => { const g = group(mesh(picketGeo(), paint(color, 0.6))); return g; };

const barGeo = lazy(() => join(prism([[-0.21, 0], [0.21, 0], [0.16, 0.15], [-0.16, 0.15]], 0.46)));
export const goldBar = () => group(mesh(barGeo(), GOLD()));

/** 이동할 칸이나 지을 자리를 알려 주는 동그라미 */
export const spot = (r: number, color = '#ffcf2e') => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })); return group(m); };
export const ring = (r: number, color = '#ffcf2e') => group(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 10, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color })));

/** 육각 땅 위의 풍경. 종류마다 한 덩어리로 합친다 */
export function scenery(kind: number): THREE.Group {
  const spots: [number, number][] = [[-0.45, -0.3], [0.45, -0.32], [0, -0.58], [-0.56, 0.2], [0.56, 0.18]];
  const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 9);
  if (kind === 0) return group(mesh(join(...spots.flatMap(([x, z], i) => { const s = 0.85 + (i % 3) * 0.14; return [at(cone(0.17, 0.26), x, 0.2 * s, z, 0, s), at(cone(0.13, 0.24), x, 0.36 * s, z, 0, s)]; })), paint('#1f7a38', 0.8)));
  if (kind === 1) return group(mesh(join(...spots.slice(0, 3).flatMap(([x, z], i) => [at(rbox(0.28, 0.13, 0.16, 0.02, 1), x - 0.1, 0.07, z, i), at(rbox(0.28, 0.13, 0.16, 0.02, 1), x + 0.12, 0.07, z + 0.12, i + 0.5), at(rbox(0.28, 0.13, 0.16, 0.02, 1), x, 0.2, z + 0.05, i + 0.9)])), paint('#b8482a', 0.85)));
  if (kind === 2) return group(mesh(join(at(ball(0.42, 1.2, 0.1, 0.7), 0, 0.01, -0.42), at(ball(0.2, 1.1, 0.1, 0.9), -0.52, 0.01, 0.16), at(ball(0.2, 1.1, 0.1, 0.9), 0.52, 0.01, 0.16)), gloss('#2a8fe8', 0.08)));
  if (kind === 3) return group(mesh(join(...[-0.6, -0.36, -0.12].flatMap((z, r) => [-2, -1, 0, 1, 2].filter((k) => r < 2 || Math.abs(k) > 1).map((k) => at(cone(0.06, 0.2), k * 0.22, 0.1, z)))), paint('#4fae2e', 0.7)));
  if (kind === 4) return group(mesh(join(...spots.map(([x, z], i) => at(new THREE.IcosahedronGeometry(0.15 + (i % 3) * 0.04), x, 0.1, z, i * 1.3))), paint('#8c98a8', 0.75)));
  return new THREE.Group();
}

const birdBody = lazy(() => join(ball(0.3, 1, 1.25, 0.92).translate(0, 0.36, 0), ball(0.23).translate(0, 0.72, 0.02), ball(0.17, 0.3, 1.25, 0.65).rotateZ(-0.3).translate(0.3, 0.38, 0), ball(0.17, 0.3, 1.25, 0.65).rotateZ(0.3).translate(-0.3, 0.38, 0)));
const birdWhite = lazy(() => join(ball(0.25, 0.95, 1.2, 0.8).translate(0, 0.32, 0.11), ball(0.11, 1, 1, 0.7).translate(0.08, 0.72, 0.16), ball(0.11, 1, 1, 0.7).translate(-0.08, 0.72, 0.16)));
const birdOrange = lazy(() => join(new THREE.ConeGeometry(0.055, 0.14, 12).rotateX(Math.PI / 2).translate(0, 0.68, 0.3), ball(0.1, 1, 0.4, 1.4).translate(0.12, 0.03, 0.12), ball(0.1, 1, 0.4, 1.4).translate(-0.12, 0.03, 0.12)));
const birdEye = lazy(() => join(ball(0.034).translate(0.08, 0.75, 0.24), ball(0.034).translate(-0.08, 0.75, 0.24)));
const scarf = lazy(() => join(new THREE.TorusGeometry(0.2, 0.06, 10, 28).rotateX(Math.PI / 2).translate(0, 0.55, 0.02), rbox(0.11, 0.24, 0.06, 0.02).translate(0.12, 0.43, 0.24)));
/** 몸과 목도리가 자리 색인 펭귄 */
export const penguin = (color: string) => group(mesh(birdBody(), gloss('#26304e', 0.4)), mesh(birdWhite(), paint('#ffffff', 0.5)), mesh(birdOrange(), paint('#ff9a1c', 0.4)), mesh(birdEye(), paint('#10121c', 0.1)), mesh(scarf(), gloss(color, 0.4)));
export const counterBell = () => group(mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.16, 48), gloss('#8a4a22', 0.35), 0, 0.08, 0), mesh(turnedSmooth([[0.68, 0.2], [0.72, 0.28], [0.66, 0.4], [0.56, 0.66], [0.26, 0.88], [0, 0.92]], 48, 40), new THREE.MeshStandardMaterial({ color: '#eef2f8', metalness: 1, roughness: 0.12 })), mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 20), GOLD(), 0, 0.97, 0), mesh(ball(0.15, 1.1, 0.7, 1.1), gloss('#e4283b'), 0, 1.09, 0));
