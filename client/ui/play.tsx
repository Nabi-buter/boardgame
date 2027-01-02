import { useEffect, useState } from 'preact/hooks';
import type { GameSnapshot } from '../../shared/protocol.ts';
import { countOf } from '../../shared/games/grid.ts';
import { higher, totalDice } from '../../shared/games/liar.ts';
import type { LiarState } from '../../shared/games/liar.ts';
import { SUITS, playable } from '../../shared/games/onecard.ts';
import type { OneCardView } from '../../shared/games/onecard.ts';
import type { SnakesState } from '../../shared/games/snakes.ts';
import { CATS, scoreFor, total, upper } from '../../shared/games/yacht.ts';
import type { YachtState } from '../../shared/games/yacht.ts';
import { send } from '../net.ts';
import { busy, myTurn, omokGhost, sel, sevenCard, yachtKeep } from '../state.ts';
import { PIPS } from '../three/covers.ts';
import { PROMPTS, TourInfo, WestInfo, note } from './prompts.tsx';
import { useInset, useRoom } from './stage-link.ts';

const act = (action: unknown) => send({ t: 'act', action });
type G = { g: GameSnapshot };

/** 이름 옆에 붙는 짧은 상태 */
export function seatNote(g: GameSnapshot, i: number): string {
  const v = g.view, n = note(g, i);
  if (n !== null) return n;
  switch (g.id) {
    case 'yacht': return `${total(v.sheets[i])}점`;
    case 'liar': return v.counts[i] ? `주사위 ${v.counts[i]}` : '탈락';
    case 'onecard': return v.busted[i] ? '파산' : `${v.counts[i]}장`;
    case 'snakes': return v.pos[i] ? `${v.pos[i]}번` : '출발';
    case 'connect4': return i ? '노랑' : '빨강';
    case 'reversi': return `${i ? '백' : '흑'} ${countOf(v, i)}`;
    default: return i ? '백' : '흑';
  }
}

// 창의 자리: 왼쪽은 정보(도움·기록), 오른쪽은 할 일과 버튼, 아래는 내가 누른 카드나 칸의 정보
/** 판을 쓰는 게임. 나머지는 손에 패를 들어서, 세로 화면에서는 할 일을 오른쪽 아래 빈 바닥에 둔다 */
const BOARD = new Set(['chess', 'janggi', 'baduk', 'omok', 'connect4', 'reversi', 'fence', 'ice', 'snakes', 'yut', 'flick', 'climb', 'castle', 'realm', 'mosaic', 'tour', 'yacht', 'nope', 'line', 'mancala', 'star', 'sea', 'blackjack']);
export const spotOf = (id: string) => (BOARD.has(id) ? id : `hand ${id}`);
/** 누른 카드의 설명이 아래에 뜨는 게임 */
const CARD = new Set(['west', 'letter', 'snack', 'herd', 'lobo', 'gems', 'dig', 'kaiju', 'rail']);
function picked(g: GameSnapshot): boolean {
  const s = sel.value; if (!s || !CARD.has(g.id) || s.info) return false;
  return g.id === 'kaiju' ? g.view.market.includes(s.id) : g.id === 'rail' ? s.route !== undefined : true;
}
export function Room({ id }: { id: string }) {
  const board = BOARD.has(id);
  useRoom(board ? { top: Math.min(id === 'yacht' ? 190 : 250, innerHeight * 0.3) } : {}, id === 'tour' ? { top: 170 } : id === 'yacht' ? { top: 120 } : board || id === 'paper' ? {} : { bottom: 150 }, CARD.has(id) ? { bottom: 92 } : {});
  return null;
}
export function Actions({ g }: G) {
  const info = sel.value?.info === undefined ? null : g.id === 'tour' ? <TourInfo v={g.view} g={g} /> : g.id === 'west' ? <WestInfo v={g.view} g={g} /> : null;
  return <><Room key={g.id} id={g.id} />{picked(g) ? <Bar g={g} /> : <SideBox key={`${g.id}${broad(g)}`} g={g} wide={broad(g)} />}{info && <div class="actions info">{info}</div>}</>;
}
/** 고를 것이 많아서 세로 화면에서는 아래를 넓게 쓰는 때 */
const broad = (g: GameSnapshot) => g.id === 'paper' || (g.actors.includes(g.mySeat!) && (g.id === 'clue' ? !!sel.value?.final || g.view.phase === 'ask' : g.id === 'bugs' && (sel.value?.card !== undefined || g.view.phase === 'pass')));
function SideBox({ g, wide }: G & { wide: boolean }) { return <aside class={`side ${spotOf(g.id)} ${wide ? 'broad' : ''}`} ref={useInset<HTMLElement>(null, wide ? 'bottom' : null, BOARD.has(g.id) ? null : 'bottom')} aria-label="내가 할 일"><Prompt g={g} /></aside>; }
function Bar({ g }: G) { return <div class={`actions picked ${g.id}`} ref={useInset<HTMLDivElement>('bottom')}><Prompt g={g} /></div>; }
function Prompt({ g }: G) {
  const mine = myTurn.value, New = PROMPTS[g.id], now = g.actors[0];
  if (New) return <New g={g} v={g.view} mine={mine} />;
  if (g.id === 'liar') return <Liar g={g} />;
  if (mine) return <Mine g={g} />;
  return <p class="turn">{g.id === 'onecard' && g.view.attack > 0 ? `공격 ${g.view.attack}장! ` : ''}{now !== undefined && `${g.seats[now].name}님 차례`}{g.mySeat === null && ' · 관전 중'}</p>;
}
function Mine({ g }: G) {
  switch (g.id) {
    case 'yacht': return <Yacht v={g.view} />;
    case 'snakes': return <><p class="turn">내 차례{(g.view as SnakesState).last?.seat === g.mySeat && (g.view as SnakesState).last?.roll === 6 ? ' · 6이 나와서 한 번 더!' : ''}</p><button class="btn red big" disabled={busy.value} onClick={() => act({ t: 'roll' })}>주사위 굴리기</button></>;
    case 'onecard': return <OneCard v={g.view} />;
    case 'omok': return omokGhost.value !== null && matchMedia('(pointer: coarse)').matches
      ? <button class="btn red big" onClick={() => act({ cell: omokGhost.value })}>여기에 놓기</button> : <p class="turn">내 차례 · {g.mySeat ? '백돌' : '흑돌'}을 놓을 자리를 눌러 주세요</p>;
    case 'connect4': return <p class="turn">내 차례 · 칩을 떨어뜨릴 줄을 눌러 주세요</p>;
    default: return <p class="turn">내 차례 · {g.view.passed === 1 - g.mySeat! ? '상대가 둘 곳이 없어 한 번 더 둬요' : '노란 점이 있는 칸에 놓을 수 있어요'}</p>;
  }
}

