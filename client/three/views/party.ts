/** 땡! 과일종, 공주의 편지, 블록 영토, 궁전의 타일, 도형 파티, 번쩍 찾기, 펭귄 빙판, 원탁의 원정 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { countOf, fruitOf } from '../../../shared/games/bell.ts';
import type { BellView } from '../../../shared/games/bell.ts';
import { CELLS, slides } from '../../../shared/games/ice.ts';
import type { IceState } from '../../../shared/games/ice.ts';
import { COURT, aims, mustCountess, targets } from '../../../shared/games/letter.ts';
import type { LetterView } from '../../../shared/games/letter.ts';
import { FLOOR, rowError, wallColor } from '../../../shared/games/mosaic.ts';
import type { MosaicView } from '../../../shared/games/mosaic.ts';
import { corner, placeError, shape } from '../../../shared/games/paper.ts';
import type { PaperState } from '../../../shared/games/paper.ts';
import { SIDE_ICON, SIDE_NAME, TEAM, bad } from '../../../shared/games/quest.ts';
import type { QuestView, Side } from '../../../shared/games/quest.ts';
import { shapeOf, spotsFor, toneOf } from '../../../shared/games/shapes.ts';
import type { Laid, ShapesView } from '../../../shared/games/shapes.ts';
import { FACES, PICTURES } from '../../../shared/games/spot.ts';
import type { SpotView } from '../../../shared/games/spot.ts';
import { sfx } from '../../sound.ts';
import { sel } from '../../state.ts';
import { counterBell, penguin, spot } from '../models.ts';
import { GOLD, V, gloss, mesh, paint, rbox, surface } from '../util.ts';
import type { Ctx } from '../util.ts';
import { BAD, GOOD, INK, LIE, LIT, TableView, backTex, cardTex, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const cloth = (r: number, color: string) => [mesh(new THREE.CylinderGeometry(r, r, 0.04, 90), surface('velvet', { color, repeat: 3, rough: 0.95 }), 0, 0.02, 0), mesh(new THREE.TorusGeometry(r, 0.035, 10, 100).rotateX(Math.PI / 2).scale(1, 0.12, 1), GOLD(), 0, 0.041, 0)];

// ── 땡! 과일종 ──────────────────────────────────
export const FRUIT_ICON = ['strawberry', 'banana', 'plum', 'lime'];
const FRUIT_TONE = ['#ffd8d8', '#fff2b8', '#ead8ff', '#dff5c0'];
const LAY = [[], [[0, 0, 150]], [[-38, -58, 92], [38, 58, 92]], [[-42, -72, 82], [0, 0, 82], [42, 72, 82]], [[-42, -58, 80], [42, -58, 80], [-42, 58, 80], [42, 58, 80]], [[-44, -74, 74], [44, -74, 74], [0, 0, 74], [-44, 74, 74], [44, 74, 74]]];
const fruitFace = (c: number) => { const f = fruitOf(c), n = countOf(c); return cardTex(`fruit:${f}:${n}`, 0.92, 1.29, (x, W, H) => { sheet(x, W, H, '#ffffff', FRUIT_TONE[f]); for (const [a, b, s] of LAY[n]) icon(x, FRUIT_ICON[f], W / 2 + a, H / 2 + b, s); }); };
export class BellTable extends TableView<BellView> {
  private rung = -1;
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.0, tilt: 0.6, lookY: 0.1 }; this.mySpot = V(-4.3, 0, 3.6); this.group.add(...cloth(4.5, '#1a8a6a')); }
  protected override onState(v: BellView, first: boolean) { if (!first && v.rang && v.tick !== this.rung) sfx.bell(); this.rung = v.tick; }
  layout(v: BellView): Piece[] {
    const out: Piece[] = [], back = backTex('bell', '#2ac494', '#0a5a48', 'bell'), me = this.snap.mySeat;
    // 잘못 친 뒤 모인 카드는 종 밑에 부챗살처럼 깔아 둔다
    v.pot.forEach((c, k) => { const q = k * 2.4, e = 0.42 + (k % 3) * 0.1; out.push({ id: `pot${c}`, look: 'f', make: () => flat(fruitFace(c), back), pos: [Math.cos(q) * e, 0.05 + k * 0.004, Math.sin(q) * e], rot: [LIE, Math.PI / 2 - q, 0], scale: 0.72, from: [Math.cos(q) * 2.6, 0.7, Math.sin(q) * 2.6] }); });
    if (v.pot.length) out.push({ id: 'potn', look: `${v.pot.length}`, still: true, make: plaque('', 1.5, 0.34, (c, W, H) => { c.fillStyle = '#ffe9a0'; c.fillRect(0, 0, W, H); label(c, `종 아래 ${v.pot.length}장`, W / 2, H / 2 + 2, 28); }), pos: [0, 0.3, 1.45], rot: [LIE, 0, 0] });
    out.push({ id: 'bell', look: 'b', make: counterBell, pos: [0, 0.04 + v.pot.length * 0.004, 0], scale: 1.15, tap: this.my ? () => this.act({ t: 'bell', tick: v.tick }) : undefined });
    v.down.forEach((n, i) => {
      const r = i === me ? 3.05 : 3.0, k = i === me ? 1.25 : 1, turn = this.my && v.turn === i && i === me;
      if (n) out.push({ id: `d${i}`, look: `${Math.ceil(n / 4)}`, still: true, make: () => { const g = flat(null, back); for (let q = 1; q < Math.ceil(n / 4); q++) { const c = flat(null, back); c.position.z = -q * 0.035; g.add(c); } return g; }, pos: this.near(i, r, -0.62 * k, 0.06 + Math.ceil(n / 4) * 0.035 * k), rot: [LIE, this.face(i), 0], scale: k, lit: turn && LIT, tap: turn ? () => this.act({ t: 'flip' }) : undefined });
      if (v.top[i] !== null) out.push({ id: `u${i}-${v.up[i]}-${v.top[i]}`, look: 'f', make: () => flat(fruitFace(v.top[i]!), back), pos: this.near(i, r, 0.62 * k, 0.05 + v.up[i] * 0.004), rot: [LIE, this.face(i), 0], scale: k, from: this.near(i, r, -0.62 * k, 0.9) });
      out.push({ id: `n${i}`, look: `${n}`, still: true, make: plaque('', 0.62, 0.3, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); label(c, `${n}장`, W / 2, H / 2 + 4, 66); }), pos: this.near(i, r + (i === me ? 0.86 * k : 1.04), -0.62 * k, 0.05), rot: [LIE, 0, 0] });
    });
    return out;
  }
}

// ── 공주의 편지 ─────────────────────────────────
const COURT_TONE = ['', '#ffcf9a', '#ff9a8a', '#d8c0a0', '#a8dca0', '#ffa878', '#e8c088', '#b8cce8', '#ffb8d8'];
const courtFace = (k: number) => cardTex(`court:${k}`, 0.92, 1.29, (c, W, H) => { sheet(c, W, H, '#fffaf0', COURT_TONE[k], '#ffe9b0'); icon(c, COURT[k].icon, W / 2 + 6, 142, 178); c.fillStyle = INK; c.beginPath(); c.arc(37, 37, 25, 0, 7); c.fill(); label(c, `${k}`, 37, 39, 38, '#ffd23a'); c.fillStyle = 'rgba(255,253,246,.94)'; c.beginPath(); c.roundRect(15, H - 54, W - 30, 40, 9); c.fill(); label(c, COURT[k].name, W / 2, H - 33, 25, INK, { max: W - 40 }); });
export class LetterTable extends TableView<LetterView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.4, 0, 3.5); this.group.add(...cloth(4.5, '#8a2a5a')); }
  layout(v: LetterView): Piece[] {
    const out: Piece[] = [], back = backTex('letter', '#e8648a', '#7a1a4a', 'letter'), me = this.snap.mySeat, s = sel.value as { card?: number; target?: number } | null, pick = this.my && s?.card !== undefined && aims(s.card) ? targets(v, me!, s.card) : [];
    v.aside.forEach((c, k) => out.push({ id: `a${v.round}-${k}`, look: `${c}`, make: () => flat(courtFace(c), back), pos: [1.35 + k * 0.72, 0.05, 0], rot: [LIE, 0, 0], scale: 0.7 }));
    if (v.deck) out.push({ id: 'deck', look: `${v.deck}`, still: true, make: () => flat(null, back), pos: [0, 0.09, 0], rot: [LIE, 0, 0] });
    out.push({ id: 'left', look: `${v.deck}`, still: true, make: plaque('', 1.0, 0.3, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); label(c, `남은 카드 ${v.deck}`, W / 2, H / 2 + 2, 30); }), pos: [0, 0.06, 0.86], rot: [LIE, 0, 0] });
    this.snap.seats.forEach((_, i) => {
      const mine = i === me, r = mine ? 2.25 : 3.35, p0 = this.near(i, r), side = p0[0] > 0.5 ? -1 : 1, by = (x: number, y: number): P3 => [p0[0] + side * x, y, p0[2]], can = pick.includes(i), seen = v.shown[i] ?? (mine ? null : v.know[i]);
      if (!mine || v.phase === 'end') { if (!v.out[i]) out.push({ id: `s${i}`, look: `${seen}`, make: () => flat(seen ? courtFace(seen) : null, back), pos: mine ? [1.2, 0.047, 2.25] : by(-0.55, 0.047), rot: [LIE, 0, 0], lit: s?.target === i || can ? LIT : v.safe[i] ? GOOD : v.best.includes(i) ? LIT : false, tap: can ? () => { sel.value = { ...s, target: i }; } : undefined }); }
      if (v.out[i]) out.push({ id: `x${i}`, look: 'x', make: plaque('', 0.9, 0.4, (c, W, H) => { c.fillStyle = '#5a5f70'; c.fillRect(0, 0, W, H); label(c, '탈락', W / 2, H / 2 + 3, 50, '#fff'); }), pos: mine ? [1.2, 0.047, 2.25] : by(-0.55, 0.047), rot: [LIE, 0, 0] });
      v.played[i].forEach((c, k, all) => out.push({ id: `${v.round}-${i}-${k}`, look: `${c}`, make: () => flat(courtFace(c), back), pos: mine ? [-1.6 + k * 0.42, 0.05 + k * 0.012, 2.15] : by(0.45 + k * Math.min(0.44, 1.35 / all.length), 0.05 + k * 0.012 + i * 0.002), rot: [LIE, 0, 0], scale: mine ? 0.78 : 0.66, from: this.near(i, 4.4, 0, 0.8) }));
      if (mine && can) out.push({ id: 'self', look: 's', make: plaque('', 1.3, 0.5, (c, W, H) => { c.fillStyle = '#ffcf2e'; c.fillRect(0, 0, W, H); label(c, '나에게 쓰기', W / 2, H / 2 + 2, 32); }), pos: [1.5, 0.06, 2.25], rot: [LIE, 0, 0], lit: s?.target === i && LIT, tap: () => { sel.value = { ...s, target: i }; } });
    });
    if (v.phase === 'play') v.hand.forEach((c, i, all) => { const ok = this.my && c !== 8 && !(mustCountess(v.hand) && c !== 7), on = s?.card === c; out.push({ id: `h${c}-${v.hand.slice(0, i).filter((x) => x === c).length}`, look: 'h', make: () => flat(courtFace(c), back), ...this.fan(i, all.length, on, 6, 1.35), scale: 1.25, from: [0, 0.6, 0], dim: this.my && !ok, lit: on && LIT, tap: ok ? () => { sel.value = on ? null : { card: c }; } : undefined }); });
    return out;
  }
}

// ── 블록 영토 ─────────────────────────────────
const PW = 8.7, cellGeo = new Map<number, THREE.BufferGeometry>();
const cells3 = (cells: [number, number][], F: number, color: string, ghost = false) => {
  if (!cellGeo.has(F)) cellGeo.set(F, rbox(F * 0.94, 0.13, F * 0.94, F * 0.08, 2));
  const m = new THREE.InstancedMesh(cellGeo.get(F)!, ghost ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 }) : gloss(color, 0.35), Math.max(1, cells.length)), q = new THREE.Matrix4();
  m.count = cells.length; cells.forEach(([x, z], i) => m.setMatrixAt(i, q.makeTranslation(x, 0, z))); m.castShadow = !ghost; m.receiveShadow = !ghost; m.frustumCulled = false; const g = new THREE.Group(); g.add(m); g.userData.free = () => m.dispose(); return g;
};
/** 내 귀퉁이가 화면 왼쪽 아래에 오도록 판을 돌리는 횟수(90도씩) */
export const SHARED = '#8a8f9c';
export const paperTurn = (v: PaperState, seat: number | null) => (seat === null ? 0 : v.players === 2 ? seat * 2 : seat);
export class PaperTable extends TableView<PaperState> {
  private turnBy: number; private F: number;
  constructor(s: Snap, send: Send) {
    super(s, send); const v = s.view as PaperState, n = v.size; this.frame = { half: 5.0, tilt: 0.42, lookY: 0 }; this.mySpot = V(-3.7, 0, 4.8); this.F = PW / n; this.turnBy = (paperTurn(v, s.mySeat) * Math.PI) / 2; this.group.rotation.y = this.turnBy;
    const map = cardTex(`paper${n}:${v.left.length}:${v.left.map((_, i) => this.hue(i))}`, 4, 4, (c, W) => { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, W, W); const u = W / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? '#fffaf0' : '#efe5cc'; c.beginPath(); c.roundRect(x * u + 0.4, y * u + 0.4, u - 0.8, u - 0.8, 1.2); c.fill(); } v.left.forEach((_, p) => { const k = corner(v.left.length, n, p), x = (k % n) * u + u / 2, y = Math.floor(k / n) * u + u / 2; c.fillStyle = this.hue(p); c.beginPath(); c.arc(x, y, u * 0.36, 0, 7); c.fill(); }); });
    this.group.add(mesh(rbox(PW + 0.3, 0.16, PW + 0.3, 0.06), paint('#b5743c', 0.6), 0, 0.08, 0), mesh(new THREE.PlaneGeometry(PW, PW).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.8 }), 0, 0.163, 0));
  }
  /** 셋이 할 때 함께 쓰는 네 번째 색 */
  private hue(p: number) { return p < this.snap.seats.length ? this.color(p) : SHARED; }
  private xz(x: number, y: number): [number, number] { return [(x + 0.5) * this.F - PW / 2, (y + 0.5) * this.F - PW / 2]; }
  layout(v: PaperState): Piece[] {
    const out: Piece[] = [], s = sel.value as { piece: number; o: number; x?: number; y?: number } | null, last = new Set(v.last?.cells);
    v.left.forEach((_, p) => { const cells = v.board.flatMap((q, i): [number, number][] => (q === p && !last.has(i) ? [this.xz(i % v.size, Math.floor(i / v.size))] : [])); if (cells.length) out.push({ id: `p${p}`, look: `${cells.length}`, still: true, make: () => cells3(cells, this.F, this.hue(p)), pos: [0, 0.23, 0] }); });
    if (v.last) { const l = v.last; out.push({ id: `l${v.tick}`, look: 'l', make: () => cells3(l.cells.map((i) => this.xz(i % v.size, Math.floor(i / v.size))), this.F, this.hue(l.seat)), pos: [0, 0.23, 0], from: [0, 1.6, 0] }); }
    if (this.my && s && s.x !== undefined) { const no = !!placeError(v, v.color, s.piece, s.o, s.x, s.y!); out.push({ id: 'ghost', look: `${s.piece},${s.o},${s.x},${s.y},${no}`, still: true, make: () => cells3(shape(s.piece, s.o).map(([a, b]) => this.xz(s.x! + a, s.y! + b)), this.F, no ? BAD : '#2fd07a', true), pos: [0, 0.33, 0] }); }
    return out;
  }
  protected override tapAt(px: number, pz: number) {
    const s = sel.value as { piece: number; o: number } | null; if (!this.my || !s) return false;
    const p = V(px, 0, pz).applyAxisAngle(V(0, 1, 0), -this.turnBy), v = this.v, c = shape(s.piece, s.o), w = Math.max(...c.map((q) => q[0])), h = Math.max(...c.map((q) => q[1])), cl = (n: number, m: number) => Math.min(m, Math.max(0, n));
    if (Math.abs(p.x) > PW / 2 + 0.3 || Math.abs(p.z) > PW / 2 + 0.3) return false;
    sfx.step(); sel.value = { ...s, x: cl(Math.round((p.x + PW / 2) / this.F - 0.5 - w / 2), v.size - 1 - w), y: cl(Math.round((p.z + PW / 2) / this.F - 0.5 - h / 2), v.size - 1 - h) }; return true;
  }
}

