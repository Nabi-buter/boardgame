/** 성벽과 길, 괴수 대격돌, 가면 궁정, 황금 유적, 작은 왕국, 정상을 향해 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { FARM, FIELDS, MEN, TILES, fits, openFeats, places } from '../../../shared/games/castle.ts';
import type { CastleView } from '../../../shared/games/castle.ts';
import { COLS, LEN, options } from '../../../shared/games/climb.ts';
import type { ClimbState } from '../../../shared/games/climb.ts';
import { ROLES } from '../../../shared/games/coup.ts';
import type { CoupView } from '../../../shared/games/coup.ts';
import { MONSTERS, POWERS, costOf, inCity, maxHp, maxRolls } from '../../../shared/games/kaiju.ts';
import type { KaijuView } from '../../../shared/games/kaiju.ts';
import { CASTLE, DOMINO, SPAN, put, second, spots } from '../../../shared/games/realm.ts';
import type { RealmView } from '../../../shared/games/realm.ts';
import { RELICS, TRAPS } from '../../../shared/games/ruins.ts';
import type { Card, RuinsView, Step } from '../../../shared/games/ruins.ts';
import { sfx } from '../../sound.ts';
import { sel } from '../../state.ts';
import { image, texture } from '../assets.ts';
import { ring, sculpt, spot } from '../models.ts';
import { dieQuat, makeArtDie, makeDie, makePawn } from '../pieces.ts';
import { GOLD, V, gloss, mesh, paint, rbox, surface } from '../util.ts';
import { throwDie } from './dice.ts';
import { BAD, GOOD, INK, LIE, LIT, TableView, backTex, cardTex, drawn, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const cloth = (r: number, color: string) => [mesh(new THREE.CylinderGeometry(r, r, 0.04, 90), surface('velvet', { color, repeat: 3, rough: 0.95 }), 0, 0.02, 0), mesh(new THREE.TorusGeometry(r, 0.035, 10, 100).rotateX(Math.PI / 2).scale(1, 0.12, 1), GOLD(), 0, 0.041, 0)];
/** 그림을 붙인 두툼한 정사각 타일. 한 변이 1이고 앞은 +z */
const slabGeo = rbox(1, 1, 0.12, 0.03, 2), topGeo = new THREE.PlaneGeometry(0.965, 0.965);
function slab(map: THREE.Texture, edge = '#d8c09a', ghost = false) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map, roughness: 0.55, transparent: ghost, opacity: ghost ? 0.88 : 1 }), t = mesh(topGeo, m, 0, 0, 0.064); t.castShadow = false; g.add(mesh(slabGeo, paint(edge, 0.7)), t); g.userData = { size: [1, 1], face: m }; return g; }
/** 놓을 수 있는 칸 */
const slot = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), new THREE.MeshBasicMaterial({ color: LIT, transparent: true, opacity: 0.85, depthWrite: false })); g.add(m); return g; };
const meeple = (color: string) => sculpt('meeple', color, 0.3);
const tent = (color: string) => sculpt('tent', color, 0.24);

