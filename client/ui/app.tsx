import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CATALOG, LEVELS, fits, gameInfo, rangeText } from '../../shared/catalog.ts';
import type { GameInfo, ShelfSort } from '../../shared/catalog.ts';
import type { Member, Phase } from '../../shared/protocol.ts';
import { DEMO, P2P, savedName, saveName, saveSort, send, saveLevel, savedLevel } from '../net.ts';
import { isMuted, setMuted } from '../sound.ts';
import { aiLevel, chat, connected, finding, game, isHost, me, myId, openBox, room, rooms, say, SHELF, shelfCount, shelfPage, shelfSort, toast, trouble } from '../state.ts';
import { PLAYER_COLORS, seatColor } from '../three/util.ts';
import { Room, spotOf, Actions, SidePanel, seatNote } from './play.tsx';
import { Dock } from './dock.tsx';
import { Manual } from './manual.tsx';
import { isNarrow, theStage, useInset } from './stage-link.ts';

export const resultReady = signal(false);
const muted = signal(isMuted());
const chatOpen = signal(false);

export function App() {
  const r = room.value;
  return (
    <>
      {!r ? <Home /> : <><TopBar />{r.phase === 'lobby' && <Lobby />}{r.phase === 'select' && <Select />}{r.phase === 'play' && <Play />}</>}
      {openBox.value && <BoxPanel key={openBox.value} g={gameInfo(openBox.value)!} />}
      {r && chatOpen.value && <Chat />}
      {toast.value && <div class="toast" role="status" key={toast.value.id}>{toast.value.text}</div>}
      {trouble.value && <div class="trouble" role="alert"><p>{trouble.value}</p><button class="btn red" onClick={() => location.reload()}>새로고침</button><button class="btn" onClick={() => (trouble.value = '')}>닫기</button></div>}
      {finding.value && !toast.value && <div class="toast" role="status">{finding.value}</div>}
      {!connected.value && <div class="toast" role="status">{P2P ? '방에 다시 연결하고 있어요…' : '서버에 연결하고 있어요…'}</div>}
    </>
  );
}

