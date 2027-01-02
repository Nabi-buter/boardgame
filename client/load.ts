/** 첫 화면을 빨리 띄우고, 나머지는 뒤에서 받는다 */
import { signal } from '@preact/signals';
import { trouble } from './state.ts';
import { ensureGame, preloadRest } from './three/assets.ts';

export const pack = signal<typeof import('./pack.ts') | null>(null);
/** 바로 펼칠 수 있는 게임들 */
export const readyFor = signal<ReadonlySet<string>>(new Set());
/** 3D 방을 꾸미는 중이면 0~1, 다 됐으면 null */
export const opening = signal<number | null>(0);
let rest: Promise<unknown> | null = null;
const code = () => import('./pack.ts').then((m) => { pack.value = m; });
export const loadRest = () => (rest ??= Promise.all([code(), preloadRest()]).catch((e) => { rest = null; throw e; }));
const going = new Set<string>();
/** 게임 하나를 펼칠 준비. 끝나면 readyFor에 들어간다 */
export async function prepare(id: string, loud = true) {
  if (readyFor.value.has(id) || going.has(id)) return;
  going.add(id);
  try { await Promise.all([loadRest(), ensureGame(id)]); readyFor.value = new Set([...readyFor.value, id]); }
  catch (e) { console.error(e); if (loud) trouble.value = '게임을 다 받지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'; }
  finally { going.delete(id); }
}