// ── 궁전의 타일 ───────────────────────────────────
export const GLASS_HEX = ['#2458c0', '#ffbe22', '#d8362a', '#26262e', '#6accdc'];
const MARK = (c: Ctx, k: number, x: number, y: number, r: number) => { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * 0.22; c.beginPath(); if (k === 0) c.arc(x, y, r * 0.5, 0, 7); else if (k === 1) { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); } } else if (k === 2) { c.moveTo(x, y - r * 0.65); c.lineTo(x + r * 0.65, y); c.lineTo(x, y + r * 0.65); c.lineTo(x - r * 0.65, y); c.closePath(); } else if (k === 3) { c.moveTo(x - r * 0.6, y - r * 0.6); c.lineTo(x + r * 0.6, y + r * 0.6); c.moveTo(x + r * 0.6, y - r * 0.6); c.lineTo(x - r * 0.6, y + r * 0.6); } else { c.moveTo(x, y - r * 0.6); c.lineTo(x + r * 0.6, y + r * 0.5); c.lineTo(x - r * 0.6, y + r * 0.5); c.closePath(); } c.stroke(); };
function pane(c: Ctx, k: number, x: number, y: number, s: number, on: boolean) { c.globalAlpha = on ? 1 : 0.2; c.fillStyle = GLASS_HEX[k]; c.beginPath(); c.roundRect(x - s / 2, y - s / 2, s, s, s * 0.14); c.fill(); if (on) MARK(c, k, x, y, s * 0.42); c.globalAlpha = 1; }
const glassFace = (k: number) => cardTex(`glass${k}`, 0.5, 0.5, (c, W) => { c.fillStyle = GLASS_HEX[k]; c.fillRect(0, 0, W, W); MARK(c, k, W / 2, W / 2, W * 0.42); });
const glass = (k: number) => { const g = new THREE.Group(), f = mesh(new THREE.PlaneGeometry(0.3, 0.3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: glassFace(k), roughness: 0.15 }), 0, 0.152, 0); f.castShadow = false; g.add(mesh(rbox(0.38, 0.15, 0.38, 0.05, 2), new THREE.MeshPhysicalMaterial({ color: GLASS_HEX[k], roughness: 0.08, clearcoat: 1 }), 0, 0.075, 0), f); g.userData.size = [0.27, 0, 'ring']; return g; };
const BW = 5.4, BH = 2.75;
export class MosaicTable extends TableView<MosaicView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.46, lookY: -0.1 }; this.mySpot = V(-4.2, 0, 3.7); this.group.add(...cloth(4.9, '#2a6aa8')); const n = (s.view as MosaicView).plates.length; for (let i = 0; i < n; i++) { const [x, z] = this.plate(i); this.group.add(mesh(new THREE.CylinderGeometry(0.56, 0.5, 0.07, 48), gloss('#fffaf0', 0.2), x, 0.07, z)); } }
  private plate(i: number): [number, number] { const n = (this.snap.view as MosaicView).plates.length, a = (i / n) * Math.PI * 2 + Math.PI; return [Math.sin(a) * 2.35, -1.02 + Math.cos(a) * 1.72]; }
  layout(v: MosaicView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { from: number; color: number } | null, my = this.my, pick = (from: number, color: number) => (my ? () => { sel.value = s?.from === from && s.color === color ? null : { from, color }; } : undefined), on = (from: number, color: number) => s?.from === from && s.color === color && LIT;
    v.plates.forEach((p, i) => p.forEach((c, k) => { const [x, z] = this.plate(i); out.push({ id: `${v.round}-${i}-${k}`, look: `${c}`, make: () => glass(c), pos: [x + (k % 2 ? 0.21 : -0.21), 0.11, z + (k > 1 ? 0.21 : -0.21)], lit: on(i, c), tap: pick(i, c) }); }));
    [0, 1, 2, 3, 4].forEach((c) => { const n = v.middle.filter((x) => x === c).length; if (!n) return; const x = ((c % 3) - 1) * 0.72 + (c > 2 ? 0.36 : 0), z = c > 2 ? -0.62 : -1.36; out.push({ id: `m${c}`, look: `${c}`, make: () => glass(c), pos: [x, 0.05, z], scale: 1.15, lit: on(-1, c), tap: pick(-1, c) }, { id: `mn${c}`, look: `${n}`, still: true, make: plaque('', 0.3, 0.26, (q, W, H) => { q.fillStyle = INK; q.fillRect(0, 0, W, H); label(q, `${n}`, W / 2, H / 2 + 8, 150, '#fff'); }), pos: [x + 0.2, 0.26, z + 0.24], rot: [LIE, 0, 0] }); });
    if (v.first && v.middle.length) out.push({ id: 'first', look: 'f', make: plaque('', 0.55, 0.3, (q, W, H) => { q.fillStyle = '#ffcf2e'; q.fillRect(0, 0, W, H); label(q, '선 −1', W / 2, H / 2 + 5, 62); }), pos: [0.95, 0.06, -0.62], rot: [LIE, 0, 0] });
    this.snap.seats.forEach((_, i) => {
      const mine = i === me || (me === null && i === 0), a = this.angle(i), rows = mine && my && s ? [0, 1, 2, 3, 4].map((r) => !rowError(v, i, r, s.color)) : [], key = JSON.stringify([v.rows[i], v.wall[i], v.floor[i], v.score[i], rows]);
      out.push({ id: `b${i}`, look: key, still: true, scale: mine ? 1 : 0.4, pos: mine ? [0, 0.05, 2.95] : Math.abs(Math.sin(a)) > 0.5 ? [-Math.sign(Math.sin(a)) * 3.9, 0.06, Math.abs(Math.cos(a)) < 0.3 ? -0.6 : -0.95] : [0, 0.06, -3.75], rot: [LIE, 0, 0], make: plaque('', BW, BH, (c, W, H) => {
        c.fillStyle = '#fff7e6'; c.fillRect(0, 0, W, H); c.fillStyle = this.color(i); c.fillRect(0, 0, 4, H); const u = 15.4;
        for (let r = 0; r < 5; r++) { const y = 12 + r * 16.6; if (rows[r]) { c.fillStyle = '#ffe27a'; c.fillRect(6, y - 8.2, 92, 16.4); } for (let k = 0; k <= r; k++) { const x = 88 - k * 16.6, q = v.rows[i][r]; c.fillStyle = '#e4d8bc'; c.beginPath(); c.roundRect(x - u / 2, y - u / 2, u, u, 2); c.fill(); if (k < q.n) pane(c, q.color, x, y, u - 1, true); } label(c, '▶', 103, y, 7, '#a89a78'); for (let k = 0; k < 5; k++) pane(c, wallColor(r, k), 119 + k * 16.6, y, u, v.wall[i][r][k]); }
        FLOOR.forEach((f, k) => { const x = 14 + k * 13; c.fillStyle = k < v.floor[i] ? '#e4483b' : '#e4d8bc'; c.beginPath(); c.roundRect(x - 6, 89, 12, 11, 2); c.fill(); label(c, `${f}`, x, 95, 7.5, k < v.floor[i] ? '#fff' : '#8a7c5a'); }); label(c, `${v.score[i]}점`, 160, 95, 13);
      }) });
    });
    return out;
  }
  protected override tapAt(x: number, z: number) {
    const s = sel.value as { from: number; color: number } | null; if (!this.my || !s) return false;
    const u = (x + BW / 2) * (200 / BW), w = (z - 2.95 + BH / 2) * (200 / BW); if (u < 0 || u > 104 || w < 0 || w > 104) return false;
    const row = w > 86 ? 5 : Math.min(4, Math.floor((w - 3.7) / 16.6)); if (row < 0 || rowError(this.v, this.snap.mySeat!, row, s.color)) return false; this.act({ t: 'take', ...s, row }); return true;
  }
}

