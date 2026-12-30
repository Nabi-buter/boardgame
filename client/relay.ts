/**
 * 공개 중계 서버를 거치는 연결. 통신사나 공유기가 브라우저끼리의 직접 연결을 막아도 이어진다.
 * 내용은 모두 암호화해서 보낸다. 방 코드로 만든 열쇠로 인사하고, 그 뒤에는 방장과 손님 둘만 아는 열쇠를 쓴다.
 */
import { Mqtt } from './mqtt.ts';

export const BROKERS: string[] = ((import.meta as any).env?.VITE_BROKERS as string | undefined)?.split(',') ?? ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const ROOT = 'bgroom7f3k2q', BEAT = 8000, MISSES = 4;
const utf = new TextEncoder(), untf = new TextDecoder(), none = new Uint8Array(0);
type Bytes = Uint8Array<ArrayBuffer>;
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const AES = { name: 'AES-GCM', length: 256 } as const, EC = { name: 'ECDH', namedCurve: 'P-256' } as const;

async function secret(code: string) {
  const base = await crypto.subtle.importKey('raw', utf.encode(code), 'PBKDF2', false, ['deriveKey', 'deriveBits']);
  const how = (salt: string) => ({ name: 'PBKDF2', salt: utf.encode(ROOT + salt), iterations: 60_000, hash: 'SHA-256' });
  const [key, id] = await Promise.all([crypto.subtle.deriveKey(how('key'), base, AES, false, ['encrypt', 'decrypt']), crypto.subtle.deriveBits(how('topic'), base, 96)]);
  return { key, topic: `${ROOT}/r/${hex(new Uint8Array(id))}` };
}
const pair = async () => { const k = await crypto.subtle.generateKey(EC, false, ['deriveKey']); return { priv: k.privateKey, pub: hex(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))) }; };
async function shared(priv: CryptoKey, pub: string) {
  const raw = new Uint8Array(pub.match(/../g)!.map((x) => parseInt(x, 16)));
  return crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', raw, EC, false, []) }, priv, AES, false, ['encrypt', 'decrypt']);
}
const zip = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
const through = async (b: Bytes, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
/** [압축 여부 1][iv 12][암호문] */
async function pack(key: CryptoKey, x: unknown): Promise<Bytes> {
  let b: Bytes = utf.encode(JSON.stringify(x)), z = 0;
  if (zip && b.length > 600) { b = await through(b, new CompressionStream('gzip')); z = 1; }
  const iv = rand(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, b)), out = new Uint8Array(13 + c.length);
  out[0] = z; out.set(iv, 1); out.set(c, 13);
  return out;
}
async function open(key: CryptoKey, p: Uint8Array): Promise<any> {
  const b = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.slice(1, 13) }, key, p.slice(13)));
  return JSON.parse(untf.decode(p[0] ? await through(b, new DecompressionStream('gzip')) : b));
}
const tag = (n: number, b: Uint8Array) => { const o = new Uint8Array(b.length + 1); o[0] = n; o.set(b, 1); return o; };
/** 암호화는 기다려야 하므로, 보낸 순서와 받은 순서가 뒤바뀌지 않게 줄을 세운다. 남이 보낸 엉뚱한 내용은 버린다 */
const line = () => { let q: Promise<unknown> = Promise.resolve(); return (f: () => unknown) => { q = q.then(f).catch(() => {}); }; };

/** 앱을 다시 열거나 인터넷이 바뀌면 바로 다시 붙는다 */
const lines = new Set<Mqtt>();
if (typeof document !== 'undefined') {
  const wake = () => { if (document.visibilityState === 'visible') for (const m of lines) m.check(); };
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('online', wake); addEventListener('focus', wake);
}
const shut = (m: Mqtt) => { lines.delete(m); m.close(); };