// ── 요트 ─────────────────────────────────────
function Yacht({ v }: { v: YachtState }) {
  const left = 3 - v.rolls, all = yachtKeep.value.every(Boolean);
  if (v.rolls === 0) return <><p class="turn">내 차례</p><button class="btn red big" disabled={busy.value} onClick={() => act({ t: 'roll', keep: yachtKeep.value })}>주사위 굴리기</button></>;
  if (!left) return <p class="turn">점수판에서 채울 칸을 골라 주세요</p>;
  return <><p class="turn">남길 주사위를 누르거나, 점수판에서 칸을 골라요</p><button class="btn red big" disabled={busy.value || all} onClick={() => act({ t: 'roll', keep: yachtKeep.value })}>{all ? '모두 고정했어요' : `나머지 굴리기 (${left}번 남음)`}</button></>;
}
export function SidePanel({ g }: G) {
  const ref = useInset<HTMLElement>('right', 'bottom'), v = g.view as YachtState;
  const can = myTurn.value && v.rolls > 0 && !busy.value;
  // 내 줄을 맨 앞에
  const order = g.seats.map((_, i) => i);
  if (g.mySeat !== null) order.unshift(...order.splice(g.mySeat, 1));
  const [short, setShort] = useState(false);
  return (
    <aside class={`sheet ${short ? 'short' : ''}`} ref={ref} aria-label="점수판">
      <button class="grab" onClick={() => setShort(!short)}>{short ? '점수판 펼치기' : '점수판 접기'}</button>
      <div class="sheet-scroll"><table>
        <thead><tr><th>족보</th>{order.map((i) => <th class={g.actors.includes(i) ? 'now' : ''}>{g.seats[i].name}</th>)}</tr></thead>
        <tbody>
          {CATS.map((c, k) => <>
            <tr key={c.key}><th scope="row">{c.name}<small>{c.hint}</small></th>
              {order.map((i) => { const s = v.sheets[i][k]; return <td>{s !== null ? <b>{s}</b> : can && i === g.mySeat ? <button onClick={() => act({ t: 'score', cat: k })} aria-label={`${c.name}에 ${scoreFor(v.dice, k)}점 적기`}>{scoreFor(v.dice, k)}</button> : ''}</td>; })}</tr>
            {k === 5 && <tr class="sub"><th scope="row">보너스 +35<small>위 합계 63점 이상</small></th>{order.map((i) => <td>{upper(v.sheets[i])}/63</td>)}</tr>}
          </>)}
        </tbody>
        <tfoot><tr><th scope="row">총점</th>{order.map((i) => <td>{total(v.sheets[i])}</td>)}</tr></tfoot>
      </table></div>
    </aside>
  );
}

