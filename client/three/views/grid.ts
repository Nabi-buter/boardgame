import * as THREE from 'three';
import { effect } from '@preact/signals';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { landing, legalMoves } from '../../../shared/games/grid.ts';
import type { GridState } from '../../../shared/games/grid.ts';
import { sfx } from '../../sound.ts';
import { omokGhost } from '../../state.ts';
import { image, texture } from '../assets.ts';
import { INK, V, canvasTexture, ease, gloss, inspectable, mesh, moveTo, rbox, surface, turned, turnedSmooth, tween } from '../util.ts';
import { GameView } from './view.ts';

const CREAM = '#fffdf6';
const ring = (r: number, color: string) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false;
  return m;
};

// ── 오목 ─────────────────────────────────────
export class OmokView extends GameView {
  private stones = new Map<number, THREE.Mesh>();
  private size = 6.8; private cell = 6.8 / 15.6;
  private board: THREE.Mesh;
  private geo = new THREE.SphereGeometry(this.cell * 0.47, 28, 16).scale(1, 0.42, 1);
  private ghost = [INK, CREAM].map((c) => { const m = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.6 })); m.visible = false; return m; });
  private mark = ring(this.cell * 0.24, '#e4483b');
  private stop: () => void;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 3.75, tilt: 0.55, lookY: 0.2 };
    const top = canvasTexture(1024, 1024, (c, w) => {
      c.drawImage(image('tex/oak'), 0, 0, w, w); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ffcf78'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over';
      const g = w / 15.6, o = g * 0.8;
      c.strokeStyle = '#33220c'; c.lineWidth = 2.6;
      for (let i = 0; i < 15; i++) { c.beginPath(); c.moveTo(o + i * g, o); c.lineTo(o + i * g, o + 14 * g); c.moveTo(o, o + i * g); c.lineTo(o + 14 * g, o + i * g); c.stroke(); }
      c.fillStyle = '#33220c';
      for (const x of [3, 7, 11]) for (const y of [3, 7, 11]) { c.beginPath(); c.arc(o + x * g, o + y * g, 7, 0, 7); c.fill(); }
    });
    const side = surface('oak', { color: '#e0a552', repeat: 1, repeatY: 0.1, rough: 0.5 });
    this.board = mesh(rbox(this.size, 0.5, this.size, 0.05), [side, side, new THREE.MeshStandardMaterial({ map: top, roughness: 0.38 }), side, side, side], 0, 0.25, 0);
    this.board.userData.info = { title: '오목판', text: '가로세로 15줄. 선이 만나는 곳에 돌을 놓아요.' };
    this.group.add(this.board, this.mark, ...this.ghost);
    [INK, CREAM].forEach((c, i) => { // 돌통
      const p = this.at(i, 0).add(V(i === this.base ? 4.35 : -4.35, 0.26, i === this.base ? 2.2 : -2.2));
      const bowl = mesh(turnedSmooth([[0.3, -0.26], [0.42, -0.25], [0.62, -0.05], [0.68, 0.14], [0.62, 0.27], [0.55, 0.27], [0.56, 0.16], [0, 0.12]], 48, 60), surface('walnut', { repeat: 2, rough: 0.3 }), p.x, p.y, p.z);
      for (let k = 0; k < 14; k++) { const st = mesh(this.geo, gloss(c, 0.3), Math.cos(k * 2.4) * 0.09 * Math.sqrt(k) * 1.4, 0.27 + (k % 3) * 0.05, Math.sin(k * 2.4) * 0.09 * Math.sqrt(k) * 1.4); bowl.add(st); }
      this.group.add(inspectable(bowl, i ? '백돌 통' : '흑돌 통', `${s.seats[i].name}님의 돌이에요. 흑이 먼저 둬요.`));
    });
    this.stop = effect(() => this.showGhost(omokGhost.value));
  }
  private pos(i: number, y = 0.5) { const o = 7 * this.cell; return V((i % 15) * this.cell - o, y + this.cell * 0.16, Math.floor(i / 15) * this.cell - o); }
  private showGhost(i: number | null) {
    const seat = this.snap.mySeat;
    this.ghost.forEach((g, k) => { g.visible = i !== null && k === seat && this.mine; if (i !== null) g.position.copy(this.pos(i)); });
  }
  private cellAt(hit: THREE.Intersection): number | null {
    const x = Math.round(hit.point.x / this.cell + 7), y = Math.round(hit.point.z / this.cell + 7);
    if (x < 0 || y < 0 || x > 14 || y > 14) return null;
    const i = y * 15 + x;
    return (this.snap.view as GridState).cells[i] === -1 ? i : null;
  }
  update(s: GameSnapshot, first: boolean) {
    this.snap = s;
    const v = s.view as GridState;
    v.cells.forEach((c, i) => {
      if (c === -1 || this.stones.has(i)) return;
      const m = inspectable(mesh(this.geo, gloss(c ? CREAM : '#0c101c', 0.3)), c ? '백돌' : '흑돌', `${s.seats[c].name}님이 놓은 돌이에요.`);
      const p = this.pos(i);
      m.position.copy(p); this.stones.set(i, m); this.group.add(m);
      if (!first) { m.position.y += 1.6; moveTo(m, p, 260, { ease: (t) => t * t, done: sfx.stone }); }
    });
    if (v.last !== null) { this.mark.visible = true; this.mark.position.copy(this.pos(v.last)).y += this.cell * 0.22; }
    if (v.line.length) v.line.forEach((i, k) => { const m = this.stones.get(i)!, p = this.pos(i); tween(m, 1400, (t) => { m.position.y = p.y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.35 * (1 - t); }, { delay: 350 + k * 60 }); });
    omokGhost.value = null;
  }
  override hover(hit: THREE.Intersection | null) { if (this.mine) omokGhost.value = hit ? this.cellAt(hit) : null; }
  override tap(hit: THREE.Intersection, touch: boolean) {
    if (!this.mine) return false;
    const i = this.cellAt(hit);
    if (i === null) return false;
    // 손가락은 빗나가기 쉬우니 한 번 더 눌러 확정
    if (touch && omokGhost.value !== i) omokGhost.value = i;
    else this.send({ cell: i });
    return true;
  }
  dispose() { this.stop(); }
}

