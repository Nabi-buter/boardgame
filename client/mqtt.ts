/** 공개 중계 서버(MQTT 5, 웹소켓)에 붙는 아주 작은 접속기. 끊기면 스스로 다시 붙는다 */
export interface Will { topic: string; body: Uint8Array; keep: number }
type OnMessage = (topic: string, body: Uint8Array) => void;

const utf = new TextEncoder(), untf = new TextDecoder();
const join = (...p: (Uint8Array | number[])[]) => { const out = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { out.set(x, i); i += x.length; } return out; };
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const bin = (b: Uint8Array) => join([b.length >> 8, b.length & 255], b);
const str = (s: string) => bin(utf.encode(s));
const len = (n: number) => { const o: number[] = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; o.push(d); } while (n); return o; };
const packet = (head: number, ...p: (Uint8Array | number[])[]) => { const b = join(...p); return join([head], len(b.length), b); };
function varint(b: Uint8Array, i: number): [number, number] { let n = 0, m = 1; for (;;) { const d = b[i++]; if (d === undefined) return [0, i]; n += (d & 127) * m; m *= 128; if (d < 128) return [n, i]; } }

export class Mqtt {
  up = false;
  private ws: WebSocket | null = null;
  private topics = new Set<string>();
  private wait = 800;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private guard: ReturnType<typeof setTimeout> | undefined;
  private beat: ReturnType<typeof setInterval>;
  private closed = false;
  private seq = 1;
  readonly url: string;
  private on: { message: OnMessage; up: () => void; down: () => void };
  private will?: Will;
  constructor(url: string, on: { message: OnMessage; up: () => void; down: () => void }, will?: Will) {
    this.url = url; this.on = on; this.will = will;
    this.beat = setInterval(() => this.check(), 25_000);
    this.open();
  }
  private open() {
    clearTimeout(this.timer); clearTimeout(this.guard);
    if (this.closed) return;
    let ws: WebSocket;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch { return this.retry(); }
    this.ws = ws; ws.binaryType = 'arraybuffer';
    let rest = new Uint8Array(0);
    const mine = () => this.ws === ws;
    this.guard = setTimeout(() => { if (mine() && !this.up) this.drop(); }, 9000);
    ws.onopen = () => {
      const w = this.will, id = 'bg' + Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, '0')).join('');
      ws.send(packet(0x10, str('MQTT'), [5, w ? 0x26 : 0x02, 0, 60, 0], str(id), ...(w ? [[5, 0x02, ...u32(w.keep)], str(w.topic), bin(w.body)] : [])));
    };
    ws.onmessage = (e) => {
      if (!mine()) return;
      rest = join(rest, new Uint8Array(e.data as ArrayBuffer));
      while (rest.length >= 2) {
        const [n, i] = varint(rest, 1);
        if ((rest[i - 1] & 128) || rest.length < i + n) return;
        const head = rest[0], body = rest.slice(i, i + n); rest = rest.slice(i + n);
        this.read(head, body);
        if (!mine()) return;
      }
    };
    ws.onclose = ws.onerror = () => { if (mine()) this.drop(); };
  }
  private read(head: number, b: Uint8Array) {
    clearTimeout(this.guard);
    const type = head >> 4;
    if (type === 2) {
      if (b[1]) return this.drop();
      this.up = true; this.wait = 800;
      if (this.topics.size) this.ask([...this.topics]);
      this.on.up();
    } else if (type === 3) {
      const t = (b[0] << 8) | b[1]; const [p, i] = varint(b, 2 + t);
      this.on.message(untf.decode(b.subarray(2, 2 + t)), b.slice(i + p));
    } else if (type === 14) this.drop();
  }
  private ask(t: string[]) { this.seq = (this.seq % 65535) + 1; this.raw(packet(0x82, [this.seq >> 8, this.seq & 255, 0], ...t.flatMap((x) => [str(x), [0]]))); }
  private raw(p: Uint8Array) { if (this.ws?.readyState === 1) this.ws.send(p as Uint8Array<ArrayBuffer>); }
  private drop() {
    const ws = this.ws, was = this.up; this.ws = null; this.up = false;
    clearTimeout(this.guard);
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* 이미 닫힘 */ } }
    if (was) this.on.down();
    this.retry();
  }
  private retry() { if (this.closed) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 1.8, 15_000); }
  /** 살아 있는지 묻고, 대답이 없으면 새로 붙는다. 앱을 다시 열었을 때도 부른다 */
  check() {
    if (this.closed) return;
    if (!this.up) { if (!this.ws) { this.wait = 800; this.open(); } return; }
    if (this.ws?.readyState !== 1) return this.drop();
    this.raw(new Uint8Array([0xc0, 0])); clearTimeout(this.guard); this.guard = setTimeout(() => this.drop(), 4000);
  }
  subscribe(t: string) { this.topics.add(t); if (this.up) this.ask([t]); }
  /** keep: 0이면 그때 듣는 사람에게만, 아니면 그 초만큼 서버에 남긴다. 빈 내용을 남기면 지워진다 */
  publish(t: string, body: Uint8Array, keep = 0) { if (this.up) this.raw(packet(keep ? 0x31 : 0x30, str(t), keep && body.length ? [5, 0x02, ...u32(keep)] : [0], body)); }
  close() { this.closed = true; clearInterval(this.beat); clearTimeout(this.timer); clearTimeout(this.guard); const ws = this.ws; this.ws = null; this.up = false; if (ws) { ws.onmessage = ws.onclose = ws.onerror = null; try { if (ws.readyState === 1) ws.send(new Uint8Array([0xe0, 0])); ws.close(); } catch { /* 이미 닫힘 */ } } }
}
