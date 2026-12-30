import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import { Hub } from '../shared/hub.ts';

const PORT = Number(process.env.PORT ?? 3000);
const ROOT = resolve(process.cwd(), 'dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8',
};

const http = createServer((req, res) => {
  let path: string;
  try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (path === '/healthz') { res.writeHead(200).end('ok'); return; }
  let file = normalize(join(ROOT, path));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('먼저 npm run build 를 실행해 주세요.'); return; }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  createReadStream(file).pipe(res);
});

const hub = new Hub();
const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 4096 });
const alive = new WeakSet<WebSocket>();

wss.on('connection', (ws) => {
  const conn = hub.connect((m) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m)); });
  // 초당 10개, 한꺼번에 최대 30개까지
  let tokens = 30, at = Date.now();
  alive.add(ws);
  ws.on('pong', () => alive.add(ws));
  ws.on('message', (data) => {
    const now = Date.now();
    tokens = Math.min(30, tokens + (now - at) / 100);
    at = now;
    if (tokens < 1) return;
    tokens--;
    let msg;
    try { msg = JSON.parse(String(data)); } catch { return; }
    try { hub.handle(conn, msg); } catch (e) { console.error('메시지 처리 실패', e); }
  });
  ws.on('close', () => hub.disconnect(conn));
  ws.on('error', () => ws.close());
});
setInterval(() => {
  for (const ws of wss.clients) {
    if (!alive.has(ws)) { ws.terminate(); continue; }
    alive.delete(ws);
    ws.ping();
  }
}, 20_000).unref();

http.listen(PORT, () => console.log(`보드게임방 서버: http://localhost:${PORT}`));