/** 한쪽 색 반 장 */
const HALF = turned([[0, 0.066], [0.24, 0.066], [0.25, 0.058], [0.27, 0.058], [0.28, 0.066], [0.31, 0.066], [0.33, 0.045], [0.335, 0]].reverse() as [number, number][], 44);

// ── 리버시 ────────────────────────────────────
export class ReversiView extends GameView {
  private discs = new Map<number, { g: THREE.Group; c: number }>();
  private hints: THREE.Mesh[] = [];
  private mark = ring(0.1, '#e4483b');
  private C = 0.8;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 3.75, tilt: 0.6, lookY: 0.2 };
    const top = canvasTexture(1024, 1024, (c, w) => {
      c.drawImage(image('tex/velvet'), 0, 0, w, w); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#1a9460'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#0d4a30'; c.lineWidth = 6;
      for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo((i * w) / 8, 0); c.lineTo((i * w) / 8, w); c.moveTo(0, (i * w) / 8); c.lineTo(w, (i * w) / 8); c.stroke(); }
    });
    this.group.add(
      inspectable(mesh(rbox(7, 0.36, 7, 0.08), surface('walnut', { repeat: 1.4, rough: 0.32 }), 0, 0.18, 0), '리버시 판', '8×8칸. 네 귀퉁이는 한번 차지하면 절대 뒤집히지 않아요.'),
      mesh(new THREE.BoxGeometry(6.4, 0.06, 6.4), new THREE.MeshStandardMaterial({ map: top, roughness: 0.95, normalMap: texture('tex/velvet_n', 3, 3, false) }), 0, 0.37, 0), this.mark);
    const geo = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24);
    for (let i = 0; i < 64; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f6bd2b' })); m.position.copy(this.pos(i)).y = 0.41; m.visible = false; this.hints.push(m); this.group.add(m); }
  }
  private pos(i: number) { return V(((i % 8) - 3.5) * this.C, 0.48, (Math.floor(i / 8) - 3.5) * this.C); }
  update(s: GameSnapshot, first: boolean) {
    this.snap = s;
    const v = s.view as GridState;
    let k = 0;
    v.cells.forEach((c, i) => {
      if (c === -1) return;
      const d = this.discs.get(i), rot = c ? Math.PI : 0;
      if (!d) {
        const g = new THREE.Group(), geo = HALF;
        g.add(mesh(geo, gloss('#0c101c'))); const w = mesh(geo, gloss(CREAM)); w.rotation.x = Math.PI; g.add(w);
        inspectable(g, '돌', '한쪽은 검고 한쪽은 흰 돌. 끼이면 뒤집혀요.');
        g.rotation.x = rot; g.position.copy(this.pos(i));
        this.discs.set(i, { g, c }); this.group.add(g);
        if (!first) { g.position.y += 1.6; moveTo(g, this.pos(i), 240, { ease: (t) => t * t, done: sfx.stone }); }
      } else if (d.c !== c) {
        const from = d.c ? Math.PI : 0, p = this.pos(i);
        d.c = c;
        tween(d.g, 420, (t) => { d.g.rotation.x = from + (rot - from) * t; d.g.position.set(p.x, p.y + Math.sin(t * Math.PI) * 0.6, p.z); }, { delay: 260 + k++ * 50, ease: ease.inOut, done: k < 5 ? sfx.stone : undefined });
      }
    });
    if (v.last !== null) { this.mark.visible = true; this.mark.position.copy(this.pos(v.last)).y = 0.57; }
    const ok = this.mine ? new Set(legalMoves(v, s.mySeat!)) : new Set<number>();
    this.hints.forEach((h, i) => (h.visible = ok.has(i)));
  }
  override tap(hit: THREE.Intersection) {
    const x = Math.floor(hit.point.x / this.C + 4), y = Math.floor(hit.point.z / this.C + 4);
    if (!this.mine || x < 0 || y < 0 || x > 7 || y > 7 || hit.point.y < 0.3) return false;
    const i = y * 8 + x;
    if (!this.hints[i].visible) return false;
    this.send({ cell: i });
    return true;
  }
}

