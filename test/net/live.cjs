// node live.cjs host|guest 코드 [주소] : 서로 다른 컴퓨터 두 대에서 돌려 실제 인터넷으로 만나는지 본다
const { chromium } = require('playwright'); const [,, role, code, url = 'https://nabi-buter.github.io/boardgame/'] = process.argv, noRtc = process.env.NO_RTC;
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', t0 = Date.now(), L = (...a) => console.log(new Date().toISOString().slice(11, 19), role, ...a);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 420, height: 640 }, deviceScaleFactor: 0.5 })).newPage(); p.setDefaultTimeout(60000);
  // 브라우저끼리의 직접 연결이 막힌 통신망을 흉내 낸다
  if (noRtc) { await p.addInitScript(() => { const R = RTCPeerConnection; window.RTCPeerConnection = function (c, ...r) { return new R({ ...c, iceServers: [], iceTransportPolicy: 'relay' }, ...r); }; window.RTCPeerConnection.prototype = R.prototype; Object.assign(window.RTCPeerConnection, { generateCertificate: R.generateCertificate }); }); }
  p.on('pageerror', (e) => L('오류', e.message.slice(0, 200))); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU|GL Driver/.test(m.text()) && L('콘솔', m.text().slice(0, 200)));
  p.on('websocket', (w) => { let n = 0; L('ws 시도', w.url()); w.on('framereceived', (f) => { if (n++ < 2) L('ws 받음', w.url(), String(f.payload).slice(0, 110)); else if (/NOTICE|"OK","\w+",false|CLOSED/.test(String(f.payload))) L('ws 거절', w.url(), String(f.payload).slice(0, 200)); }); w.on('close', () => L('ws 닫힘', w.url(), n)); w.on('socketerror', (e) => L('ws 실패', w.url(), e)); });
  const body = async () => (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 170);
  await p.goto(url); await p.fill('#name', role === 'host' ? '점검장' : '점검손');
  if (role === 'host') {
    await p.getByText('방 만들기').click(); await p.getByText('공개 방', { exact: true }).click().catch(() => {});
    await p.evaluate((v) => { const r = Math.random; Math.random = () => v; setTimeout(() => { Math.random = r; }, 3000); }, (CH.indexOf(code[0]) + 0.5) / 32);
    await p.locator('main button.btn.red').first().click(); await p.locator('.invite strong').waitFor(); L('방', await p.locator('.invite strong').innerText());
    await p.locator('.members li').nth(1).waitFor({ timeout: 150000 }).then(() => L('✅ 손님 들어옴'), () => L('❌ 손님 못 옴')); await p.waitForTimeout(25000); L(await body());
  } else {
    await p.waitForTimeout(15000); await p.getByText('온라인으로 찾기').click(); let t = Date.now();
    await p.getByText('점검장의 방').first().waitFor({ timeout: 45000 }).then(() => L('✅ 공개 목록', Date.now() - t, 'ms'), async () => L('❌ 공개 목록', await body()));
    await p.getByText('뒤로').click(); await p.getByText('코드로 참가').click(); await p.locator('main input').nth(1).fill(code); t = Date.now(); await p.locator('main button.btn').first().click();
    await p.locator('.invite strong').waitFor({ timeout: 45000 }).then(() => L('✅ 코드 참가', Date.now() - t, 'ms'), async () => L('❌ 코드 참가', await body()));
    await p.waitForTimeout(3000); L(await body());
  }
  await b.close();
})().catch((e) => { L('실패', e.message.slice(0, 500)); process.exit(1); });