// ── 성벽과 길 ──────────────────────────────────
const EDGE: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** 타일 안에서 일꾼이 설 자리 (타일 한 변 1, 가운데가 0) */
function anchor(t: number, r: number, f: number): [number, number] {
  if (f >= FARM) { // 들판: 귀퉁이가 비었으면 거기, 아니면 변 쪽
    const h = FIELDS[t][f - FARM].h, a = h.find((x) => x % 2 && h.includes((x + 1) % 8)), b = a ?? h.find((x) => x % 2 === 0 && h.includes(x + 1)), one = (x: number): [number, number] => { const q = ((x + r * 2) % 8), [ex, ey] = EDGE[q >> 1], s = q % 2 ? 0.27 : -0.27; return [ex * 0.36 - ey * s, ey * 0.36 + ex * s]; };
    if (b === undefined) return one(h[0]); const [p, q] = [one(b), one((b + 1) % 8)]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  }
  const e = TILES[t].f[f].e, k = e.length === 1 ? 0.33 : e.length === 2 ? (TILES[t].f[f].k === 'R' ? 0.14 : 0.24) : 0.1; let x = 0, y = 0;
  for (const q of e) { const [a, b] = EDGE[(q + r) % 4]; x += a * k; y += b * k; } return [x, y];
}
export class CastleTable extends TableView<CastleView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.46, lookY: 0 }; this.mySpot = V(-4.6, 0, 3.7); this.group.add(...cloth(5.75, '#3f7a4a')); }
  layout(v: CastleView): Piece[] {
    const out: Piece[] = [], open = v.tile >= 0 ? places(v.board, v.tile) : [], s = this.my && v.phase === 'tile' ? (sel.value as { x: number; y: number; r: number } | null) : null, all = [...v.board, ...open];
    const x0 = Math.min(...all.map((q) => q.x)), x1 = Math.max(...all.map((q) => q.x)), y0 = Math.min(...all.map((q) => q.y)), y1 = Math.max(...all.map((q) => q.y)), F = Math.min(1.35, 8.2 / (x1 - x0 + 1), 6.2 / (y1 - y0 + 1));
    const at = (x: number, y: number, h = 0.1): P3 => [(x - (x0 + x1) / 2) * F, h, (y - (y0 + y1) / 2) * F - 0.72], rot = (r: number): P3 => [LIE, 0, (-r * Math.PI) / 2], hold = this.near(v.turn, 4.35, 0, 0.13), last = v.board.length - 1;
    v.board.forEach((q, i) => {
      out.push({ id: `t${i}`, look: `${q.t}`, make: () => slab(texture(`tiles/c${q.t}`)), pos: at(q.x, q.y), rot: rot(q.r), scale: F, from: this.near(v.turn, 4.35, 0, 0.6), lit: i === last && i > 0 && LIT });
      if (q.man) { const [a, b] = anchor(q.t, q.r, q.man.f), p = at(q.x + a, q.y + b, 0.1 + 0.07 * F); out.push({ id: `m${i}`, look: `${q.man.seat}`, make: () => meeple(this.color(q.man!.seat)), pos: q.man.f >= FARM ? [p[0], p[1] + 0.05 * F, p[2] + 0.1 * F] : p, rot: q.man.f >= FARM ? [LIE, 0, 0.35] : undefined, scale: F * (q.man.f >= FARM ? 0.8 : 0.92), from: this.near(q.man.seat, 4.8) }); }
      else if (i === last && this.my && v.phase === 'man') for (const f of openFeats(v.board, q)) { const [a, b] = anchor(q.t, q.r, f); out.push({ id: `a${f}`, look: 'a', still: true, make: () => spot(0.2), pos: at(q.x + a, q.y + b, 0.1 + 0.1 * F), scale: Math.max(0.75, F), tap: () => this.act({ t: 'man', f }) }); }
    });
    v.men.forEach((n, i) => { for (let k = 0; k < n; k++) out.push({ id: `s${i}-${k}`, look: 's', make: () => meeple(this.color(i)), pos: this.near(i, i === this.snap.mySeat ? 5.35 : 5.2, i === this.snap.mySeat ? (k - (MEN - 1) / 2) * 0.3 : 0.6 + k * 0.26, 0.04), scale: 0.56 }); });
    if (v.tile >= 0) {
      if (!s) out.push({ id: 'hold', look: `${v.tile}`, make: () => slab(texture(`tiles/c${v.tile}`)), pos: hold, rot: rot(0), scale: 1.15, from: [0, 1.5, 0] });
      if (this.my) for (const o of open) if (!s || s.x !== o.x || s.y !== o.y) out.push({ id: `o${o.x},${o.y}`, look: 'o', still: true, make: slot, pos: at(o.x, o.y, 0.07), rot: [LIE, 0, 0], scale: F, tap: () => { sel.value = { x: o.x, y: o.y, r: s && o.rs.includes(s.r) ? s.r : o.rs[0] }; } });
      if (s) out.push({ id: 'hold', look: `${v.tile}`, make: () => slab(texture(`tiles/c${v.tile}`)), pos: at(s.x, s.y, 0.3), rot: rot(s.r), scale: F * 1.04, lit: fits(v.board, v.tile, s.x, s.y, s.r) ? GOOD : BAD, tap: () => { const rs = open.find((o) => o.x === s.x && o.y === s.y)!.rs; sel.value = { ...s, r: rs[(rs.indexOf(s.r) + 1) % rs.length] }; } });
    }
    return out;
  }
}

