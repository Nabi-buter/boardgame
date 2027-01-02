import * as THREE from 'three';
import type { GameInfo } from '../../shared/catalog.ts';
import { prop } from './assets.ts';
import type { PropName } from './assets.ts';
import { BOX, shelfBox, makeDie, dieQuat, makePawn } from './pieces.ts';
import { DISPLAY, INK, V, canvasTexture, ease, mesh, moveTo, tween } from './util.ts';

export const COLS = 5, ROWS = 5, CW = 1.78, CH = 2.06, T = 0.16, DEPTH = 1.5;
export const SHELF_W = COLS * CW + T * 2, SHELF_H = ROWS * CH + T;

/** 5×5 나무 책장. 원점이 책장 정면 한가운데 */
export class Shelf {
  group = new THREE.Group();
  private boxes = new Map<string, THREE.Group>();
  private shown: string[] = [];
  private decor: THREE.Object3D[] = [];
  private badges = new Map<string, THREE.Sprite>();
  private out: string | null = null;
  private hover: string | null = null;
  private hasDecor: boolean[] = [];
  private shade: THREE.Mesh[] = [];

  constructor() {
// 책장 자체는 빛을 구워 둔 방 모델(assets.ts)에 들어 있다
    for (let i = 0; i < COLS * ROWS; i++) { const s = contact(); s.position.copy(slot(i)).add(V(0.02, -BOX.h / 2 + 0.004, 0)); this.shade.push(s); this.group.add(s); }
    for (let i = 0; i < COLS * ROWS; i++) {
      const d = decorAt(i);
      if (d) { flat(d); d.position.copy(slot(i)).add(V(0, -BOX.h / 2, 0)); this.group.add(d); }
      this.decor.push(d ?? new THREE.Group());
      this.hasDecor.push(!!d);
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
      if (!b) { b = flat(shelfBox(id)); this.boxes.set(id, b); this.group.add(b); b.visible = false; }
      const to = slot(i), fresh = !b.visible || !this.shown.includes(id);
      if (fresh) { b.position.copy(to).add(V(0, 0, 3)); b.scale.setScalar(0.01); }
      b.visible = true;
      b.rotation.set(0, REST, 0);
      moveTo(b, to, 420, { scale: 1, delay: fresh ? 120 + i * 28 : 0, ease: ease.out });
    });
    this.shown = ids;
    this.decor.forEach((d, i) => (d.visible = i >= ids.length));
    this.shade.forEach((d, i) => (d.visible = i < ids.length || this.hasDecor[i]));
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
    const now = id && this.boxes.get(id); if (now) now.visible = false; // 다른 장에 꽂힌 상자를 추천 목록에서 열 수도 있다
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

/** 책장 안은 구워 둔 빛과 바닥 그림자로 충분해서 실시간 그림자를 끈다 */
function flat<T extends THREE.Object3D>(o: T): T { o.traverse((c) => { c.castShadow = false; }); return o; }
let shadeMat: THREE.MeshBasicMaterial | null = null;
/** 물건 밑에 까는 부드러운 그림자 */
function contact(): THREE.Mesh {
  shadeMat ??= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(30,14,4,.7)'); g.addColorStop(0.55, 'rgba(30,14,4,.38)'); g.addColorStop(1, 'rgba(30,14,4,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }) });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.0).rotateX(-Math.PI / 2), shadeMat);
  m.renderOrder = 1;
  return m;
}
const DECOR: (PropName | 'dice' | 'pawns' | null)[] = [
  'potted_plant_02', null, 'mantel_clock_01', 'book_encyclopedia_set_01', 'ceramic_vase_01',
  'dice', 'horse_statue_01', null, 'potted_plant_04', 'pawns',
  'Camera_01', 'book_encyclopedia_set_01', 'ceramic_vase_01', null, 'dice',
  'pawns', 'potted_plant_04', 'mantel_clock_01', 'dice', 'horse_statue_01',
  'book_encyclopedia_set_01', 'ceramic_vase_01', 'potted_plant_02', 'Camera_01', 'pawns',
];
function decorAt(i: number): THREE.Object3D | null {
  const k = DECOR[i], g = new THREE.Group();
  if (!k) return null;
  if (k === 'dice') {
    const d = makeDie(0.62, '#f6bd2b'); d.position.set(-0.14, 0.31, 0); d.quaternion.copy(dieQuat(6, 0.5));
    const e = makeDie(0.44, '#d8281c', '#fffdf6'); e.position.set(0.42, 0.22, 0.16); e.quaternion.copy(dieQuat(3, -0.3));
    const f = makeDie(0.4); f.position.set(-0.08, 0.82, 0.02); f.quaternion.copy(dieQuat(5, 0.9));
    g.add(d, e, f);
  } else if (k === 'pawns') ['#d8281c', '#2f6fe0', '#f2b01e'].forEach((c, n) => { const p = makePawn(c, 1.05); p.position.set((n - 1) * 0.46, 0, n === 1 ? 0.22 : 0); g.add(p); });
  else { const p = prop(k); p.rotation.y = ((i * 7) % 5 - 2) * 0.12; g.add(p); }
  return g;
}
