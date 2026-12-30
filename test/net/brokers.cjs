// 공개 중계 서버(MQTT)가 실제로 응답하는지, 주고받는 데 얼마나 걸리는지
const { WebSocket } = require('ws');
const s = (x) => { const b = Buffer.from(x); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); };
const pk = (t, ...p) => { const b = Buffer.concat(p); let n = b.length; const l = []; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); return Buffer.concat([Buffer.from([t, ...l]), b]); };
for (const u of ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker-cn.emqx.io:8084/mqtt', 'wss://public.mqtthq.com:8084/mqtt']) {
  const t0 = Date.now(), topic = 'bgr-check/' + Math.random().toString(36).slice(2), w = new WebSocket(u, 'mqtt', { handshakeTimeout: 9000 }); let at = 0, n = 0; const done = (m) => { console.log(u, m); w.terminate(); };
  const k = setTimeout(() => done('시간 초과'), 20000);
  w.on('error', (e) => { clearTimeout(k); done('실패 ' + e.message); });
  w.on('open', () => w.send(pk(0x10, s('MQTT'), Buffer.from([4, 2, 0, 60]), s('bgr' + Math.random().toString(36).slice(2, 12)))));
  w.on('message', (d) => { const t = d[0] >> 4; if (t === 2) { if (d[3]) { clearTimeout(k); return done('거절 ' + d[3]); } w.send(pk(0x82, Buffer.from([0, 1]), s(topic), Buffer.from([0]))); } else if (t === 9 || t === 3) { if (t === 3) n++; if (n >= 20) { clearTimeout(k); return done(`정상 · 접속 ${at} ms, 40KB 왕복 평균 ${Math.round((Date.now() - t0 - at) / 20)} ms`); } if (t === 9) at = Date.now() - t0; w.send(pk(0x30, s(topic), Buffer.alloc(40000, 65))); } });
}