// ── 작은 왕국 ──────────────────────────────────
const landTex = (k: number, crowns: number) => cardTex(`land${k}:${crowns}`, 1, 1, (c, W, H) => { c.drawImage(image(`tiles/l${k}`), 0, 0, W, H); for (let i = 0; i < crowns; i++) icon(c, 'crown', W - 32 - (i % 2) * 52, 32 + Math.floor(i / 2) * 50, 60); });
export class RealmTable extends TableView<RealmView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.42, lookY: 0 }; this.mySpot = V(-4.3, 0, 3.7); this.group.add(...cloth(5.75, '#3a5a9a')); }
  layout(v: RealmView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = v.realms.length, laying = this.my && v.phase === 'lay', s = laying ? (sel.value as { c: number; r: number } | null) : null, seat = this.base, can = laying ? spots(v.realms[seat], v.hold!) : [], goal = new Set(can.flatMap((q) => [q.c, second(q.c, q.r)]));
    const dom = (id: string, d: number, x: number, z: number, u: number, extra: Partial<Piece> = {}) => [0, 1].forEach((h) => out.push({ id: `${id}${h}`, look: `${d}`, make: () => slab(landTex(DOMINO[d][h * 2], DOMINO[d][h * 2 + 1])), pos: [x + (h - 0.5) * u, 0.1, z], rot: [LIE, 0, 0], scale: u, ...extra }));
    v.realms.forEach((m, p) => {
      const mine = p === seat, cells = [CASTLE, ...m.flatMap((x, i) => (x ? [i] : [])), ...(mine ? goal : [])], xs = cells.map((i) => i % SPAN), ys = cells.map((i) => Math.floor(i / SPAN)), w = Math.max(4, Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1), F = (mine ? 3.7 : n === 2 ? 2.7 : 2.1) / w, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const k = (p - seat + n) % n, [bx, bz] = mine ? [0, 3.0] : n === 2 || (n === 4 && k === 2) ? [0, n === 2 ? -3.55 : -3.75] : [(n === 3 ? k === 1 : k === 1) ? -3.85 : 3.85, n === 3 ? -2.0 : -0.6], at = (c: number, y: number): P3 => [bx + ((c % SPAN) - cx) * F, y, bz + (Math.floor(c / SPAN) - cy) * F];
      out.push({ id: `c${p}`, look: 'c', make: () => slab(texture('tiles/castle'), this.color(p)), pos: at(CASTLE, 0.1), rot: [LIE, 0, 0], scale: F }, { id: `k${p}`, look: 'k', make: () => meeple(this.color(p)), pos: at(CASTLE, 0.1 + 0.07 * F), scale: F * 1.0 });
      m.forEach((x, c) => { if (x) out.push({ id: `r${p}-${c}`, look: `${x.k}${x.c}`, make: () => slab(landTex(x.k, x.c)), pos: at(c, 0.1), rot: [LIE, 0, 0], scale: F, from: [0, 0.8, -0.8] }); });
      if (!mine || me === null) return;
      for (const c of goal) if (!s || (c !== s.c && c !== second(s.c, s.r))) out.push({ id: `g${c}`, look: 'g', still: true, make: slot, pos: at(c, 0.07), rot: [LIE, 0, 0], scale: F, tap: () => { sel.value = can.find((q) => q.c === c) ?? can.find((q) => second(q.c, q.r) === c)!; } });
      if (s) { const q = put(m, v.hold!, s.c, s.r); for (const c of [s.c, second(s.c, s.r)]) out.push({ id: c === s.c ? 'h0' : 'h1', look: `${q[c]!.k}${q[c]!.c}`, make: () => slab(landTex(q[c]!.k, q[c]!.c)), pos: at(c, 0.28), rot: [LIE, 0, 0], scale: F, lit: GOOD, tap: () => { const l = can.filter((z) => z.c === s.c || second(z.c, z.r) === s.c), i = l.findIndex((z) => z.c === s.c && z.r === s.r); sel.value = l[(i + 1) % l.length]; } }); }
    });
    const row = (o: RealmView['next'], id: string, z: number, u: number, pick: boolean) => o.forEach((q, i) => { const x = (i - (o.length - 1) / 2) * u * 2.25; if (id === 'L' && (i < v.at || (i === v.at && v.hold === null))) return; if (id === 'L' && i === v.at && s) return;
      dom(`${id}${q.d}-`, q.d, x, z, u, { from: [0, 1.4, -1], lit: id === 'L' && i === v.at && LIT, tap: pick && q.by === null ? () => { sel.value = null; this.act({ t: 'pick', i }); } : undefined });
      if (q.by !== null) out.push({ id: `${id}k${q.d}`, look: `${q.by}`, make: () => meeple(this.color(q.by!)), pos: [x, 0.15, z], scale: 0.85, from: this.near(q.by, 4) }); });
    row(v.next, 'N', 0.36, n === 4 ? 0.58 : 0.8, this.my && v.phase === 'pick'); row(v.line, 'L', -1.02, n === 4 ? 0.5 : 0.62, false);
    return out;
  }
}

