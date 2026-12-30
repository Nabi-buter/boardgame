import * as THREE from 'three';
import type { GameInfo } from '../../shared/catalog.ts';
import { BOX, gameBox, makeDie, dieQuat, makePawn } from './pieces.ts';
import { DISPLAY, INK, V, canvasTexture, ease, mesh, moveTo, paint, tween } from './util.ts';

export const COLS = 5, ROWS = 5, CW = 1.78, CH = 2.06, T = 0.16, DEPTH = 1.5;
export const SHELF_W = COLS * CW + T * 2, SHELF_H = ROWS * CH + T;

/** 5×5 파란 책장. 원점이 책장 정면 한가운데 */
export class Shelf {
  group = new THREE.Group();
  private boxes = new Map<string, THREE.Group>();
  private shown: string[] = [];
  private decor: THREE.Object3D[] = [];
  private badges = new Map<string, THREE.Sprite>();
  private out: string | null = null;
  private hover: string | null = null;

  constructor() {
    const blue = paint('#2b62d4', 0.5), inner = paint('#1b459f', 0.75);
    this.group.add(mesh(new THREE.BoxGeometry(SHELF_W, SHELF_H, 0.12), inner, 0, 0, -DEPTH));
    for (const x of [-1, 1]) this.group.add(mesh(new THREE.BoxGeometry(T, SHELF_H + 0.3, DEPTH + 0.1), blue, x * (SHELF_W / 2 - T / 2), 0, -DEPTH / 2));
    for (let r = 0; r <= ROWS; r++) this.group.add(mesh(new THREE.BoxGeometry(SHELF_W - T * 2, T, DEPTH), blue, 0, SHELF_H / 2 - T / 2 - r * CH, -DEPTH / 2));
    this.group.add(mesh(new THREE.BoxGeometry(SHELF_W + 0.5, 0.24, DEPTH + 0.4), blue, 0, SHELF_H / 2 + 0.22, -DEPTH / 2));
    for (let i = 0; i < COLS * ROWS; i++) {
      const d = decorAt(i);
      if (d) { d.position.copy(slot(i)).add(V(0, -BOX.h / 2, 0)); this.group.add(d); }
      this.decor.push(d ?? new THREE.Group());
    }
  }

  setGames(games: GameInfo[]) {
    const ids = games.map((g) => g.id);
    if (ids.join() === this.shown.join()) return;
    for (const id of this.shown) if (!ids.includes(id)) {
      const b = this.boxes.get(id)!;
      moveTo(b, b.position.clone().add(V(0, 0, 2.5)), 260, { scale: 0.01, done: () => (b.visible = false) });
    }
    ids.forEach((id, i) => {
      let b = this.boxes.get(id);
      if (!b) { b = gameBox(id); this.boxes.set(id, b); this.group.add(b); b.visible = false; }
      const to = slot(i), fresh = !b.visible || !this.shown.includes(id);
      if (fresh) { b.position.copy(to).add(V(0, 0, 3)); b.scale.setScalar(0.01); }
      b.visible = true;
      b.rotation.set(0, REST, 0);
      moveTo(b, to, 420, { scale: 1, delay: fresh ? 120 + i * 28 : 0, ease: ease.out });
    });
    this.shown = ids;
    this.decor.forEach((d, i) => (d.visible = i >= ids.length));
    this.placeBadges();
  }

