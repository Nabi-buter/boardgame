// node hunt.cjs "id:n,id:n" secs : 실제 단추와 말을 마구 눌러 판을 끝까지. 거절 문구·오류·멈춤을 모은다
const { chromium } = require('playwright'); const [,, list, secs = 22] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const c = await b.newContext({ viewport: { width: 420, height: 620 } }); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ').slice(0, 200))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 240)));
 await p.goto('http://localhost:5199/'); await p.waitForSelector('.home', { timeout: 60000 });
 for (const it of list.split(',')) { const [id, n] = it.split(':'); const r = await p.evaluate(async ([id, n, secs]) => {
  const st = await import('/client/state.ts'), net = await import('/client/net.ts'), link = await import('/client/ui/stage-link.ts'), { Hub } = await import('/shared/hub.ts'), THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null);
  if (!window.__p) { window.__p = 1; Hub.prototype.later = function (f, ms) { const t = setTimeout(f, ms * 0.06); return t; }; window.__s = link.theStage(); if (window.__s?.renderer) window.__s.renderer.render = () => {}; }
  const S = window.__s, R = (a) => a[Math.floor(Math.random() * a.length)], zz = (t) => new Promise((r) => setTimeout(r, t)), send = net.send, says = new Map(), stuck = [], seen = new Set();
  if (st.room.value) send({ t: 'leave' }); await zz(50); send({ t: 'create', title: 'x', isPublic: false }); await zz(50); for (let i = 1; i < n; i++) send({ t: 'addBot' }); send({ t: 'phase', phase: 'select' }); await zz(50); send({ t: 'start', game: id, players: st.room.value.members.map((m) => m.id) }); await zz(300);
  const t0 = Date.now(); let acts = 0, last = '', since = Date.now(), lt = 0, moves = 0;
  while (Date.now() - t0 < secs * 1000 && !st.game.value?.result) { const g = st.game.value; if (!g) return { id, bad: '시작 안 됨 ' + st.toast.value?.text };
   const key = JSON.stringify(g.view) + g.actors; if (key !== last) { last = key; since = Date.now(); moves++; }
   const to = st.toast.value; if (to && to.id !== lt) { lt = to.id; says.set(to.text, (says.get(to.text) ?? 0) + 1); }
   const box = document.querySelector(':is(.actions, .side)'); const text = box?.innerText.replace(/\n/g, ' ').slice(0, 160);
   if (Date.now() - since > 5000) { stuck.push((g.view.bank ? 'bank ' + g.view.bank + ' kept ' + (g.view.kept?.[g.mySeat]?.length) + ' sel ' + JSON.stringify(st.sel.value) + ' 탭 ' + [...(S.view?.live?.values() ?? [])].filter((l) => l.spec.tap).map((l) => l.spec.id).join() : '') + (st.myTurn.value ? '내 차례 ' : 'AI 차례 ') + text); since = Date.now() + 1e9; }
   if (st.myTurn.value) { seen.add((box?.querySelector('.turn')?.innerText ?? '').replace(/\d+/g, 'N').replace(/AI \S+/g, 'X').slice(0, 60)); const bs = [...(box?.querySelectorAll('button:not(:disabled)') ?? [])].filter((x) => !/취소|다른 자리/.test(x.innerText) || Math.random() < 0.05); const v = S?.view; const live = v?.live ? [...v.live.values()].filter((l) => l.spec.tap) : [];
    if (bs.length && Math.random() < (live.length ? 0.6 : 0.85)) { R(bs).click(); acts++; } else if (live.length) { R(live).spec.tap(); acts++; } else if (v && !st.busy.value) { const ms = []; v.group.traverse((o) => o.isMesh && ms.push(o)); const a = Math.random() * 6.3, q = Math.sqrt(Math.random()) * 5.2; const o = R(ms); try { v.tap({ object: o, point: new v.group.position.constructor(Math.cos(a) * q, 0.3, Math.sin(a) * q), distance: 1, instanceId: 0 }, false); acts++; } catch (e) { says.set('TAP ' + e.message, 1); } }
   }
   await zz(12); }
  await zz(400); const res = st.game.value?.result; return { id, n, acts, moves, end: !!res, s: Math.round((Date.now() - t0) / 1000), says: [...says], stuck, seen: seen.size }; }, [id, +n, +secs]).catch((e) => ({ id, bad: e.message.slice(0, 200) }));
  console.log(`${r.id}:${r.n} ${r.end ? '끝' : '미완'} ${r.s}s 행동${r.acts} 수${r.moves} 안내${r.seen}` + (r.bad ? ' BAD ' + r.bad : '') + (r.says?.length ? '\n   말: ' + r.says.map(([a, b]) => `${a}×${b}`).join(' | ') : '') + (r.stuck?.length ? '\n   멈춤: ' + r.stuck.join(' || ') : '') + (errs.length ? '\n   오류: ' + [...new Set(errs)].slice(0, 4).join('\n     ') : '')); errs.length = 0; }
 await b.close(); })();
