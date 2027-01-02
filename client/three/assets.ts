/** 렌더링해 둔 표지, 재질, 모델을 미리 읽는다. 장면은 이것이 끝난 뒤에 만들어진다. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import propsUrl from '../assets/room/props.glb?url';
import roomUrl from '../assets/room/room.glb?url';

const files = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/**/*.webp', { eager: true, query: '?url', import: 'default' })).map(([k, v]) => [k.slice('../assets/'.length, -'.webp'.length), v]));
const images = new Map<string, HTMLImageElement>(), going = new Map<string, Promise<void>>();
/** 'covers/yacht'처럼 폴더와 이름으로 찾는다. 미리 ensure 해 둔 그림만 쓸 수 있다 */
export const image = (key: string) => images.get(key)!;
export const hasImage = (key: string) => images.has(key);
export const hasIcon = (name: string) => `icons/${name}` in files;
export const iconUrl = (name: string) => files[`icons/${name}`];
let room: THREE.Group, props: THREE.Group;

const loadImage = (url: string, left = 2): Promise<HTMLImageElement> => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  // 통신이 잠깐 끊겨도 두 번까지 다시 받아 본다
  i.onerror = () => (left ? setTimeout(() => loadImage(url, left - 1).then(ok, no), 700) : no(new Error('그림을 읽지 못했어요: ' + url.slice(0, 80))));
  i.src = url;
});
/** 그림들을 받아 둔다. 이미 있는 것은 건너뛴다 */
export const ensure = (keys: string[]) => Promise.all(keys.filter((k) => !images.has(k)).map((k) => {
  let p = going.get(k);
  if (!p) going.set(k, (p = (files[k] ? loadImage(files[k]).then((i) => { images.set(k, i); }) : Promise.reject(new Error('없는 그림 ' + k))).finally(() => going.delete(k))));
  return p;
})).then(() => {});
export async function bytes(url: string): Promise<ArrayBuffer> {
  // 한 파일짜리 체험판에서는 모델이 주소 안에 들어 있다
  if (url.startsWith('data:')) return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`모델을 읽지 못했어요 (${r.status})`);
  return r.arrayBuffer();
}
const model = async (url: string) => (await new GLTFLoader().parseAsync(await bytes(url), '')).scene;

/** 첫 화면에 꼭 필요한 것: 방과 소품, 처음 보이는 책장의 상자 */
const FIRST = ['tex/grain', 'tex/plaster', 'tex/floor', 'tex/walnut', 'tex/walnut_n', 'tex/oak'];
const ALONE = ['tex/hwatu', 'tex/cards', 'tex/cards_plain'];
/** 게임마다 따로 받는 큰 그림 */
const EXTRA: Record<string, string[]> = { gostop: ['tex/hwatu'], seotda: ['tex/hwatu'], tour: ['covers/tour_logo'], onecard: ['tex/cards'] };
const PLAIN = ['tex/cards_plain'];
export async function preload(shelf: string[], progress: (k: number) => void) {
  const keys = [...FIRST, ...Object.keys(files).filter((k) => /^(room|props)\//.test(k)), 'covers/yacht', 'covers/snakes', ...shelf.map((id) => `box/${id}`)], total = keys.length + 2;
  let n = 0;
  const step = <T>(p: Promise<T>) => p.then((v) => { progress(++n / total); return v; });
  await Promise.all([...keys.map((k) => step(ensure([k]))), step(model(roomUrl)).then((m) => (room = m)), step(model(propsUrl)).then((m) => (props = m))]);
}
/** 첫 화면이 뜬 뒤 천천히 받는 것. 한꺼번에 몰리지 않게 몇 개씩 */
export async function preloadRest() {
  const keys = Object.keys(files).filter((k) => !k.startsWith('covers/') && !ALONE.includes(k) && !images.has(k)).sort((a, b) => Number(a.startsWith('box/')) - Number(b.startsWith('box/')));
  let i = 0;
  await Promise.all(Array.from({ length: 10 }, async () => { while (i < keys.length) await ensure([keys[i++]]); }));
}
export const ensureGame = (id: string) => ensure([...(EXTRA[id] ?? []), ...(id === 'gostop' || id === 'seotda' ? [] : PLAIN)]);
/** 상자를 꺼내 볼 때 쓰는 큰 표지 */
export const ensureCover = (id: string) => ensure([`covers/${id}`, `covers/${id}_logo`]);

const cache = new Map<string, THREE.Texture>(), bases = new Map<string, THREE.Texture>();
/** 그림은 함께 쓰고 자르는 자리만 다른 재질. 복사할 때마다 다시 올리지 않게 판 번호를 지킨다 */
export function twin(t: THREE.Texture): THREE.Texture { const v = t.source.version, c = t.clone(); (t.source as { version: number }).version = v; return c; }
export function texture(key: string, repeat = 1, repeatY = repeat, color = true): THREE.Texture {
  const id = `${key}|${repeat}|${repeatY}`;
  let t = cache.get(id);
  if (!t) {
    // 같은 그림은 한 번만 올리고, 반복 횟수만 다르게 쓴다
    let b = bases.get(key); if (!b) { b = new THREE.Texture(image(key)); b.source.needsUpdate = true; bases.set(key, b); }
    t = twin(b);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeatY);
    t.anisotropy = 8; t.userData.keep = true;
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
