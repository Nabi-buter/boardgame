import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { LADDERS, SNAKES } from '../../../shared/games/snakes.ts';
import type { SnakesState } from '../../../shared/games/snakes.ts';
import { sfx } from '../../sound.ts';
import { dieQuat, makeDie, makePawn } from '../pieces.ts';
import { DISPLAY, INK, V, cancel, canvasTexture, ease, gloss, mesh, moveTo, paint, rbox, surface, tween } from '../util.ts';
import { throwDie } from './dice.ts';
import { GameView } from './view.ts';

const C = 0.7, TOP = 0.26;
const spot = (n: number, y = TOP) => {
  if (n <= 0) return V(-5.35 * C, 0, 4.2 * C);
  const r = Math.floor((n - 1) / 10), k = (n - 1) % 10;
  return V((r % 2 ? 9 - k : k) * C - 4.5 * C, y, 4.5 * C - r * C);
};

/** 뱀과 사다리가 지나는 자리. 칸 번호를 가장 빈 구석에 쓰려고 미리 구해 둔다 */
const wiggle = (a: number, b: number): THREE.Vector3[] => { const p = spot(a), d = spot(b).sub(p), side = V(-d.z, 0, d.x).normalize(); return Array.from({ length: 41 }, (_, i) => { const t = i / 40; return p.clone().addScaledVector(d, t).addScaledVector(side, Math.sin(t * Math.PI * 3) * 0.24 * Math.sin(t * Math.PI + 0.15)); }); };
let busy: [number, number, number][] | undefined;
function clear(n: number): [number, number] {
  busy ??= [...Object.entries(LADDERS).flatMap(([a, b]) => { const p = spot(+a), q = spot(b); return Array.from({ length: 41 }, (_, i): [number, number, number] => { const v = p.clone().lerp(q, i / 40); return [v.x, v.z, 0.17]; }); }), ...Object.entries(SNAKES).flatMap(([a, b]) => wiggle(+a, b).map((v, i): [number, number, number] => [v.x, v.z, i < 2 ? 0.2 : 0.11]))];
  const o = spot(n); let best: [number, number] = [0.27, 0.22], far = -1;
  for (const p of [[0.27, 0.22], [0.73, 0.22], [0.27, 0.78], [0.73, 0.78], [0.5, 0.2], [0.5, 0.8], [0.27, 0.5], [0.73, 0.5]] as [number, number][]) { const x = o.x + (p[0] - 0.5) * C, z = o.z + (p[1] - 0.5) * C, d = Math.min(...busy.map(([a, b, r]) => Math.hypot((a - x) * 0.8, b - 0.06 - z) - r)); if (d > Math.min(far + 0.02, 0.2)) { far = Math.min(d, 0.2); best = p; } }
  return best;
}