// ── 사목 ─────────────────────────────────────
const C4_COLORS = ['#e4483b', '#f6bd2b'];
export class Connect4View extends GameView {
  private discs = new Map<number, THREE.Mesh>();
  private C = 0.86;
  private geo = turned([[0, -0.05], [0.24, -0.05], [0.26, -0.075], [0.34, -0.075], [0.38, -0.045], [0.38, 0.045], [0.34, 0.075], [0.26, 0.075], [0.24, 0.05], [0, 0.05]], 44).rotateX(Math.PI / 2);
  private ghost: THREE.Mesh;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 3.9, tilt: 1.18, lookY: 2.6 };
    const w = 7 * this.C + 0.24, h = 6 * this.C + 0.24, shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h); shape.lineTo(-w / 2, h);
    for (let i = 0; i < 42; i++) { const p = this.pos(i), hole = new THREE.Path(); hole.absarc(p.x, p.y - 0.3, 0.335, 0, Math.PI * 2, true); shape.holes.push(hole); }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 28 });
    const blue = gloss('#1f56d0', 0.3), frame = new THREE.Group();
    frame.add(mesh(geo, blue, 0, 0.3, 0.1), mesh(geo, blue, 0, 0.3, -0.17));
    for (const x of [-1, 1]) frame.add(mesh(rbox(0.2, h + 0.5, 0.36, 0.05), blue, x * (w / 2 + 0.08), h / 2 + 0.15, 0), mesh(rbox(0.34, 0.2, 2.2, 0.07), blue, x * (w / 2 + 0.08), 0.1, 0));
    frame.add(mesh(new THREE.BoxGeometry(w, 0.12, 0.34), blue, 0, 0.3, 0));
    this.group.add(inspectable(frame, '사목 판', '7줄 6칸. 위에서 떨어뜨린 칩은 가장 아래 빈칸에 멈춰요.'));
    this.ghost = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.75 }));
    this.ghost.visible = false;
    this.group.add(this.ghost);
  }
  private pos(i: number) { return V(((i % 7) - 3) * this.C, 0.3 + 0.12 + (Math.floor(i / 7) + 0.5) * this.C, 0); }
  private col(hit: THREE.Intersection) { const c = Math.round(hit.point.x / this.C + 3); return c >= 0 && c < 7 && Math.abs(hit.point.z) < 0.6 && landing(this.snap.view, c) !== null ? c : null; }
  update(s: GameSnapshot, first: boolean) {
    this.snap = s;
    const v = s.view as GridState;
    v.cells.forEach((c, i) => {
      if (c === -1 || this.discs.has(i)) return;
      const m = inspectable(mesh(this.geo, gloss(C4_COLORS[c])), c ? '노란 칩' : '빨간 칩', `${s.seats[c].name}님의 칩이에요.`), p = this.pos(i);
      this.discs.set(i, m); this.group.add(m); m.position.copy(p);
      if (!first) { m.position.y = 6.4; moveTo(m, p, 380 + (6 - Math.floor(i / 7)) * 60, { ease: ease.bounce }); setTimeout(sfx.chip, 230); }
    });
    if (v.line.length) v.line.forEach((i, k) => { const m = this.discs.get(i)!; tween(m, 1500, (t) => { m.position.copy(this.pos(i)); m.rotation.y = t * Math.PI * 2; }, { delay: 800 + k * 90, ease: ease.inOut }); });
    this.ghost.visible = false;
  }
  override hover(hit: THREE.Intersection | null) {
    const c = hit && this.mine ? this.col(hit) : null;
    this.ghost.visible = c !== null;
    if (c !== null) { this.ghost.position.set((c - 3) * this.C, 6.1, 0); (this.ghost.material as THREE.MeshStandardMaterial).color.set(C4_COLORS[this.snap.mySeat!]); }
  }
  override tap(hit: THREE.Intersection) {
    const c = this.mine ? this.col(hit) : null;
    if (c === null) return false;
    this.send({ cell: c });
    return true;
  }
}
