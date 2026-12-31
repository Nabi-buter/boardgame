/** 판이 중심인 게임: 세계 한 바퀴, 벽과 미로, 개척자의 섬, 대륙 횡단 열차 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { N, moves, wallError } from '../../../shared/games/fence.ts';
import type { FenceState } from '../../../shared/games/fence.ts';
import { PORTS, EDGES, HEXES, VERTS, hutOk, pathOk } from '../../../shared/games/isle.ts';
import type { IsleView } from '../../../shared/games/isle.ts';
import { ROUTES, TICKETS, TOWNS, TWIN, WILD, linked, open } from '../../../shared/games/rail.ts';
import type { RailView } from '../../../shared/games/rail.ts';
import { SIZE, SPACES, toll, won } from '../../../shared/games/tour.ts';
import type { TourView } from '../../../shared/games/tour.ts';
import { sfx } from '../../sound.ts';
import { sel } from '../../state.ts';
import { image } from '../assets.ts';
import { estate, house, path, plank, ring, robber, scenery, sculpt, spot, woodPawn } from '../models.ts';
import { dieQuat, makeDie, makePawn } from '../pieces.ts';
import { V, gloss, mesh, paint, rbox, surface } from '../util.ts';
import { throwDie } from './dice.ts';
import { BAD, GOOD, INK, LIE, LIT, TableView, backTex, cardTex, drawn, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
/** 두께가 있는 판 위에 그림을 붙인다 */
function board(w: number, h: number, map: THREE.Texture, edge = '#8a4e28', y = 0.2) { const g = new THREE.Group(); g.add(mesh(rbox(w + 0.24, y, h + 0.24, 0.06), surface('walnut', { repeat: 1.4, rough: 0.35, color: edge }), 0, y / 2, 0), mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.45 }), 0, y + 0.004, 0)); return g; }
/** 두 주사위. 굴림 번호가 바뀌면 새로 던진다 */
const dicePieces = (dice: number[], rollId: number, from: P3, spots: P3[], size: number, fresh: boolean): Piece[] => rollId === 0 ? [] : dice.map((v, k) => ({ id: `die${rollId}-${k}`, look: 'd', still: true, pos: spots[k], scale: size, quat: dieQuat(v, k), make: () => { const d = makeDie(size, k ? '#e4483b' : '#fffdf6', k ? '#ffffff' : INK); if (fresh) { if (!k) sfx.dice(); throwDie(d, v, V(...spots[k]), V(from[0] + k * 0.5, 1.5, from[2]), k * 60); } return d; } }));