// ── 정상을 향해 ─────────────────────────────────
const CX = 0.77, CZ = 0.525, TOP = 0.2, colX = (c: number) => (c - 5) * CX, rowZ = (c: number, k: number) => (LEN[c] / 2 - k + 0.5) * CZ + 0.12, BW = 9.1, BH = 8.1;
const climbMap = () => drawn('climb-map', 1456, 1296, (c, W, H) => {
  const u = W / BW, X = (x: number) => (x + BW / 2) * u, Y = (z: number) => (z + BH / 2) * u, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5ab4f0'); g.addColorStop(0.6, '#c4e8fa'); g.addColorStop(1, '#eef8fc'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.8)'; for (const [x, y, s] of [[180, 190, 1], [1260, 150, 1.1], [1130, 330, 0.7], [330, 380, 0.65]]) for (const [a, b, r] of [[-50, 8, 34], [0, -8, 48], [52, 8, 36]]) { c.beginPath(); c.arc(x + a * s, y + b * s, r * s, 0, 7); c.fill(); }
  const ridge = (dy: number, amp: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(-5, H); for (let i = 0; i <= 60; i++) { const x = (i / 60) * W, t = Math.abs(x / W - 0.5) * 2; c.lineTo(x, Y(-3.95 + 7.1 * t ** 1.15) + dy + Math.sin(i * 1.7) * amp + Math.sin(i * 3.9) * amp * 0.6); } c.lineTo(W + 5, H); c.fill(); };
  ridge(-30, 16, '#8aa4c4'); ridge(22, 13, '#6f8a78'); c.save(); c.globalCompositeOperation = 'source-atop';
  const s2 = c.createLinearGradient(0, 0, 0, H); s2.addColorStop(0, 'rgba(255,255,255,.95)'); s2.addColorStop(0.24, 'rgba(255,255,255,.35)'); s2.addColorStop(0.45, 'rgba(120,150,90,0)'); s2.addColorStop(1, 'rgba(70,130,60,.75)'); c.fillStyle = s2; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 60; i++) { const x = (i / 60) * W, t = Math.abs(x / W - 0.5) * 2; c.lineTo(x, Y(-3.95 + 7.1 * t ** 1.15) + 22 + Math.sin(i * 1.7) * 13 + Math.sin(i * 3.9) * 7.8); } c.lineTo(W, H); c.fill(); c.restore();
  COLS.forEach((n, i) => { c.strokeStyle = 'rgba(255,250,235,.85)'; c.lineWidth = 11; c.lineCap = 'round'; c.setLineDash([3, 22]); c.beginPath(); c.moveTo(X(colX(i)), Y(rowZ(i, 1))); c.lineTo(X(colX(i)), Y(rowZ(i, LEN[i]))); c.stroke(); c.setLineDash([]);
    for (let k = 1; k <= LEN[i]; k++) { const top = k === LEN[i], x = X(colX(i)), y = Y(rowZ(i, k)); c.fillStyle = 'rgba(20,40,70,.35)'; c.beginPath(); c.arc(x, y + 5, top ? 39 : 31, 0, 7); c.fill(); c.fillStyle = top ? '#ffd23a' : i % 2 ? '#fff6e0' : '#ffe9c4'; c.strokeStyle = top ? '#a86a10' : '#8a6a48'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, top ? 38 : 30, 0, 7); c.fill(); c.stroke(); label(c, `${n}`, x, y + 2, top ? 42 : 26, top ? INK : 'rgba(110,80,50,.55)'); } });
});
export class ClimbTable extends TableView<ClimbState> {
  private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.2, tilt: 0.42, lookY: 0 }; this.mySpot = V(-3.6, 0, 4.8); this.zone = [4.67, -4.17, 4.17]; this.group.add(mesh(rbox(BW + 0.24, TOP, BH + 0.24, 0.06), surface('walnut', { repeat: 1.4, rough: 0.35, color: '#7a5236' }), 0, TOP / 2, 0), mesh(new THREE.PlaneGeometry(BW, BH).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: climbMap(), roughness: 0.6 }), 0, TOP + 0.004, 0)); }
  protected override onState(v: ClimbState, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; }
  layout(v: ClimbState): Piece[] {
    const out: Piece[] = [], n = v.camp.length, at = (c: number, k: number, dx = 0, y = TOP): P3 => [colX(c) + dx, y, rowZ(c, k)];
    v.camp.forEach((q, p) => q.forEach((k, c) => { if (v.done[c] !== null || !k) return; const same = v.camp.flatMap((z, i) => (z[c] === k ? [i] : [])), dx = (same.indexOf(p) - (same.length - 1) / 2) * 0.24; out.push({ id: `t${p}-${c}`, look: 't', make: () => tent(this.color(p)), pos: at(c, k, dx, TOP + p * 0.005), rot: [0, (p - 1) * 0.12, 0], scale: same.length > 2 ? 0.72 : 0.9 }); }));
    v.done.forEach((p, c) => { if (p !== null) out.push({ id: `f${c}`, look: `${p}`, make: () => sculpt('flag', this.color(p), 0.5), pos: at(c, LEN[c]) }); });
    Object.keys(v.run).map(Number).forEach((c) => out.push({ id: `u${v.turn}-${c}`, look: 'u', make: () => makePawn(this.color(v.turn), 0.4), pos: at(c, v.run[c], v.camp[v.turn][c] === v.run[c] ? 0.1 : 0), scale: 0.4, from: at(c, Math.max(1, v.camp[v.turn][c]), 0, 0.5) }));
    if (this.my && v.phase === 'pick') for (const c of new Set(options(v).flat())) out.push({ id: `g${c}`, look: 'g', still: true, make: () => ring(0.27), pos: at(c, (v.run[c] ?? v.camp[v.turn][c]) + 1, 0, TOP + 0.03) });
    const dice = v.phase === 'pick' ? v.dice : v.slip?.id === v.rollId ? v.slip.dice : null;
    dice?.forEach((d, k) => { const pos: P3 = [(k - 1.5) * 0.78, 0.29, 4.85]; out.push({ id: `d${v.rollId}-${k}`, look: 'd', still: true, pos, scale: 0.56, quat: dieQuat(d, k * 0.4), make: () => { const m = makeDie(0.56, k % 2 ? '#fffdf6' : this.color(v.phase === 'pick' ? v.turn : v.slip!.seat), k % 2 ? INK : '#ffffff'); if (this.fresh) { if (!k) sfx.dice(); throwDie(m, d, V(...pos), V(-3.4 + k * 0.5, 1.4, 4.6), k * 50); } return m; } }); });
    this.fresh = false; void n; return out;
  }
}

