/**
 * 서버 없이 친구와 연결한다. 방장의 브라우저가 Hub를 돌리고, 친구들은 방 코드로 만난다.
 * 길은 두 가지를 함께 연다. 브라우저끼리 바로 잇는 길(WebRTC)과 공개 중계 서버를 거치는 길(relay.ts).
 * 먼저 열린 길로 놀다가, 그 길이 끊기면 다른 길로 갈아탄다.
 */
import { joinRoom } from 'trystero';
import { Hub } from '../shared/hub.ts';
import type { Conn } from '../shared/hub.ts';
import { relayGuest, relayHost, relayLobby } from './relay.ts';
import type { Path } from './relay.ts';
import { BUILD, finding } from './state.ts';
import { brain } from './brain.ts';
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
  const reset = () => { finding.value = ''; close(); close = () => {}; const n = net; net = null; toHost = null; mem.set('p2p', null); online(true); if (n) setTimeout(() => void n.leave(), 400); };

  // ── 공개 방 목록 ──
  const found = new Map<string, { at: number; list: RoomListing[] }>();
  let lobby: { close: () => void } | null = null, share: ((r: RoomListing[]) => void) | null = null, mine = '', since = 0, ready = 0, idle: ReturnType<typeof setTimeout> | undefined;
  const valid = (x: any): x is RoomListing => !!x && /^[A-Z0-9]{5}$/.test(x.code) && [x.title, x.host].every((s) => typeof s === 'string' && s.length <= 24) && ['lobby', 'select', 'play'].includes(x.phase) && Number.isInteger(x.players) && (x.game === null || (typeof x.game === 'string' && x.game.length <= 20));
  function openLobby() {
    if (lobby) return;
    since = Date.now(); ready = 0;
    lobby = relayLobby((from, list) => { if (Array.isArray(list) && found.size < 300) found.set(from, { at: Date.now(), list: list.slice(0, 2).filter(valid) }); }, () => { ready ||= Date.now(); });
  }
  const closeLobby = () => { lobby?.close(); lobby = null; found.clear(); };
  /** 같은 방이 중계 서버 여러 곳에서 보이므로 코드로 하나만 남긴다. 방장이 꺼진 방은 소식이 끊기고 곧 빠진다 */
  const open = () => { const out = new Map<string, RoomListing>(); for (const { at, list } of found.values()) if (Date.now() - at < 150_000) for (const r of list) out.set(r.code, r); return [...out.values()]; };
  function publish(list: RoomListing[]) { const k = JSON.stringify(list); if (k !== mine) { mine = k; share?.(list); } }

  // ── 방장 ──
  function host(start: (hub: Hub, me: Conn) => void) {
    reset();
    const hub = Object.assign(new Hub(), { build: BUILD, brain }), me = hub.connect(deliver), peers = new Map<string, Conn>();
    start(hub, me);
    const code = [...hub.rooms.keys()][0];
    if (!code) return;
    const keep = () => { const s = hub.save(code); if (s) mem.set('p2p', JSON.stringify({ host: s })); publish(hub.listing()); };
    // 손님 한 명이 길을 바꿔 다시 인사할 수 있다. 같은 비밀표로 인사하면 Hub가 자리를 새 길로 옮겨 준다
    const gone = (id: string) => { const c = peers.get(id); peers.delete(id); if (c) hub.disconnect(c); };
    const budget = new Map<string, { n: number; at: number }>();
    const take = (id: string, m: any, send: (m: Down) => void) => {
      const now = Date.now(), b = budget.get(id) ?? { n: 30, at: now };
      b.n = Math.min(30, b.n + (now - b.at) / 100) - 1; b.at = now; budget.set(id, b);
      if (b.n < 0 || !m || typeof m !== 'object' || m.t === 'create' || m.t === 'list' || JSON.stringify(m).length > 4096) return;
      try {
        if (m.t === 'hello') { const old = peers.get(id), c = hub.connect(send); peers.set(id, c); hub.handle(c, m); if (old) hub.disconnect(old); return; }
        const c = peers.get(id); if (c) hub.handle(c, m);
      } catch (e) { console.error('메시지 처리 실패', e); }
    };
    const relay = relayHost(code, { data: take, gone });
    share = relay.list; mine = '';
    hub.onChange = keep; keep();
    net = joinRoom(config(code), 'room-' + code);
    const up = net.makeAction<any>('up'), down = net.makeAction<any>('down'), near = new Set<string>(), tell = (m: Down, target?: string) => void down.send(m as any, target ? { target } : undefined).catch(() => {});
    net.onPeerJoin(({ peerId }) => { near.add(peerId); tell({ t: 'host' }, peerId); });
    net.onPeerLeave(({ peerId }) => { near.delete(peerId); gone(peerId); });
    // 갑자기 꺼졌다 돌아온 방장을 손님이 놓치지 않도록, 아직 인사하지 않은 사람에게는 거듭 알린다
    const again = setInterval(() => { for (const id of near) if (!peers.has(id)) tell({ t: 'host' }, id); }, 3000);
    up.onMessage((m, { peerId }) => take(peerId, m, (d) => tell(d, peerId)));
    toHost = (m) => {
      if (m.t !== 'leave') return hub.handle(me, m);
      const bye = { t: 'left', reason: '방장이 나가서 방이 닫혔어요.' } as const;
      tell(bye); relay.tell(bye); reset(); deliver({ t: 'left' });
    };
    close = () => { clearInterval(again); hub.close(); share = null; relay.close(); };
  }

  // ── 손님 ──
  function guest(code: string, back = false) {
    reset();
    looking = code;
    let boss: string | null = null, inside = back, got = false, blocked = false, away = false, linked = false, timer: ReturnType<typeof setTimeout>, retry: ReturnType<typeof setTimeout> | undefined;
    const paths = new Map<string, Path>();
    const give = (text: string) => { const was = inside; reset(); if (was) deliver({ t: 'left', reason: text }); else error(text); };
    /** 방장을 기다리는 시간. 방장이 잠깐 자리를 비운 것이면 오래 기다린다 */
    const waitFor = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => give(away ? '방장이 아직 돌아오지 않았어요. 방장에게 게임 화면을 다시 열어 달라고 해 주세요.' : inside ? '방장과 연결이 끊어졌어요.' : blocked ? '방은 찾았는데 이 인터넷에서는 연결되지 않아요. 다른 와이파이나 휴대폰 핫스팟으로 해 보세요.' : linked ? '이 코드로 열린 방이 없어요. 코드가 맞는지, 방장 화면이 켜져 있는지 확인해 주세요.' : '인터넷 연결이 막혀 있어요. 다른 와이파이나 휴대폰 핫스팟으로 해 보세요.'), ms); };
    const greet = () => { if (boss) paths.get(boss)!.hi([{ t: 'hello', token: ticket(code), name: name() }, { t: 'join', code }]); };
    const choose = (id: string) => {
      boss = id; got = false; greet();
      clearInterval(retry);
      // 인사에 답이 없으면 다른 길로, 길이 하나뿐이면 다시 인사한다
      retry = setInterval(() => { if (got || !boss) return clearInterval(retry); const ids = [...paths.keys()]; boss = ids[(ids.indexOf(boss) + 1) % ids.length]; greet(); }, 5000);
    };
    const found = (id: string, p: Path) => { paths.set(id, p); away = false; if (!boss) choose(id); };
    const lost = (id: string) => {
      paths.delete(id);
      if (boss !== id) return;
      boss = null; clearInterval(retry);
      const [other] = paths.keys();
      if (other) return choose(other);
      if (inside) online(false);
      waitFor(inside ? 300_000 : 30_000);
    };
    const hear = (id: string, m: Down) => {
      if (id !== boss || !m || m.t === 'host') return;
      if (!got) { got = true; clearTimeout(timer); online(true); }
      if (m.t === 'room') { inside = true; finding.value = ''; mem.set('p2p', JSON.stringify({ guest: code })); }
      if (m.t === 'left' || (m.t === 'error' && !inside)) reset();
      deliver(m);
    };
    const gone = () => { away = true; if (boss) return; waitFor(300_000); if (!inside) finding.value = '방장이 잠깐 다른 앱을 보고 있어요. 돌아오면 바로 들어가져요…'; };
    waitFor(back ? 60_000 : 30_000);
    if (!back) finding.value = '방을 찾고 있어요…'; else online(false);
    const relay = relayGuest(code, { found, data: hear, lost, away: gone, up: () => { linked = true; } });
    const n = (net = joinRoom(config(code), 'room-' + code)), up = n.makeAction<any>('up'), down = n.makeAction<any>('down');
    n.onError((e) => { if (e.code === 'peer-connect-failed') blocked = true; });
    down.onMessage((m: Down, { peerId }) => {
      if (m?.t !== 'host') return hear(peerId, m);
      if (paths.has(peerId)) return;
      const send = (x: unknown) => void up.send(x as any, { target: peerId }).catch(() => {});
      found(peerId, { send, hi: (ms) => ms.forEach(send) });
    });
    n.onPeerLeave(({ peerId }) => lost(peerId));
    toHost = (m) => { const p = boss ? paths.get(boss) : undefined; if (m.t === 'leave') { p?.send(m); reset(); deliver({ t: 'left' }); } else if (m.t === 'rename') return; else if (p && got) p.send(m); else if (inside) error('방장과 다시 연결하고 있어요.'); };
    close = () => { clearTimeout(timer); clearInterval(retry); relay.close(); };
  }

  // 새로고침했거나 아이패드가 화면을 다시 연 경우 하던 방으로 돌아간다
  deliver({ t: 'welcome', id: '', inRoom: false });
  try {
    const s = JSON.parse(mem.get('p2p') ?? 'null');
    if (s?.host) host((hub, me) => hub.restore(s.host, me)); else if (typeof s?.guest === 'string') guest(s.guest, true);
  } catch { mem.set('p2p', null); }

  return (m: ClientMsg) => {
    if (m.t === 'list') { openLobby(); clearTimeout(idle); idle = setTimeout(closeLobby, 10_000); const list = open(); if (list.length || (ready && Date.now() - ready > 2000) || Date.now() - since > 12_000) deliver({ t: 'rooms', rooms: list }); return; }
    if (m.t === 'create') return host((hub, me) => { hub.handle(me, { t: 'hello', token: ticket('host'), name: name() }); hub.handle(me, m); });
    if (m.t === 'join' && finding.value && m.code.toUpperCase() === looking) return;
    if (m.t === 'join') return /^[A-Z0-9]{5}$/i.test(m.code) ? guest(m.code.toUpperCase()) : error('방 코드는 다섯 글자예요.');
    toHost?.(m);
  };
}
