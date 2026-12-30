import * as THREE from 'three';
import { effect } from '@preact/signals';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import type { LiarView as LiarState } from '../../../shared/games/liar.ts';
import type { YachtState } from '../../../shared/games/yacht.ts';
import { sfx } from '../../sound.ts';
import { busy, yachtKeep } from '../../state.ts';
import { dieQuat, glow, makeDie } from '../pieces.ts';
import { GOLD, V, ease, mesh, moveTo, rbox, surface, turnedSmooth, tween } from '../util.ts';
import { GameView, findUp } from './view.ts';

/** 던져진 주사위가 튀고 구르다 정해진 눈으로 멈춘다 */
export function throwDie(d: THREE.Mesh, value: number, to: THREE.Vector3, from: THREE.Vector3, delay = 0, done?: () => void) {
  const end = dieQuat(value, Math.random() * 1.2 - 0.6);
  const axis = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), spin = 9 + Math.random() * 6;
  const q = new THREE.Quaternion();
  tween(d, 900, (k) => {
    d.position.lerpVectors(from, to, 1 - (1 - k) ** 2);
    d.position.y = to.y + Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) ** 1.6 * 2.6;
    d.quaternion.copy(end).premultiply(q.setFromAxisAngle(axis, spin * (1 - k) ** 1.7));
  }, { delay, ease: (t) => t, done });
}

/** 가운데에서 고정 칸까지 거리 */
const RACK = 3.9;

export class YachtView extends GameView {
  private dice: THREE.Mesh[] = [];
  private size = 0.78;
  private rollId = -1;
  private rack = new THREE.Group();
  private side = 0;
  private stop: () => void;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 4.5, tilt: 0.62, lookY: 0 };
    const tray = new THREE.Group();
    tray.add(mesh(new THREE.CylinderGeometry(3, 3, 0.12, 64), surface('velvet', { color: '#c8281e', repeat: 3, rough: 0.95 }), 0, 0.06, 0));
    tray.add(mesh(turnedSmooth([[2.86, 0.11], [2.88, 0.3], [2.96, 0.38], [3.1, 0.38], [3.2, 0.28], [3.26, 0.0]].reverse() as [number, number][], 96, 40), surface('leather', { color: '#6a3418', repeat: 18, repeatY: 1, rough: 0.5 }), 0, 0, 0));
    tray.add(mesh(new THREE.TorusGeometry(2.87, 0.022, 10, 96).rotateX(Math.PI / 2), GOLD(), 0, 0.13, 0));
    this.group.add(tray);
    this.rack.add(mesh(rbox(5.2, 0.14, 1.06, 0.05), surface('walnut', { rough: 0.4 }), 0, 0.07, RACK));
    this.rack.rotation.y = this.side = this.facing(s.view.turn);
    this.group.add(this.rack);
    for (let i = 0; i < 5; i++) { const d = makeDie(this.size); d.userData.die = i; this.dice.push(d); this.group.add(d); }
    this.stop = effect(() => { const k = yachtKeep.value; if (this.rollId >= 0) this.arrange(k); });
  }
  private home(i: number) { const a = i * 1.2566 + 0.5; return V(Math.sin(a) * 1.55, 0.12 + this.size / 2, Math.cos(a) * 1.45); }
  /** 고정 칸은 지금 굴리는 사람 앞에 있다 */
  private facing(seat: number) { return -this.angle(seat); }
  private kept(i: number) { return V((i - 2) * 0.98, 0.14 + this.size / 2, RACK).applyAxisAngle(V(0, 1, 0), this.facing((this.snap.view as YachtState).turn)); }
  private keptQuat(i: number) { const v = this.snap.view as YachtState; return dieQuat(v.dice[i], this.facing(v.turn)); }
  private moveRack() {
    const from = this.side, d = this.facing((this.snap.view as YachtState).turn) - from, turn = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(turn) < 0.01) return;
    this.side = from + turn;
    tween(this.rack, 500, (k) => { this.rack.rotation.y = from + turn * k; this.rack.position.y = Math.sin(k * Math.PI) * 0.5; });
  }
  private shown() { return this.mine && this.snap.view.rolls > 0 ? yachtKeep.value : (this.snap.view as YachtState).keep; }
  private arrange(k: boolean[], dur = 260) {
    const v = this.snap.view as YachtState;
    this.dice.forEach((d, i) => {
      const to = k[i] ? this.kept(i) : this.home(i);
      if (d.position.distanceTo(to) > 0.05) moveTo(d, to, dur, { arc: 0.7, quat: k[i] ? this.keptQuat(i) : dieQuat(v.dice[i], i * 0.7) });
    });
  }
  update(s: GameSnapshot, first: boolean) {
    const prev = this.snap.view as YachtState, v = s.view as YachtState;
    this.snap = s;
    this.moveRack();
    if (first) { this.rollId = v.rollId; this.dice.forEach((d, i) => { d.position.copy(v.keep[i] ? this.kept(i) : this.home(i)); d.quaternion.copy(dieQuat(v.dice[i], i * 0.7)); }); yachtKeep.value = [...v.keep]; return; }
    if (v.rollId !== this.rollId) {
      this.rollId = v.rollId;
      yachtKeep.value = [...v.keep];
      const from = this.at(v.turn, 5, 1.5);
      sfx.dice();
      this.dice.forEach((d, i) => {
        if (v.keep[i]) { if (d.position.distanceTo(this.kept(i)) > 0.05) moveTo(d, this.kept(i), 220, { arc: 0.6, quat: this.keptQuat(i) }); }
        else throwDie(d, v.dice[i], this.home(i), from.clone().add(V(i * 0.3 - 0.6, 0, 0)), i * 45);
      });
    } else if (prev.turn !== v.turn || prev.rolls !== v.rolls) { yachtKeep.value = [false, false, false, false, false]; this.arrange(v.keep); }
  }
  override tap(hit: THREE.Intersection) {
    const i = findUp<number>(hit.object, 'die'), v = this.snap.view as YachtState;
    if (i === undefined || !this.mine || v.rolls === 0 || v.rolls >= 3) return false;
    if (busy.value) return true;
    yachtKeep.value = this.shown().map((k, j) => (j === i ? !k : k));
    sfx.step();
    return true;
  }
  dispose() { this.stop(); }
}