// ── 도형 파티 ───────────────────────────────────
export const TONE_HEX = ['#f0382c', '#ff8a1c', '#ffd21c', '#35b850', '#3a8af8', '#a856f0'];
export function drawShape(c: Ctx, k: number, x: number, y: number, r: number, color: string) {
  c.fillStyle = color; c.beginPath();
  if (k === 0) c.arc(x, y, r * 0.86, 0, 7); else if (k === 1) c.roundRect(x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56, r * 0.14); else if (k === 2) { c.moveTo(x, y - r * 0.9); c.lineTo(x + r, y + r * 0.78); c.lineTo(x - r, y + r * 0.78); c.closePath(); }
  else if (k === 3) { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r * 1.05; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); }
  else if (k === 4) { for (let i = 0; i < 40; i++) { const t = (i * Math.PI) / 20; c.lineTo(x + 16 * Math.sin(t) ** 3 * r * 0.06, y - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * r * 0.06); } c.closePath(); }
  else { for (let i = 0; i < 90; i++) { const a = (i * Math.PI) / 45, q = r * (0.72 + 0.32 * Math.cos(6 * a)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
  c.fill();
}
const tileBox = rbox(0.94, 0.22, 0.94, 0.07, 3), tileTop = new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2);
const tile = (id: number) => () => { const t = toneOf(id), k = shapeOf(id), m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.35, map: cardTex(`shape${t}${k}`, 0.7, 0.7, (c, W) => { c.fillStyle = '#20203a'; c.fillRect(0, 0, W, W); drawShape(c, k, W / 2, W / 2, W * 0.35, TONE_HEX[t]); }) }), top = mesh(tileTop, m, 0, 0.118, 0), g = new THREE.Group(); top.castShadow = false; g.add(mesh(tileBox, gloss('#20203a', 0.35)), top); g.userData = { size: [0.66, 0, 'ring'], face: m }; return g; };
export interface ShapesSel { laid: Laid[]; id: number | null; swap: number[] | null }
export class ShapesTable extends TableView<ShapesView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.0, tilt: 0.42, lookY: 0 }; this.mySpot = V(-4.6, 0, 3.5); this.group.add(...cloth(4.9, '#5a48b0')); }
  layout(v: ShapesView): Piece[] {
    const out: Piece[] = [], q = (sel.value as ShapesSel | null) ?? { laid: [], id: null, swap: null }, laid = q.laid, all = [...v.board, ...laid], spots = this.my && q.id !== null ? spotsFor(v.board, laid, q.id) : [], ext = [...all, ...spots, { x: -2, y: -1 }, { x: 2, y: 1 }];
    const x0 = Math.min(...ext.map((t) => t.x)), x1 = Math.max(...ext.map((t) => t.x)), y0 = Math.min(...ext.map((t) => t.y)), y1 = Math.max(...ext.map((t) => t.y)), F = Math.min(0.86, 8.2 / (x1 - x0 + 1), 6.2 / (y1 - y0 + 1)), at = (x: number, y: number, h: number): P3 => [(x - (x0 + x1) / 2) * F, h, (y - (y0 + y1) / 2) * F - 0.75], rest = v.hand.filter((t) => !laid.some((l) => l.id === t));
    for (const t of v.board) out.push({ id: `t${t.id}`, look: 't', make: tile(t.id), pos: at(t.x, t.y, 0.04 + 0.11 * F), scale: F, from: v.last?.ids.includes(t.id) ? this.near(v.last.seat, 4.6, 0, 0.7) : undefined, lit: v.last?.ids.includes(t.id) && !laid.length && '#ffe9a0' });
    for (const t of laid) out.push({ id: `t${t.id}`, look: 't', make: tile(t.id), pos: at(t.x, t.y, 0.06 + 0.11 * F), scale: F, lit: LIT, tap: () => { sel.value = { laid: laid.filter((l) => l.id !== t.id), id: null, swap: null }; } });
    for (const p of spots) out.push({ id: `s${p.x},${p.y}`, look: 's', make: () => spot(0.36, '#7dffb0'), pos: at(p.x, p.y, 0.07), scale: F, tap: () => { sel.value = { laid: [...laid, { id: q.id!, ...p }], id: null, swap: null }; } });
    rest.forEach((t, i) => { const on = q.swap ? q.swap.includes(t) : q.id === t; out.push({ id: `t${t}`, look: 't', make: tile(t), pos: [(i - (rest.length - 1) / 2) * 1.05, on ? 0.75 : 0.5, 4.1], rot: [0.62, 0, 0], from: [4.6, 0.8, 1.5], dim: !this.my, lit: on && LIT, tap: this.my ? () => { sel.value = q.swap ? { ...q, swap: on ? q.swap.filter((x) => x !== t) : [...q.swap, t] } : { laid, id: on ? null : t, swap: null }; } : undefined }); });
    out.push({ id: 'bag', look: `${v.bag}`, still: true, make: plaque('', 1.1, 0.34, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); label(c, `주머니 ${v.bag}개`, W / 2, H / 2 + 2, 30); }), pos: [3.6, 0.06, 2.75], rot: [LIE, 0, 0] });
    return out;
  }
}