  /** 추천받은 게임 위에 몇 명이 추천했는지 붙인다 */
  setSuggestions(s: Record<string, string[]>) {
    for (const [, b] of this.badges) { b.removeFromParent(); b.material.map?.dispose(); b.material.dispose(); }
    this.badges.clear();
    for (const [id, who] of Object.entries(s)) {
      const map = canvasTexture(256, 96, (c) => {
        c.fillStyle = '#f6bd2b'; c.beginPath(); c.roundRect(4, 4, 248, 88, 44); c.fill();
        c.fillStyle = INK; c.font = `50px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`추천 ${who.length}`, 128, 51);
      });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
      sp.scale.set(1.02, 0.383, 1);
      sp.renderOrder = 4;
      this.badges.set(id, sp);
      this.group.add(sp);
    }
    this.placeBadges();
  }
  private placeBadges() {
    for (const [id, b] of this.badges) {
      const i = this.shown.indexOf(id);
      b.visible = i >= 0 && this.out !== id;
      if (i >= 0) b.position.copy(slot(i)).add(V(0, BOX.h / 2 - 0.02, 0.5));
    }
  }

  /** 꺼내 보고 있는 상자는 책장에서 사라진다 */
  setOut(id: string | null) {
    if (this.out === id) return;
    const back = this.out && this.boxes.get(this.out);
    if (back) { back.visible = this.shown.includes(this.out!); back.position.copy(slot(Math.max(0, this.shown.indexOf(this.out!)))).z += 1.6; moveTo(back, slot(Math.max(0, this.shown.indexOf(this.out!))), 350, { scale: 1 }); }
    this.out = id;
    if (id) this.boxes.get(id)!.visible = false;
    this.placeBadges();
  }
  setHover(id: string | null) {
    if (id === this.hover) return;
    for (const [k, on] of [[this.hover, 0], [id, 1]] as const) {
      const b = k && this.boxes.get(k), i = k ? this.shown.indexOf(k) : -1;
      if (!b || i < 0) continue;
      const z0 = b.position.z, z1 = slot(i).z + on * 0.55, r0 = b.rotation.y, r1 = on ? 0 : REST;
      tween(b, 180, (t) => { b.position.copy(slot(i)); b.position.z = z0 + (z1 - z0) * t; b.rotation.y = r0 + (r1 - r0) * t; b.scale.setScalar(1); });
    }
    this.hover = id;
  }
}

/** 살짝 틀어 놓아 책등과 표지가 함께 보이게 */
const REST = 0.36;
const slot = (i: number) => V((i % COLS - (COLS - 1) / 2) * CW, SHELF_H / 2 - T - Math.floor(i / COLS) * CH - (CH - T) + BOX.h / 2 + 0.005, -0.62);

function decorAt(i: number): THREE.Object3D | null {
  const g = new THREE.Group();
  switch (i % 6) {
    case 0: { // 화분
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.46, 24), paint('#e4483b', 0.7), 0, 0.23, 0));
      for (let k = 0; k < 9; k++) {
        const l = mesh(new THREE.SphereGeometry(0.2, 12, 8), paint(k % 2 ? '#2f9a5f' : '#247a4b', 0.8), Math.cos(k * 2.4) * 0.2, 0.62 + (k % 3) * 0.17, Math.sin(k * 2.4) * 0.16);
        l.scale.set(0.55, 1.3, 0.35); l.rotation.set(Math.sin(k) * 0.6, k, Math.cos(k * 2.4) * -0.7); g.add(l);
      }
      return g;
    }
    case 2: { // 커다란 주사위
      const d = makeDie(0.62, '#f6bd2b'); d.position.set(-0.1, 0.31, 0); d.quaternion.copy(dieQuat(6, 0.5));
      const e = makeDie(0.42, '#fffdf6'); e.position.set(0.42, 0.21, 0.2); e.quaternion.copy(dieQuat(3, -0.3));
      g.add(d, e); return g;
    }
    case 3: { // 눕혀 둔 규칙책 더미
      ['#fffdf6', '#e4483b', '#14203c', '#f6bd2b'].forEach((c, k) => { const b = mesh(new THREE.BoxGeometry(1.2 - k * 0.06, 0.15, 0.85), paint(c, 0.8), k % 2 ? 0.05 : -0.03, 0.08 + k * 0.155, 0); b.rotation.y = (k % 3 - 1) * 0.08; g.add(b); });
      return g;
    }
    case 5: { // 말 세 개
      ['#e4483b', '#fffdf6', '#f2b01e'].forEach((c, k) => { const p = makePawn(c, 0.95); p.position.set((k - 1) * 0.42, 0, k === 1 ? 0.2 : 0); g.add(p); });
      return g;
    }
    default: return null;
  }
}