export class LiarDiceView extends GameView {
  private seats: { dice: THREE.Mesh[]; cup: THREE.Group; spot: THREE.Group }[] = [];
  private round = -1; private opened = false; private size = 0.42;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 5.5, tilt: 0.7, lookY: 0 };
    s.seats.forEach((seat, i) => {
      const spot = new THREE.Group();
      spot.position.copy(this.at(i, 3.25)); spot.rotation.y = -this.angle(i);
      const cup = new THREE.Group(), col = this.color(i);
      const leather = surface('leather', { color: col, repeat: 5, repeatY: 2, rough: 0.45, bump: 1.6, double: true });
      cup.add(mesh(turnedSmooth([[0.84, 0], [0.9, 0.05], [0.87, 0.12], [0.8, 0.5], [0.68, 1.1], [0.66, 1.2], [0.58, 1.27], [0.3, 1.24], [0, 1.23]], 56, 60), leather));
      for (const [r, y] of [[0.885, 0.17], [0.7, 1.08]]) cup.add(mesh(new THREE.TorusGeometry(r, 0.028, 10, 56).rotateX(Math.PI / 2), GOLD(), 0, y, 0));
      const dice = Array.from({ length: 5 }, () => { const d = makeDie(this.size, '#fffdf6'); spot.add(d); return d; });
      spot.add(cup);
      this.group.add(spot);
      this.seats.push({ dice, cup, spot });
    });
  }
  private diePos(k: number, spread: boolean) { return spread ? V((k - 2) * 0.5, this.size / 2, 0) : V(Math.cos(k * 1.2566) * 0.4, this.size / 2, Math.sin(k * 1.2566) * 0.4); }
  update(s: GameSnapshot, first: boolean) {
    this.snap = s;
    const v = s.view as LiarState, fresh = v.round !== this.round, open = !!v.reveal;
    if (fresh) {
      this.round = v.round; this.opened = false;
      if (!first) sfx.dice();
      this.seats.forEach(({ dice, cup }, i) => {
        const mine = i === s.mySeat, n = v.dice[i].length;
        dice.forEach((d, k) => { d.visible = false; glow(d, null); d.scale.setScalar(this.size); d.position.copy(this.diePos(k, mine)); if (v.dice[i][k]) d.quaternion.copy(dieQuat(v.dice[i][k], mine ? 0 : k)); });
        cup.visible = n > 0; cup.scale.setScalar(1);
        const rest = mine ? V(0, 0, -1.25) : V(0, 0, 0);
        const show = () => dice.forEach((d, k) => (d.visible = mine && k < n));
        if (first) { cup.position.copy(rest); show(); return; }
        // 컵을 흔들고 내려놓는다
        tween(cup, 900, (t) => { cup.position.set(Math.sin(t * 38) * 0.18 * (1 - t), Math.sin(t * Math.PI) * 0.7, Math.cos(t * 31) * 0.1 * (1 - t)); cup.rotation.z = Math.sin(t * 34) * 0.16 * (1 - t); }, { ease: (t) => t, delay: i * 40, done: () => { show(); if (mine) moveTo(cup, rest, 320, { arc: 0.9 }); } });
      });
    }
    if (open && !this.opened) {
      this.opened = true;
      const { bid } = v.reveal!;
      sfx.box();
      this.seats.forEach(({ dice, cup }, i) => {
        // 컵은 들어 올려 치운다
        moveTo(cup, V(0, 2.6, 0), first ? 1 : 520, { scale: 0.01, delay: i * 90, done: () => { if (this.opened) cup.visible = false; } });
        dice.forEach((d, k) => {
          const val = v.dice[i][k];
          d.visible = !!val;
          if (!val) return;
          d.quaternion.copy(dieQuat(val, 0));
          moveTo(d, this.diePos(k, true), 350, { delay: 300 + i * 90 });
          const hit = val === bid.face || val === 1;
          if (!hit) setTimeout(() => { if (this.opened) glow(d, 'dim'); }, 1000);
          else setTimeout(() => { if (this.opened) { glow(d, '#f6bd2b'); tween(d.scale, 350, (t) => d.scale.setScalar(this.size * (1 + 0.28 * t)), { ease: ease.back }); } }, 1100 + i * 160);
        });
      });
    }
  }
}
