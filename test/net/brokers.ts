// 공개 중계 서버가 실제로 응답하는지, 크기별로 주고받는 데 얼마나 걸리는지
import { Mqtt } from '../../client/mqtt.ts';
const urls = process.argv.slice(2).length ? process.argv.slice(2) : ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://test.mosquitto.org:8091/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'];
await Promise.all(urls.map((u) => new Promise<void>((ok) => {
  const t0 = Date.now(), topic = 'bgr-check/' + crypto.randomUUID(), sizes = [200, 4000, 20000, 60000]; let at = 0, sent = 0, i = 0, kept = '아니오'; const got: string[] = [];
  const go = () => { sent = Date.now(); m.publish(topic, new Uint8Array(sizes[i]).fill(7)); };
  const m = new Mqtt(u, { up: () => { if (at) got.push('다시 붙음'); at ||= Date.now() - t0; m.publish(topic + '/k', new Uint8Array([1, 2]), 60); setTimeout(() => m.subscribe(topic + '/k'), 800); m.subscribe(topic); setTimeout(go, 1500); }, down: () => got.push('끊김'), message: (t, b) => { if (t.endsWith('/k')) { kept = '됨 ' + b.length; return; } got.push(`${b.length}B ${Date.now() - sent}ms`); if (++i < sizes.length) go(); } });
  setTimeout(() => { m.publish(topic + '/k', new Uint8Array(0), 1); console.log(u, at ? `접속 ${at}ms · 남기기 ${kept} · ${got.join(', ')}` : '접속 안 됨'); m.close(); ok(); }, 20000);
})));