// ── 황금 유적 ──────────────────────────────────
const ruinFace = (d: Card, left: number, taken: boolean) => cardTex(`ruin:${d.k}${d.n}:${left}:${taken}`, 0.92, 1.29, (c, W, H) => {
  if (d.k === 'gem') { sheet(c, W, H, '#eafaf0', '#5ac0a0', '#fffaf0'); const t = d.n, k = Math.min(5, Math.max(1, Math.round(t / 3))); for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2 - 1.57, r = k === 1 ? 0 : 40; icon(c, `gem${(i + t) % 5}`, W / 2 + Math.cos(a) * r, 104 + Math.sin(a) * r, k === 1 ? 110 : 76); } label(c, `${t}`, W / 2, H - 82, 66, INK, { stroke: '#fff' }); label(c, left ? `남은 보석 ${left}` : '모두 나눔', W / 2, H - 30, 24, left ? '#8a2a0c' : '#3a6a5a'); }
  else if (d.k === 'trap') { sheet(c, W, H, '#ffd8a0', '#b83a1c', '#2a1410'); icon(c, TRAPS[d.n].icon, W / 2, 128, 168); c.fillStyle = '#2a1410'; c.fillRect(9, H - 62, W - 18, 44); label(c, TRAPS[d.n].name, W / 2, H - 39, 30, '#ffe0a0', { max: W - 30 }); }
  else { const r = RELICS[d.n]; sheet(c, W, H, '#fff2c0', '#c8901c', '#4a2a0c'); c.globalAlpha = taken ? 0.25 : 1; icon(c, r.icon, W / 2, 118, 162); c.globalAlpha = 1; label(c, taken ? '가져갔어요' : r.name, W / 2, H - 70, 28, INK, { max: W - 26 }); label(c, `${r.v}점`, W / 2, H - 34, 32, '#8a2a0c'); }
});
export class RuinsTable extends TableView<RuinsView> {
  /** 앞쪽 옆자리 판은 말과 이름표에 가리지 않게 위로 올린다 */
  private lift(p: P3, mine: boolean): P3 { return mine || p[2] < 1.9 ? p : [Math.sign(p[0]) * Math.max(3.1, Math.abs(p[0])), p[1], 1.9]; }
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.52, lookY: 0.05 }; this.mySpot = V(-4.3, 0, 3.7); this.group.add(...cloth(5.75, '#4a5a3a')); }
  layout(v: RuinsView): Piece[] {
    const out: Piece[] = [], n = v.bank.length, back = backTex('ruins', '#8a6a2a', '#3a2a14', 'r_mask'), L = v.path.length, per = 5, rows = Math.max(1, Math.ceil(L / per)), S = rows > 2 ? 0.68 : rows > 1 ? 0.88 : 1.02, gap = 1.0 * S, rz = 1.36 * S;
    const at = (i: number): [number, number] => { const r = Math.floor(i / per), k = i % per; return [((r % 2 ? per - 1 - k : k) - (per - 1) / 2) * gap, (r - (rows - 1) / 2) * rz - 0.35]; };
    v.path.forEach((s: Step, i) => { const [x, z] = at(i), bad = v.bust !== null && s.card.k === 'trap' && s.card.n === v.bust; out.push({ id: `c${v.round}-${i}`, look: `${s.card.k}${s.card.n}:${s.left}:${s.taken !== undefined}`, make: () => flat(ruinFace(s.card, s.left, s.taken !== undefined), back), pos: [x, 0.07, z], rot: [LIE, 0, 0], scale: S, from: [0, 0.9, -3.4], lit: bad ? BAD : i === L - 1 && LIT }); });
    const [ex, ez] = at(L - 1), live = v.inside.flatMap((x, i) => (x ? [i] : []));
    v.bank.forEach((b, i) => {
      const mine = i === this.snap.mySeat, R = mine || Math.cos(this.angle(i)) > 0.6 ? 4.1 : 3.75, a = this.lift(this.near(i, R, 0, 0.06), mine), k = live.indexOf(i), home = a, st = v.phase === 'end' ? '' : !v.inside[i] ? '돌아옴' : v.picked[i] ? '골랐어요' : '탐험 중';
      out.push({ id: `t${i}`, look: 't', make: () => tent(this.color(i)), pos: [a[0] + (a[0] < -0.5 && a[2] < -1 ? 0.68 : -0.68), 0.04, a[2] - 0.72], scale: 1.15, rot: [0, 0.3, 0] });
      out.push({ id: `b${i}`, look: `${b}:${v.hand[i]}:${st}:${v.relics[i]}`, still: true, make: plaque('', 1.9, 0.88, (c, W, H) => { c.fillStyle = v.inside[i] ? '#fff2c8' : '#f0eadc'; c.fillRect(0, 0, W, H); c.fillStyle = this.color(i); c.fillRect(0, 0, 7, H); icon(c, 'gem2', 32, 26, 34, false); label(c, `${v.hand[i]}`, 68, 27, 30, '#1a7a4a'); icon(c, 'cask', 120, 26, 34, false); label(c, `${b}`, 158, 27, 30); v.relics[i].slice(0, 5).forEach((r, q) => icon(c, RELICS[r].icon, 26 + q * 24, 66, 28, false)); if (st) label(c, st, v.relics[i].length ? W - 32 : W / 2, 67, 21, '#7a5a2a', { max: v.relics[i].length ? 54 : W - 30 }); }), pos: a, rot: [LIE, 0, 0] });
      const c = live.length; out.push({ id: `p${i}`, look: 'p', make: () => makePawn(this.color(i), 0.42), pos: k >= 0 ? [ex + (k - (c - 1) / 2) * Math.min(0.24, 1 / c) , 0.09, ez + 0.86 * S + (k % 2) * 0.16] : [home[0] + 0.55, 0.04, home[2] - 0.75], scale: 0.42 });
    });
    out.push({ id: 'info', look: `${v.round}${v.gone}`, still: true, pos: [0, 0.065, 2.35], rot: [LIE, 0, 0], make: plaque('', 3.3, 0.49, (c, W, H) => { sheet(c, W, H, '#3a4a2c', '#26321c', '#c8a04a', 1.4); label(c, `탐험 ${v.round}/5`, 24, H / 2, 10, '#ffe08a'); TRAPS.forEach((t, i) => { const x = 58 + i * 28; icon(c, t.icon, x, H / 2, 19, false); label(c, `${3 - v.gone[i]}`, x + 13, H / 2 + 5, 8.5, '#fff'); }); }) });
    void n; return out;
  }
}