// ── 번쩍 찾기 ───────────────────────────────────
const discGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.08, 72), picGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const place = (card: number, k: number): [number, number, number, number] => { const h = (card * 37 + k * 101) % 97, mid = (card * 5) % 8, q = (k - mid + 8) % 8, a = card * 1.3 + (q * Math.PI * 2) / 7, r = q ? 1.19 : 0; return [Math.cos(a) * r, Math.sin(a) * r, (h / 97) * Math.PI * 2, q ? [0.82, 0.94, 0.78, 0.98, 0.86, 0.9, 0.8][q - 1] : 1.12]; };
const plate = (color: string) => () => { const g = new THREE.Group(); g.add(mesh(discGeo, gloss('#fffdf6', 0.5)), mesh(new THREE.TorusGeometry(1.75, 0.05, 10, 72).rotateX(Math.PI / 2), gloss(color), 0, 0.02, 0)); return g; };
const pic = (i: number) => () => { const g = new THREE.Group(), m = mesh(picGeo, new THREE.MeshStandardMaterial({ map: cardTex(`pic${i}`, 0.9, 0.9, (c, W) => icon(c, PICTURES[i], W / 2, W / 2, W * 0.96, false)), transparent: true, roughness: 0.6 })); m.castShadow = false; g.add(m); return g; };
export class SpotTable extends TableView<SpotView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.3, lookY: 0 }; this.mySpot = V(-3.6, 0, 4.0); this.group.add(...cloth(5.0, '#e8901c')); }
  layout(v: SpotView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, big = (card: number, x: number, z: number, color: string, from?: P3) => {
      out.push({ id: `d${card}`, look: color, make: plate(color), pos: [x, 0.09, z], from });
      FACES[card].forEach((p, k) => { const [a, b, t, s] = place(card, k); out.push({ id: `p${card}-${p}`, look: 'p', make: pic(p), pos: [x + a, 0.15 + k * 0.002, z + b], rot: [0, t, 0], scale: s, from: from && [from[0] + a, from[1] + 0.06, from[2] + b], tap: this.my ? () => this.act({ t: 'pick', pic: p, tick: v.tick }) : undefined }); });
    };
    big(v.middle, 0, -1.6, '#ffcf2e', [0, 1.6, -1.6]);
    v.cards.forEach((card, i) => {
      if (i === me) { big(card, 0, 2.3, v.miss[i] ? BAD : this.color(i)); return; }
      const a = this.angle(i), n = this.snap.seats.length, r = n > 6 || n === 5 ? 0.36 : 0.42;
      out.push({ id: `o${i}`, look: `${card}`, still: true, scale: r, pos: [-Math.sin(a) * (n > 6 ? 3.95 : 3.55), 0.09, Math.cos(a) * 3.4 - (Math.abs(Math.sin(a)) < 0.45 ? 0.75 : 0.2)], make: () => { const g = plate(this.color(i))(); FACES[card].forEach((p, k) => { const [x, z, t, s] = place(card, k), o = pic(p)(); o.position.set(x, 0.06 + k * 0.012, z); o.rotation.y = t; o.scale.setScalar(s); g.add(o); }); return g; } });
    });
    return out;
  }
}

