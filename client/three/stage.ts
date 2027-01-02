import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { GameInfo } from '../../shared/catalog.ts';
import type { GameSnapshot, Member } from '../../shared/protocol.ts';
import { sfx } from '../sound.ts';
import { buildRoomMeshes, ensureCover, prop, texture } from './assets.ts';
import { gameBox, makePawn, nameTag, shelfBox } from './pieces.ts';
import { SHELF_H, SHELF_W, Shelf } from './shelf.ts';
import { PLAYER_COLORS, V, animating, canvasTexture, seatColor, ease, gloss, mesh, moveTo, paint, pulse, stepTweens, surface, touch, turned, turnedSmooth, tween } from './util.ts';
import { findUp } from './views/view.ts';
import { freeDrawn } from './drawn.ts';
import type { Views } from './views/index.ts';
import type { GameView } from './views/view.ts';

export type Mode = 'home' | 'lobby' | 'select' | 'play';
export type Preset = 'seat' | 'top' | 'side';
export interface Insets { top: number; right: number; bottom: number; left: number }
const SHELF_Z = -22, FLOOR = -5.2, SHELF_Y = FLOOR + 0.35 + SHELF_H / 2, TABLE_R = 6.3, FOV = 40;
const TAN = Math.tan((FOV / 2) * (Math.PI / 180));