// ── 세계 한 바퀴 ─────────────────────────────────
const BAND = ['#ff9ab8', '#6cc85a', '#4aa8f0', '#c86af0', '#f0a83a', '#f0583a', '#5ad0e0', '#ffd23a'], C = 0.79, GN = 11, TB = 0.2;
const cellOf = (i: number): [number, number] => { const s = Math.floor(i / 10), k = i % 10; return s === 0 ? [10 - k, 10] : s === 1 ? [0, 10 - k] : s === 2 ? [k, 0] : [10, k]; };
const short = (n: number) => (n < 10 ? `${n}천` : `${n / 10}만`);
const tourMap = () => drawn('tour-map', 2200, 2200, (c, W) => {
  const g = c.createRadialGradient(W / 2, W / 2, 100, W / 2, W / 2, W * 0.75); g.addColorStop(0, '#9ae0f4'); g.addColorStop(1, '#2a8cc8'); c.fillStyle = g; c.fillRect(0, 0, W, W);
  c.save(); c.translate(W / 2, W / 2 + 40); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; const R = 820; for (const r of [210, 420, 620]) { c.beginPath(); c.ellipse(0, 0, r, R, 0, 0, 7); c.stroke(); } for (const y of [-560, -280, 0, 280, 560]) { c.beginPath(); c.moveTo(-Math.sqrt(R * R - y * y), y); c.lineTo(Math.sqrt(R * R - y * y), y); c.stroke(); } c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.restore();
  for (const [n, x, y, z] of [['paris', 480, 1560, 370], ['seoul', 1700, 1560, 390], ['newyork', 470, 760, 340], ['jeju', 1110, 1790, 280], ['airplane', 1700, 680, 370], ['liner', 1760, 1130, 290], ['beijing', 440, 1160, 280]] as const) icon(c, n, x, y, z);
  const l = image('covers/tour_logo'), k = 900 / l.width; c.save(); c.translate(W / 2, W / 2 - 330); c.drawImage(l, -450, (-l.height * k) / 2, 900, l.height * k); c.restore();
  SPACES.forEach((x, i) => {
    const [gx, gz] = cellOf(i), corner = i % 10 === 0, words = x.name.length > 6 ? (x.name.includes(' ') ? [x.name.slice(0, 5), x.name.slice(6)] : [x.name.slice(0, 4), x.name.slice(4)]) : [x.name]; c.save(); c.translate(gx * 200, gz * 200);
    c.fillStyle = corner ? '#fff0c8' : x.kind === 'event' ? '#fff3d0' : x.kind === 'give' ? '#ffe0dc' : x.kind === 'spot' ? '#e4f6dc' : x.kind === 'ride' ? '#e0ecfa' : '#fffaf0'; c.beginPath(); c.roundRect(4, 4, 192, 192, 14); c.fill();
    if (x.group >= 0) { c.fillStyle = BAND[x.group]; c.beginPath(); c.roundRect(4, 4, 192, 40, [14, 14, 0, 0]); c.fill(); }
    const two = words.length > 1; icon(c, x.icon, 100, corner ? 78 : x.group >= 0 ? (two ? 80 : 86) : two ? 60 : 72, corner ? 124 : two ? 78 : 88); words.forEach((w, q) => label(c, w, 100, (two ? 128 : corner ? 166 : 142) + q * 35, two ? 33 : 38, x.kind === 'event' ? '#b0701a' : INK, { max: 186 }));
    if (x.price) { if (two) label(c, short(x.price), 160, 24, 28, INK, { stroke: '#fff' }); else label(c, short(x.price), 100, 180, 30, '#8a4a10'); } c.restore();
  });
});
export class TourTable extends TableView<TourView> {
  private prev: number[] = []; private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.8, tilt: 0.45, lookY: 0.05 }; this.zone = [4.4, -4.4, 4.4]; this.group.add(board(GN * C, GN * C, tourMap(), '#3a6a9a', TB)); }
  private at2(i: number, dx = 0, dz = 0, y = TB): P3 { const [x, z] = cellOf(i); return [(x - 5) * C + dx, y, (z - 5) * C + dz]; }
  protected override onState(v: TourView, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; if (first) this.prev = [...v.pos]; }
  layout(v: TourView): Piece[] {
    const out: Piece[] = [], sl = (sel.value?.to ?? sel.value?.info) as number | undefined, n = v.pos.length;
    v.owner.forEach((o, i) => { if (o < 0) return; const t = toll(v, i), col = this.color(o);
      out.push({ id: `own${i}`, look: `${o}:${t}`, still: true, pos: this.at2(i, 0, SPACES[i].group >= 0 ? -0.315 : 0.315, TB + 0.012), rot: [LIE, 0, 0], make: plaque(`own${col}${t}`, 0.75, 0.17, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); label(c, short(t), W / 2, H / 2 + 1, 38, '#fff', { stroke: 'rgba(10,16,40,.75)' }); }) });
      const l = v.level[i], put = (id: string, lv: number, dx: number) => out.push({ id: `estate${i}${id}`, look: `${o}${lv}`, make: () => estate(lv, col), pos: this.at2(i, dx, -0.09, TB), rot: [0, -0.25, 0], scale: 0.66 }); if (l === 2) { put('a', 1, -0.17); put('b', 1, 0.19); } else if (l) put('a', l === 1 ? 1 : l - 1, 0.19); });
    v.pos.forEach((p, i) => { if (!v.alive[i]) return; const spots = n > 4 ? 3 : 2, dx = ((i % spots) - (spots - 1) / 2) * 0.24, dz = (Math.floor(i / spots) - 0.5) * 0.24 + 0.02, from = this.prev[i] ?? p, path: P3[] = []; const step = (p - from + SIZE) % SIZE;
      if (step && step <= 12) for (let k = 1; k <= step; k++) path.push(this.at2((from + k) % SIZE, dx, dz, TB)); this.prev[i] = p;
      out.push({ id: `pawn${i}`, look: 'p', make: () => makePawn(this.color(i), 0.5), pos: this.at2(p, dx, dz, TB), scale: 0.42, path, delay: this.fresh ? 950 : 0 }); });
    out.push({ id: 'pot', look: `${v.pot}`, still: true, pos: [0, TB + 0.03, 1.55], rot: [LIE, 0, 0], make: plaque(`pot${v.pot}`, 2.5, 0.42, (c, W, H) => { c.fillStyle = '#ffd86a'; c.fillRect(0, 0, W, H); label(c, `복지 기금 ${won(v.pot)}`, W / 2, H / 2 + 1, 21); }) });
    out.push(...dicePieces(v.dice, v.rollId, this.near(v.turn, 5, 0, 1.5), [[-0.45, TB + 0.31, 0.6], [0.45, TB + 0.31, 0.5]], 0.6, this.fresh));
    if (sl !== undefined) out.push({ id: `mark${sl}`, look: 'm', make: () => ring(0.36), pos: this.at2(sl, 0, 0, TB + 0.05) });
    this.fresh = false;
    return out;
  }
  protected override tapAt(x: number, z: number) {
    const gx = Math.floor(x / C + GN / 2), gz = Math.floor(z / C + GN / 2), i = SPACES.findIndex((_, k) => { const [a, b] = cellOf(k); return a === gx && b === gz; });
    if (i < 0) return false;
    if (this.my && this.v.phase === 'fly') { if (i !== this.v.pos[this.v.turn]) sel.value = { to: i }; } else sel.value = sel.value?.info === i ? null : { info: i };
    return true;
  }
  override usable(hit: THREE.Intersection) { return super.usable(hit) || Math.max(Math.abs(hit.point.x), Math.abs(hit.point.z)) > 4.5 * C; }
}