export function relayHost(code: string, on: { data: (id: string, m: any, send: (m: unknown) => void) => void; gone: (id: string) => void }) {
  const me = hex(rand(8)), stops: (() => void)[] = [], all: { tell: (m: unknown) => void; publish: () => void }[] = [];
  let over = false, list: unknown[] = [];
  void (async () => {
    const [{ key, topic }, mine, hall] = await Promise.all([secret(code), pair(), secret('*lobby*')]);
    const here = await pack(key, { h: me, pub: mine.pub }), away = await pack(key, { h: me, away: true });
    if (over) return;
    for (const url of BROKERS) {
      const peers = new Map<string, { key: CryptoKey; miss: number; out: ReturnType<typeof line> }>(), next = line(), out = line();
      const say = () => net.publish(topic + '/p', here, 900);
      const publish = () => out(async () => net.publish(`${ROOT}/l/${me}`, list.length ? await pack(hall.key, list) : none, 150));
      const send = (id: string, m: unknown) => { const p = peers.get(id); p?.out(async () => net.publish(`${topic}/d/${id}`, tag(1, await pack(p.key, m)))); };
      const net = new Mqtt(url, {
        up: () => { say(); publish(); }, down: () => {},
        message: (t, b) => {
          const id = t.slice(topic.length + 3), p = peers.get(id);
          if (!/^[0-9a-f]{16}$/.test(id) || b.length > 20_000) return;
          if (p) p.miss = 0;
          if (b[0] === 2) { if (!p) net.publish(`${topic}/d/${id}`, new Uint8Array([3])); return; }
          next(async () => {
            if (b[0] === 0) {
              const x = await open(key, b.subarray(1));
              if (x.h !== me || (peers.size >= 40 && !peers.has(id))) return;
              peers.set(id, { key: await shared(mine.priv, x.pub), miss: 0, out: line() });
              for (const m of x.ms) on.data(url + id, m, (d) => send(id, d));
            } else if (b[0] === 1 && peers.has(id)) on.data(url + id, await open(peers.get(id)!.key, b.subarray(1)), (d) => send(id, d));
          });
        },
      }, { topic: topic + '/p', body: away, keep: 900 });
      lines.add(net); net.subscribe(topic + '/u/+');
      let n = 0;
      const beat = setInterval(() => { say(); if (++n % 5 === 0 && list.length) publish(); for (const [id, p] of peers) if (++p.miss > MISSES) { peers.delete(id); on.gone(url + id); } }, BEAT);
      all.push({ tell: (m) => { for (const id of peers.keys()) send(id, m); }, publish });
      // 방을 닫을 때는 "닫혔다"는 말과 남겨 둔 알림 지우기가 나간 뒤에 끊는다
      stops.push(() => { clearInterval(beat); list = []; publish(); setTimeout(() => net.publish(topic + '/p', none, 1), 700); setTimeout(() => shut(net), 1500); });
    }
  })();
  return {
    tell: (m: unknown) => all.forEach((a) => a.tell(m)),
    list: (l: unknown[]) => { list = l; all.forEach((a) => a.publish()); },
    close: () => { over = true; stops.forEach((f) => f()); },
  };
}

export interface Path { hi: (ms: unknown[]) => void; send: (m: unknown) => void }
export function relayGuest(code: string, on: { found: (id: string, p: Path) => void; data: (id: string, m: any) => void; lost: (id: string) => void; away: () => void; up: () => void }) {
  const me = hex(rand(8)), stops: (() => void)[] = [];
  let over = false;
  void (async () => {
    const [{ key, topic }, mine] = await Promise.all([secret(code), pair()]);
    if (over) return;
    for (const url of BROKERS) {
      let host = '', k: CryptoKey | null = null, miss = 0, said = false; const next = line(), out = line();
      const lose = () => { if (!host) return; host = ''; k = null; said = false; on.lost(url); };
      const net = new Mqtt(url, {
        up: on.up, down: () => {},
        message: (t, b) => next(async () => {
          if (over) return;
          if (t.endsWith('/p')) {
            if (!b.length) return lose();
            const x = await open(key, b);
            if (x.away) { if (!host || x.h === host) { lose(); on.away(); } return; }
            miss = 0;
            if (x.h === host) return;
            lose(); k = await shared(mine.priv, x.pub); host = x.h;
            const h = host;
            on.found(url, {
              hi: (ms) => { said = true; out(async () => net.publish(`${topic}/u/${me}`, tag(0, await pack(key, { h, pub: mine.pub, ms })))); },
              send: (m) => { const key2 = k; if (key2) out(async () => net.publish(`${topic}/u/${me}`, tag(1, await pack(key2, m)))); },
            });
          } else if (b[0] === 3) lose(); // 방장이 나를 잊었다. 다음 알림 때 다시 인사한다
          else if (b[0] === 1 && k) { miss = 0; on.data(url, await open(k, b.subarray(1))); }
        }),
      });
      lines.add(net); net.subscribe(topic + '/p'); net.subscribe(`${topic}/d/${me}`);
      const beat = setInterval(() => { if (said) net.publish(`${topic}/u/${me}`, new Uint8Array([2])); if (host && ++miss > MISSES) lose(); }, BEAT);
      stops.push(() => { clearInterval(beat); setTimeout(() => shut(net), 600); });
    }
  })();
  return { close: () => { over = true; stops.forEach((f) => f()); } };
}

/** 공개 방 목록을 듣는다 */
export function relayLobby(on: (from: string, list: unknown) => void, up: () => void) {
  const nets: Mqtt[] = [];
  let over = false;
  void secret('*lobby*').then(({ key }) => {
    if (over) return;
    for (const url of BROKERS) {
      const next = line(), net = new Mqtt(url, { up, down: () => {}, message: (t, b) => next(async () => on(t, b.length ? await open(key, b) : [])) });
      lines.add(net); nets.push(net); net.subscribe(ROOT + '/l/+');
    }
  });
  return { close: () => { over = true; nets.forEach(shut); } };
}