// ── 첫 화면 ────────────────────────────────────
const codeFromLink = () => (/^#[A-Za-z0-9]{5}$/.test(location.hash) ? location.hash.slice(1).toUpperCase() : '');
function Home() {
  const ref = useInset<HTMLElement>('left', 'bottom');
  const [tab, setTab] = useState<'' | 'make' | 'code' | 'find'>(codeFromLink() ? 'code' : '');
  const [name, setName] = useState(savedName());
  const go = (f: () => void) => {
    const n = name.trim() || '손님';
    saveName(n); send({ t: 'rename', name: n }); f();
  };
  return (
    <main class="home" ref={ref}>
      <h1>보드게임방</h1>
      {tab === '' && <p class="lead">책장에서 하나 골라 테이블에 둘러앉아요. 친구가 없으면 AI가 앉아 줘요.</p>}
      <label class="field" for="name"><span>닉네임</span>
        <input id="name" value={name} maxLength={10} placeholder="손님" autocomplete="off" onInput={(e) => setName(e.currentTarget.value)} />
      </label>
      {tab === '' && (
        <nav class="stack">
          <button class="btn red big" onClick={() => setTab('make')}>방 만들기</button>
          <button class="btn blue big" onClick={() => setTab('code')}>코드로 참가</button>
          <button class="btn white big" onClick={() => { setTab('find'); send({ t: 'list' }); }}>온라인으로 찾기</button>
        </nav>
      )}
      {tab === 'make' && <Make go={go} />}
      {tab === 'code' && <Join go={go} />}
      {tab === 'find' && <Find go={go} />}
      {tab !== '' && <button class="link" onClick={() => setTab('')}>뒤로</button>}
      {DEMO && <p class="fine">혼자 해보는 체험판이에요. 친구와 함께하려면 인터넷에 올린 버전이 필요해요.</p>}
    </main>
  );
}
type Go = { go: (f: () => void) => void };
function Make({ go }: Go) {
  const [title, setTitle] = useState(''), [pub, setPub] = useState(false);
  return (
    <form class="stack" onSubmit={(e) => { e.preventDefault(); go(() => send({ t: 'create', title, isPublic: pub })); }}>
      <label class="field" for="title"><span>방 이름</span><input id="title" value={title} maxLength={20} placeholder="비워 두면 알아서 지어요" autocomplete="off" onInput={(e) => setTitle(e.currentTarget.value)} /></label>
      <Seg value={pub} onChange={setPub} options={[[false, '비공개 방'], [true, '공개 방']]} />
      <p class="fine">{pub ? '누구나 온라인 목록에서 보고 들어올 수 있어요.' : '코드를 아는 사람만 들어올 수 있어요.'}</p>
      <button class="btn red big">만들기</button>
    </form>
  );
}
function Join({ go }: Go) {
  const [code, setCode] = useState(codeFromLink());
  return (
    <form class="stack" onSubmit={(e) => { e.preventDefault(); go(() => send({ t: 'join', code })); }}>
      <label class="field" for="code"><span>방 코드</span>
        <input id="code" class="code" value={code} maxLength={5} placeholder="다섯 글자" autocomplete="off" autocapitalize="characters" spellcheck={false} onInput={(e) => setCode(e.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
      </label>
      <button class="btn red big" disabled={code.length < 5}>들어가기</button>
      <p class="fine">공개 방과 비공개 방 모두 코드로 들어갈 수 있어요.</p>
    </form>
  );
}
const STATUS: Record<Phase, string> = { lobby: '기다리는 중', select: '게임 중', play: '게임 중' };
function Find({ go }: Go) {
  useEffect(() => { const t = setInterval(() => send({ t: 'list' }), 3000); return () => clearInterval(t); }, []);
  const list = rooms.value;
  if (!list?.length) return <p class="empty">{list ? '지금 열려 있는 공개 방이 없어요. 먼저 하나 만들어 볼까요?' : '방을 찾고 있어요…'}</p>;
  return (
    <ul class="rooms">
      {list.map((x) => (
        <li key={x.code}><button onClick={() => go(() => send({ t: 'join', code: x.code }))}>
          <b>{x.title}</b><span class={`chip ${x.phase === 'lobby' ? 'ok' : ''}`}>{STATUS[x.phase]}</span>
          <small>{x.host} · {x.players}명 · {x.game ?? (x.phase === 'select' ? '게임 고르는 중' : '바로 참가 가능')}{x.phase !== 'lobby' && ' · 관전으로 입장'}</small>
        </button></li>
      ))}
    </ul>
  );
}

// ── 공통 ──────────────────────────────────────
function Seg<T>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label?: string }) {
  return <div class="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>;
}
const Dot = ({ c }: { c: number | string }) => <i class="dot" style={{ background: typeof c === 'string' ? c : PLAYER_COLORS[c] }} />;
function copyInvite() {
  const code = room.value!.code, text = DEMO ? code : `${location.origin}${location.pathname}#${code}`;
  // 휴대폰·아이패드에서는 이 화면을 떠나지 않고 바로 보낼 수 있는 공유 창을 연다. 방장이 다른 앱으로 넘어가면 방이 멈추기 때문이다
  if (!DEMO && matchMedia('(pointer: coarse)').matches && navigator.share) { navigator.share({ title: '보드게임방', text: `보드게임방 초대! 방 코드 ${code}`, url: text }).catch((e) => { if (e.name !== 'AbortError') copy(); }); return; }
  copy();
  function copy() { navigator.clipboard?.writeText(text).then(() => say(DEMO ? '코드를 복사했어요.' : '초대 링크를 복사했어요. 친구에게 보내 주세요.'), () => say(`방 코드: ${code}`)); }
}
const unread = signal(0);
let seen = 0;
function TopBar() {
  const r = room.value!, ref = useInset<HTMLElement>('top'), [menu, setMenu] = useState(false);
  const lines = chat.value.filter((c) => !c.system);
  const last = lines.length ? lines[lines.length - 1].id : 0;
  useEffect(() => { if (chatOpen.value) { seen = last; unread.value = 0; } else unread.value = lines.filter((l) => l.id > seen).length; }, [last, chatOpen.value]);
  const g = game.value;
  return (
    <header class="bar" ref={ref}>
      <div class="bar-title"><b>{g ? gameInfo(g.id)!.name : r.title}</b>
        <button class="chip code" onClick={copyInvite} title="초대 링크 복사">코드 {r.code}</button></div>
      <div class="bar-tools">
        {r.phase === 'play' && !openBox.value && <div class="seg small views" role="group" aria-label="시점">
          <button onClick={() => theStage().setView('seat')}>내 자리</button><button onClick={() => theStage().setView('top')}>위에서</button><button onClick={() => theStage().setView('side')}>낮게</button></div>}
        {g && <button class="tool" onClick={() => (openBox.value = openBox.value ? null : g.id)}>규칙</button>}
        {!DEMO && <button class="tool" aria-expanded={chatOpen.value} onClick={() => (chatOpen.value = !chatOpen.value)}>채팅{unread.value > 0 && <em>{unread.value}</em>}</button>}
        <button class="tool" aria-expanded={menu} onClick={() => setMenu(!menu)}>메뉴</button>
        {menu && <div class="menu" onClick={() => setMenu(false)}>
          <button onClick={() => { setMuted(!muted.value); muted.value = isMuted(); }}>소리 {muted.value ? '켜기' : '끄기'}</button>
          {isHost.value && r.phase === 'play' && <button onClick={() => send({ t: 'phase', phase: 'select' })}>게임 그만하고 책장으로</button>}
          {isHost.value && r.phase === 'select' && <button onClick={() => send({ t: 'phase', phase: 'lobby' })}>대기실로 돌아가기</button>}
          <button class="danger" onClick={() => send({ t: 'leave' })}>방 나가기</button>
        </div>}
      </div>
    </header>
  );
}
function Chat() {
  const [text, setText] = useState(''), end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [chat.value.length]);
  return (
    <aside class="chat" aria-label="채팅">
      <div class="lines">{chat.value.map((c) => <p key={c.id} class={c.system ? 'sys' : ''}>{!c.system && <><Dot c={c.color} /><b>{c.from}</b> </>}{c.text}</p>)}<div ref={end} /></div>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ t: 'chat', text }); setText(''); }}>
        <input id="chat" aria-label="메시지" value={text} maxLength={120} placeholder="메시지 보내기" autocomplete="off" onInput={(e) => setText(e.currentTarget.value)} /><button class="btn blue">전송</button>
      </form>
    </aside>
  );
}

