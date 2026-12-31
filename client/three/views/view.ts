import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { seatColor } from '../util.ts';

export abstract class GameView {
  group = new THREE.Group();
  /** 화면에 꼭 들어와야 하는 좌우 절반 폭과, 내려다보는 각도(라디안, 0이 수직) */
  frame = { half: 4.6, tilt: 0.72, lookY: 0 };
  /** 내 말을 옆으로 비켜 세울 자리 */
  mySpot: THREE.Vector3 | null = null;
  /** 큰 판이 차지하는 자리 [가로 절반, 뒤 z, 앞 z]. 말은 이 밖에 선다 */
  zone: [number, number, number] | null = null;
  constructor(protected snap: GameSnapshot, protected send: (a: unknown) => void) {}
  abstract update(s: GameSnapshot, first: boolean): void;
  /** 게임 행동으로 처리했으면 true */
  tap(_hit: THREE.Intersection, _touch: boolean): boolean { return false; }
  /** 마우스를 올렸을 때 손가락 모양으로 바꿀 곳인지 */
  usable(hit: THREE.Intersection): boolean { return this.mine && !!(findUp(hit.object, 'deck') || findUp(hit.object, 'card') !== undefined || findUp(hit.object, 'die') !== undefined); }
  hover(_hit: THREE.Intersection | null): void {}
  /** 눌러서 끌기. grab이 참을 돌려주면 그동안 화면이 돌아가지 않는다 */
  grab?(hit: THREE.Intersection): boolean;
  drag?(p: THREE.Vector3): void;
  release?(moved: boolean): void;
  tick(_t: number, _cam?: THREE.Camera): void {}
  protected get base() { return this.snap.mySeat ?? 0; }
  protected get mine() { return this.snap.mySeat !== null && this.snap.actors.includes(this.snap.mySeat); }
  /** 내 자리가 항상 화면 앞쪽. 차례는 시계 방향 */
  angle(seat: number) { return ((seat - this.base) / this.snap.seats.length) * Math.PI * 2; }
  at(seat: number, r: number, y = 0) { const a = this.angle(seat); return new THREE.Vector3(-Math.sin(a) * r, y, Math.cos(a) * r); }
  color(seat: number) { return seatColor(this.snap, seat); }
}
/** 맞은 물체에서 위로 올라가며 userData 값을 찾는다 */
export function findUp<T>(o: THREE.Object3D | null, key: string): T | undefined {
  for (; o; o = o.parent) if (o.userData[key] !== undefined) return o.userData[key];
  return undefined;
}