// ── 라이어 다이스 ────────────────────────────────
export const Face = ({ n }: { n: number }) => <svg class="face" viewBox="-50 -50 100 100" role="img" aria-label={`${n}`}><rect x="-46" y="-46" width="92" height="92" rx="18" />{PIPS[n].map(([x, y]) => <circle cx={x * 26} cy={y * 26} r="10" />)}</svg>;
function Liar({ g }: G) {
  const v = g.view as LiarState, max = totalDice(v), who = (i: number) => g.seats[i].name;
  const [face, setFace] = useState(2), [count, setCount] = useState(1);
  // 새로 불릴 때마다 부를 수 있는 가장 낮은 값에서 시작
  useEffect(() => {
    if (!v.bid) { setFace(2); setCount(Math.max(1, Math.round(max / 4))); return; }
    const up = v.bid.face < 6;
    setFace(up ? v.bid.face + 1 : 6); setCount(Math.min(max, up ? v.bid.count : v.bid.count + 1));
  }, [v.round, v.bid?.count, v.bid?.face]);
  if (v.reveal) {
    const { bid, actual, loser, caller } = v.reveal;
    return <>
      <p class="turn">{who(caller)}님이 라이어! <Face n={bid.face} /> {bid.count}개라고 했는데 실제로는 {actual}개.<br />{who(loser)}님이 주사위 1개를 잃어요.</p>
      {myTurn.value && <button class="btn red big" onClick={() => act({ t: 'next' })}>다음 라운드</button>}
    </>;
  }
  const ok = higher({ count, face }, v.bid) && count <= max;
  return <>
    <p class="turn">{v.bid ? <>{who(v.bid.seat)}: <Face n={v.bid.face} /> <b>{v.bid.count}개</b> 이상</> : '첫 번째로 부를 차례'} <small>전체 {max}개</small>{!myTurn.value && g.actors.length > 0 && <> · {who(g.actors[0])}님 차례</>}</p>
    {myTurn.value && <div class="bid">
      <div class="faces" role="group" aria-label="눈">{[2, 3, 4, 5, 6].map((f) => <button aria-pressed={f === face} onClick={() => setFace(f)}><Face n={f} /></button>)}</div>
      <div class="step"><button aria-label="하나 줄이기" onClick={() => setCount(Math.max(1, count - 1))}>−</button><output>{count}개</output><button aria-label="하나 늘리기" onClick={() => setCount(Math.min(max, count + 1))}>+</button></div>
      <button class="btn blue" disabled={!ok} onClick={() => act({ t: 'bid', count, face })}>{ok ? '부르기' : '더 높게'}</button>
      {v.bid && <button class="btn red" onClick={() => act({ t: 'liar' })}>라이어!</button>}
    </div>}
  </>;
}

// ── 원카드 ────────────────────────────────────
function OneCard({ v }: { v: OneCardView }) {
  if (sevenCard.value !== null) return <><p class="turn">어떤 무늬로 바꿀까요?</p><div class="suits">{SUITS.map((s, i) => <button class={i === 1 || i === 2 ? 'r' : ''} aria-label={['스페이드', '하트', '다이아', '클로버'][i]} onClick={() => { act({ t: 'play', card: sevenCard.value, suit: i }); sevenCard.value = null; }}>{s + '\uFE0E'}</button>)}<button class="no" onClick={() => (sevenCard.value = null)}>취소</button></div></>;
  const can = v.hand.some((c) => playable(c, v));
  return <><p class="turn">{v.attack ? `공격 ${v.attack}장! ` : ''}{can ? '낼 카드를 눌러 주세요' : '낼 카드가 없어요'}{!v.attack && v.suit >= 0 ? ` · 지금 무늬 ${SUITS[v.suit]}\uFE0E` : ''}</p>
    <button class={`btn ${can ? 'white' : 'red big'}`} onClick={() => act({ t: 'draw' })}>{v.attack ? `${v.attack}장 먹기` : '한 장 먹기'}</button></>;
}