// ── 가면 궁정 ──────────────────────────────────
const COURT_TONE = [['#e4d0ff', '#6a2aa8'], ['#d8d8e0', '#2a2834'], ['#cfe0ff', '#1c3f8a'], ['#d0f0d8', '#1c6a3a'], ['#ffd8dc', '#a81c34']];
const courtFace = (r: number, dead = false) => cardTex(`court${r}${dead}`, 0.92, 1.29, (c, W, H) => { sheet(c, W, H, COURT_TONE[r][0], COURT_TONE[r][1], '#f0d890'); icon(c, ROLES[r].icon, W / 2, 126, 182, false); c.fillStyle = 'rgba(20,10,24,.88)'; c.beginPath(); c.roundRect(14, H - 66, W - 28, 50, 8); c.fill(); label(c, ROLES[r].name, W / 2, H - 40, 34, '#ffe6a0'); if (dead) { c.fillStyle = 'rgba(40,34,44,.45)'; c.fillRect(0, 0, W, H); } });
const coinGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 32), coins = (n: number) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(mesh(coinGeo, GOLD(), Math.floor(i / 5) * 0.38 + ((i * 7) % 3 - 1) * 0.008, 0.027 + (i % 5) * 0.053, ((i * 5) % 3 - 1) * 0.008)); return g; };
export class CoupTable extends TableView<CoupView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.3, 0, 3.5); this.group.add(...cloth(4.8, '#6a1c3a')); }
  layout(v: CoupView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('coup', '#7a1c44', '#2a0a1c', 'crown'), s = sel.value as { i?: number; is?: number[]; m?: string; target?: number } | null, q = v.play, aim = this.my && v.phase === 'act' && s?.m;
    v.coins.forEach((n, i) => {
      const mine = i === me, a = this.near(i, 3.5, 0, 0.06), c0: P3 = mine ? [1.95, 0.045, 2.95] : [a[0] + 0.55, 0.045, a[2] + 0.92], hit = s?.target === i;
      if (!mine) for (let k = 0; k < v.counts[i]; k++) out.push({ id: `h${i}-${k}`, look: 'b', make: () => flat(null, back), pos: [a[0] - 0.5 + k * 0.86, 0.06 + k * 0.012, a[2]], rot: [LIE, 0, 0], scale: 0.88, lit: hit ? BAD : q?.target === i ? LIT : undefined, tap: aim && v.counts[i] ? () => { sel.value = { ...s, target: i }; } : undefined });
      v.dead[i].forEach((r, k) => out.push({ id: `x${i}-${k}`, look: `${r}`, make: () => flat(courtFace(r, true), back), pos: mine ? [-1.85 - k * 0.5, 0.06 + k * 0.012, 2.9] : [a[0] - 0.5 + (v.counts[i] + k) * 0.86, 0.06 + (v.counts[i] + k) * 0.012, a[2]], rot: [LIE, 0, 0], scale: mine ? 0.8 : 0.88, from: mine ? [0, 0.7, 4] : undefined }));
      if (n) out.push({ id: `g${i}`, look: `${n}`, make: () => coins(n), pos: c0, scale: 0.9 });
      if (v.counts[i]) { const say = v.phase === 'answer' || v.phase === 'blocked' ? (v.block?.by === i ? `"${ROLES[v.block.role].name}! 막는다"` : q?.by === i ? (q.m === 'income' ? '' : MOVE_SAY(q.m)) : v.passed[i] ? '넘어감' : '') : ''; if (say) out.push({ id: `s${i}`, look: say, still: true, pos: mine ? [0, 0.075, 2.1] : [a[0], 0.105, a[2] - 0.86], rot: [LIE, 0, 0], make: plaque('', 1.75, 0.42, (c, W, H) => { c.fillStyle = v.passed[i] ? '#e4dccc' : '#fffaf0'; c.fillRect(0, 0, W, H); label(c, say, W / 2, H / 2 + 1, 25, v.passed[i] ? '#7a6a5a' : '#8a1c34', { max: W - 14 }); }) }); }
    });
    v.hand.forEach((r, i) => { const pick = this.my && (v.phase === 'lose' || v.phase === 'swap'), on = v.phase === 'swap' ? !!s?.is?.includes(i) : s?.i === i && v.phase === 'lose', f = this.fan(i, v.hand.length, pick && on, 5, 1.12); out.push({ id: `m${i}`, look: `${r}`, make: () => flat(courtFace(r), back), pos: f.pos, rot: f.rot, scale: 1.18, from: [0, 0.6, 0], lit: pick && on && LIT, tap: pick ? () => { if (v.phase === 'lose') sel.value = { i }; else { const is = s?.is ?? [], k = v.hand.length - 2; sel.value = { is: is.includes(i) ? is.filter((x) => x !== i) : [...is, i].slice(-k) }; } } : undefined }); });
    for (let k = 0; k < Math.min(3, Math.ceil(v.deck / 3)); k++) out.push({ id: `d${k}`, look: 'd', make: () => flat(null, back), pos: [-0.75 + k * 0.02, 0.06 + k * 0.03, -0.3], rot: [LIE, 0, 0], scale: 0.95 });
    out.push({ id: 'bank', look: 'bank', make: () => coins(24), pos: [0.35, 0.045, -0.55], scale: 0.85 });
    if (v.show) { const w = v.show; out.push({ id: `w${w.seat}${w.role}${w.ok}`, look: 'w', make: () => flat(w.ok ? courtFace(w.role) : null, back), pos: [-0.75, 0.2, 1.05], rot: [LIE, 0, 0], from: this.near(w.seat, 3.5, 0, 0.6), lit: w.ok ? GOOD : BAD }, { id: `wt${w.seat}${w.role}${w.ok}`, look: 'w', still: true, pos: [0.75, 0.08, 1.05], rot: [LIE, 0, 0], make: plaque('', 1.6, 0.5, (c, W, H) => { c.fillStyle = w.ok ? '#d4f0dc' : '#ffd4cc'; c.fillRect(0, 0, W, H); label(c, w.ok ? '진짜였어요!' : '거짓말이었어요!', W / 2, H / 2 + 1, 27, w.ok ? '#1c6a3a' : '#a81c1c', { max: W - 14 }); }) }); }
    return out;
  }
}
const MOVE_SAY = (m: string) => (({ aid: '외국 원조', tax: '"나는 공작!"', kill: '"나는 암살자!"', steal: '"나는 사령관!"', swap: '"나는 대사!"', coup: '쿠데타!' }) as Record<string, string>)[m] ?? '';