export class SnakesView extends GameView {
  private pawns: THREE.Group[] = [];
  private die = makeDie(0.7);
  private moveId = -1;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 4.9, tilt: 0.62, lookY: 0 };
    const cols = ['#fff1cc', '#f7bf2e', '#46b07a', '#5a9cf0', '#ee5a45'];
    const map = canvasTexture(1024, 1024, (c, w) => {
      const g = w / 10;
      for (let n = 1; n <= 100; n++) {
        const r = Math.floor((n - 1) / 10), k = (n - 1) % 10, x = (r % 2 ? 9 - k : k) * g, y = (9 - r) * g;
        c.fillStyle = n === 100 ? '#e4483b' : cols[(n * 3 + r) % 5]; c.fillRect(x, y, g, g);
        const s = c.createLinearGradient(x, y, x + g, y + g); s.addColorStop(0, 'rgba(255,255,255,.32)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(20,20,50,.2)'); c.fillStyle = s; c.fillRect(x, y, g, g);
        c.strokeStyle = 'rgba(255,253,246,.85)'; c.lineWidth = 5; c.strokeRect(x, y, g, g);
        c.fillStyle = n === 100 ? '#fffdf6' : INK; c.font = `${n === 100 ? 44 : 31}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const [tx, ty] = n === 100 ? [0.5, 0.5] : clear(n); c.fillText(String(n), x + tx * g, y + ty * g);
      }
    });
    const edge = surface('walnut', { repeat: 1.5, rough: 0.35 });
    this.group.add(mesh(rbox(10 * C + 0.36, 0.24, 10 * C + 0.36, 0.06), edge, 0, 0.12, 0));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(10 * C, 10 * C).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.7 }));
    face.position.y = TOP - 0.01; face.receiveShadow = true; this.group.add(face);
    for (const [a, b] of Object.entries(LADDERS)) this.group.add(ladder(+a, b));
    Object.entries(SNAKES).forEach(([a, b], i) => this.group.add(snake(+a, b, ['#8b4fd8', '#e4483b', '#2f6fe0', '#f27a24'][i % 4])));
    s.seats.forEach((p, i) => { const g = makePawn(this.color(i), 0.62); this.pawns.push(g); this.group.add(g); });
    this.die.position.set(4.5, 0.35, 1.2);
    this.group.add(this.die);
  }
  /** 같은 칸에 여럿이면 조금씩 비켜 선다 */
  private stand(i: number, pos: number[]) {
    const same = pos.flatMap((p, j) => (p === pos[i] ? [j] : [])), k = same.indexOf(i), n = same.length;
    const p = spot(pos[i], pos[i] ? TOP : 0);
    if (pos[i] <= 0) return p.add(V((k % 2) * -0.5, 0, -Math.floor(k / 2) * 0.6 - (k % 2) * 0.2));
    return n > 1 ? p.add(V(Math.cos((k / n) * 6.283) * 0.17, 0, Math.sin((k / n) * 6.283) * 0.17)) : p;
  }
  update(s: GameSnapshot, first: boolean) {
    const v = s.view as SnakesState;
    this.snap = s;
    if (first || v.moveId === this.moveId) { if (first) { this.moveId = v.moveId; this.pawns.forEach((p, i) => p.position.copy(this.stand(i, v.pos))); if (v.last) this.die.quaternion.copy(dieQuat(v.last.roll)); } return; }
    this.moveId = v.moveId;
    const { seat, roll, path, slide } = v.last!, pawn = this.pawns[seat];
    sfx.dice();
    const side = this.angle(seat) > 0.1 && this.angle(seat) < Math.PI ? -1 : 1;
    throwDie(this.die, roll, V(4.55, 0.35, 0.9), V(5.5 * side, 2, 4));
    this.pawns.forEach((p, i) => { if (i !== seat) { cancel(p); p.position.copy(this.stand(i, v.pos)); } });
    const stops = path.map((n) => spot(n));
    const hop = (k: number) => {
      if (k < stops.length) { moveTo(pawn, stops[k], 210, { arc: 0.35, ease: ease.inOut, done: () => { sfx.step(); hop(k + 1); } }); return; }
      const end = this.stand(seat, v.pos);
      if (slide) { (slide > path[path.length - 1] ? sfx.turn : sfx.lose)(); moveTo(pawn, end, 800, { arc: slide > path[path.length - 1] ? 0.5 : 0.1, ease: ease.inOut, delay: 120 }); }
      else moveTo(pawn, end, 150);
    };
    tween({}, 1, () => {}, { delay: 1050, done: () => hop(0) });
  }
}

function ladder(a: number, b: number): THREE.Group {
  const p = spot(a, TOP + 0.05), q = spot(b, TOP + 0.05), len = p.distanceTo(q), g = new THREE.Group(), m = surface('oak', { color: '#d99a55', rough: 0.45 });
  for (const x of [-0.13, 0.13]) g.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, len, 10).rotateX(Math.PI / 2), m, x, 0.06, 0));
  const n = Math.round(len / 0.26);
  for (let i = 1; i < n; i++) g.add(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8).rotateZ(Math.PI / 2), m, 0, 0.06, -len / 2 + (i * len) / n));
  g.position.copy(p).lerp(q, 0.5); g.lookAt(q);
  return g;
}
function snake(a: number, b: number, color: string): THREE.Group {
  const p = spot(a, TOP + 0.12), q = spot(b, TOP + 0.08), d = q.clone().sub(p), side = V(-d.z, 0, d.x).normalize(), pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(p.clone().addScaledVector(d, t).addScaledVector(side, Math.sin(t * Math.PI * 3) * 0.24 * Math.sin(t * Math.PI + 0.15)).setY(TOP + 0.1)); }
  const g = new THREE.Group(), m = gloss(color), body = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.1, 14);
  // 꼬리로 갈수록 가늘어지게
  const curve = new THREE.CatmullRomCurve3(pts), bp = body.attributes.position, c0 = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= 90; i++) { curve.getPointAt(i / 90, c0); const k = Math.min(1, 0.85 + i / 200) * (i < 55 ? 1 : 1 - ((i - 55) / 35) ** 1.6 * 0.92); for (let j = 0; j <= 14; j++) { const n = i * 15 + j; v.fromBufferAttribute(bp, n).sub(c0).multiplyScalar(k).add(c0); bp.setXYZ(n, v.x, v.y, v.z); } }
  g.add(mesh(body, m));
  const dot = paint('#fff3cf', 0.4);
  for (let i = 1; i < 11; i++) { curve.getPointAt(i / 15 + 0.03, c0); const s = mesh(new THREE.SphereGeometry(0.045, 12, 8), dot, c0.x, c0.y + 0.085, c0.z); s.scale.y = 0.4; g.add(s); }
  const head = mesh(new THREE.SphereGeometry(0.17, 20, 16), m, p.x, TOP + 0.16, p.z); head.scale.set(1, 0.8, 1); g.add(head);
  for (const k of [-1, 1]) { const e = p.clone().addScaledVector(side, k * 0.085); g.add(mesh(new THREE.SphereGeometry(0.055, 12, 10), paint('#fffdf6', 0.2), e.x, TOP + 0.29, e.z), mesh(new THREE.SphereGeometry(0.028, 10, 8), paint(INK, 0.2), e.x, TOP + 0.335, e.z)); }
  return g;
}