// ── 벽과 미로 ─────────────────────────────────
const F = 0.92, fenceMap = () => drawn('fence-map', 1008, 1008, (c, W) => { const u = W / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { c.fillStyle = '#5a2c18'; c.fillRect(x * u, y * u, u, u); c.fillStyle = (x + y) % 2 ? '#c88a52' : '#bf8048'; c.beginPath(); c.roundRect(x * u + 6, y * u + 6, u - 12, u - 12, 12); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 3; k++) { const a = x * u + 20 + ((x * 31 + y * 17 + k * 37) % 72), b = y * u + 20 + ((x * 13 + y * 41 + k * 29) % 72); c.beginPath(); c.arc(a, b, 3, 0, 7); c.fill(); } } });
export class FenceTable extends TableView<FenceState> {
  private turnBy: number;
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.1, tilt: 0.6, lookY: 0.05 }; const v = s.view as FenceState; this.turnBy = (v.side[this.base] * Math.PI) / 2; this.group.rotation.y = this.turnBy; this.group.add(board(N * F, N * F, fenceMap(), '#7a4426'));
    // 도착할 줄을 그 사람 색으로
    v.side.forEach((side, i) => { const g = new THREE.Group(); g.rotation.y = -(side * Math.PI) / 2; const strip = mesh(rbox(N * F, 0.06, 0.1, 0.02), gloss(this.color(i)), 0, 0.22, -(N * F) / 2 - 0.05); g.add(strip); this.group.add(g); });
  }
  private cell(c: number, y = 0.2): P3 { return [((c % N) - 4) * F, y, (Math.floor(c / N) - 4) * F]; }
  private wall(o: 'h' | 'v', i: number): { pos: P3; rot: P3 } { return { pos: [((i % 8) - 3) * F - F / 2, 0.2, (Math.floor(i / 8) - 3) * F - F / 2], rot: [0, o === 'h' ? 0 : Math.PI / 2, 0] }; }
  layout(v: FenceState): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { o: 'h' | 'v'; i: number } | null;
    v.pos.forEach((c, i) => out.push({ id: `r${i}`, look: 'r', make: () => woodPawn(this.color(i)), pos: this.cell(c), rot: [0, -(v.side[i] * Math.PI) / 2 + Math.PI, 0], scale: 1 }));
    for (const o of ['h', 'v'] as const) for (const i of v[o]) out.push({ id: `${o}${i}`, look: 'w', make: () => plank('#ffe6bc'), ...this.wall(o, i) });
    if (this.my) {
      if (!s) for (const c of moves(v, me!)) out.push({ id: `m${c}`, look: 'm', make: () => spot(0.24), pos: this.cell(c, 0.225), tap: () => this.act({ t: 'move', to: c }) });
      else { const bad = !!wallError(v, me!, s.o, s.i); out.push({ id: 'ghost', look: `${bad}`, make: () => plank(bad ? BAD : GOOD), ...this.wall(s.o, s.i) }); }
    }
    return out;
  }
  protected override tapAt(px: number, pz: number) {
    if (!this.my) return false;
    const p = V(px, 0, pz).applyAxisAngle(V(0, 1, 0), -this.turnBy), x = p.x / F + 4.5, z = p.z / F + 4.5; if (x < -0.2 || z < -0.2 || x > 9.2 || z > 9.2) { sel.value = null; return false; }
    const dx = Math.abs(x - Math.round(x)), dz = Math.abs(z - Math.round(z)), cl = (n: number) => Math.min(7, Math.max(0, n)), cell = Math.floor(z) * N + Math.floor(x);
    if (Math.min(dx, dz) > 0.3 && !sel.value && moves(this.v, this.snap.mySeat!).includes(cell)) { this.act({ t: 'move', to: cell }); return true; }
    sel.value = { o: dz < dx ? 'h' : 'v', i: cl(Math.round(z) - 1) * 8 + cl(Math.round(x) - 1) }; return true;
  }
  override usable() { return this.my; }
}

