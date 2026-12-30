/**
 * 서버 없이 친구와 연결한다. 방장의 브라우저가 Hub를 돌리고, 친구들은 방 코드로 만나 WebRTC로 직접 이어진다.
 * 서로를 찾을 때만 공개 중계망(Nostr)을 거치고, 게임 내용은 브라우저끼리만 주고받는다.
 */
import { joinRoom } from 'trystero';
import { Hub } from '../shared/hub.ts';
import type { Conn } from '../shared/hub.ts';
import { finding } from './state.ts';
import type { ClientMsg, RoomListing, ServerMsg } from '../shared/protocol.ts';

const APP = 'boardgame-room-7f3k2q';
/** 시험할 때만 쓰는 중계 주소 */
const RELAY = import.meta.env.VITE_RELAY as string | undefined;
const config = (password?: string) => ({ appId: APP, ...(password && { password }), ...(RELAY && { relayConfig: { urls: [RELAY] } }) });
type Net = ReturnType<typeof joinRoom>;
type Down = ServerMsg | { t: 'host' };

/** 방 하나에 쓰는 비밀표. 방마다 달라서 다른 방장이 내 자리를 흉내 낼 수 없다 */
const mem = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } } };
function ticket(code: string) {
  let t = mem.get('t-' + code);
  if (!t) mem.set('t-' + code, (t = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('')));
  return t;
}

