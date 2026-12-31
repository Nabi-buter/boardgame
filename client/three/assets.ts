/** 렌더링해 둔 표지, 재질, 모델을 미리 읽는다. 장면은 이것이 끝난 뒤에 만들어진다. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import propsUrl from '../assets/room/props.glb?url';
import roomUrl from '../assets/room/room.glb?url';

const files = import.meta.glob<string>('../assets/**/*.webp', { eager: true, query: '?url', import: 'default' });
const images = new Map<string, HTMLImageElement>();
/** 'covers/yacht'처럼 폴더와 이름으로 찾는다 */
export const image = (key: string) => images.get(key)!;
export const hasIcon = (name: string) => images.has(`icons/${name}`);
export const iconUrl = (name: string) => images.get(`icons/${name}`)!.src;
let room: THREE.Group, props: THREE.Group;

const loadImage = (url: string) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 읽지 못했어요: ' + url.slice(0, 80)));
  i.src = url;
});
export async function bytes(url: string): Promise<ArrayBuffer> {
  // 한 파일짜리 체험판에서는 모델이 주소 안에 들어 있다
  if (url.startsWith('data:')) return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`모델을 읽지 못했어요 (${r.status})`);
  return r.arrayBuffer();
}
const model = async (url: string) => (await new GLTFLoader().parseAsync(await bytes(url), '')).scene;

export async function preload(progress: (k: number) => void) {
  const list = Object.entries(files), total = list.length + 2;
  let n = 0;
  const step = <T>(p: Promise<T>) => p.then((v) => { progress(++n / total); return v; });
  await Promise.all([
    ...list.map(([path, url]) => step(loadImage(url)).then((i) => images.set(path.slice('../assets/'.length, -'.webp'.length), i))),
    step(model(roomUrl)).then((m) => (room = m)),
    step(model(propsUrl)).then((m) => (props = m)),
  ]);
}

const cache = new Map<string, THREE.Texture>();
export function texture(key: string, repeat = 1, repeatY = repeat, color = true): THREE.Texture {
  const id = `${key}|${repeat}|${repeatY}`;
  let t = cache.get(id);
  if (!t) {
    t = new THREE.Texture(image(key));
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeatY);
    t.anisotropy = 8;
    t.needsUpdate = true;
    cache.set(id, t);
  }
  return t;
}

// ── 방: 빛은 미리 구워 두어서 실시간 조명 없이 그린다 ─────────
const BAKED_MAX = 2; // art/room.py의 MAXV
export function buildRoomMeshes(): THREE.Group {
  const look: Record<string, [string | null, string]> = { shelf: ['tex/grain', '#8a6650'], wall: ['tex/plaster', '#f5ad2e'], panel: [null, '#fbf3e2'], floor: ['tex/floor', '#ffe9d2'], frame: ['tex/walnut', '#c8a08a'] };
  room.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const name = Object.keys(look).find((k) => (m.name || m.parent!.name).startsWith(k))!, [map, color] = look[name];
    const lightMap = texture(`room/light_${name}`);
    lightMap.flipY = false; lightMap.channel = 1; lightMap.wrapS = lightMap.wrapT = THREE.ClampToEdgeWrapping;
    m.material = new THREE.MeshBasicMaterial({ color, map: map ? texture(map) : null, lightMap, lightMapIntensity: BAKED_MAX * Math.PI });
  });
  return room;
}
export type PropName = 'potted_plant_01' | 'potted_plant_02' | 'potted_plant_04' | 'book_encyclopedia_set_01' | 'mantel_clock_01' | 'ceramic_vase_01' | 'horse_statue_01' | 'Camera_01' | 'wooden_stool_01';
export function prop(name: PropName, rough = 0.6): THREE.Object3D {
  const o = new THREE.Group().add(props.getObjectByName(name)!.clone(true));
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = true;
    const src = m.material as THREE.Material, key = `props/${src.name}`;
    if (key === 'props/mantel_clock_01_0') m.visible = false; // 시계 유리
    if (!images.has(key)) return;
    const map = texture(key), leaf = /plant/.test(name) && /_[0-9]$/.test(key) && src.alphaTest + (src.transparent ? 1 : 0) > 0;
    map.flipY = false;
    m.material = new THREE.MeshStandardMaterial({ map, roughness: rough, alphaTest: leaf ? 0.5 : 0, side: leaf ? THREE.DoubleSide : THREE.FrontSide });
  });
  return o;
}
