import type { ClientMsg, ServerMsg } from '../shared/protocol.ts';
import { gameInfo } from '../shared/catalog.ts';
import { brain } from './brain.ts';
import { BUILD, chat, connected, myId, openBox, room, rooms, say, trouble } from './state.ts';

/** 체험판 빌드: 서버 없이 브라우저 안에서 방을 돌린다(AI 전용) */
export const DEMO = import.meta.env.MODE === 'demo';
/** GitHub Pages 빌드: 방장 브라우저가 서버 노릇을 한다 */
export const P2P = import.meta.env.MODE === 'pages';

const store = (s: () => Storage, k: string, v?: string): string | null => {
  try { if (v === undefined) return s().getItem(k); s().setItem(k, v); return v; } catch { return null; }
};
export const savedName = () => store(() => localStorage, 'name') ?? '';
export const savedSort = () => (store(() => localStorage, 'sort') === 'name' ? 'name' as const : 'popular' as const);
export const saveSort = (s: string) => store(() => localStorage, 'sort', s);
export const savedLevel = () => { const n = +(store(() => localStorage, 'level') ?? 1); return n === 0 || n === 2 ? n : 1; };
export const saveLevel = (n: number) => store(() => localStorage, 'level', String(n));
export const saveName = (n: string) => store(() => localStorage, 'name', n);

// 탭마다 다른 사람으로 친다. 새로고침해도 같은 자리로 돌아온다
const token = store(() => sessionStorage, 'token') ?? Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('');
store(() => sessionStorage, 'token', token);

// 메뉴가 연결보다 먼저 뜨므로, 그사이 누른 것은 모아 두었다가 이어지면 보낸다
let early: ClientMsg[] = [];
let post: (m: ClientMsg) => void = (m) => { early.push(m); };
const flush = () => { const q = early; early = []; q.forEach((m) => post(m)); };
export const send = (m: ClientMsg) => post(m);


function receive(m: ServerMsg) {
  switch (m.t) {
    case 'welcome':
      myId.value = m.id; connected.value = true;
      if (!m.inRoom && room.value) { room.value = null; say('방과 연결이 끊어졌어요.'); }
      break;
    case 'room': if (room.value?.code !== m.room.code) chat.value = []; 
      // 배포 직후에는 방장과 손님이 서로 다른 버전을 열어 두었을 수 있다
      if (m.room.build && m.room.build !== BUILD) trouble.value = '방장과 게임 버전이 달라요. 방장과 함께 새로고침해 주세요. 방과 자리는 그대로예요.';
      if (m.room.game && !gameInfo(m.room.game.id)) break;
      room.value = m.room; break;
    case 'rooms': rooms.value = m.rooms; break;
    case 'left': room.value = null; openBox.value = null; chat.value = []; if (m.reason) say(m.reason); break;
    case 'chat': chat.value = [...chat.value.slice(-99), m.line]; break;
    case 'error': say(m.text); break;
  }
}
const hello = (): ClientMsg => ({ t: 'hello', token, name: savedName() });

/** 방에 있는 동안에는 화면이 저절로 꺼지지 않게 한다 */
let lock: WakeLockSentinel | null = null;
async function awake() {
  if (!room.value || lock || document.visibilityState !== 'visible') { if (!room.value && lock) { void lock.release(); lock = null; } return; }
  try { lock = (await navigator.wakeLock?.request('screen')) ?? null; lock?.addEventListener('release', () => { lock = null; }); } catch { /* 지원하지 않는 기기 */ }
}
room.subscribe(() => void awake());
document.addEventListener('visibilitychange', () => void awake());

export async function start() {
  if (DEMO) {
    const { Hub } = await import('../shared/hub.ts');
    const hub = new Hub();
    hub.brain = brain;
    const conn = hub.connect((m) => { const c = structuredClone(m); queueMicrotask(() => receive(c)); });
    post = (m) => hub.handle(conn, m);
    post(hello()); flush();
    return;
  }
  if (P2P) {
    let p2p;
    try { ({ p2p } = await import('./p2p.ts')); } catch (e) {
      // 새 버전이 올라온 직후 옛 화면을 연 경우. 한 번만 스스로 새로 연다
      console.error(e);
      if (!store(() => sessionStorage, 'again')) { store(() => sessionStorage, 'again', '1'); return location.replace(`${location.pathname}?v=${Date.now()}${location.hash}`); }
      connected.value = true; trouble.value = '온라인 기능을 불러오지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'; return;
    }
    try { sessionStorage.removeItem('again'); } catch { /* 저장이 막힌 브라우저 */ }
    post = p2p(receive, savedName, (on) => { connected.value = on; });
    flush();
    return;
  }
  let wait = 500;
  const open = () => {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { wait = 500; ws.send(JSON.stringify(hello())); flush(); };
    ws.onmessage = (e) => receive(JSON.parse(e.data));
    ws.onclose = () => { connected.value = false; setTimeout(open, wait); wait = Math.min(wait * 1.7, 8000); };
    post = (m) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m)); else if (!connected.value && ws.readyState === ws.CONNECTING && early.length < 5) early.push(m); else say('서버에 다시 연결하고 있어요.'); };
  };
  open();
}
