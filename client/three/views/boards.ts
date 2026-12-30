/** 판이 중심인 게임: 은하 부동산, 토끼 울타리, 새싹 섬, 철길 잇기 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { N, moves, wallError } from '../../../shared/games/fence.ts';
import type { FenceState } from '../../../shared/games/fence.ts';
import { EDGES, HEXES, VERTS, hutOk, pathOk } from '../../../shared/games/isle.ts';
import type { IsleView } from '../../../shared/games/isle.ts';
import { ROUTES, TICKETS, TOWNS, WILD, linked } from '../../../shared/games/rail.ts';
import type { RailView } from '../../../shared/games/rail.ts';
import { SIZE, SPACES, toll } from '../../../shared/games/tour.ts';
import type { TourState } from '../../../shared/games/tour.ts';
import { sfx } from '../../sound.ts';
import { sel } from '../../state.ts';
import { image } from '../assets.ts';
import { dome, fencing, house, mole, path, rabbit, ring, scenery, spot } from '../models.ts';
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

// ── 은하 부동산 ─────────────────────────────────
export const PLANET_ICON = (i: number) => { const x = SPACES[i]; return x.kind === 'planet' ? `planet${x.group}` : { port: 'station', event: 'comet', start: 'rocket', hole: 'hole', fest: 'fest', warp: 'warp' }[x.kind]!; };
const BAND = ['#ff9ab8', '#6cc85a', '#4aa8f0', '#c86af0', '#f0a83a', '#f0583a', '#5ad0e0', '#ffd23a'], C = 1.05, TB = 0.2;
const cellOf = (i: number): [number, number] => { const s = Math.floor(i / 7), k = i % 7; return s === 0 ? [7 - k, 7] : s === 1 ? [0, 7 - k] : s === 2 ? [k, 0] : [7, k]; };
const tourMap = () => drawn('tour-map', 1600, 1600, (c, W) => {
  const g = c.createRadialGradient(W / 2, W / 2, 100, W / 2, W / 2, W * 0.75); g.addColorStop(0, '#4a2a9a'); g.addColorStop(1, '#160c40'); c.fillStyle = g; c.fillRect(0, 0, W, W);
  c.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { c.globalAlpha = 0.3 + ((i * 7) % 10) / 14; const r = 1 + (i % 4) * 0.8; c.beginPath(); c.arc((i * 587.3) % W, (i * 911.7) % W, r, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.save(); c.globalAlpha = 0.85; icon(c, 'planet3', 480, 1060, 260); icon(c, 'rocket', 1130, 500, 210); icon(c, 'planet6', 1120, 1090, 170); c.restore(); const l = image('covers/tour_logo'), k = 640 / l.width; c.save(); c.translate(W / 2, W / 2 - 200); c.drawImage(l, -320, (-l.height * k) / 2, 640, l.height * k); c.restore();
  SPACES.forEach((x, i) => {
    const [gx, gz] = cellOf(i), a = gx * 200, b = gz * 200, corner = x.price === 0 && x.kind !== 'event'; c.save(); c.translate(a, b);
    c.fillStyle = corner ? '#fff0c8' : x.kind === 'event' ? '#2f2470' : '#fffaf0'; c.beginPath(); c.roundRect(4, 4, 192, 192, 14); c.fill();
    if (x.group >= 0) { c.fillStyle = BAND[x.group]; c.beginPath(); c.roundRect(4, 4, 192, 42, [14, 14, 0, 0]); c.fill(); }
    icon(c, PLANET_ICON(i), 100, corner ? 86 : x.group >= 0 ? 92 : 82, corner ? 136 : 96); label(c, x.name, 100, corner ? 170 : 148, corner ? 33 : 32, x.kind === 'event' ? '#ffe08a' : INK, { max: 184 });
    if (x.price) label(c, `${x.price}`, 100, 178, 24, '#8a4a10'); c.restore();
  });
});
export class TourTable extends TableView<TourState> {
  private prev: number[] = []; private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.75, tilt: 0.5, lookY: 0.05 }; this.group.add(board(8 * C, 8 * C, tourMap(), '#5a3a8a', TB)); }
  private at2(i: number, dx = 0, dz = 0, y = TB): P3 { const [x, z] = cellOf(i); return [(x - 3.5) * C + dx, y, (z - 3.5) * C + dz]; }
  protected override onState(v: TourState, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; if (first) this.prev = [...v.pos]; }
  layout(v: TourState): Piece[] {
    const out: Piece[] = [], sl = sel.value?.to as number | undefined, n = v.pos.length;
    v.owner.forEach((o, i) => { if (o < 0) return; const t = toll(v, i), col = this.color(o);
      out.push({ id: `own${i}`, look: `${o}:${t}`, still: true, pos: this.at2(i, 0, 0.4, TB + 0.03), rot: [LIE, 0, 0], make: plaque(`own${col}${t}`, 0.96, 0.24, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); label(c, `통행 ${t}`, W / 2, H / 2 + 1, 33, '#fff', { stroke: 'rgba(10,16,40,.75)' }); }) });
      for (let k = 0; k < v.level[i]; k++) out.push({ id: `dome${i}-${k}`, look: `${o}`, make: () => dome(col), pos: this.at2(i, (k - 1) * 0.31, -0.4, TB) }); });
    v.pos.forEach((p, i) => { if (!v.alive[i]) return; const spots = n > 4 ? 3 : 2, dx = ((i % spots) - (spots - 1) / 2) * 0.32, dz = (Math.floor(i / spots) - 0.5) * 0.34 + 0.02, from = this.prev[i] ?? p, path: P3[] = []; const step = (p - from + SIZE) % SIZE;
      if (step && step <= 12) for (let k = 1; k <= step; k++) path.push(this.at2((from + k) % SIZE, dx, dz, TB)); this.prev[i] = p;
      out.push({ id: `pawn${i}`, look: 'p', make: () => makePawn(this.color(i), 0.5), pos: this.at2(p, dx, dz, TB), scale: 0.5, path, delay: this.fresh ? 950 : 0 }); });
    out.push({ id: 'pot', look: `${v.pot}`, still: true, pos: [0, TB + 0.03, 1.75], rot: [LIE, 0, 0], make: plaque(`pot${v.pot}`, 2.5, 0.42, (c, W, H) => { c.fillStyle = '#ffd86a'; c.fillRect(0, 0, W, H); label(c, `축제 상금 ${v.pot}`, W / 2, H / 2 + 1, 21); }) });
    out.push(...dicePieces(v.dice, v.rollId, this.near(v.turn, 5, 0, 1.5), [[-0.45, TB + 0.31, 0.85], [0.45, TB + 0.31, 0.75]], 0.6, this.fresh));
    if (sl !== undefined) out.push({ id: `mark${sl}`, look: 'm', make: () => ring(0.42), pos: this.at2(sl, 0, 0, TB + 0.05) });
    this.fresh = false;
    return out;
  }
  protected override tapAt(x: number, z: number) {
    if (!this.my || this.v.phase !== 'warp') return false;
    const gx = Math.floor(x / C + 4), gz = Math.floor(z / C + 4), i = SPACES.findIndex((_, k) => { const [a, b] = cellOf(k); return a === gx && b === gz; });
    if (i >= 0 && i !== this.v.pos[this.v.turn]) sel.value = { to: i }; return i >= 0;
  }
  override usable(hit: THREE.Intersection) { return super.usable(hit) || (this.my && this.v.phase === 'warp' && Math.max(Math.abs(hit.point.x), Math.abs(hit.point.z)) > 3 * C); }
}

// ── 토끼 울타리 ─────────────────────────────────
const F = 0.92, fenceMap = () => drawn('fence-map', 1008, 1008, (c, W) => { const u = W / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { c.fillStyle = '#4f9a38'; c.fillRect(x * u, y * u, u, u); c.fillStyle = (x + y) % 2 ? '#8ed65c' : '#7cc84e'; c.beginPath(); c.roundRect(x * u + 6, y * u + 6, u - 12, u - 12, 12); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 3; k++) { const a = x * u + 20 + ((x * 31 + y * 17 + k * 37) % 72), b = y * u + 20 + ((x * 13 + y * 41 + k * 29) % 72); c.beginPath(); c.arc(a, b, 3, 0, 7); c.fill(); } } });
export class FenceTable extends TableView<FenceState> {
  private turnBy: number;
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 4.7, tilt: 0.6, lookY: 0.05 }; const v = s.view as FenceState; this.turnBy = (v.side[this.base] * Math.PI) / 2; this.group.rotation.y = this.turnBy; this.group.add(board(N * F, N * F, fenceMap(), '#6a9a4a'));
    // 도착할 당근밭 줄을 그 사람 색으로
    v.side.forEach((side, i) => { const g = new THREE.Group(); g.rotation.y = -(side * Math.PI) / 2; const strip = mesh(rbox(N * F, 0.06, 0.1, 0.02), gloss(this.color(i)), 0, 0.22, -(N * F) / 2 - 0.05); g.add(strip); for (let k = 0; k < N; k++) { const r = mesh(new THREE.ConeGeometry(0.09, 0.26, 12).rotateX(Math.PI), paint('#ff7a1c', 0.5), (k - 4) * F, 0.3, -(N * F) / 2 - 0.05), l = mesh(new THREE.ConeGeometry(0.06, 0.14, 7), paint('#3fae44', 0.6), (k - 4) * F, 0.49, -(N * F) / 2 - 0.05); g.add(r, l); } this.group.add(g); });
  }
  private cell(c: number, y = 0.2): P3 { return [((c % N) - 4) * F, y, (Math.floor(c / N) - 4) * F]; }
  private wall(o: 'h' | 'v', i: number): { pos: P3; rot: P3 } { return { pos: [((i % 8) - 3) * F - F / 2, 0.2, (Math.floor(i / 8) - 3) * F - F / 2], rot: [0, o === 'h' ? 0 : Math.PI / 2, 0] }; }
  layout(v: FenceState): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { o: 'h' | 'v'; i: number } | null;
    v.pos.forEach((c, i) => out.push({ id: `r${i}`, look: 'r', make: () => rabbit(this.color(i)), pos: this.cell(c), rot: [0, -(v.side[i] * Math.PI) / 2 + Math.PI, 0], scale: 0.86 }));
    for (const o of ['h', 'v'] as const) for (const i of v[o]) out.push({ id: `${o}${i}`, look: 'w', make: () => fencing('#fff2d8'), ...this.wall(o, i) });
    if (this.my) {
      if (!s) for (const c of moves(v, me!)) out.push({ id: `m${c}`, look: 'm', make: () => spot(0.24), pos: this.cell(c, 0.225), tap: () => this.act({ t: 'move', to: c }) });
      else { const bad = !!wallError(v, me!, s.o, s.i); out.push({ id: 'ghost', look: `${bad}`, make: () => fencing(bad ? BAD : GOOD), ...this.wall(s.o, s.i) }); }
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

// ── 새싹 섬 ────────────────────────────────────
export const RES_ICON = ['tree', 'clay', 'dew', 'sprout', 'rock'];
const LAND = ['#4fae52', '#d8804a', '#8ad0f0', '#e8c84a', '#a8b2c0', '#f0dca0'], U = 0.98, HY = 0.24;
export class IsleTable extends TableView<IsleView> {
  private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.1, tilt: 0.56, lookY: 0.05 }; const v = s.view as IsleView;
    this.group.add(mesh(new THREE.CylinderGeometry(5.0, 5.05, 0.06, 90), gloss('#2aa8d0', 0.15), 0, 0.03, 0), mesh(new THREE.CylinderGeometry(4.55, 4.75, 0.08, 6).rotateY(Math.PI / 6), paint('#f3dfa6', 0.95), 0, 0.07, 0));
    const geo = new THREE.CylinderGeometry(0.955 * U, 0.98 * U, 0.16, 6);
    HEXES.forEach((h, i) => { const g = new THREE.Group(); g.position.set(h.x * U, HY - 0.08, h.y * U); g.add(mesh(geo, paint(LAND[v.land[i]], 0.85))); const d = scenery(v.land[i]); d.position.y = 0.08; g.add(d); this.group.add(g); });
  }
  protected override onState(v: IsleView, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; }
  private vert(i: number, y = HY): P3 { return [VERTS[i].x * U, y, VERTS[i].y * U]; }
  private edge(e: number, y = HY): { pos: P3; rot: P3 } { const [a, b] = EDGES[e], p = VERTS[a], q = VERTS[b]; return { pos: [((p.x + q.x) / 2) * U, y, ((p.y + q.y) / 2) * U], rot: [0, -Math.atan2(q.y - p.y, q.x - p.x), 0] }; }
  layout(v: IsleView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat!, sum = v.dice[0] + v.dice[1], mode = v.phase === 'main' ? (sel.value?.mode as string | undefined) : v.phase;
    v.nums.forEach((n, h) => { if (!n) return; const p: P3 = [HEXES[h].x * U, HY + 0.02, HEXES[h].y * U + 0.3]; out.push({ id: `n${h}`, look: 'n', still: true, pos: p, make: () => { const g = new THREE.Group(), hot = n === 6 || n === 8; g.add(mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.05, 30), paint('#fff6dc', 0.6)), mesh(new THREE.CircleGeometry(0.235, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cardTex(`num${n}`, 0.5, 0.5, (c, W, H) => { c.fillStyle = '#fff6dc'; c.fillRect(0, 0, W, H); label(c, `${n}`, W / 2, 88, 108, hot ? '#d8281c' : INK); const k = 6 - Math.abs(7 - n); for (let i = 0; i < k; i++) { c.beginPath(); c.arc(W / 2 + (i - (k - 1) / 2) * 19, 158, 7, 0, 7); c.fill(); } }), roughness: 0.6 }), 0, 0.027, 0)); g.userData.size = [0.25, 0, 'ring']; return g; }, lit: v.rollId > 0 && n === sum && h !== v.mole && LIT }); });
    out.push({ id: 'mole', look: 'm', make: mole, pos: [HEXES[v.mole].x * U, HY, HEXES[v.mole].y * U - 0.12], scale: 0.8 });
    v.paths.forEach((p, e) => { if (p >= 0) out.push({ id: `e${e}`, look: 'e', make: () => path(this.color(p), 0.72 * U), ...this.edge(e) }); });
    v.huts.forEach((h, i) => { if (h.lv) out.push({ id: `v${i}`, look: `${h.lv}`, make: () => house(this.color(h.seat), h.lv > 1), pos: this.vert(i), rot: [0, 0.3, 0], scale: h.lv > 1 ? 0.95 : 1 }); });
    out.push(...dicePieces(v.dice, v.rollId, this.near(v.turn, 5, 0, 1.5), [[3.75, 0.33, 3.0], [4.35, 0.33, 2.55]], 0.52, this.fresh)); this.fresh = false;
    if (this.my) {
      if (mode === 'hut') VERTS.forEach((_, i) => { if (hutOk(v, me, i, v.phase === 'hut')) out.push({ id: `s${i}`, look: 's', make: () => spot(0.15), pos: this.vert(i, HY + 0.03), tap: () => this.act({ t: 'hut', at: i }) }); });
      if (mode === 'path') EDGES.forEach((_, e) => { if (pathOk(v, me, e, v.phase === 'path' ? v.from : -1)) out.push({ id: `s${e}`, look: 'p', make: () => path('#ffcf2e', 0.6 * U), ...this.edge(e, HY + 0.02), tap: () => this.act({ t: 'path', at: e }) }); });
      if (mode === 'house') v.huts.forEach((h, i) => { if (h.seat === me && h.lv === 1) out.push({ id: `s${i}`, look: 'h', make: () => ring(0.36), pos: this.vert(i, HY + 0.06), tap: () => this.act({ t: 'house', at: i }) }); });
      if (mode === 'mole') HEXES.forEach((h, i) => { if (i !== v.mole) out.push({ id: `s${i}`, look: 'x', make: () => ring(0.5), pos: [h.x * U, HY + 0.08, h.y * U], tap: () => this.act({ t: 'mole', at: i }) }); });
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

// ── 철길 잇기 ───────────────────────────────────
export const RAIL_HEX = ['#e4483b', '#2f6fe0', '#f2b01e', '#2ea66a', '#8b4fd8', '#f27a24', '#e8e4f0'];
const S = 0.98, RW = 10.4, RH = 7.3, RZ = -0.75, town = (i: number): [number, number] => [(TOWNS[i][1] as number) * S, (TOWNS[i][2] as number) * S];
/** 노선 r의 k번째 칸 가운데와 기울기. bend는 겹쳐 보이지 않게 살짝 휜 정도 */
function slotAt(r: number, k: number): { x: number; z: number; a: number; len: number } { const [a, b, n] = ROUTES[r], [x0, z0] = town(a), [x1, z1] = town(b), L = Math.hypot(x1 - x0, z1 - z0), u = (L - 0.5) / n, t = (0.25 + u * (k + 0.5)) / L; return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, a: Math.atan2(z1 - z0, x1 - x0), len: u * 0.9 }; }
const railMap = () => drawn('rail-map', 1800, Math.round((1800 * RH) / RW), (c, W, H) => {
  const u = W / RW, X = (x: number) => (x + RW / 2) * u, Z = (z: number) => (z + RH / 2) * u; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dcefc0'); g.addColorStop(1, '#f4e2a8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#9ad4e8'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(W * 0.12, H * 0.02, W * 0.04, H * 0.3, 0, H * 0.34); c.fill(); c.beginPath(); c.moveTo(W, H * 0.45); c.bezierCurveTo(W * 0.95, H * 0.7, W * 0.9, H * 0.98, W * 0.8, H); c.lineTo(W, H); c.fill();
  c.globalAlpha = 0.8; for (let i = 0; i < 44; i++) { const x = (i * 337.7 + 90) % W, y = (i * 523.1 + 60) % H; if (TOWNS.some((t) => Math.hypot(X(t[1] * S) - x, Z(t[2] * S) - y) < 90)) continue; const s = 46 + (i % 3) * 10; c.drawImage(image(`icons/${i % 6 === 0 ? 'rock' : 'tree'}`), x - s / 2, y - s / 2, s, s); } c.globalAlpha = 1;
  ROUTES.forEach(([, , n, col], r) => { for (let k = 0; k < n; k++) { const p = slotAt(r, k); c.save(); c.translate(X(p.x), Z(p.z)); c.rotate(p.a); const w = p.len * u, h = 0.24 * u; c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 9); c.fill(); c.fillStyle = col < 0 ? '#a8a294' : RAIL_HEX[col]; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 7); c.fill(); c.strokeStyle = 'rgba(20,32,60,.55)'; c.lineWidth = 3; c.stroke(); c.restore(); } });
  TOWNS.forEach((t) => { const x = X(t[1] * S), y = Z(t[2] * S); c.fillStyle = '#14203c'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.fillStyle = '#ffcf2e'; c.beginPath(); c.arc(x, y, 18, 0, 7); c.fill(); label(c, t[0], x, y + 48, 38, INK, { stroke: '#fffdf6' }); });
});
const railCard = (k: number) => cardTex(`rail:${k}`, 1.2, 0.8, (c, W, H) => { if (k === WILD) { sheet(c, W, H, '#fff', '#c8b0f0'); RAIL_HEX.slice(0, 6).forEach((h, i) => { c.fillStyle = h; c.fillRect(9 + (i * (W - 18)) / 6, H - 30, (W - 18) / 6 + 1, 21); }); } else sheet(c, W, H, '#fffaf0', RAIL_HEX[k]); if (k === WILD) icon(c, 'train', W / 2, H / 2 - 6, 104); else { c.save(); c.translate(W / 2, H / 2); c.fillStyle = RAIL_HEX[k]; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(-62, -30, 124, 52, 12); c.fill(); c.stroke(); c.fillStyle = '#fffdf6'; for (const x of [-46, -14, 18]) { c.beginPath(); c.roundRect(x, -18, 24, 20, 5); c.fill(); } c.fillStyle = INK; for (const x of [-36, 36]) { c.beginPath(); c.arc(x, 28, 13, 0, 7); c.fill(); } c.restore(); } });
export class RailTable extends TableView<RailView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.35, tilt: 0.42, lookY: 0 }; this.mySpot = V(-4.7, 0, 4.1); const b = board(RW, RH, railMap(), '#a8683a', 0.14); b.position.z = RZ; this.group.add(b); }
  layout(v: RailView): Piece[] {
    const out: Piece[] = [], y = 0.15, s = sel.value as { route?: number } | null, back = backTex('rail', '#3aa08a', '#14544a', 'train', 1.2, 0.8), my = this.my;
    v.owner.forEach((o, r) => { const n = ROUTES[r][2], mk = (col: string) => () => { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const p = slotAt(r, k), t = mesh(rbox(p.len * 0.96, 0.17, 0.2, 0.045), gloss(col, 0.35), p.x, 0.1, p.z + RZ), top = mesh(rbox(p.len * 0.6, 0.06, 0.12, 0.02), paint('#fffdf6', 0.5), p.x, 0.2, p.z + RZ); t.rotation.y = top.rotation.y = -p.a; g.add(t, top); } return g; };
      if (o >= 0) out.push({ id: `r${r}`, look: `${o}`, make: mk(this.color(o)), pos: [0, y, 0], from: [0, 1.2, 0] }); else if (s?.route === r) out.push({ id: `sel${r}`, look: 's', make: mk('#ffcf2e'), pos: [0, y - 0.06, 0] }); });
    // 내 노선표의 두 마을
    v.mine.forEach((t, i) => { const done = this.snap.mySeat !== null && linked(v.owner, this.snap.mySeat, TICKETS[t]); for (const k of [TICKETS[t].a, TICKETS[t].b]) { const [x, z] = town(k); out.push({ id: `t${i}-${k}`, look: `${done}`, make: () => ring(0.24 + i * 0.05, done ? '#2ed07a' : ['#ff3a6a', '#3a5aff', '#a83af0', '#ff8a1c', '#10b8c8', '#5a3a1a'][i % 6]), pos: [x, y + 0.04, z + RZ] }); } });
    if (v.deck) out.push({ id: 'deck', look: 'd', make: () => flat(null, back, 1.2, 0.8), pos: [-3.25, 0.1, 3.95], rot: [LIE, 0, 0], lit: my && '#ffe9a0', tap: my ? () => this.act({ t: 'draw', from: -1 }) : undefined });
    v.market.forEach((c, i) => { const ok = my && !(c === WILD && v.drawn); out.push({ id: `mk${i}`, look: `${c}:${i}`, make: () => flat(railCard(c), back, 1.2, 0.8), pos: [-1.95 + i * 1.29, 0.06, 3.95], rot: [LIE, 0, 0], dim: my && !ok, lit: ok && '#ffe9a0', tap: ok ? () => this.act({ t: 'draw', from: i }) : undefined }); });
    return out;
  }
  protected override tapAt(x: number, z: number) {
    if (!this.my || this.v.drawn) return false; let best = -1, d = 0.33;
    ROUTES.forEach(([, , n], r) => { if (this.v.owner[r] < 0) for (let k = 0; k < n; k++) { const p = slotAt(r, k), q = Math.hypot(p.x - x, p.z + RZ - z); if (q < d) { d = q; best = r; } } });
    sel.value = best >= 0 ? { route: best } : null; return best >= 0;
  }
  override usable(hit: THREE.Intersection) { return super.usable(hit) || (this.my && Math.abs(hit.point.x) < RW / 2 && hit.point.z < 2.9); }
}