export function p2p(receive: (m: ServerMsg) => void, name: () => string, online: (on: boolean) => void) {
  let looking = '', net: Net | null = null, toHost: ((m: ClientMsg) => void) | null = null, close = () => {};
  const deliver = (m: ServerMsg) => { const c = structuredClone(m); queueMicrotask(() => receive(c)); };
  const error = (text: string) => deliver({ t: 'error', text });
  const reset = () => { finding.value = false; close(); close = () => {}; const n = net; net = null; toHost = null; mem.set('p2p', null); online(true); if (n) setTimeout(() => void n.leave(), 400); };

  // ── 공개 방 목록 ──
  const found = new Map<string, RoomListing[]>();
  let lobby: { net: Net; send: (r: RoomListing[], to?: string) => void } | null = null, mine: RoomListing[] = [], since = 0, idle: ReturnType<typeof setTimeout> | undefined;
  const valid = (x: any): x is RoomListing => !!x && /^[A-Z0-9]{5}$/.test(x.code) && [x.title, x.host].every((s) => typeof s === 'string' && s.length <= 24) && ['lobby', 'select', 'play'].includes(x.phase) && Number.isInteger(x.players) && (x.game === null || (typeof x.game === 'string' && x.game.length <= 20));
  function openLobby() {
    if (lobby) return lobby;
    since = Date.now();
    const n = joinRoom(config(), 'lobby'), a = n.makeAction<any>('rooms');
    a.onMessage((list, { peerId }) => { if (Array.isArray(list)) found.set(peerId, list.slice(0, 2).filter(valid)); });
    n.onPeerJoin(({ peerId }) => { if (mine.length) void a.send(mine as any, { target: peerId }); });
    n.onPeerLeave(({ peerId }) => { found.delete(peerId); });
    return (lobby = { net: n, send: (r) => void a.send(r as any) });
  }
  const closeLobby = () => { if (lobby && !mine.length) { void lobby.net.leave(); lobby = null; found.clear(); } };
  function publish(list: RoomListing[]) {
    if (JSON.stringify(list) === JSON.stringify(mine)) return;
    mine = list;
    if (list.length || lobby) openLobby().send(list);
    if (!list.length) setTimeout(closeLobby, 500);
  }

  // ── 방장 ──
  function host(start: (hub: Hub, me: Conn) => void) {
    reset();
    const hub = new Hub(), me = hub.connect(deliver), peers = new Map<string, Conn>();
    start(hub, me);
    const code = [...hub.rooms.keys()][0];
    if (!code) return;
    const keep = () => { const s = hub.save(code); if (s) mem.set('p2p', JSON.stringify({ host: s })); publish(hub.listing()); };
    hub.onChange = keep; keep();
    net = joinRoom(config(code), 'room-' + code);
    const up = net.makeAction<any>('up'), down = net.makeAction<any>('down'), tell = (m: Down, target?: string) => void down.send(m as any, target ? { target } : undefined).catch(() => {});
    net.onPeerJoin(({ peerId }) => { peers.set(peerId, hub.connect((m) => tell(m, peerId))); tell({ t: 'host' }, peerId); });
    net.onPeerLeave(({ peerId }) => { const c = peers.get(peerId); peers.delete(peerId); if (c) hub.disconnect(c); });
    // 갑자기 꺼졌다 돌아온 방장을 손님이 놓치지 않도록, 아직 인사하지 않은 사람에게는 거듭 알린다
    const again = setInterval(() => { for (const [id, c] of peers) if (!c.user) tell({ t: 'host' }, id); }, 3000);
    const budget = new Map<string, { n: number; at: number }>();
    up.onMessage((m, { peerId }) => {
      const c = peers.get(peerId), now = Date.now(), b = budget.get(peerId) ?? { n: 30, at: now };
      b.n = Math.min(30, b.n + (now - b.at) / 100) - 1; b.at = now; budget.set(peerId, b);
      if (!c || b.n < 0 || !m || typeof m !== 'object' || m.t === 'create' || m.t === 'list' || JSON.stringify(m).length > 4096) return;
      try { hub.handle(c, m); } catch (e) { console.error('메시지 처리 실패', e); }
    });
    toHost = (m) => {
      if (m.t !== 'leave') return hub.handle(me, m);
      tell({ t: 'left', reason: '방장이 나가서 방이 닫혔어요.' }); reset(); deliver({ t: 'left' });
    };
    close = () => { clearInterval(again); hub.close(); publish([]); };
  }

  // ── 손님 ──
  function guest(code: string, back = false) {
    reset();
    looking = code;
    let boss: string | null = null, inside = back, tries: string | null = null;
    const n = (net = joinRoom(config(code), 'room-' + code)), up = n.makeAction<any>('up'), down = n.makeAction<any>('down');
    const give = (text: string) => { reset(); if (inside) deliver({ t: 'left', reason: text }); else error(text); };
    let timer = setTimeout(() => give(tries ?? '방을 찾지 못했어요. 코드가 맞는지, 방장 화면이 켜져 있는지 확인해 주세요.'), back ? 45_000 : 30_000);
    const say = (m: ClientMsg) => { if (boss) void up.send(m as any, { target: boss }).catch(() => {}); };
    if (!back) finding.value = true; else online(false);
    n.onError((e) => { if (e.code === 'peer-connect-failed') tries = '방은 찾았는데 이 인터넷에서는 바로 연결되지 않아요. 다른 와이파이나 휴대폰 핫스팟으로 해 보세요.'; });
    down.onMessage((m: Down, { peerId }) => {
      if (m?.t === 'host') { if (boss) return; boss = peerId; clearTimeout(timer); online(true); say({ t: 'hello', token: ticket(code), name: name() }); say({ t: 'join', code }); return; }
      if (peerId !== boss || !m) return;
      if (m.t === 'room') { inside = true; finding.value = false; mem.set('p2p', JSON.stringify({ guest: code })); }
      if (m.t === 'left' || (m.t === 'error' && !inside)) reset();
      deliver(m);
    });
    n.onPeerLeave(({ peerId }) => { if (peerId !== boss) return; boss = null; online(false); timer = setTimeout(() => give('방장과 연결이 끊어졌어요.'), 90_000); });
    toHost = (m) => { if (m.t === 'leave') { say(m); reset(); deliver({ t: 'left' }); } else if (boss) say(m); else if (m.t === 'rename') return; else error('방장과 다시 연결하고 있어요.'); };
    close = () => clearTimeout(timer);
  }

  // 새로고침했거나 아이패드가 화면을 다시 연 경우 하던 방으로 돌아간다
  deliver({ t: 'welcome', id: '', inRoom: false });
  try {
    const s = JSON.parse(mem.get('p2p') ?? 'null');
    if (s?.host) host((hub, me) => hub.restore(s.host, me)); else if (typeof s?.guest === 'string') guest(s.guest, true);
  } catch { mem.set('p2p', null); }

  return (m: ClientMsg) => {
    if (m.t === 'list') { openLobby(); clearTimeout(idle); idle = setTimeout(closeLobby, 10_000); const list = [...found.values()].flat(); if (list.length || Date.now() - since > 9000) deliver({ t: 'rooms', rooms: list }); return; }
    if (m.t === 'create') return host((hub, me) => { hub.handle(me, { t: 'hello', token: ticket('host'), name: name() }); hub.handle(me, m); });
    if (m.t === 'join' && finding.value && m.code.toUpperCase() === looking) return;
    if (m.t === 'join') return /^[A-Z0-9]{5}$/i.test(m.code) ? guest(m.code.toUpperCase()) : error('방 코드는 다섯 글자예요.');
    toHost?.(m);
  };
}
