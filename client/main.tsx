import { effect, untracked } from '@preact/signals';
import { render } from 'preact';
import { gameInfo, fits, CATALOG, sortGames } from '../shared/catalog.ts';
import { ENGINES } from '../shared/games/index.ts';
import { savedSort, send, start } from './net.ts';
import { sfx } from './sound.ts';
import { SHELF, busy, myTurn, omokGhost, openBox, room, say, sel, sevenCard, shelfCount, shelfPage, shelfSort, trouble } from './state.ts';
import './style.css';
import { preload } from './three/assets.ts';
import { Stage } from './three/stage.ts';
import { App, resultReady } from './ui/app.tsx';
import { bindStage } from './ui/stage-link.ts';

async function boot() {
  const root = document.getElementById('ui')!, bar = root.querySelector('.loading');
  // 표지를 그리기 전에 그림과 글꼴이 있어야 한다
  const art = preload((k) => { if (bar) bar.textContent = `보드게임을 꺼내는 중… ${Math.round(k * 100)}%`; });
  await Promise.race([document.fonts.load('40px "Black Han Sans"', '보드게임방'), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
  let stage: Stage;
  try { await art; } catch (e) {
    console.error(e);
    root.innerHTML = '<p class="loading">그림을 다 받지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.</p>';
    return;
  }
  try { stage = new Stage(document.getElementById('stage') as HTMLCanvasElement); }
  catch (e) {
    console.error(e);
    root.innerHTML = '<p class="loading">이 브라우저에서는 3D 화면(WebGL)을 켤 수 없어요. 다른 브라우저로 열어 주세요.</p>';
    return;
  }
  bindStage(stage);
  // 아이패드는 다른 앱에 오래 있으면 3D 화면을 거두어 간다. 스스로 돌아오지 않으면 알려 준다
  const canvas = document.getElementById('stage')!;
  let lost = 0;
  const wake = () => { clearTimeout(lost); if (canvas.dataset.lost && document.visibilityState === 'visible') lost = window.setTimeout(() => { trouble.value = '3D 화면이 멈췄어요. 새로고침하면 하던 자리로 돌아가요.'; }, 3000); };
  canvas.addEventListener('webglcontextlost', () => { canvas.dataset.lost = '1'; wake(); });
  canvas.addEventListener('webglcontextrestored', () => { delete canvas.dataset.lost; clearTimeout(lost); });
  document.addEventListener('visibilitychange', wake);
  stage.onAction = (action) => send({ t: 'act', action });
  stage.onBox = (id) => { openBox.value = id; };
  stage.onDismiss = () => { openBox.value = null; };

  // 방 상태 → 3D 장면
  let session = 0, resultTimer = 0, phase = '';
  effect(() => {
    const r = room.value, g = r?.game ?? null;
    if (phase !== (r?.phase ?? '')) { phase = r?.phase ?? ''; openBox.value = null; }
    stage.setMode(!r ? 'home' : r.phase);
    // 화면 쪽에서 읽는 '고르는 중' 값 때문에 장면이 통째로 다시 맞춰지지 않게 한다
    untracked(() => {
      try { stage.setGame(g); } catch (e) { console.error(e); trouble.value = '게임 화면을 그리지 못했어요. 새로고침하면 하던 자리로 돌아가요.'; }
    });
    stage.setMembers(r?.members ?? []);
    if ((g?.session ?? 0) !== session) { session = g?.session ?? 0; clearTimeout(resultTimer); resultReady.value = false; busy.value = false; omokGhost.value = null; sevenCard.value = null; }
    if (g?.result && !resultTimer) {
      const wait = ENGINES[g.id].botDelay?.(g.view) ?? 1700;
      resultTimer = window.setTimeout(() => { resultReady.value = true; g.mySeat === null || g.result!.winners.includes(g.mySeat) ? sfx.win() : sfx.lose(); }, Math.max(1500, wait));
    } else if (!g?.result) { clearTimeout(resultTimer); resultTimer = 0; }
  });
  shelfSort.value = savedSort();
  // 책장에는 고른 인원에 맞는 게임만
  effect(() => {
    const r = room.value;
    const list = sortGames(r ? CATALOG.filter((x) => fits(x, shelfCount.value)) : CATALOG, shelfSort.value);
    const at = r ? Math.min(shelfPage.value, Math.ceil(list.length / SHELF) - 1) * SHELF : 0;
    stage.setShelf(list.slice(at, at + SHELF), r?.phase === 'select' ? r.suggestions : {});
  });
  // 인원이 바뀌면 책장도 그 인원으로
  let before = 0;
  effect(() => {
    const n = room.value?.members.filter((m) => !m.spectator).length ?? 0;
    if (n !== before) { before = n; shelfCount.value = Math.max(2, n); }
  });
  effect(() => {
    const id = openBox.value;
    if (id) stage.showBox(id); else stage.closeBox();
  });
  // 주사위가 구르는 동안에는 다음 행동을 잠근다
  let roll = '', busyTimer = 0;
  effect(() => {
    const g = room.value?.game;
    const key = !g ? '' : g.id === 'yacht' ? `${g.session}:${g.view.rollId}` : g.id === 'snakes' ? `${g.session}:${g.view.moveId}` : ['tour', 'mine', 'kaiju', 'climb', 'clue'].includes(g.id) ? `${g.session}:${g.view.rollId}` : '';
    if (key === roll) return;
    const fresh = key.split(':')[0] !== roll.split(':')[0];
    roll = key;
    if (!key || fresh) return;
    busy.value = true;
    clearTimeout(busyTimer);
    busyTimer = window.setTimeout(() => { busy.value = false; }, ['yacht', 'mine', 'kaiju', 'climb', 'clue'].includes(g!.id) ? 1050 : g!.id === 'tour' ? 2400 : ENGINES.snakes.botDelay!(g!.view) - 300);
  });
  // 차례나 단계가 바뀌면 고르던 것을 비운다
  let step = '';
  effect(() => {
    const g = room.value?.game, key = g ? `${g.session}|${g.mySeat !== null && g.actors.includes(g.mySeat)}|${g.view.phase ?? ''}|${g.view.turn ?? ''}|${g.view.round ?? g.view.deal ?? ''}` : '';
    if (key !== step) { step = key; if (sel.peek()) sel.value = null; }
  });
  let mine = false;
  effect(() => { const t = myTurn.value; if (t && !mine && room.value?.game?.seats.length) sfx.turn(); mine = t; });
  let suggested = 0;
  effect(() => {
    const r = room.value, all = r ? Object.entries(r.suggestions).flatMap(([g, w]) => w.map((x) => [g, x])) : [];
    if (r && all.length > suggested && r.phase === 'select') { const [g, x] = all[all.length - 1]; const who = r.members.find((m) => m.id === x); if (who) say(`${who.name}님이 ${gameInfo(g)!.name} 추천!`); }
    suggested = all.length;
  });

  try { sessionStorage.removeItem('boot'); } catch { /* 저장이 막힌 브라우저 */ }
  root.textContent = '';
  render(<App />, root);
  void start();
}
void boot();