export class Stage {
  /** 게임 화면들. 나중에 받아서 넣는다 */
  views: Views = {};
  onBox: (id: string) => void = () => {};
  onDismiss: () => void = () => {};
  onAction: (a: unknown) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 120);
  private controls: OrbitControls;
  private sun = new THREE.DirectionalLight('#fff1d6', 2.5);
  private shelf = new Shelf();
  private table = new THREE.Group();
  private pawns = new Map<string, { g: THREE.Group; key: string }>();
  private marker: THREE.Mesh;
  private view: GameView | null = null;
  private viewKey = '';
  private mode: Mode = 'home';
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private flying = false;
  /** 직접 시점을 돌렸으면 화면 크기가 바뀌어도 그대로 둔다 */
  private moved = false;
  private snap: GameSnapshot | null = null;

  // 상자를 꺼내 돌려보는 별도 장면
  private hand = new THREE.Scene();
  private handCam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private handCtl: OrbitControls;
  private handObj: THREE.Object3D | null = null;
  private handRect = { x: 0, y: 0, w: 1, h: 1 };
  private dim = { v: 0 };
  private dimScene = new THREE.Scene();
  private dimCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private dimMat = new THREE.MeshBasicMaterial({ color: '#0e1830', transparent: true, depthTest: false, toneMapped: false });

  constructor(private canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.autoClear = false;
    // 그림자는 물건이 움직일 때만 다시 만든다
    r.shadowMap.autoUpdate = false;
    const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = env; this.scene.environmentIntensity = 0.55;
    this.scene.background = new THREE.Color('#e3a11c');
    this.hand.environment = env; this.hand.environmentIntensity = 0.75;

    this.buildRoom();
    this.marker = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 12, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a' }));
    this.marker.visible = false;
    this.table.add(this.marker);

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 5, maxDistance: 46, maxPolarAngle: 1.5, rotateSpeed: 0.7 });
    this.controls.addEventListener('change', () => touch(200, false));
    this.controls.addEventListener('start', () => { this.flying = false; this.moved = true; });

    const key = new THREE.DirectionalLight('#ffffff', 2.4);
    key.position.set(2, 3, 5);
    this.hand.add(this.handCam); this.handCam.add(key);
    this.handCtl = new OrbitControls(this.handCam, canvas);
    Object.assign(this.handCtl, { enableDamping: true, dampingFactor: 0.06, enablePan: false, enabled: false, autoRotateSpeed: 1.6, minPolarAngle: 0.25, maxPolarAngle: 2.9 });
    this.handCtl.addEventListener('start', () => { this.handCtl.autoRotate = false; });
    this.dimScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dimMat));

    for (const k of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) canvas.addEventListener(k, () => touch(300, false), { passive: true });
    document.addEventListener('visibilitychange', () => touch());
    this.bindPointer();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    this.goto(true);
    let bad = 0;
    // 한 장면에서 오류가 나도 화면이 통째로 멈추지 않게 한다
    r.setAnimationLoop((t) => { try { this.frame(t); } catch (e) { if (bad++ < 5) console.error('장면 오류', e); } });
  }

  private buildRoom() {
    this.scene.add(new THREE.HemisphereLight('#fff6e0', '#7a4a20', 0.9), this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 3;
    Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });

    this.shelf.group.position.set(0, SHELF_Y, SHELF_Z);
    this.scene.add(buildRoomMeshes(), this.shelf.group);
    // 벽 액자 속 포스터와 바닥 화분
    for (const [id, x] of [['yacht', -8.7], ['snakes', 8.7]] as const) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.555), new THREE.MeshBasicMaterial({ map: texture(`covers/${id}`), color: '#cfc4b4' }));
      p.position.set(x, 1.9, SHELF_Z - 1.87); this.scene.add(p);
    }
    for (const [x, s, r] of [[-7.4, 1, 0.4], [7.5, 0.82, 2.2]]) { const p = prop('potted_plant_01'); p.position.set(x, FLOOR, SHELF_Z + 0.3); p.scale.setScalar(s); p.rotation.y = r; this.scene.add(p); }

    // 참나무 상판에 호두나무 테를 두른 둥근 테이블
    const R = TABLE_R, oak = new THREE.CircleGeometry(R - 0.34, 96).rotateX(-Math.PI / 2), uv = oak.attributes.uv, pos = oak.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 5, pos.getZ(i) / 5);
    const rim = turned([[R - 0.34, 0], [R - 0.33, 0.012], [R - 0.12, 0.012], [R - 0.03, -0.02], [R, -0.1], [R - 0.02, -0.24], [R - 0.12, -0.32], [R - 0.5, -0.36], [0, -0.36]].reverse() as [number, number][], 128);
    const walnut = surface('walnut', { repeat: 6, repeatY: 1, rough: 0.35, color: '#a8714e' }), leg = surface('walnut', { repeat: 3, rough: 0.4, color: '#a8714e' });
    this.table.add(mesh(oak, surface('oak', { rough: 0.36, color: '#fff0dc' })), mesh(rim, walnut),
      mesh(turnedSmooth([[0.9, -0.36], [0.55, -0.7], [0.42, -1.6], [0.62, -2.6], [0.4, -3.6], [0.5, -4.3], [1.2, -4.75], [2.6, -4.98], [2.7, -5.1], [2.6, FLOOR + 0.01]].reverse() as [number, number][], 64, 90), leg));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, s = prop('wooden_stool_01'); s.position.set(-Math.sin(a) * 8.3, FLOOR, Math.cos(a) * 8.3); s.rotation.y = a; this.table.add(s); }
    this.scene.add(this.table);
  }

  // ── 카메라 ───────────────────────────────────
  private resize() {
    touch();
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.applyOffset();
    if (this.mode !== 'play' && this.mode !== 'lobby') this.goto(true); else if (!this.moved) this.goto(false, this.preset);
  }
  /** UI가 가리는 가장자리. 남은 영역의 가운데에 장면이 오게 한다 */
  setInsets(i: Partial<Insets>) {
    const n = { top: 0, right: 0, bottom: 0, left: 0, ...i };
    if (JSON.stringify(n) === JSON.stringify(this.insets)) return;
    touch();
    const before = this.reach();
    this.insets = n;
    this.applyOffset();
    if (!this.moved) return this.goto(false, this.preset);
    // 시점을 직접 돌려 둔 뒤에도, 안내 창이 커진 만큼 물러나 손에 든 패가 가려지지 않게 한다
    if (this.mode !== 'play' && this.mode !== 'lobby') return;
    this.flying = false;
    this.camera.position.sub(this.controls.target).multiplyScalar(this.reach() / before).add(this.controls.target);
  }
  private preset: Preset = 'seat';
  /** 지금 화면에서 장면이 다 들어오는 거리 */
  private reach() { const { p, t } = this.pose(this.preset); return p.distanceTo(t); }
  private get free() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, i = this.insets;
    return { w, h, fw: Math.max(120, w - i.left - i.right), fh: Math.max(120, h - i.top - i.bottom) };
  }
  private applyOffset() {
    const { w, h } = this.free, i = this.insets;
    this.camera.setViewOffset(w, h, (i.right - i.left) / 2, (i.bottom - i.top) / 2, w, h);
  }
  /** 폭 2*half, 높이 2*hh가 남은 영역에 들어오는 거리 */
  private distFor(half: number, hh: number) {
    const { h, fw, fh } = this.free;
    return Math.max((hh * h) / fh, (half * h) / fw) / TAN;
  }
  private pose(preset: Preset = 'seat'): { p: THREE.Vector3; t: THREE.Vector3 } {
    const sy = SHELF_Y;
    if (this.mode === 'home') {
      const portrait = this.free.w < this.free.h;
      const t = V(0, sy + 0.4, SHELF_Z), d = this.distFor(portrait ? SHELF_W * 0.62 : SHELF_W * 0.55, portrait ? 5.8 : 4.4);
      return { p: t.clone().add(V(-d * 0.42, d * 0.02, d * 0.9)), t };
    }
    if (this.mode === 'select') {
      const t = V(0, sy + 0.1, SHELF_Z);
      return { p: t.clone().add(V(0, 0, this.distFor(SHELF_W / 2 + 0.55, SHELF_H / 2 + 0.45))), t };
    }
    const f = this.mode === 'play' && this.view ? this.view.frame : { half: 5.2, tilt: 1.0, lookY: 0.3 };
    const tilt = preset === 'top' ? 0.02 : preset === 'side' ? 1.3 : f.tilt;
    const d = this.distFor(f.half + 0.4, 1.95 + f.half * Math.max(0.55, Math.cos(tilt))) + (tilt < 0.9 ? 1 : 2.2);
    const t = V(0, f.lookY, 0.25);
    return { p: t.clone().add(V(0, Math.cos(tilt) * d, Math.sin(tilt) * d)), t };
  }
  private goto(now: boolean, preset: Preset = 'seat') {
    this.preset = preset;
    const { p, t } = this.pose(preset), orbit = this.mode === 'play' || this.mode === 'lobby';
    this.controls.enabled = orbit && !this.handObj;
    this.table.visible = orbit;
    this.placeSun(orbit);
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    this.flying = true; this.moved = false;
    tween(this.camera, now ? 1 : 900, (k) => {
      if (!this.flying) return;
      this.camera.position.lerpVectors(p0, p, k);
      this.controls.target.lerpVectors(t0, t, k);
      this.camera.lookAt(this.controls.target);
    }, { ease: ease.inOut, done: () => { this.flying = false; } });
  }
  private placeSun(table: boolean) {
    touch();
    const c = table ? V(0, 0, 0) : V(0, SHELF_Y, SHELF_Z);
    this.sun.target.position.copy(c);
    this.sun.position.copy(c).add(table ? V(-5, 14, 6) : V(-6, 9, 15));
  }
  /** 게임에서 쓰는 재질을 미리 준비해 첫 판을 열 때 멈칫하지 않게 한다 */
  warm() {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(0.01, 0.01, 0.01), map = canvasTexture(4, 4, () => {}), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map, ...o });
    for (const m of [std({}), std({ transparent: true }), std({ side: THREE.DoubleSide }), paint('#fffffe'), gloss('#fffffe'), surface('velvet'), new THREE.MeshPhysicalMaterial({ map, clearcoat: 1 }), new THREE.MeshBasicMaterial({ transparent: true }), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial()]) g.add(mesh(box, m));
    this.scene.add(g); const done = () => { this.scene.remove(g); touch(); };
    this.renderer.compileAsync(this.scene, this.camera).then(done, done);
  }
  setView(p: Preset) { this.goto(false, p); }

  // ── 장면 채우기 ───────────────────────────────
  setMode(m: Mode) {
    if (m === this.mode) return;
    touch();
    const sameSpot = (a: Mode) => a === 'play' || a === 'lobby';
    const jump = sameSpot(m) !== sameSpot(this.mode);
    this.mode = m;
    if (jump) { // 멀리 떨어진 곳은 조금 가까운 곳에서 시작해 다가간다
      const { p, t } = this.pose();
      this.camera.position.copy(p).add(p.clone().sub(t).multiplyScalar(0.18));
      this.controls.target.copy(t);
    }
    this.goto(false);
  }
  setShelf(games: GameInfo[], s: Record<string, string[]>) { this.shelf.setGames(games); this.shelf.setSuggestions(s); }

  private spot(i: number, a: number, r: number) {
    // 사람이 많으면 왼쪽 사람과 말이 겹치지 않게 앞으로 당긴다
    if (this.snap && i === this.snap.mySeat && this.view?.mySpot) { const n = this.snap.seats.length; return n >= 8 ? V(-3.95, 0, 4.6) : n === 7 ? V(-3.8, 0, 4.6) : n === 6 ? V(-3.9, 0, 4.4) : this.view.mySpot.clone(); }
    const p = V(-Math.sin(a) * r, 0, Math.cos(a) * r), d = this.snap && this.view?.zone;
    if (d) { const x = d[0] + 0.4, z = d[1] - 0.4; if (Math.abs(p.x) < x && p.z > z && p.z < d[2] + 0.4) { if (x - Math.abs(p.x) < p.z - z) { p.x = Math.sign(p.x) * x; p.z = Math.max(-2, Math.min(2, p.z)); } else p.z = z; } }
    return p;
  }
  setMembers(members: Member[]) {
    touch();
    const seats = this.snap ? this.snap.seats : members.filter((m) => !m.spectator);
    const n = seats.length, base = this.snap ? (this.snap.mySeat ?? 0) : 0;
    const want = new Set<string>();
    seats.forEach((m, i) => {
      const slot = this.snap ? `s${i}` : m.id, key = `${m.name}|${m.color}|${this.snap?.session ?? ''}`;
      want.add(slot);
      let e = this.pawns.get(slot);
      if (e && e.key !== key) { this.table.remove(e.g); e = undefined; }
      const a = (this.snap && this.view?.angle(i)) ?? ((i - base) / n) * Math.PI * 2, r = this.snap ? 5.35 : 3.6;
      const to = this.spot(i, a, r), col = this.snap ? seatColor(this.snap, i) : PLAYER_COLORS[m.color];
      if (!e) {
        const g = makePawn(col, this.snap ? 0.9 : 1.5);
        const tag = nameTag(m.name, col);
        tag.position.y = this.snap ? 1.62 : 1.5;
        tag.scale.multiplyScalar(this.snap ? 0.95 : 0.85);
        g.add(tag); g.userData.tag = tag;
        g.position.copy(to).y = 3;
        e = { g, key };
        this.pawns.set(slot, e);
        this.table.add(g);
        moveTo(g, to, 520, { ease: ease.bounce });
        if (!this.snap) setTimeout(sfx.chip, 200);
      } else if (e.g.position.distanceTo(to) > 0.02) moveTo(e.g, to, 400, { arc: 0.6 });
    });
    for (const [k, e] of this.pawns) if (!want.has(k)) { this.table.remove(e.g); this.pawns.delete(k); }
  }

  setGame(s: GameSnapshot | null) {
    touch();
    // 차례가 바뀌면 표시 고리가 잠깐 커졌다 작아지며 눈길을 끈다
    const turn = s ? `${s.session}:${s.actors[0]}` : ''; if (turn !== this.turn) { this.turn = turn; this.turnAt = performance.now(); touch(2600, false); }
    this.snap = s;
    const key = s ? `${s.id}:${s.session}` : '';
    const first = key !== this.viewKey;
    if (first) {
      if (this.view) { (this.view as { dispose?: () => void }).dispose?.(); this.table.remove(this.view.group); release(this.view.group); this.view = null; }
      this.viewKey = key;
      if (s) {
        this.view = new this.views[s.id](s, (a) => this.onAction(a));
        this.table.add(this.view.group);
      }
    }
    if (s && this.view) {
      this.view.update(s, first);
      if (first && this.mode === 'play') this.goto(false);
    }
    this.marker.visible = !!s && s.actors.length > 0 && s.id !== 'spot';
    if (s?.actors.length) { const i = s.actors[0]; this.marker.position.copy(this.spot(i, ((i - (s.mySeat ?? 0)) / s.seats.length) * Math.PI * 2, 5.35)).y = 0.05; }
  }

  // ── 꺼내 보기 ─────────────────────────────────
  /** 상자를 꺼내 중앙에 띄운다. rect는 화면에서 상자가 놓일 영역 */
  showBox(id: string) {
    this.shelf.setOut(id); this.hold(shelfBox(id)); const quick = this.handObj;
    // 작은 그림으로 먼저 꺼내고, 큰 표지를 다 받으면 바꿔 끼운다
    ensureCover(id).then(() => { if (this.handObj !== quick || !quick) return; const o = gameBox(id, true), old = quick.children[0]; o.position.copy(old.position); quick.remove(old); quick.add(o); touch(); }).catch(() => {});
  }
  private hold(o: THREE.Object3D) {
    this.drop();
    sfx.box();
    const wrap = new THREE.Group(), b = new THREE.Box3().setFromObject(o), c = b.getCenter(V(0, 0, 0)), size = b.getSize(V(0, 0, 0)).length();
    o.position.sub(c);
    wrap.add(o);
    this.handObj = wrap;
    this.hand.add(wrap);
    this.controls.enabled = false;
    this.handCtl.enabled = true;
    this.handCtl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.handCam.position.set(-1.9, 0.7, 5.6);
    this.handCtl.target.set(0, 0, 0);
    this.handCtl.minDistance = 3; this.handCtl.maxDistance = 11;
    const s = 2.35 / size;
    tween(wrap, 620, (k) => { wrap.scale.setScalar(s * (0.35 + 0.65 * k)); wrap.rotation.y = (1 - k) * -2.6; }, { ease: ease.back });
    this.fade(1);
  }
  drop() {
    if (!this.handObj) { this.shelf.setOut(null); return; }
    this.hand.remove(this.handObj); (this.handObj.children[0]?.userData.free as (() => void) | undefined)?.();
    this.handObj = null;
    this.handCtl.enabled = false;
    this.controls.enabled = this.mode === 'play' || this.mode === 'lobby';
    this.fade(0);
  }
  closeBox() { this.drop(); this.shelf.setOut(null); }
  private fade(to: number) { const v0 = this.dim.v; tween(this.dim, 260, (k) => { this.dim.v = v0 + (to - v0) * k; }); }
  setHandRect(x: number, y: number, w: number, h: number) { this.handRect = { x, y, w: Math.max(1, w), h: Math.max(1, h) }; }

  // ── 누르기 ───────────────────────────────────
  private bindPointer() {
    const ray = new THREE.Raycaster(), p = new THREE.Vector2(), down = new Map<number, { x: number; y: number }>();
    let multi = false, pull = -1; // 돌을 당기는 손가락
    const flat = new THREE.Plane(V(0, 1, 0), -0.6), onTable = (e: PointerEvent) => { const r = this.canvas.getBoundingClientRect(); p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(p, this.camera); return ray.ray.intersectPlane(flat, V(0, 0, 0)); };
    const letGo = (moved: boolean) => { pull = -1; this.controls.enabled = !this.handObj && (this.mode === 'play' || this.mode === 'lobby'); this.view?.release?.(moved); };
    const cast = (e: PointerEvent, root: THREE.Object3D) => {
      const r = this.canvas.getBoundingClientRect();
      p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.camera.updateMatrixWorld();
      ray.setFromCamera(p, this.camera);
      const found = ray.intersectObject(root, true).find((h) => { if ((h.object as THREE.Sprite).isSprite) return false; for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (!o.visible) return false; return true; }) ?? null;
      if (found) found.object.userData.ray = ray.ray.clone();
      return found;
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (pull >= 0) { letGo(false); return; } // 두 번째 손가락이 닿으면 취소
      if (this.mode !== 'play' || this.handObj || !this.view?.grab || down.size) return;
      const hit = cast(e, this.table);
      if (hit && this.view.grab(hit)) { pull = e.pointerId; this.controls.enabled = false; this.canvas.setPointerCapture(e.pointerId); }
    }, { capture: true });
    this.canvas.addEventListener('pointerdown', (e) => { down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size > 1) multi = true; });
    this.canvas.addEventListener('pointercancel', (e) => { down.delete(e.pointerId); if (!down.size) multi = false; if (e.pointerId === pull) letGo(false); });
    this.canvas.addEventListener('pointerup', (e) => {
      const d = down.get(e.pointerId), wasMulti = multi;
      down.delete(e.pointerId);
      if (!down.size) multi = false;
      if (e.pointerId === pull) letGo(!!d && !wasMulti && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9);
      if (!d || wasMulti || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9) return;
      if (this.handObj) { // 상자 바깥을 누르면 내려놓는다
        const q = this.handRect, r = this.canvas.getBoundingClientRect();
        p.set(((e.clientX - r.left - q.x) / q.w) * 2 - 1, -((e.clientY - r.top - q.y) / q.h) * 2 + 1);
        ray.setFromCamera(p, this.handCam);
        if (!ray.intersectObject(this.handObj, true).length) this.onDismiss();
        return;
      }
      if (this.mode === 'select') { const id = findUp<string>(cast(e, this.shelf.group)?.object ?? null, 'game'); if (id) this.onBox(id); return; }
      if (this.mode === 'home') return;
      const hit = cast(e, this.table);
      if (!hit) return;
      this.view?.tap(hit, e.pointerType !== 'mouse');
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId === pull) { const d = down.get(pull), q = onTable(e); if (d && q && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9) this.view?.drag?.(q); return; }
      if (e.pointerType !== 'mouse' || e.buttons || this.handObj) return;
      let hot = false;
      if (this.mode === 'select') { const id = findUp<string>(cast(e, this.shelf.group)?.object ?? null, 'game') ?? null; this.shelf.setHover(id); hot = !!id; }
      else if (this.mode === 'play' && this.view) { const h = cast(e, this.table); this.view.hover(h); hot = !!h && this.view.usable(h); }
      this.canvas.style.cursor = hot ? 'pointer' : '';
    });
  }

  /** 느린 기기에서는 해상도, 그림자 순으로 낮춘다 */
  private adapt(t: number) {
    const dt = t - this.lastT;
    this.lastT = t;
    if (dt > 400 || dt <= 0) return; // 탭을 떠났다 온 경우
    this.slow = dt > 34 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow < 45) return;
    this.slow = 0;
    const r = this.renderer, pr = r.getPixelRatio();
    if (pr > 1) { r.setPixelRatio(Math.max(1, pr - 0.5)); r.setSize(this.free.w, this.free.h, false); }
    else if (this.sun.castShadow) this.sun.castShadow = false;
  }
  /** 이름표가 화면 끝에서 잘리지 않게 안쪽으로 밀어 준다 */
  private holdTags() {
    const cam = this.camera, up = Math.tan((cam.fov * Math.PI) / 360), p = new THREE.Vector3();
    for (const { g } of this.pawns.values()) {
      const tag = g.userData.tag as THREE.Sprite, d = -tag.getWorldPosition(p).applyMatrix4(cam.matrixWorldInverse).z; if (d <= 0) continue;
      const half = d * up * cam.aspect, w = tag.scale.x * g.scale.x, r = (w / 2) * (tag.userData.fill ?? 1), x = p.x;
      const room = Math.max(0, half - r - 0.06), to = Math.max(-room, Math.min(room, x)), off = Math.abs(x) > half + r ? 0 : to - x;
      tag.center.x = 0.5 - off / w;
    }
  }
  private turn = '';
  private turnAt = 0;
  private lastT = 0;
  private lastDraw = 0;
  private slow = 0;
  private frame(t: number) {
    const now = performance.now(), act = animating(now);
    stepTweens(now);
    if (this.controls.enabled && !this.flying) this.controls.update();
    // 움직이는 것이 없으면 가끔만 그린다
    const busy = act || !!this.handObj || now < pulse.until;
    if (!busy && now - this.lastDraw < 240) { this.lastT = 0; return; }
    this.lastDraw = now;
    if (busy) this.adapt(t); else this.lastT = 0;
    if (act) pulse.shadow = true;
    if (pulse.shadow && this.sun.castShadow) { this.renderer.shadowMap.needsUpdate = true; pulse.shadow = false; }
    this.view?.tick(t, this.camera); this.holdTags();
    if (this.marker.visible) { const k = Math.max(0, 1 - (now - this.turnAt) / 2500), s = 1 + Math.sin((now - this.turnAt) / 200) * 0.14 * k; this.marker.scale.set(s, 1, s); }
    const r = this.renderer, { w, h } = this.free;
    r.setViewport(0, 0, w, h); r.setScissorTest(false);
    r.clear(); r.render(this.scene, this.camera);
    if (this.dim.v > 0.01) { this.dimMat.opacity = this.dim.v * 0.74; r.render(this.dimScene, this.dimCam); }
    if (this.handObj) {
      const q = this.handRect;
      this.handCam.aspect = q.w / q.h;
      // 세로로 좁은 영역이면 시야각을 넓혀 상자가 잘리지 않게
      this.handCam.fov = q.w < q.h ? 2 * Math.atan(Math.tan(0.262) * Math.min(1.7, q.h / q.w)) * (180 / Math.PI) : 30;
      this.handCam.updateProjectionMatrix();
      this.handCtl.update();
      r.setViewport(q.x, h - q.y - q.h, q.w, q.h);
      r.clearDepth(); r.render(this.hand, this.handCam);
    }
  }
}
/** 끝난 게임이 쓰던 모양과 그림을 그래픽 메모리에서 내린다. 함께 쓰던 것은 다음에 쓸 때 저절로 다시 올라간다 */
function release(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.geometry) return;
    m.geometry.dispose(); (m as unknown as THREE.InstancedMesh).isInstancedMesh && (m as unknown as THREE.InstancedMesh).dispose();
    for (const q of [m.material].flat() as THREE.MeshStandardMaterial[]) if (q?.map && !q.map.userData.keep) q.map.dispose();
  });
  freeDrawn();
}
