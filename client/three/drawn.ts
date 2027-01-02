/** 게임 중에 그린 카드 그림 보관함. 판이 끝나면 비운다 */
import type * as THREE from 'three';
import { canvasTexture } from './util.ts';
import type { Ctx } from './util.ts';
const maps = new Map<string, THREE.Texture>();
export function drawn(key: string, w: number, h: number, draw: (c: Ctx, w: number, h: number) => void): THREE.Texture {
  let t = maps.get(key);
  if (!t) maps.set(key, (t = canvasTexture(w, h, draw)));
  return t;
}
export function freeDrawn() { for (const t of maps.values()) t.dispose(); maps.clear(); }