// ── 괴수 대격돌 ─────────────────────────────────
const kaijuDie = (size: number) => makeArtDie('kaiju', size, (c, v) => {
  c.fillStyle = '#1f2a3c'; c.fillRect(0, 0, 256, 256); const g = c.createRadialGradient(128, 110, 20, 128, 128, 180); g.addColorStop(0, 'rgba(90,130,170,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  if (v <= 3) label(c, `${v}`, 128, 136, 178, '#9af07a', { stroke: 'rgba(0,0,0,.35)' }); else icon(c, ['heart', 'k_claw', 'k_bolt'][v - 4], 128, 128, 178, false);
});
const standee = (who: number, color: string) => { const g = new THREE.Group(), map = texture(`icons/${MONSTERS[who].icon}`), m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }), p = new THREE.PlaneGeometry(1.35, 1.35), body = mesh(p, m, 0, 0.72, 0); body.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 }); for (let k = 1; k < 5; k++) { const e = new THREE.Mesh(p, new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, color: '#c8b8a0', roughness: 0.9 })); e.position.set(0, 0.72, -0.012 * k); g.add(e); } g.add(body, mesh(rbox(0.95, 0.1, 0.42, 0.04), gloss(color, 0.35), 0, 0.05, 0)); return g; };
const powerFace = (k: number) => cardTex(`power${k}`, 0.92, 1.29, (c, W, H) => { const p = POWERS[k]; sheet(c, W, H, p.keep ? '#d8f0ff' : '#ffe8c0', p.keep ? '#3a7ab8' : '#d8701c', '#fffaf0'); icon(c, p.icon === 'k_armor' ? 'shield' : p.icon === 'k_big' ? 'k_ape' : p.icon === 'k_regen' ? 'heart' : p.icon === 'k_city' ? 'k_tower' : p.icon === 'k_shop' ? 'cash' : p.icon === 'k_food' ? 'gimbap' : p.icon === 'k_star' ? 'star' : p.icon === 'k_store' ? 'k_mart' : p.icon === 'k_breath' ? 'r_fire' : p.icon === 'k_charge' ? 'k_bolt' : p.icon === 'k_bomb' ? 'dynamite' : p.icon === 'k_plant' ? 'k_core' : p.icon, W / 2, 136, 144); label(c, p.name, W / 2 + 14, 40, 25, INK, { max: W - 74 }); c.fillStyle = '#1f2a3c'; c.beginPath(); c.arc(31, 34, 24, 0, 7); c.fill(); label(c, `${p.cost}`, 31, 36, 32, '#ffd84a'); c.fillStyle = 'rgba(255,253,246,.93)'; c.beginPath(); c.roundRect(15, H - 70, W - 30, 54, 8); c.fill(); label(c, p.keep ? '계속 가져요' : '바로 써요', W / 2, H - 42, 25, p.keep ? '#1c4a8a' : '#a8400c'); });
export class KaijuTable extends TableView<KaijuView> {
  private roll = -1; private stamp: number[] = []; private fresh = false;
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.2, tilt: 0.66, lookY: 0.15 }; this.mySpot = V(-4.4, 0, 3.6); this.group.add(...cloth(5.0, '#3a3a5a'));
    const two = (s.view as KaijuView).hp.length >= 5, map = drawn(`kaiju-city${two}`, 1000, 560, (c, W, H) => { c.fillStyle = '#e8d8b0'; c.fillRect(0, 0, W, H); const zone = (x: number, w: number, a: string, b: string, t: string, ic: string) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.roundRect(x, 18, w, H - 36, 30); c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 9; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(x + k * 130 - 100, 0); c.lineTo(x + k * 130 + 60, H); c.stroke(); c.beginPath(); c.moveTo(x, k * 90 + 20); c.lineTo(x + w, k * 90 - 10); c.stroke(); } for (let k = 0; k < Math.floor(w / 150); k++) icon(c, ic === 'k_tower' ? ['k_apart', 'k_tower', 'k_mart', 'k_tower'][k % 4] : ic, x + 90 + k * 160, 150 + (k % 2) * 36, 170); c.restore(); label(c, t, x + w / 2, H - 78, 76, '#fff', { stroke: 'rgba(20,16,40,.75)' }); }; if (two) { zone(18, 590, '#ff9a5a', '#c83a3a', '도심', 'k_tower'); zone(624, 358, '#5ac0e8', '#1c5aa8', '항구', 'liner'); } else zone(18, 964, '#ff9a5a', '#c83a3a', '도심', 'k_tower'); });
    this.group.add(mesh(rbox(3.9, 0.1, 2.18, 0.05), paint('#5a4030', 0.6), 0, 0.08, -0.75), mesh(new THREE.PlaneGeometry(3.76, 2.05).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.7 }), 0, 0.134, -0.75));
  }
  protected override onState(v: KaijuView, first: boolean) { if (v.rollId !== this.roll || this.stamp.length !== v.dice.length) { this.fresh = !first; v.dice.forEach((_, k) => { if (!v.kept[k] || this.stamp[k] === undefined) this.stamp[k] = v.rollId; }); this.stamp.length = v.dice.length; } this.roll = v.rollId; }
  layout(v: KaijuView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, turnMine = this.my && v.phase === 'roll', keep = (sel.value?.keep as boolean[] | undefined) ?? v.kept, two = v.hp.length >= 5;
    v.who.forEach((w, i) => {
      const mine = i === me, a = this.near(i, 3.5, 0, 0.06), c = v.city.indexOf(i), home: P3 = mine ? [3.15, 0.04, 3.55] : Math.abs(a[0]) < 0.5 ? [a[2] > 0 ? -3.15 : -1.55, 0.04, a[2] + 0.1] : [a[0] - 0.35, 0.04, a[2] - 0.72], pos: P3 = c === 0 ? [two ? -0.75 : 0, 0.14, -0.62] : c === 1 ? [1.18, 0.14, -0.62] : home, b: P3 = mine ? [0, 0.06, 4.55] : a;
      if (v.hp[i]) out.push({ id: `k${i}`, look: `${w}`, make: () => standee(w, this.color(i)), pos, scale: c >= 0 ? 1.05 : 0.82, rot: [0, 0, 0] });
      out.push({ id: `b${i}`, look: `${v.vp[i]},${v.hp[i]},${v.bolts[i]},${v.keep[i]}`, still: true, pos: b, rot: [LIE, 0, 0], make: plaque('', 1.9, 0.78, (x, W, H) => { x.fillStyle = v.hp[i] ? '#fffaf0' : '#a8a098'; x.fillRect(0, 0, W, H); x.fillStyle = this.color(i); x.fillRect(0, 0, 6, H); label(x, MONSTERS[w].name, 12, 14, 14, '#5a4a3a', { align: 'left' }); if (!v.hp[i]) { label(x, '쓰러짐', W / 2, 46, 26, '#5a2a1c'); return; } ([['star', `${v.vp[i]}`], ['heart', `${v.hp[i]}/${maxHp(v, i)}`], ['k_bolt', `${v.bolts[i]}`]] as const).forEach(([n, t], k) => { const q = [22, 68, 150][k]; icon(x, n, q, 40, 26, false); label(x, t, q + 14, 41, 20, INK, { align: 'left' }); }); v.keep[i].slice(0, 7).forEach((p, k) => { x.fillStyle = '#cfe4f8'; x.beginPath(); x.roundRect(10 + k * 27, 58, 25, 20, 4); x.fill(); label(x, POWERS[p].name.slice(0, 2), 22.5 + k * 27, 68.5, 11.5, '#1c4a8a'); }); }) });
    });
    if (v.rolls && turnMine) v.dice.forEach((_, k) => { if (keep[k]) out.push({ id: `dk${k}`, look: 'k', still: true, make: () => ring(0.44), pos: [(k - (v.dice.length - 1) / 2) * 0.72, 0.07, 2.72] }); });
    if (v.rolls) v.dice.forEach((d, k) => { const on = turnMine && keep[k], pos: P3 = [(k - (v.dice.length - 1) / 2) * 0.72, 0.3, on ? 2.72 : 3.3]; out.push({ id: `d${k}-${this.stamp[k]}`, look: 'd', still: true, pos, scale: 0.56, quat: dieQuat(d + 1), make: () => { const m = kaijuDie(0.56); if (this.fresh && !v.kept[k]) { if (k === v.kept.indexOf(false)) sfx.dice(); throwDie(m, d + 1, V(...pos), V(-3 + k * 0.4, 1.5, 4.4), k * 45); } return m; }, tap: turnMine && v.rolls < maxRolls(v, v.turn) ? () => { sel.value = { keep: v.dice.map((_, q) => (q === k ? !keep[q] : !!keep[q])) }; } : undefined }); });
    const buy = this.my && v.phase === 'buy', pick = sel.value?.id as number | undefined;
    v.market.forEach((id, k) => out.push({ id: `p${id}`, look: 'p', make: () => flat(powerFace(id), backTex('kaiju', '#d8401c', '#4a0c1c', 'k_claw')), pos: [(k - 1) * 1.08, buy && pick === id ? 0.35 : 0.07, 1.38], rot: [LIE, 0, 0], scale: 1.0, from: [0, 0.8, -3], lit: pick === id ? LIT : buy && costOf(v, me!, id) <= v.bolts[me!] ? GOOD : undefined, tap: () => { sel.value = { ...(turnMine ? { keep } : {}), id }; } }));
    this.fresh = false; void inCity; return out;
  }
}