// ── 1단계: 방 ───────────────────────────────────
function MemberRow({ m }: { m: Member }) {
  const r = room.value!, host = m.id === r.hostId;
  return (
    <li><Dot c={m.color} /><b>{m.name}</b>
      <small>{[host && '방장', m.id === myId.value && '나', m.spectator && '관전', !m.online && '연결 끊김'].filter(Boolean).join(' · ')}</small>
      {isHost.value && m.id !== myId.value && <button class="link" onClick={() => send({ t: 'kick', id: m.id })}>{m.bot ? '빼기' : '내보내기'}</button>}
    </li>
  );
}
function Lobby() {
  const r = room.value!, ref = useInset<HTMLElement>('right', 'bottom'), n = r.members.length;
  return (
    <aside class="panel" ref={ref}>
      <div class="invite"><span>방 코드</span><strong>{r.code}</strong><button class="btn white" onClick={copyInvite}>{DEMO ? '코드 복사' : '친구 초대하기'}</button></div>
      {P2P && isHost.value && <p class="fine">이 화면이 방을 열어 두고 있어요. 다른 앱으로 넘어가면 방이 멈추고, 돌아오면 이어져요. 친구에게 코드를 보낸 뒤 꼭 돌아와 주세요.</p>}
      {isHost.value ? <Seg label="방 공개 여부" value={r.isPublic} onChange={(v) => send({ t: 'setPublic', isPublic: v })} options={[[false, '비공개'], [true, '공개']]} /> : <p class="fine">{r.isPublic ? '공개 방' : '비공개 방'}이에요.</p>}
      <h2>모인 사람 <span>{n}/8</span></h2>
      <ul class="members">{r.members.map((m) => <MemberRow key={m.id} m={m} />)}</ul>
      {isHost.value ? <div class="stack">
        <button class="btn white" disabled={n >= 8} onClick={() => send({ t: 'addBot' })}>AI 추가하기</button>
        <button class="btn red big" disabled={n < 2} onClick={() => send({ t: 'phase', phase: 'select' })}>{n < 2 ? '2명부터 시작할 수 있어요' : '게임 고르러 가기'}</button>
      </div> : <p class="wait">방장이 게임을 고르러 갈 때까지 기다려요.</p>}
    </aside>
  );
}