// ── 개척자의 섬 ────────────────────────────────────
export const RES_ICON = ['lumber', 'bricks', 'woolly', 'wheat', 'ore'];
const LAND = ['#4f9a48', '#c87a4a', '#94d45c', '#e0b83a', '#98a4b4', '#ecd090'], U = 0.98, HY = 0.24;
export class IsleTable extends TableView<IsleView> {
  private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.1, tilt: 0.56, lookY: 0.05 }; const v = s.view as IsleView;
    this.group.add(mesh(new THREE.CylinderGeometry(5.0, 5.05, 0.06, 90), gloss('#2aa8d0', 0.15), 0, 0.03, 0), mesh(new THREE.CylinderGeometry(4.55, 4.75, 0.08, 6).rotateY(Math.PI / 6), paint('#f3dfa6', 0.95), 0, 0.07, 0));
    const geo = new THREE.CylinderGeometry(0.955 * U, 0.98 * U, 0.16, 6);
    HEXES.forEach((h, i) => { const g = new THREE.Group(); g.position.set(h.x * U, HY - 0.08, h.y * U); g.add(mesh(geo, paint(LAND[v.land[i]], 0.85))); const d = scenery(v.land[i]); d.position.set(0, 0.08, -0.17); d.scale.multiplyScalar(0.86); g.add(d); this.group.add(g); });
    // 항구: 바닷가 변 바깥에 교환 비율 표지와 두 모퉁이로 이어지는 다리
    PORTS.forEach((e, i) => { const [a, b] = EDGES[e].map((q) => VERTS[q]), mx = ((a.x + b.x) / 2) * U, mz = ((a.y + b.y) / 2) * U, L = Math.hypot(mx, mz), X = mx * (1 + 0.5 / L), Z = mz * (1 + 0.5 / L), r = v.ports[i];
      for (const q of [a, b]) { const x = q.x * U, z = q.y * U, dx = X - x, dz = Z - z, l = Math.hypot(dx, dz), m = mesh(rbox(l * 0.82, 0.03, 0.08, 0.01), paint('#8a5a30', 0.8), x + dx * 0.55, 0.125, z + dz * 0.55); m.rotation.y = -Math.atan2(dz, dx); this.group.add(m); }
      const sign = mesh(new THREE.PlaneGeometry(0.62, 0.46).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cardTex(`port${r}`, 0.62, 0.46, (c, W, H) => { c.fillStyle = r < 0 ? '#2a5a8a' : '#fffaf0'; c.fillRect(0, 0, W, H); c.strokeStyle = '#8a5a30'; c.lineWidth = 12; c.strokeRect(0, 0, W, H); if (r >= 0) icon(c, RES_ICON[r], W * 0.31, H / 2, H * 0.72, false); label(c, r < 0 ? '3:1' : '2:1', r < 0 ? W / 2 : W * 0.7, H / 2 + 3, r < 0 ? 88 : 62, r < 0 ? '#fff' : INK); }), roughness: 0.7 }), X, 0.16, Z); this.group.add(sign); });
  }
  protected override onState(v: IsleView, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; }
  private vert(i: number, y = HY): P3 { return [VERTS[i].x * U, y, VERTS[i].y * U]; }
  private edge(e: number, y = HY): { pos: P3; rot: P3 } { const [a, b] = EDGES[e], p = VERTS[a], q = VERTS[b]; return { pos: [((p.x + q.x) / 2) * U, y, ((p.y + q.y) / 2) * U], rot: [0, -Math.atan2(q.y - p.y, q.x - p.x), 0] }; }
  layout(v: IsleView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat!, sum = v.dice[0] + v.dice[1], mode = v.phase === 'main' ? (sel.value?.mode as string | undefined) : v.phase;
    v.nums.forEach((n, h) => { if (!n) return; const p: P3 = [HEXES[h].x * U, HY + 0.36, HEXES[h].y * U + 0.54]; out.push({ id: `n${h}`, look: 'n', still: true, pos: p, rot: [0.55, 0, 0], make: () => { const g = new THREE.Group(), hot = n === 6 || n === 8; g.add(mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.05, 30), paint('#fff6dc', 0.6)), mesh(new THREE.CircleGeometry(0.235, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cardTex(`num${n}`, 0.5, 0.5, (c, W, H) => { c.fillStyle = '#fff6dc'; c.fillRect(0, 0, W, H); label(c, `${n}`, W / 2, 88, 108, hot ? '#d8281c' : INK); const k = 6 - Math.abs(7 - n); for (let i = 0; i < k; i++) { c.beginPath(); c.arc(W / 2 + (i - (k - 1) / 2) * 19, 158, 7, 0, 7); c.fill(); } }), roughness: 0.6 }), 0, 0.027, 0)); g.userData.size = [0.25, 0, 'ring']; return g; }, lit: v.rollId > 0 && n === sum && h !== v.robber && LIT }); });
    v.knights.forEach((k, i) => { if (k) { const q = [1.5, -1.5].map((x) => this.near(i, 5.3, x, 0.05)), a = i === this.snap.mySeat ? this.near(i, 5.3, 2.2, 0.05) : q[0][2] >= q[1][2] - 0.01 ? q[0] : q[1]; out.push({ id: `kn${i}`, look: `${k}${v.army === i}`, still: true, pos: a, rot: [LIE, 0, 0], make: plaque(`kn${k}${v.army === i}${this.color(i)}`, 1.15, 0.34, (c, W, H) => { c.fillStyle = v.army === i ? '#ffd86a' : '#fffaf0'; c.fillRect(0, 0, W, H); c.fillStyle = this.color(i); c.fillRect(0, 0, 10, H); label(c, `기사 ${k}${v.army === i ? ' · 기사단' : ''}`, W / 2 + 5, H / 2 + 1, 24, INK, { max: W - 24 }); }) }); } });
    out.push({ id: 'robber', look: 'm', make: robber, pos: [HEXES[v.robber].x * U + 0.42, HY, HEXES[v.robber].y * U + 0.34] });
    v.paths.forEach((p, e) => { if (p >= 0) out.push({ id: `e${e}`, look: 'e', make: () => path(this.color(p), 0.72 * U), ...this.edge(e) }); });
    v.huts.forEach((h, i) => { if (h.lv) out.push({ id: `v${i}`, look: `${h.lv}`, make: () => house(this.color(h.seat), h.lv > 1), pos: this.vert(i, HY + 0.012), rot: [0, 0.3, 0], scale: 1 }); });
    out.push(...dicePieces(v.dice, v.rollId, this.near(v.turn, 5, 0, 1.5), [[3.75, 0.33, 3.0], [4.35, 0.33, 2.55]], 0.52, this.fresh)); this.fresh = false;
    if (this.my) {
      if (mode === 'hut') VERTS.forEach((_, i) => { if (hutOk(v, me, i, v.phase === 'hut')) out.push({ id: `s${i}`, look: 's', make: () => spot(0.15), pos: this.vert(i, HY + 0.03), tap: () => this.act({ t: 'hut', at: i }) }); });
      if (mode === 'path' || mode === 'free') EDGES.forEach((_, e) => { if (pathOk(v, me, e, v.phase === 'path' ? v.from : -1)) out.push({ id: `s${e}`, look: 'p', make: () => path('#ffcf2e', 0.6 * U), ...this.edge(e, HY + 0.02), tap: () => this.act({ t: 'path', at: e }) }); });
      if (mode === 'house') v.huts.forEach((h, i) => { if (h.seat === me && h.lv === 1) out.push({ id: `s${i}`, look: 'h', make: () => ring(0.36), pos: this.vert(i, HY + 0.06), tap: () => this.act({ t: 'house', at: i }) }); });
      if (mode === 'robber') HEXES.forEach((h, i) => { if (i !== v.robber) out.push({ id: `s${i}`, look: 'x', make: () => ring(0.5), pos: [h.x * U, HY + 0.08, h.y * U], tap: () => this.act({ t: 'robber', at: i }) }); });
    }
    return out;
  }
  /** 작은 표시를 정확히 못 눌러도 가까운 자리를 고른다 */
  protected override tapAt(x: number, z: number) {
    if (!this.my) return false; let best: (() => void) | undefined, d = 0.5;
    for (const l of this.live.values()) if (l.spec.tap && l.spec.id.startsWith('s')) { const q = Math.hypot(l.spec.pos[0] - x, l.spec.pos[2] - z); if (q < d) { d = q; best = l.spec.tap; } }
    if (best) { sfx.step(); best(); } return !!best;
  }
}