// ── 펭귄 빙판 ───────────────────────────────────
const IF = 1.04, hexGeo = new THREE.CylinderGeometry(0.565, 0.53, 0.26, 6), hexTop = new THREE.CircleGeometry(0.54, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6);
const floe = (f: number) => () => { const g = new THREE.Group(), t = mesh(hexTop, new THREE.MeshStandardMaterial({ roughness: 0.3, map: cardTex(`ice${f}`, 0.9, 0.9, (c, W) => { const q = c.createRadialGradient(W / 2, W / 2, 20, W / 2, W / 2, 105); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#bfe6fa'); c.fillStyle = q; c.fillRect(0, 0, W, W); for (let k = 0; k < f; k++) icon(c, 'fishy', W / 2 + (f === 3 && k < 2 ? (k ? 30 : -30) : 0), W / 2 + (f === 1 ? 0 : f === 2 ? (k ? 34 : -34) : k < 2 ? 26 : -36), f === 1 ? 96 : 74, false); }) }), 0, 0.132, 0); t.castShadow = false; g.add(mesh(hexGeo, gloss('#a8d8f0', 0.25)), t); return g; };
export class IceTable extends TableView<IceState> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.6, lookY: 0 }; this.mySpot = V(-4.6, 0, 3.7); this.group.add(...cloth(5.0, '#1f7ac0')); }
  private floe(i: number, y: number): P3 { return [CELLS[i].x * IF, y, CELLS[i].z * IF - 0.25]; }
  layout(v: IceState): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { i: number } | null, busy = new Set(v.birds.flat()), pick = s && this.my && v.phase === 'move' ? v.birds[me!][s.i] : undefined;
    v.fish.forEach((f, i) => { if (f) out.push({ id: `h${i}`, look: `${f}`, make: floe(f), pos: this.floe(i, 0.14) }); });
    v.birds.forEach((b, p) => b.forEach((c, i) => { const can = this.my && p === me && v.phase === 'move' && slides(v, c).length > 0; out.push({ id: `b${p}-${i}`, look: 'b', make: () => penguin(this.color(p)), pos: this.floe(c, 0.27), scale: 0.95, from: this.near(p, 5, 0, 1), tap: can ? () => { sel.value = s?.i === i ? null : { i }; } : undefined }); if (can) out.push({ id: `r${i}`, look: `${s?.i === i}`, make: () => { const m = spot(0.46, s?.i === i ? LIT : '#ffffff'); (m.children[0] as THREE.Mesh).scale.y = 0.2; return m; }, pos: this.floe(c, 0.28) }); }));
    const to = this.my && v.phase === 'put' ? v.fish.flatMap((f, i) => (f === 1 && !busy.has(i) ? [i] : [])) : pick !== undefined ? slides(v, pick) : [];
    for (const i of to) out.push({ id: `s${i}`, look: 's', make: () => spot(0.17), pos: this.floe(i, 0.3), tap: () => this.act(v.phase === 'put' ? { t: 'put', at: i } : { t: 'move', i: s!.i, to: i }) });
    return out;
  }
  protected override tapAt(x: number, z: number) { if (!this.my) return false; const v = this.v, me = this.snap.mySeat!, s = sel.value as { i: number } | null, to = v.phase === 'put' ? v.fish.flatMap((f, i) => (f === 1 && !v.birds.flat().includes(i) ? [i] : [])) : s ? slides(v, v.birds[me][s.i]) : [], i = to.find((q) => { const p = this.floe(q, 0); return Math.hypot(p[0] - x, p[2] - z) < 0.5; }); if (i === undefined) return false; this.act(v.phase === 'put' ? { t: 'put', at: i } : { t: 'move', i: s!.i, to: i }); return true; }
}

// ── 숲속 원정대 ─────────────────────────────────
const sideFace = (r: Side) => cardTex(`side:${r}`, 0.92, 1.29, (c, W, H) => { sheet(c, W, H, bad(r) ? '#e8b8b0' : r === 'merlin' ? '#ffe9a8' : '#cfe0f8', bad(r) ? '#7a1420' : r === 'merlin' ? '#d88a2a' : '#2f5aa8'); icon(c, SIDE_ICON[r], W / 2, 128, 182); label(c, SIDE_NAME[r], W / 2, H - 36, 33, '#fff', { stroke: INK, max: W - 30 }); });
export class QuestTable extends TableView<QuestView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.6, lookY: 0.1 }; this.mySpot = V(-4.4, 0, 3.6); this.group.add(...cloth(4.7, '#2a3f7a')); }
  layout(v: QuestView): Piece[] {
    const out: Piece[] = [], back = backTex('quest', '#3a5aa8', '#141f4a', 'crown'), me = this.snap.mySeat, s = sel.value as { seats?: number[]; seat?: number } | null, team = this.my && v.phase === 'team' ? s?.seats ?? [] : v.team, n = v.roles.length, size = TEAM[n][Math.min(4, v.quest)];
    v.roles.forEach((r, i) => {
      const mine = i === me, pos = mine ? ([0, 0.06, 3.05] as P3) : this.near(i, 3.55, 0, 0.06), hunt = this.my && v.phase === 'hunt' && !bad(r), on = team.includes(i);
      out.push({ id: `r${i}`, look: `${r}`, make: () => flat(r ? sideFace(r) : null, back), pos, rot: [LIE, 0, 0], scale: mine ? 1.2 : 1, lit: s?.seat === i ? BAD : on ? LIT : v.hunted === i && BAD, tap: this.my && v.phase === 'team' ? () => { sel.value = { seats: on ? team.filter((x) => x !== i) : team.length < size ? [...team, i] : team }; } : hunt ? () => { sel.value = { seat: i }; } : undefined });
      const vote = v.lastVotes?.[i], wait = v.phase === 'vote' ? v.voted[i] : v.phase === 'go' && v.team.includes(i) ? v.played[i] : null, tag = vote !== undefined && v.phase !== 'vote' ? (vote ? '찬성' : '반대') : wait === null ? '' : wait ? '골랐어요' : '고민 중', look = `${tag}${i === v.leader}`;
      if (tag || i === v.leader) out.push({ id: `v${i}`, look, still: true, make: plaque('', 1.3, 0.34, (c, W, H) => { c.fillStyle = tag === '찬성' ? '#cdeedd' : tag === '반대' ? '#ffd0c8' : '#fffaf0'; c.fillRect(0, 0, W, H); if (i === v.leader) icon(c, 'crown', tag ? 24 : 40, H / 2, 40, false); label(c, tag || '대장', W / 2 + (i === v.leader ? 18 : 0), H / 2 + 2, 30); }), pos: [pos[0], 0.075, pos[2] + (mine ? -0.98 : 0.84)], rot: [LIE, 0, 0] });
    });
    out.push({ id: 'track', look: `${v.quest}${v.tries}${v.history.map((h) => h.ok)}`, still: true, pos: [0, 0.06, -0.35], rot: [LIE, 0, 0], make: plaque('', 4.4, 1.45, (c, W, H) => {
      sheet(c, W, H, '#fff7e0', '#e8d8b0', '#c89a5a', 3); label(c, '원정', 22, 14, 9, '#7a5a2a'); label(c, `부결 ${v.tries}/5`, W - 26, 14, 8, v.tries > 2 ? '#c4261a' : '#7a5a2a');
      TEAM[n].forEach((k, i) => { const x = 24 + i * 38, h = v.history[i]; c.fillStyle = h ? (h.ok ? '#3a9a5a' : '#c4382a') : i === v.quest ? '#ffcf2e' : '#fffaf0'; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.arc(x, 38, 14.5, 0, 7); c.fill(); c.stroke(); label(c, h ? (h.ok ? '성공' : '실패') : `${k}명`, x, 38.5, h ? 9.5 : 11, h ? '#fff' : INK); if (h) label(c, h.fails ? `방해 ${h.fails}` : '', x, 58, 6.5, '#7a3a2a'); else if (n >= 7 && i === 3) label(c, '방해 2장 필요', x, 58, 5.5, '#7a5a2a'); });
    }) });
    return out;
  }
}