// ── 2단계: 책장 ──────────────────────────────────
function Select() {
  const r = room.value!, top = useInset<HTMLDivElement>('top'), side = useInset<HTMLElement>('right', 'bottom');
  const n = Math.max(2, r.members.filter((m) => !m.spectator).length), c = shelfCount.value, pages = Math.ceil(CATALOG.filter((g) => fits(g, c)).length / SHELF);
  const recs = Object.entries(r.suggestions).sort((a, b) => b[1].length - a[1].length);
  const name = (id: string) => r.members.find((m) => m.id === id)?.name ?? '';
  return (
    <>
      <div class="counts" ref={top}>
        <Seg label="몇 명이서 할까요" value={c} onChange={(v) => { shelfCount.value = v; shelfPage.value = 0; }} options={Array.from({ length: n - 1 }, (_, i) => n - i).map((k) => [k, k === n ? `${k}명 모두` : `${k}명`])} />
        <Seg<ShelfSort> label="정렬" value={shelfSort.value} onChange={(v) => { shelfSort.value = v; shelfPage.value = 0; saveSort(v); }} options={[['popular', '인기순'], ['name', '가나다순']]} />
        {pages > 1 && <Seg label="책장 넘기기" value={Math.min(shelfPage.value, pages - 1)} onChange={(v) => { shelfPage.value = v; }} options={Array.from({ length: pages }, (_, i) => [i, `책장 ${i + 1}`])} />}
      </div>
      <aside class="panel slim" ref={side}>
        <h2>{c === n ? `${n}명이 함께하는 게임` : `${c}명만 앉는 게임`} <span>{CATALOG.filter((g) => fits(g, c)).length}</span></h2>
        <p class="fine">{c === n ? '상자를 누르면 꺼내서 돌려볼 수 있어요.' : `나머지 ${n - c}명은 구경해요.`}</p>
        {recs.length > 0 && <ul class="recs">{recs.map(([id, who]) => <li key={id}><button onClick={() => (openBox.value = id)}><b>{gameInfo(id)!.name}</b><small>{who.map(name).join(', ')}님 추천</small></button></li>)}</ul>}
        <p class="wait">{me.value?.spectator ? '이번 판은 구경하고, 다음 게임부터 함께해요.' : isHost.value ? (recs.length ? '추천을 보고 골라 주세요.' : '방장이 고르면 바로 시작해요.') : '하고 싶은 게임을 방장에게 추천해 보세요.'}</p>
      </aside>
    </>
  );
}
/** AI 실력을 고를 수 있는 게임 */
const SMART = ['chess', 'janggi', 'baduk'];
aiLevel.value = savedLevel();
const setLevel = (n: number) => { aiLevel.value = n; saveLevel(n); };
function BoxPanel({ g }: { g: GameInfo }) {
  const r = room.value, ref = useRef<HTMLElement>(null);
  const picking = r?.phase === 'select', [tall, setTall] = useState(false);
  const players = r?.members.filter((m) => !m.spectator) ?? [];
  // 자리가 모자라면 사람 먼저 앉힌다
  const [seated, setSeated] = useState<string[]>(() => {
    const want = Math.min(g.max, Math.max(g.min, Math.min(shelfCount.value, players.length)));
    return [...players].sort((a, b) => +(b.id === myId.value) - +(a.id === myId.value) || +a.bot - +b.bot).slice(0, want).map((m) => m.id);
  });
  const here = seated.filter((id) => players.some((p) => p.id === id));
  useEffect(() => {
    const place = () => {
      if (!ref.current) return;
      const b = ref.current.getBoundingClientRect(), t = 64;
      if (isNarrow()) theStage().setHandRect(0, t, innerWidth, b.top - t);
      else theStage().setHandRect(0, t, b.left, innerHeight - t);
    };
    place();
    const ro = new ResizeObserver(place); ro.observe(ref.current!); addEventListener('resize', place);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') openBox.value = null; };
    addEventListener('keydown', esc);
    ref.current!.focus({ preventScroll: true });
    return () => { ro.disconnect(); removeEventListener('resize', place); removeEventListener('keydown', esc); };
  }, []);
  const smart = SMART.includes(g.id) && picking && isHost.value && players.some((p) => p.bot && here.includes(p.id));
  const mineRec = r?.suggestions[g.id]?.includes(myId.value);
  const ok = fits(g, here.length);
  return (
    <section class={`panel boxinfo ${tall ? 'tall' : ''}`} ref={ref} tabIndex={-1} role="dialog" aria-label={g.name}>
      <div class="scroll">
        <button class="grow" onClick={() => setTall(!tall)}>{tall ? '상자 보기' : '설명 크게'}</button>
        <h1>{g.name}</h1>
        <p class="lead">{g.blurb}</p>
        {g.like && <p class="like"><b>{g.like.slice(0, -1)} 방식</b> {g.like} 좋아한다면 잘 맞아요</p>}
        <dl><div><dt>인원</dt><dd>{rangeText(g)}</dd></div><div><dt>난이도</dt><dd><span class="pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <i class={i <= g.level ? 'on' : ''} />)}</span>{LEVELS[g.level]}</dd></div><div><dt>시간</dt><dd>{g.minutes}</dd></div><div><dt>종류</dt><dd>{g.genre}</dd></div></dl>
        {picking && isHost.value && <>
          <h2>누가 앉을까요 <span>{here.length}/{g.max}</span></h2>
          <div class="pick">{players.map((m) => { const on = here.includes(m.id); return <button aria-pressed={on} onClick={() => setSeated(on ? here.filter((x) => x !== m.id) : [...here, m.id])}><Dot c={m.color} />{m.name}</button>; })}</div>
          {smart && <><h2>AI 실력</h2><div class="seg small" role="group" aria-label="AI 실력">{['쉬움', '보통', '어려움'].map((x, i) => <button aria-pressed={aiLevel.value === i} onClick={() => setLevel(i)}>{x}</button>)}</div></>}
        </>}
        <Manual g={g} />
      </div>
      <footer>
        {picking && isHost.value && <button class="btn red big" disabled={!ok} onClick={() => send({ t: 'start', game: g.id, players: here, level: aiLevel.value })}>{ok ? `${here.length}명이서 시작하기` : here.length < g.min ? `${g.min}명부터 할 수 있어요` : `${g.max}명까지만 앉을 수 있어요`}</button>}
        {picking && !isHost.value && !me.value?.spectator && <button class={`btn big ${mineRec ? 'white' : 'red'}`} onClick={() => send({ t: 'suggest', game: g.id })}>{mineRec ? '추천 취소' : '이 게임 추천하기'}</button>}
        <button class="btn white" onClick={() => (openBox.value = null)}>{picking ? '책장에 꽂기' : '닫기'}</button>
      </footer>
    </section>
  );
}
// ── 3단계: 플레이 ─────────────────────────────────
function Play() {
  const g = game.value!, strip = useInset<HTMLUListElement>('top');
  // 이름표가 넘치면 지금 차례인 사람이 보이게 민다
  useEffect(() => { const ul = strip.current, li = ul?.querySelector<HTMLElement>('.now'); if (ul && li && ul.scrollWidth > ul.clientWidth + 2) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: 'smooth' }); }, [g.actors[0]]);
  return (
    <>
      <ul class="strip" ref={strip}>{g.seats.map((s, i) => <li key={i} class={g.actors.includes(i) ? 'now' : ''}><Dot c={seatColor(g, i)} /><b>{s.name}</b><small>{seatNote(g, i)}</small></li>)}</ul>
      {!openBox.value && <Dock key={g.session} g={g} />}
      {g.id === 'yacht' && <SidePanel g={g} />}
      {!openBox.value && (resultReady.value && g.result ? <ResultCard /> : <Actions g={g} />)}
    </>
  );
}
function ResultCard() {
  const g = game.value!, res = g.result!, w = res.winners, r = room.value!;
  const title = !w.length ? '무승부!' : g.mySeat !== null && w.includes(g.mySeat) ? '이겼어요!' : `${w.map((i) => g.seats[i].name).join(', ')} 승리!`;
  const again = g.seats.map((s) => s.id).filter((id) => r.members.some((m) => m.id === id));
  return (
    <section class={`result aside ${spotOf(g.id)}`} role="dialog" aria-label="결과">
      <Room key={g.id} id={g.id} />
      <h1>{title}</h1>
      <ul>{g.seats.map((s, i) => <li class={w.includes(i) ? 'win' : ''}><Dot c={seatColor(g, i)} /><b>{s.name}</b><span>{res.notes?.[i] ?? (w.includes(i) ? '승리' : '')}</span></li>)}</ul>
      {isHost.value ? <div class="row"><button class="btn white big" onClick={() => send({ t: 'phase', phase: 'select' })}>다른 게임 고르기</button>
        {fits(gameInfo(g.id)!, again.length) && <button class="btn red big" onClick={() => send({ t: 'start', game: g.id, players: again, level: g.level })}>한 판 더</button>}</div>
        : <p class="wait">방장이 다음 게임을 고르고 있어요.</p>}
    </section>
  );
}
