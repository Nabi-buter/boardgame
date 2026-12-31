/** 오래 생각하는 AI를 따로 돌린다. 작업자를 만들 수 없는 곳에서는 null을 주어 화면 쪽에서 짧게 생각하게 한다 */
import type { Think } from '../shared/engine.ts';
import type { Ask } from './brain.worker.ts';
import Brain from './brain.worker.ts?worker&inline';
import netUrl from './assets/net/go.bin?url';
import { bytes } from './three/assets.ts';

let worker: Worker | null = null, broken = false, seq = 0, net: Promise<ArrayBuffer | null> | null = null, taught = false;
const waiting = new Map<number, (move: unknown) => void>();
const LIMIT = 9000;
function fail() { broken = true; taught = false; worker?.terminate(); worker = null; for (const ok of waiting.values()) ok(null); waiting.clear(); }
function open(): Worker | null {
  if (worker || broken) return worker;
  try {
    worker = new Brain();
    worker.onmessage = (e: MessageEvent<{ id: number; move: unknown }>) => { waiting.get(e.data.id)?.(e.data.move); waiting.delete(e.data.id); };
    worker.onerror = (e) => { console.error('AI 작업자 오류', e.message); fail(); };
  } catch (e) { console.error(e); fail(); }
  return worker;
}
const load = () => (net ??= bytes(netUrl).catch((e) => { console.error(e); net = null; return null; }));

export async function brain(game: string, view: unknown, seat: number, how: Think): Promise<unknown> {
  if (game === 'baduk' && !taught) {
    const buf = await load();
    if (buf && !taught) {
      taught = true; const w = open();
      if (w) w.postMessage({ net: buf } satisfies Ask);
      else { const [{ useNet }, { GoNet }] = await Promise.all([import('../shared/games/baduk.ts'), import('../shared/games/gonet.ts')]); useNet(new GoNet(buf)); }
    }
  }
  const w = open(); if (!w) return null;
  return new Promise((ok) => {
    const id = ++seq, t = setTimeout(() => { if (waiting.has(id)) { console.error('AI가 너무 오래 생각했어요'); fail(); } }, LIMIT);
    waiting.set(id, (m) => { clearTimeout(t); ok(m); });
    w.postMessage({ id, game, view, seat, how } satisfies Ask);
  });
}