// ── 대륙 횡단 열차 ───────────────────────────────────
export const RAIL_HEX = ['#e4483b', '#2f6fe0', '#f2b01e', '#2ea66a', '#8b4fd8', '#f27a24', '#f4f2ea', '#33323c', '#e8e4f0'];
const S = 1.0, RW = 10.4, RH = 7.3, RZ = -0.75, town = (i: number): [number, number] => [(TOWNS[i][1] as number) * S, (TOWNS[i][2] as number) * S];
/** 노선 r의 k번째 칸 가운데와 기울기. bend는 겹쳐 보이지 않게 살짝 휜 정도 */
function slotAt(r: number, k: number): { x: number; z: number; a: number; len: number } { const [a, b, n] = ROUTES[r], [x0, z0] = town(a), [x1, z1] = town(b), L = Math.hypot(x1 - x0, z1 - z0), u = (L - 0.36) / n, t = (0.18 + u * (k + 0.5)) / L, off = TWIN[r] < 0 ? 0 : TWIN[r] > r ? -0.115 : 0.115; return { x: x0 + (x1 - x0) * t - ((z1 - z0) / L) * off, z: z0 + (z1 - z0) * t + ((x1 - x0) / L) * off, a: Math.atan2(z1 - z0, x1 - x0), len: u * 0.9 }; }
const railMap = () => drawn('rail-map', 2300, Math.round((2300 * RH) / RW), (c, W, H) => {
  const u = W / RW, X = (x: number) => (x + RW / 2) * u, Z = (z: number) => (z + RH / 2) * u; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dcefc0'); g.addColorStop(1, '#f4e2a8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#9ad4e8'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(W * 0.12, H * 0.02, W * 0.04, H * 0.3, 0, H * 0.34); c.fill(); c.beginPath(); c.moveTo(W, H * 0.45); c.bezierCurveTo(W * 0.95, H * 0.7, W * 0.9, H * 0.98, W * 0.8, H); c.lineTo(W, H); c.fill();
  c.globalAlpha = 0.8; for (let i = 0; i < 44; i++) { const x = (i * 337.7 + 90) % W, y = (i * 523.1 + 60) % H; if (TOWNS.some((t) => Math.hypot(X(t[1] * S) - x, Z(t[2] * S) - y) < 90)) continue; const s = 46 + (i % 3) * 10; c.drawImage(image(`icons/${i % 6 === 0 ? 'rock' : 'tree'}`), x - s / 2, y - s / 2, s, s); } c.globalAlpha = 1;
  ROUTES.forEach(([, , n, col], r) => { for (let k = 0; k < n; k++) { const p = slotAt(r, k); c.save(); c.translate(X(p.x), Z(p.z)); c.rotate(p.a); const w = p.len * u, h = 0.17 * u; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 9); c.fill(); c.fillStyle = col < 0 ? '#a8a294' : RAIL_HEX[col]; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 7); c.fill(); c.strokeStyle = 'rgba(20,32,60,.55)'; c.lineWidth = 3; c.stroke(); c.restore(); } });
  TOWNS.forEach((t) => { const x = X(t[1] * S), y = Z(t[2] * S); c.fillStyle = '#14203c'; c.beginPath(); c.arc(x, y, 27, 0, 7); c.fill(); c.fillStyle = '#ffcf2e'; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill(); });
});
const railNames = () => drawn('rail-names', 2300, Math.round((2300 * RH) / RW), (c, W) => { const u = W / RW; TOWNS.forEach((t) => label(c, t[0], ((t[1] as number) * S + RW / 2) * u, ((t[2] as number) * S + RH / 2) * u + 46, 41, INK, { stroke: '#fffdf6' })); });
const railCard = (k: number) => cardTex(`rail:${k}`, 1.2, 0.8, (c, W, H) => { if (k === WILD) { sheet(c, W, H, '#fff', '#c8b0f0'); RAIL_HEX.slice(0, 8).forEach((h, i) => { c.fillStyle = h; c.fillRect(9 + (i * (W - 18)) / 8, H - 30, (W - 18) / 8 + 1, 21); }); } else sheet(c, W, H, '#fffaf0', RAIL_HEX[k]); if (k === WILD) icon(c, 'train', W / 2, H / 2 - 6, 104); else icon(c, `car${k}`, W / 2, H / 2, 132); });
export class RailTable extends TableView<RailView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.35, tilt: 0.42, lookY: 0 }; this.mySpot = V(-4.7, 0, 4.1); this.zone = [5.32, -4.52, 3.02]; const b = board(RW, RH, railMap(), '#a8683a', 0.14); b.position.z = RZ; this.group.add(b);
    // 도시 이름은 기차보다 위에 띄워 가려지지 않게 한다
    const names = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: railNames(), transparent: true, depthWrite: false, depthTest: false })); names.renderOrder = 3; names.position.set(0, 0.2, RZ); names.raycast = () => {}; this.group.add(names); }
  layout(v: RailView): Piece[] {
    const out: Piece[] = [], y = 0.15, s = sel.value as { route?: number } | null, back = backTex('rail', '#3aa08a', '#14544a', 'train', 1.2, 0.8), my = this.my && !v.choose.length;
    v.owner.forEach((o, r) => { const n = ROUTES[r][2], mk = (col: string) => () => { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const p = slotAt(r, k), t = sculpt('wagon', col, Math.min(0.34, p.len * 0.94)); t.position.set(p.x, 0.005, p.z + RZ); t.rotation.y = -p.a; g.add(t); } return g; };
      if (o >= 0) out.push({ id: `r${r}`, look: `${o}`, make: mk(this.color(o)), pos: [0, y, 0], from: [0, 1.2, 0] }); else if (s?.route === r) out.push({ id: `sel${r}`, look: 's', make: mk('#ffcf2e'), pos: [0, y - 0.06, 0] }); });
    // 내 노선표의 두 도시
    [...v.mine, ...v.choose].forEach((t, i) => { const done = this.snap.mySeat !== null && linked(v.owner, this.snap.mySeat, TICKETS[t]); for (const k of [TICKETS[t].a, TICKETS[t].b]) { const [x, z] = town(k); out.push({ id: `t${i}-${k}`, look: `${done}`, make: () => ring(0.17 + (i % 6) * 0.04, done ? '#2ed07a' : ['#ff3a6a', '#3a5aff', '#a83af0', '#ff8a1c', '#10b8c8', '#5a3a1a'][i % 6]), pos: [x, y + 0.04, z + RZ] }); } });
    if (v.deck) out.push({ id: 'deck', look: 'd', make: () => flat(null, back, 1.2, 0.8), pos: [-3.25, 0.1, 3.95], rot: [LIE, 0, 0], lit: my && '#ffe9a0', tap: my ? () => this.act({ t: 'draw', from: -1 }) : undefined });
    v.market.forEach((c, i) => { const ok = my && !(c === WILD && v.drawn); out.push({ id: `mk${i}`, look: `${c}:${i}`, make: () => flat(railCard(c), back, 1.2, 0.8), pos: [-1.95 + i * 1.29, 0.06, 3.95], rot: [LIE, 0, 0], dim: my && !ok, lit: ok && '#ffe9a0', tap: ok ? () => this.act({ t: 'draw', from: i }) : undefined }); });
    return out;
  }
  protected override tapAt(x: number, z: number) {
    if (!this.my || this.v.drawn || this.v.choose.length) return false; let best = -1, d = 0.3;
    ROUTES.forEach(([, , n], r) => { if (open(this.v, this.snap.mySeat!, r)) for (let k = 0; k < n; k++) { const p = slotAt(r, k), q = Math.hypot(p.x - x, p.z + RZ - z); if (q < d) { d = q; best = r; } } });
    sel.value = best >= 0 ? { route: best } : null; return best >= 0;
  }
  override usable(hit: THREE.Intersection) { return super.usable(hit) || (this.my && Math.abs(hit.point.x) < RW / 2 && hit.point.z < 2.9); }
}
