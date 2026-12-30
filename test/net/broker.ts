// 시험용 중계 서버: node test/net/broker.ts [포트]. MQTT 5 가운데 우리가 쓰는 만큼만 흉내 낸다
import { WebSocketServer } from 'ws';
const w = new WebSocketServer({ port: +(process.argv[2] ?? 7788), handleProtocols: () => 'mqtt' });
const keep = new Map<string, Buffer>(), subs = new Map<any, Set<string>>();
const hit = (f: string, t: string) => { const a = f.split('/'), b = t.split('/'); return a.length === b.length && a.every((x, i) => x === '+' || x === b[i]); };
const lenOf = (b: Buffer, i: number): [number, number] => { let n = 0, m = 1; for (;;) { const d = b[i++]; n += (d & 127) * m; m *= 128; if (d < 128) return [n, i]; } };
const pub = (t: string, body: Buffer, retain: number) => { const T = Buffer.from(t), b = Buffer.concat([Buffer.from([T.length >> 8, T.length & 255]), T, Buffer.from([0]), body]); const l: number[] = []; let n = b.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); return Buffer.concat([Buffer.from([0x30 | retain, ...l]), b]); };
const spread = (t: string, body: Buffer, retain: boolean) => { if (retain) { if (body.length) keep.set(t, body); else keep.delete(t); } for (const [s, fs] of subs) if ([...fs].some((f) => hit(f, t))) s.send(pub(t, body, 0)); };
w.on('connection', (s) => {
  subs.set(s, new Set()); let will: [string, Buffer] | null = null;
  s.on('close', () => { subs.delete(s); if (will) spread(will[0], will[1], true); });
  s.on('message', (d: Buffer) => {
    const type = d[0] >> 4; let [, i] = lenOf(d, 1);
    const take = () => { const n = d.readUInt16BE(i), r = d.subarray(i + 2, i + 2 + n); i += 2 + n; return r; }, props = () => { const [n, j] = lenOf(d, i); i = j + n; };
    if (type === 1) { take(); i++; const flags = d[i++]; i += 2; props(); take(); if (flags & 4) { props(); const t = take().toString(); will = [t, Buffer.from(take())]; } s.send(Buffer.from([0x20, 3, 0, 0, 0])); }
    else if (type === 3) { const t = take().toString(); props(); spread(t, Buffer.from(d.subarray(i)), !!(d[0] & 1)); }
    else if (type === 8) { const id = d.subarray(i, i + 2); i += 2; props(); const n: number[] = []; while (i < d.length) { const t = take().toString(); i++; n.push(0); subs.get(s)!.add(t); for (const [k, b] of keep) if (hit(t, k)) s.send(pub(k, b, 1)); } s.send(Buffer.from([0x90, 3 + n.length, ...id, 0, ...n])); }
    else if (type === 12) s.send(Buffer.from([0xd0, 0])); else if (type === 14) will = null;
  });
});
console.log('시험용 중계 서버');
