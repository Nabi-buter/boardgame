/** 3단계: 플레이 화면과 결과 창 */
import { useEffect } from 'preact/hooks';
import { fits, gameInfo } from '../../shared/catalog.ts';
import { send } from '../net.ts';
import { game, isHost, openBox, resultReady, room } from '../state.ts';
import { seatColor } from '../three/util.ts';
import { Dock } from './dock.tsx';
import { Dot } from './dot.tsx';
import { Actions, Room, SidePanel, seatNote, spotOf } from './play.tsx';
import { useInset } from './stage-link.ts';

export function Play() {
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
