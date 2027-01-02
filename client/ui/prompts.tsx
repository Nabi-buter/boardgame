/** 새 게임들의 안내 문구와 버튼 */
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameSnapshot } from '../../shared/protocol.ts';
import { wallError, moves as fenceMoves } from '../../shared/games/fence.ts';
import type { FenceState } from '../../shared/games/fence.ts';
import { rowFor, rowHeads, heads } from '../../shared/games/herd.ts';
import type { HerdView } from '../../shared/games/herd.ts';
import { DEV, left, rate, victims, COST, RES, VERTS, afford, hutOk, pathOk, EDGES, points } from '../../shared/games/isle.ts';
import type { IsleView } from '../../shared/games/isle.ts';
import { counts, goalFor, COURT, aims, mustCountess, targets } from '../../shared/games/letter.ts';
import type { LetterView } from '../../shared/games/letter.ts';
import type { BellView } from '../../shared/games/bell.ts';
import { scoreOf as paperScore, eachMove, placeError, shape } from '../../shared/games/paper.ts';
import type { PaperState } from '../../shared/games/paper.ts';
import { GLASS, rowError } from '../../shared/games/mosaic.ts';
import type { MosaicView } from '../../shared/games/mosaic.ts';
import { bestMove, scoreOf } from '../../shared/games/shapes.ts';
import type { ShapesView } from '../../shared/games/shapes.ts';
import { PICTURES } from '../../shared/games/spot.ts';
import type { SpotView } from '../../shared/games/spot.ts';
import { COUNT } from '../../shared/games/ice.ts';
import type { IceState } from '../../shared/games/ice.ts';
import { SIDE_GOAL, SIDE_ICON, SIDE_NAME, TEAM, bad, needFail } from '../../shared/games/quest.ts';
import type { QuestView, Side } from '../../shared/games/quest.ts';
import { GLASS_HEX, SHARED, paperTurn } from '../three/views/party.ts';
import type { ShapesSel } from '../three/views/party.ts';
import { seatColor } from '../three/util.ts';
import type { MineView } from '../../shared/games/mine.ts';
import { CARDS, HEROES, ROLE_GOAL, ROLE_NAME, STORE, actsAs, answer, canTarget, cardKind, gunRange, needsTarget } from '../../shared/games/west.ts';
import type { WestView } from '../../shared/games/west.ts';
import type { SkullView } from '../../shared/games/pearl.ts';
import { STONES, KEEP, JEWELS, WILD, missing, takeError } from '../../shared/games/gems.ts';
import type { GemsView } from '../../shared/games/gems.ts';
import { COLORS, ROUTES, ROUTE_POINTS, TICKETS, TOWNS, canClaim, linked } from '../../shared/games/rail.ts';
import type { RailView } from '../../shared/games/rail.ts';
import { OPEN, checkPlay, setValue, suggest } from '../../shared/games/runs.ts';
import type { RunsView } from '../../shared/games/runs.ts';
import { DISHES, ROUNDS, dishName, dishOf } from '../../shared/games/snack.ts';
import type { SnackView } from '../../shared/games/snack.ts';
import { BUILD, MAX_ROUNDS, SPACES, buildCost, builds, toll, won } from '../../shared/games/tour.ts';
import type { TourView } from '../../shared/games/tour.ts';
import type { VaultView } from '../../shared/games/vault.ts';
import { FARM, FIELDS, meadow, FEAT_NAME, TILES, openFeats, places, region, worth } from '../../shared/games/castle.ts';
import type { CastleView } from '../../shared/games/castle.ts';
import { LEN, RUNNERS, options, tops } from '../../shared/games/climb.ts';
import type { ClimbState } from '../../shared/games/climb.ts';
import { MOVES, ROLES, canBlock } from '../../shared/games/coup.ts';
import type { CoupView, Move } from '../../shared/games/coup.ts';
import { MONSTERS, POWERS, REFRESH, costOf, inCity, maxRolls } from '../../shared/games/kaiju.ts';
import type { KaijuView } from '../../shared/games/kaiju.ts';
import { DOMINO, LAND, put, second, spots, total as realmTotal } from '../../shared/games/realm.ts';
import type { RealmView } from '../../shared/games/realm.ts';
import { TRAPS, danger, total as ruinsTotal } from '../../shared/games/ruins.ts';
import type { RuinsView } from '../../shared/games/ruins.ts';
import { BUGS, itIs, targets as bugTargets } from '../../shared/games/bugs.ts';
import type { BugsView } from '../../shared/games/bugs.ts';
import { passage, reach, ROOMS, SUSPECTS, WEAPONS, cardOf } from '../../shared/games/clue.ts';
import type { ClueView } from '../../shared/games/clue.ts';
import { HUES, WILD as ANY_HUE, cardName as hueName } from '../../shared/games/colors.ts';
import type { ColorsView } from '../../shared/games/colors.ts';
import { BREAK, FIX, MAP, ROCK, ROUNDS as DIGS, TOOLS, TOOL_ICON, cardName as digName, fixes, isPath } from '../../shared/games/dig.ts';
import type { DigView } from '../../shared/games/dig.ts';
import { LIMIT, after, boom, cardText } from '../../shared/games/lobo.ts';
import type { LoboView } from '../../shared/games/lobo.ts';
import { HANDS, JESTER, RANKS, placeName, playError, rankOf } from '../../shared/games/ranks.ts';
import type { RanksView } from '../../shared/games/ranks.ts';
import { canPut } from '../../shared/games/baduk.ts';
import type { BadukState } from '../../shared/games/baduk.ts';
import { MEN } from '../../shared/games/chess.ts';
import type { ChessState } from '../../shared/games/chess.ts';
import { alive } from '../../shared/games/flick.ts';
import type { FlickState } from '../../shared/games/flick.ts';
import { FORMS, POINT, TILE, points as janggiPoints } from '../../shared/games/janggi.ts';
import type { JanggiState } from '../../shared/games/janggi.ts';
import type { ThiefView } from '../../shared/games/thief.ts';
import { OUT as YUT_OUT, YUT, homeCount, movable, route, stack } from '../../shared/games/yut.ts';
import type { YutState } from '../../shared/games/yut.ts';
import { yutPick } from '../three/views/classic.ts';
import type { FlickSel } from '../three/views/classic.ts';
import { send } from '../net.ts';
import { busy, omokGhost, sel, say } from '../state.ts';
import { iconUrl } from '../three/assets.ts';
import { RAIL_HEX, RES_ICON } from '../three/views/boards.ts';
import { MOVES as GESTURES, WORDS } from '../../shared/games/slap.ts';
import type { SlapView } from '../../shared/games/slap.ts';
import { cardName as hwaName, choice, monthOf, needFor, tally } from '../../shared/games/gostop.ts';
import type { GoView } from '../../shared/games/gostop.ts';
import { CELLS, STAR, streams } from '../../shared/games/line.ts';
import type { LineView } from '../../shared/games/line.ts';
import { sow, store } from '../../shared/games/mancala.ts';
import type { MancalaState } from '../../shared/games/mancala.ts';
import { pain } from '../../shared/games/nope.ts';
import type { NopeView } from '../../shared/games/nope.ts';
import { TWIN, cardName as pirateName, kindOf, leadSuit, SUIT_NAME } from '../../shared/games/pirate.ts';
import type { PirateView } from '../../shared/games/pirate.ts';
import { SHIPS, okFleet, place, randomFleet } from '../../shared/games/sea.ts';
import type { SeaView, Ship } from '../../shared/games/sea.ts';
import { cardText as seqText, goalOf, knife, spotsFor, teamOf, wild } from '../../shared/games/seq.ts';
import type { SeqView } from '../../shared/games/seq.ts';
import { arrived } from '../../shared/games/star.ts';
import type { StarState } from '../../shared/games/star.ts';
import { cardName as trekName, fitsRow, landOf, numOf, worth as trekWorth } from '../../shared/games/trek.ts';
import type { TrekView } from '../../shared/games/trek.ts';
import { HUE, digSpots } from '../three/views/korea.ts';
import type { DigSel } from '../three/views/korea.ts';
import { options as betOptions, potOf } from '../../shared/games/bets.ts';
import type { Bets } from '../../shared/games/bets.ts';
import { MIN as JACKMIN, ROUNDS as JACKR, canDouble, canSplit, count, natural } from '../../shared/games/blackjack.ts';
import type { JackView } from '../../shared/games/blackjack.ts';
import { GOAL as DOMG, spots as domSpots } from '../../shared/games/domino.ts';
import type { DominoView } from '../../shared/games/domino.ts';
import { HANDS as HOLD } from '../../shared/games/holdem.ts';
import type { HoldemView } from '../../shared/games/holdem.ts';
import { HANDS as HULAH, fits as meldFits, hulaName, isMeld, melds, sumOf } from '../../shared/games/hula.ts';
import type { HulaView } from '../../shared/games/hula.ts';
import { HANDS as INDH, numOf as indNum } from '../../shared/games/indian.ts';
import type { IndianView } from '../../shared/games/indian.ts';
import { HANDS as SEOH, mon as seoMon, seotdaHand } from '../../shared/games/seotda.ts';
import type { SeotdaView } from '../../shared/games/seotda.ts';
import { GEM_ICON, ROLE_ICON } from '../three/views/cards.ts';
import { runsDraft, runsMove, sortRack } from '../three/views/tiles.ts';

const act = (action: unknown) => { sel.value = null; send({ t: 'act', action }); };
type P<V> = { g: GameSnapshot; v: V; mine: boolean };
export const Ic = ({ n, s = 30 }: { n: string; s?: number }) => <img class="ic" src={iconUrl(n)} width={s} height={s} alt="" />;
const T = ({ children }: { children: ComponentChildren }) => <p class="turn">{children}</p>;
const Row = ({ children }: { children: ComponentChildren }) => <div class="btns">{children}</div>;
const B = ({ on, k = 'white', off, big, children }: { on: () => void; k?: string; off?: boolean; big?: boolean; children: ComponentChildren }) => <button class={`btn ${k} ${big ? 'big' : ''}`} disabled={off} onClick={on}>{children}</button>;
const wait = (g: GameSnapshot) => (g.actors.length === 0 ? '' : g.actors.length > 1 ? '다른 사람들이 고르는 중이에요' : `${g.seats[g.actors[0]].name}님 차례`) + (g.mySeat === null ? ' · 관전 중' : '');
const josa = (w: string) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');

function Tour({ v, mine, g }: P<TourView>) {
  const i = v.pos[v.turn], x = SPACES[i], me = g.mySeat!, lap = <small>{Math.min(v.round, MAX_ROUNDS)}/{MAX_ROUNDS}바퀴째</small>;
  if (!mine) return <><T>{wait(g)} {lap}</T></>;
  if (v.phase === 'roll') return <><T>{v.stuck[me] ? <>무인도예요. 같은 눈이 나오면 탈출해요 <small>남은 차례 {v.stuck[me]}번</small></> : <>내 차례 · 내 돈 {won(v.cash[me])} {lap}</>}</T><Row><B k="red" big off={busy.value} on={() => act({ t: 'roll' })}>주사위 굴리기</B>{v.stuck[me] > 0 && v.escape[me] > 0 && <B k="blue" big on={() => act({ t: 'out' })}>탈출권 쓰기</B>}</Row></>;
  if (v.phase === 'fly') { const to = sel.value?.to as number | undefined; return <><T>우주여행! 가고 싶은 칸을 판에서 눌러 주세요</T>{to !== undefined && <B k="red" big on={() => act({ t: 'fly', to })}>{SPACES[to].name}{v.owner[to] >= 0 && v.owner[to] !== me ? ` (통행료 ${won(toll(v, to))})` : ''} 가기</B>}</>; }
  if (v.phase === 'free') return <><T><Ic n={x.icon} s={38} /> {x.name} 통행료 {won(toll(v, i))} <small>우대권 {v.free[me]}장</small></T><Row><B k="blue" big on={() => act({ t: 'yes' })}>우대권 쓰기</B><B big on={() => act({ t: 'no' })}>돈으로 내기</B></Row></>;
  if (v.phase === 'build') { const can = builds(v, i); return <><T><Ic n={x.icon} s={38} /> 내 {x.name}에 무엇을 지을까요? <small>내 돈 {won(v.cash[me])} · 지금 통행료 {won(toll(v, i))}</small></T><Row>{can.map((l) => <B k="blue" off={busy.value} on={() => act({ t: 'build', to: l })}>{BUILD[l]} {won(buildCost(i, v.level[i], l))} <small>통행료 {won(x.rent[l])}</small></B>)}<B off={busy.value} on={() => act({ t: 'no' })}>넘어가기</B></Row></>; }
  return <><T><Ic n={x.icon} s={38} /> {x.name}{josa(x.name)} 살까요? <small>내 돈 {won(v.cash[me])} · 통행료 {won(x.rent[0])}{x.rent.length > 1 && `, 호텔을 지으면 ${won(x.rent[4])}`}</small></T><Row><B k="red" big off={busy.value} on={() => act({ t: 'yes' })}>{won(x.price)} 내고 사기</B><B big off={busy.value} on={() => act({ t: 'no' })}>넘어가기</B></Row></>;
}
/** 판의 칸을 눌렀을 때 아래에 뜨는 설명 */
export function TourInfo({ v, g }: { v: TourView; g: GameSnapshot }) {
  const i = sel.value?.info as number | undefined; if (i === undefined) return null;
  const x = SPACES[i], o = v.owner[i], NOTE: Record<string, string> = { start: '지나거나 도착하면 월급 20만 원을 받아요.', island: '세 차례까지 갇혀요. 같은 눈이 나오거나 탈출권이 있으면 바로 나와요.', take: `지금까지 모인 기금 ${won(v.pot)}을 모두 받아요.`, give: '복지 기금으로 15만 원을 내요.', space: '다음 차례에 원하는 칸으로 가요. 우주왕복선 주인에게 20만 원을 내요.', event: '황금 열쇠 카드를 한 장 뽑아요.' };
  return <div class="about"><Ic n={x.icon} s={52} /><p><b>{x.name}</b>{x.price > 0 && ` · ${won(x.price)}`}{x.price > 0 && <small> {o < 0 ? '주인 없음' : `${g.seats[o].name}님 땅 · ${BUILD[v.level[i]]}`}</small>}<br />{x.price === 0 ? NOTE[x.kind] : x.rent.length < 2 ? `통행료 ${won(x.rent[0])}. 건물은 지을 수 없어요.` : `통행료: ${x.rent.map((r, l) => `${BUILD[l]} ${won(r)}`).join(' · ')}`}</p><button class="link" onClick={() => (sel.value = null)}>닫기</button></div>;
}
function Runs({ v, mine, g }: P<RunsView>) {
  const seat = g.mySeat!, d = runsDraft(v), sort = <span class="sorts"><button class="link" onClick={() => sortRack(v.hand, true)}>숫자별 정렬</button><button class="link" onClick={() => sortRack(v.hand, false)}>색깔별 정렬</button><small>타일을 끌면 위아래 원하는 자리로 옮겨져요</small></span>;
  if (!mine) return <><T>{wait(g)}</T>{g.mySeat !== null && sort}</>;
  const laid = d.sets.flat().filter((t) => v.hand.includes(t)).length, err = laid ? checkPlay(v.table, v.hand, v.opened[seat], d.sets) : null, sum = v.opened[seat] ? 0 : d.sets.filter((s) => s.some((t) => v.hand.includes(t))).reduce((a, s) => a + setValue(s), 0);
  return <>
    <T>{d.up.length ? `${d.up.length}장을 들었어요. 새 묶음으로 놓거나, 붙일 묶음을 눌러요` : laid ? (err ?? '좋아요! 확정하면 차례가 끝나요') : '내려놓을 타일을 눌러 주세요'}{!v.opened[seat] && <small> 첫 등록 {sum}/{OPEN}</small>}</T>
    <Row>{d.up.length > 0 && <B k="blue" on={() => runsMove(v, -1)}>새 묶음으로 놓기</B>}{laid > 0 && !d.up.length && <B k="red" off={!!err} on={() => act({ t: 'play', sets: d.sets })}>확정하기</B>}{(laid > 0 || d.up.length > 0 || sel.value) && <B on={() => (sel.value = null)}>되돌리기</B>}{!laid && !d.up.length && <><B k="red" on={() => act({ t: 'draw' })}>{v.pool ? '한 장 가져오고 넘기기' : '넘기기'}</B><Hint v={v} seat={seat} /></>}</Row>{sort}
  </>;
}
function Hint({ v, seat }: { v: RunsView; seat: number }) {
  const [none, set] = useState(false);
  useEffect(() => set(false), [v.tick]);
  return <B off={none} on={() => { const s = suggest({ hand: v.hand, table: v.table, opened: v.opened[seat] }); if (s) sel.value = { sets: s, up: [] }; else set(true); }}>{none ? '낼 것이 없어요' : '힌트'}</B>;
}
function West({ v, mine, g }: P<WestView>) {
  const seat = g.mySeat;
  if (!mine) return <><T>{wait(g)}</T></>;
  if (v.phase === 'draw') { const h = v.heroes[seat!]; return <><T>{h === 14 ? '세 장 가운데 돌려놓을 한 장을 골라요. 나머지 두 장을 가져요' : h === 16 ? '첫 번째 카드를 버린 카드 맨 위에서 가져올까요?' : '첫 번째 카드를 누구에게서 가져올까요?'}</T><Row>
    {h === 14 && v.shop.map((x) => <B on={() => act({ t: 'pick', card: x })}><Ic n={CARDS[cardKind(x)].icon} /> {CARDS[cardKind(x)].name} 돌려놓기</B>)}
    {h === 16 && v.top !== null && <B k="blue" on={() => act({ t: 'draw', from: 0 })}><Ic n={CARDS[cardKind(v.top)].icon} /> {CARDS[cardKind(v.top)].name} 줍기</B>}
    {h === 13 && g.seats.map((s, i) => i !== seat && v.hp[i] > 0 && v.counts[i] > 0 && <B k="blue" on={() => act({ t: 'draw', from: i })}>{s.name}</B>)}
    {h !== 14 && <B on={() => act({ t: 'draw' })}>더미에서 뽑기</B>}</Row></>; }
  const c = sel.value?.card as number | undefined, k = c === undefined ? -1 : cardKind(c), hero = v.heroes[seat!];
  if (v.phase === 'react' && v.pending!.kind === STORE) return <><T>잡화점이에요. 가져갈 카드를 하나 골라요</T><Row>{v.shop.map((x) => <B on={() => act({ t: 'pick', card: x })}><Ic n={CARDS[cardKind(x)].icon} /> {CARDS[cardKind(x)].name}</B>)}</Row></>;
  if (v.phase === 'react') {
    const need = answer(v), n = v.hand.filter((x) => actsAs(hero, cardKind(x), need.kind)).length, ok = n >= need.n, what = CARDS[need.kind].name;
    return <><T>{g.seats[v.pending!.from].name}님의 {CARDS[v.pending!.kind].name} <small>{what} 카드가 {need.n}장 필요해요{hero === 11 ? ' (탕!과 빗나감!을 바꿔 쓸 수 있어요)' : ''}</small></T><Row><B k="blue" big off={!ok} on={() => act({ t: 'shield' })}>{ok ? (need.kind ? `빗나감!${need.n > 1 ? ' 두 장' : ''} 내고 피하기` : '탕! 내기') : `${what} 카드가 ${n ? '모자라요' : '없어요'}`}</B><B k={ok ? 'white' : 'red'} big on={() => act({ t: 'take' })}>맞기 (생명 -1)</B></Row></>;
  }
  if (v.phase === 'discard') return <><T>생명 수만큼만 들고 있을 수 있어요. 버릴 카드를 눌러 주세요 <small>{v.hand.length - v.hp[seat!]}장 더</small></T></>;
  const aim = needsTarget(k) || actsAs(hero, k, 0), at = sel.value?.target as number | undefined, heal = sel.value?.heal as number[] | undefined;
  if (at !== undefined) return <><T><b>{g.seats[at].name}</b>님의 어떤 카드를 {k === 4 ? '빼앗을까요' : '버리게 할까요'}?</T><Row>{v.counts[at] > 0 && <B k="blue" on={() => act({ t: 'play', card: c, target: at })}>손패에서 무작위로</B>}{v.gear[at].map((x) => <B k="blue" on={() => act({ t: 'play', card: c, target: at, pick: x })}><Ic n={CARDS[cardKind(x)].icon} /> {CARDS[cardKind(x)].name}</B>)}<B on={() => (sel.value = null)}>취소</B></Row></>;
  if (heal) return <><T>버릴 카드 두 장을 골라요 <small>생명을 1 회복해요</small></T><Row><B k="red" big off={heal.length !== 2} on={() => act({ t: 'heal', cards: heal })}>버리고 회복하기</B><B on={() => (sel.value = null)}>취소</B></Row></>;
  return <><T>{k < 0 ? <>낼 카드를 누르거나 차례를 마쳐요 <small>{v.gear[seat!].some((x) => CARDS[cardKind(x)].range !== undefined) ? '내 총' : '기본 권총'}의 사거리 {gunRange(v, seat!)}</small></> : <><Ic n={CARDS[k].icon} /> <b>{CARDS[k].name}</b> {aim ? (v.hp.some((_, t) => canTarget(v, seat!, k === 1 ? 0 : k, t)) ? '· 노랗게 빛나는 상대를 눌러 주세요' : '· 지금은 닿는 상대가 없어요') : ''}</>}{k >= 0 && <><br /><small>{k === 1 ? '곡예사 카르멘은 빗나감!을 탕!처럼 쓸 수 있어요.' : CARDS[k].text}</small></>}</T><Row>{k >= 0 && !aim && <B k="red" on={() => act({ t: 'play', card: c })}>{CARDS[k].name} 쓰기</B>}{hero === 17 && k < 0 && v.hp[seat!] < v.max[seat!] && v.hand.length > 1 && <B k="blue" on={() => (sel.value = { heal: [] })}>두 장 버리고 회복</B>}<B on={() => act({ t: 'end' })}>차례 마치기</B></Row></>;
}
/** 정체·인물·장비를 눌렀을 때 아래에 뜨는 설명 */
export function WestInfo({ v, g }: { v: WestView; g: GameSnapshot }) {
  const q = sel.value?.info as { seat: number; k: string } | undefined; if (!q) return null;
  const i = q.seat, r = v.roles[i], h = HEROES[v.heroes[i]], who = i === g.mySeat ? '나' : g.seats[i].name, x = <button class="link" onClick={() => (sel.value = null)}>닫기</button>;
  if (q.k === 'role') return <div class="about">{r && <Ic n={ROLE_ICON(r)} s={52} />}<p><b>{who} · {r ? ROLE_NAME[r] : '정체를 몰라요'}</b><br />{r ? ROLE_GOAL[r] : '보안관만 처음부터 공개돼요. 나머지는 쓰러졌을 때 밝혀져요.'}</p>{x}</div>;
  if (q.k === 'hero') return <div class="about"><Ic n={h.icon} s={52} /><p><b>{who} · {h.name}</b><br />{h.text}</p>{x}</div>;
  const gun = v.gear[i].some((c) => CARDS[cardKind(c)].range !== undefined);
  return <div class="about"><p><b>{who} · 장비</b>{!gun && <><br /><Ic n="gun" s={22} /> 기본 권총: 사거리 1. 총이 없을 때 늘 가지고 있어요.</>}{v.gear[i].map((c) => <><br /><Ic n={CARDS[cardKind(c)].icon} s={22} /> {CARDS[cardKind(c)].name}: {CARDS[cardKind(c)].text.replace(/^(장비|총)\. /, '')}</>)}</p>{x}</div>;
}
const Cost = ({ c }: { c: number[] }) => <span class="cost">{c.flatMap((n, i) => Array.from({ length: n }, () => <Ic n={RES_ICON[i]} s={20} />))}</span>;
function Isle({ v, mine, g }: P<IsleView>) {
  const seat = g.mySeat!, hand = g.mySeat !== null && <div class="res">{RES.map((n, i) => <span title={n} class={v.mine[i] ? '' : 'zero'}><Ic n={RES_ICON[i]} s={30} />{v.mine[i]}</span>)}</div>;
  const [give, setGive] = useState<number | null>(null), mode = sel.value?.mode as string | undefined;
  useEffect(() => setGive(null), [v.tick]);
  const s = (sel.value ?? {}) as { give?: number[]; get?: number[] }, zero = [0, 0, 0, 0, 0], give5 = s.give ?? zero, get5 = s.get ?? zero, tot = (c: number[]) => c.reduce((x, y) => x + y, 0), ready = (k: number) => !v.played && v.cards[k] - v.fresh[k] > 0;
  const say5 = (c: number[]) => c.map((n, i) => n > 0 && <span><Ic n={RES_ICON[i]} s={28} />{n} </span>), pick5 = (key: 'give' | 'get', c: number[], max: number[]) => <div class="btns five">{RES.map((n, i) => <B k={c[i] ? 'blue' : 'white'} off={!max[i]} on={() => (sel.value = { ...sel.value, [key]: c.map((x, k) => (k === i ? (x + 1) % (max[i] + 1) : x)) })}><Ic n={RES_ICON[i]} s={26} /> {c[i] || n}</B>)}</div>;
  if (mine && v.phase === 'toss') return <>{hand}<T>자원이 8개를 넘었어요. {v.toss[seat]}개를 골라 버려요 <small>누를 때마다 하나씩 늘어요 ({tot(give5)}/{v.toss[seat]})</small></T>{pick5('give', give5, v.mine)}<B k="red" big off={tot(give5) !== v.toss[seat]} on={() => act({ t: 'toss', give: give5 })}>버리기</B></>;
  if (v.phase === 'deal' && v.deal) {
    const d = v.deal, me = v.turn === seat;
    if (mine && !me) return <>{hand}<T><b>{g.seats[v.turn].name}</b>님의 제안: {say5(d.give)} 를 줄 테니 {say5(d.get)} 를 달래요</T><Row><B k="blue" big on={() => act({ t: 'yes' })}>바꾸기</B><B big on={() => act({ t: 'no' })}>거절하기</B></Row></>;
    if (mine) return <>{hand}<T>누구와 바꿀까요? {say5(d.give)} → {say5(d.get)}</T><Row>{d.say.map((x, i) => x && <B k="blue" on={() => act({ t: 'with', who: i })}>{g.seats[i].name}님과 바꾸기</B>)}<B on={() => act({ t: 'no' })}>그만두기</B></Row></>;
  }
  if (!mine) return <>{hand}<T>{wait(g)}</T></>;
  const msg: Record<string, string> = { hut: '마을을 지을 모퉁이를 눌러 주세요', path: '길을 놓을 변을 눌러 주세요', house: '도시로 키울 마을을 눌러 주세요', robber: '도둑을 옮길 땅을 눌러 주세요. 그 땅은 자원이 나오지 않아요', free: '공짜 길을 놓을 변을 눌러 주세요' };
  if (v.phase === 'free') return <>{hand}<T>{msg.free} <small>{v.gain}개 남음</small></T><B on={() => act({ t: 'end' })}>그만 놓기</B></>;
  if (v.phase === 'steal') return <>{hand}<T>누구의 자원을 가져올까요?</T><Row>{victims(v, seat).map((i) => <B k="blue" on={() => act({ t: 'steal', who: i })}>{g.seats[i].name} <small>자원 {v.counts[i]}개</small></B>)}</Row></>;
  if (v.phase === 'mono') return <>{hand}<T>독점할 자원을 골라요. 모두가 가진 그 자원을 다 가져와요</T><Row>{RES.map((n, i) => <B on={() => act({ t: 'gain', r: i })}><Ic n={RES_ICON[i]} /> {n}</B>)}</Row></>;
  if (v.phase === 'hut' || v.phase === 'path' || v.phase === 'robber') return <>{hand}<T>{msg[v.phase]}</T></>;
  if (v.phase === 'roll') return <>{hand}<T>내 차례 <small>{points(v, seat) + v.cards[1]}점</small></T><Row><B k="red" big on={() => act({ t: 'roll' })}>주사위 굴리기</B>{ready(0) && <B k="blue" on={() => act({ t: 'play', k: 0 })}>기사 먼저 쓰기</B>}</Row></>;
  if (v.phase === 'gain') return <><T>풍년이에요! 자원을 {v.gain}개 더 골라요</T><Row>{RES.map((n, i) => <B off={!v.bank[i]} on={() => act({ t: 'gain', r: i })}><Ic n={RES_ICON[i]} /> {n}</B>)}</Row></>;
  if (mode === 'trade') return <>{hand}<T>{give === null ? '은행이나 항구에 내놓을 자원을 골라요' : `${RES[give]} ${rate(v, seat, give)}개로 무엇을 받을까요?`}</T><Row>{RES.map((n, i) => (give === null ? v.mine[i] >= rate(v, seat, i) : i !== give && v.bank[i] > 0) && <B on={() => (give === null ? setGive(i) : act({ t: 'trade', give, get: i }))}><Ic n={RES_ICON[i]} /> {n} {give === null && <small>{rate(v, seat, i)}:1</small>}</B>)}<B on={() => { setGive(null); sel.value = null; }}>취소</B></Row></>;
  if (mode === 'offer') return <>{hand}<T>내가 줄 자원 <small>누를 때마다 하나씩 늘어요</small></T>{pick5('give', give5, v.mine)}<T>받고 싶은 자원</T>{pick5('get', get5, give5.map((x) => (x ? 0 : 4)))}<Row><B k="red" off={!tot(give5) || !tot(get5) || get5.some((x, i) => x && give5[i])} on={() => act({ t: 'offer', give: give5, get: get5 })}>모두에게 제안하기</B><B on={() => (sel.value = null)}>취소</B></Row></>;
  if (mode === 'dev') return <>{hand}<T>쓸 발전 카드를 골라요 <small>{v.played ? '이번 차례에는 이미 썼어요' : '한 차례에 한 장, 산 다음 차례부터 쓸 수 있어요'}</small></T><Row>{DEV.map((d, k) => v.cards[k] > 0 && <B k="blue" off={k === 1 || !ready(k)} on={() => act({ t: 'play', k })}>{d.name}{v.cards[k] > 1 ? ` ×${v.cards[k]}` : ''} <small>{d.text}</small></B>)}<B on={() => (sel.value = null)}>취소</B></Row></>;
  if (mode) return <>{hand}<T>{msg[mode]}</T><B on={() => (sel.value = null)}>취소</B></>;
  const go = (m: string) => () => (sel.value = { mode: m });
  return <>{hand}<Row>
    <B k="blue" off={!afford(v.mine, COST.path) || !left(v, seat, 'path') || !EDGES.some((_, e) => pathOk(v, seat, e))} on={go('path')}>길 <Cost c={COST.path} /></B>
    <B k="blue" off={!afford(v.mine, COST.hut) || !left(v, seat, 'hut') || !VERTS.some((_, i) => hutOk(v, seat, i, false))} on={go('hut')}>마을 <Cost c={COST.hut} /></B>
    <B k="blue" off={!afford(v.mine, COST.house) || !left(v, seat, 'house') || !v.huts.some((h) => h.seat === seat && h.lv === 1)} on={go('house')}>도시 <Cost c={COST.house} /></B>
    <B k="blue" off={!afford(v.mine, COST.card) || !v.pile} on={() => act({ t: 'card' })}>발전 카드 <Cost c={COST.card} /></B>
    {v.devs[seat] > 0 && <B on={go('dev')}>내 카드 {v.devs[seat]}</B>}<B off={!v.mine.some((n, i) => n >= rate(v, seat, i))} on={go('trade')}>은행 교환</B><B off={!v.mine.some(Boolean) || v.deals >= 5} on={go('offer')}>사람과 교환</B><B k="red" on={() => act({ t: 'end' })}>차례 마치기</B></Row></>;
}
function Gems({ v, mine, g }: P<GemsView>) {
  if (!mine) return <T>{wait(g)}</T>;
  const s = sel.value as { c?: number[]; id?: number; deck?: number } | null, seat = g.mySeat!, full = v.kept[seat].length >= KEEP;
  if (v.back) return <><T>칩은 10개까지예요. 돌려놓을 칩을 골라 주세요 <small>{v.tokens[seat].reduce((a, b) => a + b, 0) - 10}개 더</small></T><Row>{v.tokens[seat].map((n, i) => n > 0 && <B on={() => act({ t: 'drop', c: i })}><Ic n={GEM_ICON[i]} s={28} /> {n}</B>)}</Row></>;
  if (s?.deck !== undefined) return <><T>{s.deck + 1}단계 더미의 맨 위 카드를 보지 않고 맡아 둘까요? <small>나만 볼 수 있어요</small></T><Row><B k="blue" big off={full || !v.decks[s.deck]} on={() => act({ t: 'blind', tier: s.deck })}>{full ? '세 장까지만 맡을 수 있어요' : v.bank[WILD] ? <>몰래 맡아 두기 <small>+ 황금 1</small></> : '몰래 맡아 두기'}</B><B on={() => (sel.value = null)}>취소</B></Row></>;
  if (s?.id !== undefined) { const p = JEWELS[s.id], lack = missing(v, seat, s.id), ok = lack <= v.tokens[seat][WILD], held = v.kept[seat].includes(s.id); return <><T><Ic n={GEM_ICON[p.color]} s={36} /> {STONES[p.color]} 카드{p.points ? ` · ${p.points}점` : ''} <small>{ok ? (lack ? `황금 ${lack}개를 써요` : '보석이 충분해요') : `보석 ${lack - v.tokens[seat][WILD]}개가 모자라요`}</small></T><Row><B k="red" big off={!ok} on={() => act({ t: 'buy', id: s.id })}>사기</B>{held ? <small>맡아 둔 카드예요</small> : <B big off={full} on={() => act({ t: 'keep', id: s.id })}>{full ? '세 장까지만 맡을 수 있어요' : v.bank[WILD] ? <>맡아 두기 <small>+ 황금 1</small></> : '맡아 두기'}</B>}</Row></>; }
  if (s?.c?.length) { const e = takeError(v.bank, s.c); return <><T>{s.c.map((c) => <Ic n={GEM_ICON[c]} s={34} />)} <small>{e}</small></T><B k="red" big off={!!e} on={() => act({ t: 'take', c: s.c })}>가져오기</B></>; }
  return <><T>보석 칩을 고르거나(다른 것 3개 / 같은 것 2개), 카드를 눌러 사거나 맡아 둬요</T>{!v.bank.slice(0, 5).some(Boolean) && <B on={() => act({ t: 'pass' })}>넘기기</B>}</>;
}
function Rail({ v, mine, g }: P<RailView>) {
  const seat = g.mySeat, r = sel.value?.route as number | undefined, hand = seat !== null && <><div class="res">{v.hand.map((n, i) => <span class={n ? '' : 'zero'} title={COLORS[i] ?? '기관차'}><i class={`swatch ${i === 8 ? 'rainbow' : ''}`} style={i < 8 ? { background: RAIL_HEX[i] } : undefined} />{n}</span>)}<span title="남은 기차"><Ic n="train" s={28} />{v.trains[seat]}</span></div></>;
  if (mine && v.choose.length) { const pick = (sel.value?.keep as number[] | undefined) ?? v.choose, least = v.begin ? 2 : 1; return <><T>{v.begin ? '비밀 노선표를 두 장 이상' : '새 노선표를 한 장 이상'} 골라요 <small>못 이으면 그 점수만큼 잃어요. 지도에 고리로 표시돼요</small></T><Row>{v.choose.map((t) => { const k = TICKETS[t], on = pick.includes(t); return <B k={on ? 'blue' : 'white'} on={() => (sel.value = { keep: on ? pick.filter((x) => x !== t) : [...pick, t] })}>{on ? '✓ ' : ''}{TOWNS[k.a][0]} → {TOWNS[k.b][0]} <small>{k.points}점</small></B>; })}</Row><B k="red" big off={pick.length < least} on={() => act({ t: 'keep', tickets: pick })}>{pick.length}장 받기</B></>; }
  if (!mine) return <>{hand}<T>{v.begin ? '모두 노선표를 고르는 중이에요' : wait(g)}{v.lastTurns > 0 && ' · 마지막 차례예요'}</T></>;
  if (r !== undefined) { const [a, b, n] = ROUTES[r], can = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => (c < 8 ? v.hand[c] > 0 : true) && canClaim(v, seat!, v.hand, r, c)); return <>{hand}<T>{TOWNS[a][0]} – {TOWNS[b][0]} · {n}칸 · {ROUTE_POINTS[n]}점 {!can.length && <small>카드나 기차가 모자라요</small>}</T><Row>{can.map((c) => { const own = Math.min(n, v.hand[c]); return <B k="blue" on={() => act({ t: 'claim', route: r, color: c })}>{COLORS[c] ?? '기관차'} {own}장{own < n && ` + 기관차 ${n - own}장`}</B>; })}<B on={() => (sel.value = null)}>취소</B></Row></>; }
  return <>{hand}<T>{v.drawn ? '카드를 한 장 더 가져가요' : '카드를 가져가거나, 지도에서 놓을 철길을 눌러요'}{v.lastTurns > 0 && ' · 마지막 차례예요'}</T>{!v.drawn && <Row>{v.tdeck > 0 && <B on={() => act({ t: 'ticket' })}>노선표 더 받기</B>}{!v.deck && !v.market.length && <B on={() => act({ t: 'pass' })}>넘기기</B>}</Row>}{v.drawn > 0 && !v.deck && !v.market.some((c) => c !== 8) && <B on={() => act({ t: 'pass' })}>마치기</B>}</>;
}
function Herd({ v, mine, g }: P<HerdView>) {
  const c = sel.value?.card as number | undefined;
  if (!mine) return <T>{v.mine !== null && v.choosing === null ? '카드를 냈어요. 다른 사람을 기다려요' : wait(g)} <small>{v.deal}번째 판 · 누군가 66개가 되면 끝</small></T>;
  if (v.choosing !== null) return <T>낸 카드가 모든 줄보다 작아요. 가져갈 줄을 눌러 주세요 <small>{v.rows.map((r) => `황소 머리 ${rowHeads(r)}`).join(' · ')}</small></T>;
  if (c === undefined) return <T>낼 카드를 한 장 골라요. 모두 동시에 공개돼요 <small>{v.deal}번째 판 · 누군가 66개가 되면 끝</small></T>;
  const r = rowFor(v.rows, c);
  return <><T>{c}번 (황소 머리 {heads(c)}개) <small>{r < 0 ? '지금은 놓을 줄이 없어요. 한 줄을 가져가야 할 수 있어요' : `지금대로라면 ${r + 1}번째 줄로 가요`}</small></T><B k="red" big on={() => act({ t: 'pick', card: c })}>이 카드 내기</B></>;
}
function Snack({ v, mine, g }: P<SnackView>) {
  const c = sel.value?.card as number | undefined, two = sel.value?.second as number | undefined, both = !!sel.value?.both, chop = g.mySeat !== null && v.plates[g.mySeat].some((x) => dishOf(x) === 7);
  if (!mine) return <T>{v.mine !== null ? '골랐어요. 다른 사람을 기다려요' : wait(g)} <small>{v.round}/{ROUNDS}라운드</small></T>;
  return <><T>{c === undefined ? <>먹고 싶은 접시를 하나 골라요. 나머지는 옆 사람에게 가요 <small>{v.round}/{ROUNDS}라운드</small></> : <><b>{dishName(c)}</b>{two !== undefined && <b> + {dishName(two)}</b>} <small>{both && two === undefined ? '젓가락으로 함께 고를 두 번째 카드를 눌러요' : DISHES[dishOf(two ?? c)].text}</small></>}</T><Row>{c !== undefined && <B k="red" big off={both && two === undefined} on={() => act({ t: 'pick', card: c, second: two })}>{two === undefined ? `${dishName(c)} 고르기` : '두 장 고르기'}</B>}{chop && v.hand.length > 1 && <B k={both ? 'blue' : 'white'} on={() => (sel.value = { card: c, both: !both })}><Ic n="chopsticks" /> {both ? '젓가락 안 쓰기' : '젓가락 쓰기'}</B>}</Row></>;
}
function Vault({ v, mine, g }: P<VaultView>) {
  const s = sel.value as { target: number; index: number } | null;
  if (!mine) return <T>{wait(g)}</T>;
  if (v.phase === 'draw') return <><T>뽑을 자물쇠의 색을 골라요</T><Row><B k="blue" on={() => act({ t: 'draw', c: 0 })}>남색 <small>{v.pool[0]}개 남음</small></B><B on={() => act({ t: 'draw', c: 1 })}>흰색 <small>{v.pool[1]}개 남음</small></B></Row></>;
  if (v.phase === 'open') return <T>틀렸어요. 뽑을 자물쇠가 없으니, 내 자물쇠 가운데 열 것을 하나 눌러 주세요</T>;
  if (!s) return <><T>{v.again ? '맞혔어요! 계속 맞히거나 여기서 멈춰요' : '맞힐 상대의 자물쇠를 눌러 주세요'}{v.drawn && <small> 이번에 뽑은 숫자: {v.drawn.n}</small>}</T>{v.again && <B k="blue" big on={() => act({ t: 'stop' })}>여기서 멈추기</B>}</>;
  const c = v.hands[s.target][s.index]?.c, seen = [...v.hands.flat(), ...(v.drawn ? [v.drawn] : [])].filter((x) => x.c === c && x.n >= 0).map((x) => x.n);
  return <><T>{g.seats[s.target].name}님의 {s.index + 1}번째 ({c ? '흰색' : '남색'})은?</T><div class="nums">{Array.from({ length: 12 }, (_, n) => <button disabled={seen.includes(n)} onClick={() => act({ t: 'guess', ...s, n })}>{n}</button>)}</div></>;
}
function Pearl({ v, mine, g }: P<SkullView>) {
  const total = v.sizes.reduce((a, b) => a + b, 0), [n, setN] = useState(1), me = g.mySeat!;
  useEffect(() => setN(Math.min(total, v.bid + 1)), [v.bid, v.round, total]);
  const o = v.outcome, res = o && (o.ok ? `${g.seats[o.seat].name}님 성공! 장미 ${v.bid}장을 찾았어요` : o.skullOf === o.seat ? `${g.seats[o.seat].name}님이 자기 해골을 뒤집었어요!` : `${g.seats[o.seat].name}님이 ${g.seats[o.skullOf].name}님의 해골을 뒤집었어요!`);
  if (v.phase === 'end') return <><T>{res}</T>{mine ? <B k="red" big on={() => act({ t: 'next' })}>다음 라운드</B> : <T><small>{wait(g)}</small></T>}</>;
  if (!mine) return <T>{v.phase === 'first' ? '모두 첫 원판을 놓는 중이에요' : wait(g)}{v.bid > 0 && ` · ${g.seats[v.bidder].name}님이 장미 ${v.bid}장`}</T>;
  if (v.phase === 'lose') return <><T>내 해골을 뒤집었어요. 영영 버릴 원판을 골라요 <small>무엇을 버렸는지는 나만 알아요</small></T><Row><B on={() => act({ t: 'lose', skull: false })}><Ic n="rose" /> 장미 버리기</B><B on={() => act({ t: 'lose', skull: true })}><Ic n="skull" /> 해골 버리기</B></Row></>;
  if (v.phase === 'first') return <T>원판을 하나 골라 엎어 놓아요. 장미일까요, 해골일까요?</T>;
  if (v.phase === 'flip') return <T>장미 {v.bid}장에 도전 중! 뒤집을 다른 사람의 원판을 눌러요 <small>{v.flipped.reduce((a, b) => a + b, 0)}/{v.bid}</small></T>;
  const left = v.roses[me] + (v.skull[me] ? 1 : 0) - v.stacks[me].length;
  return <><T>{v.phase === 'turn' ? (left ? '원판을 더 놓거나, 장미를 몇 장 뒤집을 수 있는지 불러요' : '남은 원판이 없어요. 몇 장을 뒤집을 수 있나요?') : `${g.seats[v.bidder].name}님이 ${v.bid}장을 불렀어요`} <small>놓인 원판 {total}장</small></T><div class="bid"><div class="step"><button aria-label="하나 줄이기" onClick={() => setN(Math.max(v.bid + 1, n - 1))}>−</button><output>{n}장</output><button aria-label="하나 늘리기" onClick={() => setN(Math.min(total, n + 1))}>+</button></div><B k="red" off={n <= v.bid || n > total} on={() => act({ t: 'bid', n })}>뒤집을 수 있어요!</B>{v.phase === 'bid' && <B on={() => act({ t: 'pass' })}>포기</B>}</div></>;
}
function Mine({ v, mine, g }: P<MineView>) {
  if (v.phase === 'pay') return <><T>{v.round}라운드 정산! {g.seats.map((s, i) => [s.name, v.pay.filter((p) => p.seat === i).reduce((a, p) => a + p.bar, 0)] as const).filter(([, n]) => n).map(([s, n]) => `${s} +${n}만 달러`).join(' · ')}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 라운드</B>}</>;
  if (!mine) return <T>{wait(g)} <small>{v.round}/4라운드</small></T>;
  if (v.phase === 'roll') return <><T>내 차례 <small>남은 주사위 {v.left[g.mySeat!]}개 · {v.round}/4라운드</small></T><B k="red" big on={() => act({ t: 'roll' })}>주사위 굴리기</B></>;
  const f = sel.value?.face as number | undefined, n = v.roll.filter((x) => x === f).length;
  return <><T>{f ? <><b>{f}</b>{[2, 4, 5].includes(f) ? "가" : "이"} 나온 주사위는 모두 <b>{n}개</b>예요 <small>다른 주사위를 누르면 바뀌어요</small></> : '주사위를 눌러 보낼 눈을 골라요. 같은 눈이 모두 함께 가요'}</T><Row>{[...new Set(v.roll)].map((k) => <B k={k === f ? 'blue' : 'white'} off={busy.value} on={() => (sel.value = k === f ? null : { face: k })}>{k} × {v.roll.filter((x) => x === k).length}</B>)}</Row>{f && <B k="red" big off={busy.value} on={() => act({ t: 'pick', face: f })}>{f}번 카지노에 {n}개 넣기</B>}</>;
}
function Fence({ v, mine, g }: P<FenceState>) {
  const s = sel.value as { o: 'h' | 'v'; i: number } | null;
  if (!mine) return <T>{wait(g)}</T>;
  if (!s && !fenceMoves(v, g.mySeat!).length) return <><T>갈 수 있는 칸이 없어요 <small>벽을 세우거나 한 번 쉬어요. 벽 {v.left[g.mySeat!]}개</small></T><Row><B k="blue" on={() => act({ t: 'pass' })}>한 번 쉬기</B></Row></>;
  if (!s) return <T>노란 점으로 움직이거나, 칸 사이 틈을 눌러 벽을 세워요 <small>벽 {v.left[g.mySeat!]}개</small></T>;
  const e = wallError(v, g.mySeat!, s.o, s.i);
  return <><T>{e ?? '여기에 세울까요?'}</T><Row><B k="red" off={!!e} on={() => act({ t: 'wall', ...s })}>벽 세우기</B><B on={() => (sel.value = { o: s.o === 'h' ? 'v' : 'h', i: s.i })}>돌리기</B><B on={() => (sel.value = null)}>취소</B></Row></>;
}

function Bell({ v, mine, g }: P<BellView>) {
  const seat = g.mySeat, turn = mine && v.turn === seat, ring = () => act({ t: 'bell', tick: v.tick });
  useEffect(() => { if (!mine) return; const f = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) ring(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return <><T>{seat === null ? wait(g) : !mine ? '카드가 다 떨어졌어요. 응원해 주세요!' : turn ? '내 차례예요. 카드를 뒤집어요' : `${g.seats[v.turn].name}님이 뒤집는 중`} <small>같은 과일이 딱 5개면 땡!{v.pot.length > 0 && ` · 종 아래 ${v.pot.length}장`}</small></T>{mine && <Row><B k="red" big on={ring}>땡!</B><B k="blue" big off={!turn || !v.down[seat!]} on={() => act({ t: 'flip' })}>카드 뒤집기</B></Row>}</>;
}
function Letter({ v, mine, g }: P<LetterView>) {
  const n = g.seats.length, seen = Array(9).fill(0) as number[]; for (const p of v.played) for (const c of p) seen[c]++;
  if (v.phase === 'end') return <><T><Ic n="letter" /> {v.best.map((i) => g.seats[i].name).join(', ')}님이 편지를 전했어요!</T>{mine ? <B k="red" big on={() => act({ t: 'next' })}>다음 라운드</B> : <T><small>곧 다음 라운드를 시작해요</small></T>}</>;
  if (!mine) return <><T>{g.mySeat !== null && v.out[g.mySeat] ? '이번 라운드는 탈락했어요. ' : ''}{wait(g)}</T></>;
  const seat = g.mySeat!, k = sel.value?.card as number | undefined, can = k && aims(k) ? targets(v, seat, k) : [], t = (sel.value?.target as number | undefined) ?? (can.length === 1 ? can[0] : undefined), go = (guess?: number) => act({ t: 'play', card: k, target: t, guess });
  if (!k) return <><T>두 장 중 낼 카드를 눌러 주세요{mustCountess(v.hand) && <small> 왕이나 왕자와 함께 들면 백작 부인을 내야 해요</small>}</T></>;
  const head = <T><Ic n={COURT[k].icon} s={36} /> <b>{COURT[k].name}</b><br /><small>{COURT[k].text}</small></T>;
  if (can.length && t === undefined) return <>{head}<T>상대를 골라 주세요</T><Row>{can.map((i) => <B on={() => (sel.value = { card: k, target: i })}>{i === seat ? '나' : g.seats[i].name}</B>)}</Row></>;
  if (k === 1 && can.length) return <>{head}<T>{g.seats[t!].name}님의 카드는?</T><Row>{[2, 3, 4, 5, 6, 7, 8].map((x) => <B off={seen[x] + v.hand.filter((c) => c === x).length >= counts(n)[x]} on={() => go(x)}><Ic n={COURT[x].icon} s={26} />{x}</B>)}</Row></>;
  return <>{head}<B k="red" big on={() => go()}>{can.length ? `${t === seat ? '나' : g.seats[t!].name}에게 쓰기` : aims(k) ? '고를 상대 없이 내기' : '내기'}</B></>;
}
/** 화면에서 보이는 방향으로 돌린 블록 */
function Mini({ piece, o, turn, color, s }: { piece: number; o: number; turn: number; color: string; s: number }) {
  let c = shape(piece, o); for (let k = 0; k < turn; k++) c = c.map(([x, y]): [number, number] => [y, -x]);
  const mx = Math.min(...c.map((q) => q[0])), my = Math.min(...c.map((q) => q[1])), w = Math.max(...c.map((q) => q[0])) - mx + 1, h = Math.max(...c.map((q) => q[1])) - my + 1;
  return <svg width={w * s} height={h * s} viewBox={`0 0 ${w} ${h}`}>{c.map(([x, y]) => <rect x={x - mx + 0.04} y={y - my + 0.04} width=".92" height=".92" rx=".14" fill={color} />)}</svg>;
}
function Paper({ v, mine, g }: P<PaperState>) {
  const me = g.mySeat, extra = mine && v.color >= v.players, seat = extra ? v.color : me; if (seat === null || (v.out[seat] && !extra)) return <T>{seat !== null ? '더 놓을 자리가 없어 마쳤어요. ' : ''}{wait(g)}</T>;
  const s = sel.value as { piece: number; o: number; x?: number; y?: number } | null, turn = paperTurn(v, me), color = extra ? SHARED : seatColor(g, seat);
  const all = (piece: number) => { const out: { piece: number; o: number; x: number; y: number }[] = []; eachMove(v, seat, [piece], (m) => { out.push(m); }); return out; };
  const next = (piece: number) => { const m = all(piece), i = s && s.piece === piece ? m.findIndex((q) => q.o === s.o && q.x === s.x && q.y === s.y) : -1; if (!m.length) { sel.value = { piece, o: 0 }; say('이 블록은 지금 놓을 자리가 없어요.'); } else sel.value = m[i < 0 ? Math.floor(Math.random() * m.length) : (i + Math.max(1, Math.floor(m.length / 7))) % m.length]; };
  const spin = (o: number) => { const c = shape(s!.piece, o), fit = (n: number | undefined, k: 0 | 1) => (n === undefined ? undefined : Math.min(n, v.size - 1 - Math.max(...c.map((q) => q[k])))); sel.value = { piece: s!.piece, o, x: fit(s!.x, 0), y: fit(s!.y, 1) }; };
  const err = s && s.x !== undefined ? placeError(v, seat, s.piece, s.o, s.x, s.y!) : null;
  return <><T>{!mine ? wait(g) : !s ? (extra ? '함께 쓰는 회색 블록을 놓을 차례예요. 점수에는 들어가지 않아요' : '놓을 블록을 골라 주세요') : err ?? (s.x === undefined ? '판을 눌러 놓을 자리를 정해요' : '여기에 놓을까요? 판을 누르면 옮겨져요')}</T>
    <div class="pieces">{v.left[seat].map((p) => <button class={s?.piece === p ? 'on' : ''} disabled={!mine} onClick={() => next(p)} aria-label={`${shape(p, 0).length}칸 블록`}><Mini piece={p} o={s?.piece === p ? s.o : 0} turn={turn} color={color} s={11} /></button>)}</div>
    {mine && s && <Row><B on={() => spin(s.o >= 4 ? 4 + ((s.o + 1) % 4) : (s.o + 1) % 4)}>돌리기</B><B on={() => spin((s.o + 4) % 8)}>뒤집기</B><B on={() => next(s.piece)}>다른 자리</B><B k="red" off={s.x === undefined || !!err} on={() => act({ t: 'place', piece: s.piece, o: s.o, x: s.x, y: s.y })}>놓기</B></Row>}</>;
}
function Mosaic({ v, mine, g }: P<MosaicView>) {
  const s = sel.value as { from: number; color: number } | null; if (!mine) return <T>{wait(g)} <small>{v.round}라운드</small></T>;
  if (!s) return <T>가져올 타일을 눌러 주세요 <small>같은 접시의 같은 색을 모두 가져와요</small></T>;
  const n = (s.from < 0 ? v.middle : v.plates[s.from]).filter((c) => c === s.color).length, seat = g.mySeat!;
  return <><T><i class="swatch" style={{ background: GLASS_HEX[s.color] }} /> {GLASS[s.color]} {n}장을 어느 줄에 놓을까요?{s.from < 0 && v.first && <small> 다음 라운드를 먼저 시작하고, 벌점 하나를 받아요</small>}</T><Row>{[0, 1, 2, 3, 4].map((r) => { const over = Math.max(0, n - (r + 1 - v.rows[seat][r].n)); return <B k="blue" off={!!rowError(v, seat, r, s.color)} on={() => act({ t: 'take', ...s, row: r })}>{r + 1}칸 줄{over > 0 && !rowError(v, seat, r, s.color) && <small> 깨짐 {over}</small>}</B>; })}<B on={() => act({ t: 'take', ...s, row: 5 })}>모두 바닥</B></Row></>;
}
function Shapes({ v, mine, g }: P<ShapesView>) {
  if (!mine) return <T>{wait(g)}</T>;
  const q = (sel.value as ShapesSel | null) ?? { laid: [], id: null, swap: null }, n = q.laid.length;
  if (q.swap) return <><T>바꿀 도형을 모두 눌러 주세요 <small>바꾸면 차례가 끝나요</small></T><Row><B k="red" off={!q.swap.length} on={() => act({ t: 'swap', ids: q.swap })}>{q.swap.length}개 바꾸기</B><B on={() => (sel.value = null)}>그만두기</B></Row></>;
  const hint = () => { const m = bestMove(v.board, v.hand, Math.random); if (m) sel.value = { laid: m.tiles, id: null, swap: null }; else say(v.bag ? '놓을 수 있는 도형이 없어요. 바꿔 보세요.' : '놓을 수 있는 도형이 없어요.'); };
  return <><T>{n ? <>지금 놓으면 <b>{scoreOf(v.board, q.laid)}점</b> <small>같은 줄에 더 이을 수 있어요</small></> : q.id !== null ? '초록 자리를 눌러 놓아요' : '놓을 도형을 눌러 주세요'}</T><Row>{n > 0 ? <><B k="red" on={() => act({ t: 'place', tiles: q.laid })}>확정하기</B><B on={() => (sel.value = null)}>되돌리기</B></> : <><B k="blue" on={hint}>힌트</B>{v.bag > 0 ? <B on={() => (sel.value = { laid: [], id: null, swap: [] })}>도형 바꾸기</B> : <B on={() => act({ t: 'swap', ids: [] })}>넘기기</B>}</>}</Row></>;
}
function Spot({ v, mine, g }: P<SpotView>) {
  const seat = g.mySeat;
  return <T>{seat === null ? '관전 중' : mine ? '위 카드와 내 카드에 똑같은 그림 하나를 찾아 눌러요!' : v.miss[seat] ? '아쉬워요! 이번 카드는 쉬어요' : ''} <small>남은 카드 {v.deck + 1}장</small>{v.last && <><br /><Ic n={PICTURES[v.last.pic]} /> <small>{g.seats[v.last.seat].name}님이 찾았어요</small></>}</T>;
}
function Ice({ v, mine, g }: P<IceState>) {
  if (!mine) return <T>{wait(g)}</T>;
  return <T>{v.phase === 'put' ? <>물고기가 한 마리인 얼음에 펭귄을 놓아 주세요 <small>{v.birds[g.mySeat!].length + 1}/{COUNT[g.seats.length]}</small></> : sel.value ? '미끄러져 갈 얼음을 눌러 주세요' : '움직일 펭귄을 눌러 주세요'}</T>;
}
function Quest({ v, mine, g }: P<QuestView>) {
  const seat = g.mySeat, me = seat === null ? null : v.roles[seat], n = g.seats.length, size = TEAM[n][Math.min(4, v.quest)], name = (l: number[]) => l.map((i) => g.seats[i].name).join(', ');
  if (v.phase === 'team') { const s = (sel.value?.seats as number[] | undefined) ?? []; return <>{mine ? <><T>내가 대장이에요. 원정 갈 {size}명을 골라요 <small>{s.length}/{size}</small></T><Row>{g.seats.map((x, i) => <B k={s.includes(i) ? 'blue' : 'white'} off={!s.includes(i) && s.length >= size} on={() => (sel.value = { seats: s.includes(i) ? s.filter((q) => q !== i) : [...s, i] })}>{i === seat ? '나' : x.name}</B>)}</Row><B k="red" big off={s.length !== size} on={() => act({ t: 'team', seats: s })}>이 원정대로 정하기</B></> : <T>{g.seats[v.leader].name}님이 원정 갈 {size}명을 고르는 중{seat === null ? ' · 관전 중' : ''}</T>}</>; }
  const team = <T><b>{name(v.team)}</b> <small>대장 {g.seats[v.leader].name} · {v.quest + 1}번째 원정{needFail(n, v.quest) > 1 ? ' · 방해가 두 장이어야 실패' : ''}</small></T>;
  if (v.phase === 'vote') return <>{team}{mine ? <Row><B k="blue" big on={() => act({ t: 'vote', yes: true })}>찬성</B><B k="red" big on={() => act({ t: 'vote', yes: false })}>반대</B></Row> : <T><small>투표를 기다리는 중 {v.voted.filter(Boolean).length}/{n}</small></T>}</>;
  if (v.phase === 'go') return <>{team}{mine ? <Row><B k="blue" big on={() => act({ t: 'go', ok: true })}>성공 내기</B>{bad(me) ? <B k="red" big on={() => act({ t: 'go', ok: false })}>방해 내기</B> : <small>선의 편은 성공만 낼 수 있어요</small>}</Row> : <T><small>원정대가 몰래 카드를 내는 중 {v.played.filter(Boolean).length}/{v.team.length}</small></T>}</>;
  const t = sel.value?.seat as number | undefined, can = v.roles.flatMap((r, i) => (bad(r) ? [] : [i]));
  return <><T>{mine ? '멀린은 누구일까요? 맞히면 역전승이에요!' : '암살자가 멀린을 찾는 중이에요…'}</T>{mine && <Row>{can.map((i) => <B k={t === i ? 'red' : 'white'} on={() => (t === i ? act({ t: 'hunt', seat: i }) : (sel.value = { seat: i }))}>{g.seats[i].name}{t === i ? ' 지목!' : ''}</B>)}</Row>}</>;
}
// ── 성벽과 길, 괴수 대격돌, 가면 궁정, 황금 유적, 작은 왕국, 정상을 향해 ──
/** 들판 조각이 타일의 어느 쪽인지 */
const side8 = (h: number[], r: number) => h.map((x) => (x + r * 2) % 8).reduce(([x, y], k) => [x + [-1, 1, 3, 3, 1, -1, -3, -3][k], y + [-3, -3, -1, 1, 3, 3, 1, -1][k]], [0, 0]);
/** 들판이 타일의 어느 쪽인지. 길 하나를 사이에 두고 방향이 같으면 모서리 쪽과 길 건너로 나눠 부른다 */
export function where(all: { h: number[] }[], k: number, r: number): string {
  const name = ([x, y]: number[]) => `${y < 0 ? '위' : y > 0 ? '아래' : ''}${x < 0 ? '왼쪽' : x > 0 ? '오른쪽' : y ? '쪽' : ''}` || '가운데', far = ([x, y]: number[]) => Math.abs(x) + Math.abs(y);
  const me = side8(all[k].h, r), twin = all.map((f) => side8(f.h, r)).find((q, i) => i !== k && name(q) === name(me));
  return name(me) + (!twin ? '' : far(me) > far(twin) ? ' 모서리' : ' 길 건너');
}
function Castle({ v, mine, g }: P<CastleView>) {
  const left = <small>남은 타일 {v.deck + (v.tile >= 0 ? 1 : 0)}</small>; if (!mine) return <T>{wait(g)} {left}</T>;
  if (v.phase === 'man') { const q = v.board[v.board.length - 1]; return <><T>일꾼을 세울까요? <small>남은 일꾼 {v.men[g.mySeat!]}명</small></T><Row>{openFeats(v.board, q).map((f) => { if (f >= FARM) { const m = meadow(v.board, q, f - FARM); return <B on={() => act({ t: 'man', f })}>들판에 눕히기 <small>{FIELDS[q.t].length > 1 ? `${where(FIELDS[q.t], f - FARM, q.r)} · ` : ''}닿은 도시 {m.done + m.open}곳</small></B>; } const r = region(v.board, q, f); return <B k="blue" on={() => act({ t: 'man', f })}>{FEAT_NAME[TILES[q.t].f[f].k]} <small>{r.open ? `지금 ${worth(r, true)}점` : `완성! ${worth(r)}점`}</small></B>; })}<B on={() => act({ t: 'skip' })}>안 세우기</B></Row></>; }
  const s = sel.value as { x: number; y: number; r: number } | null; if (!s) return <T>노란 칸을 눌러 타일을 놓을 자리를 골라요 {left}</T>;
  const rs = places(v.board, v.tile).find((o) => o.x === s.x && o.y === s.y)?.rs ?? [];
  return <><T>여기에 놓을까요? {left}</T><Row>{rs.length > 1 && <B on={() => (sel.value = { ...s, r: rs[(rs.indexOf(s.r) + 1) % rs.length] })}>돌리기</B>}<B k="red" big on={() => act({ t: 'lay', ...s })}>놓기</B></Row></>;
}
function Kaiju({ v, mine, g }: P<KaijuView>) {
  const me = g.mySeat, id = sel.value?.id as number | undefined, p = id === undefined || !v.market.includes(id) ? null : POWERS[id];
  const card = p && <T><b>{p.name}</b> <small>번개 {me === null ? p.cost : costOf(v, me, id!)}개 · {p.keep ? '계속 가져요' : '바로 써요'}</small><br /><small>{p.text}</small></T>;
  if (!mine) return <>{card || <T>{wait(g)}</T>}</>;
  if (v.phase === 'yield') return <><T>공격받았어요! 남은 생명 {v.hp[me!]} <small>나가면 {g.seats[v.turn].name}님이 대신 들어가요</small></T><Row><B k="blue" big on={() => act({ t: 'flee' })}>도심에서 나가기</B><B k="red" big on={() => act({ t: 'stay' })}>버티기</B></Row></>;
  if (v.phase === 'buy') return <>{card || <T>카드를 눌러 살 수 있어요 <small>내 번개 {v.bolts[me!]}개</small></T>}<Row>{p && <B k="blue" off={v.bolts[me!] < costOf(v, me!, id!)} on={() => act({ t: 'buy', id })}>{v.bolts[me!] < costOf(v, me!, id!) ? '번개가 모자라요' : '사기'}</B>}<B off={v.bolts[me!] < REFRESH} on={() => act({ t: 'sweep' })}>새로 깔기 <small>번개 {REFRESH}</small></B><B k="red" on={() => act({ t: 'end' })}>차례 마치기</B></Row></>;
  if (!v.rolls) return <>{card || <T>내 차례 · {MONSTERS[v.who[me!]].name}{inCity(v, me!) ? ' · 도심에 있어서 회복할 수 없어요' : ''}</T>}<B k="red" big on={() => act({ t: 'roll', keep: [] })}>주사위 굴리기</B></>;
  const keep = (sel.value?.keep as boolean[] | undefined) ?? v.kept, left = maxRolls(v, me!) - v.rolls, all = keep.every(Boolean);
  return <>{card || <T>{left ? '남길 주사위를 누르세요' : '이대로 결과를 확인해요'}{inCity(v, me!) && <small> 도심에서는 하트가 소용없어요</small>}</T>}<Row>{left > 0 && <B k="red" big off={busy.value || all} on={() => act({ t: 'roll', keep })}>나머지 굴리기 ({left}번)</B>}<B k="blue" big off={busy.value} on={() => act({ t: 'done' })}>이대로 정하기</B></Row></>;
}
const Face5 = ({ r }: { r: number }) => <><Ic n={ROLES[r].icon} s={30} />{ROLES[r].name}</>;
function Coup({ v, mine, g }: P<CoupView>) {
  const me = g.mySeat, q = v.play, s = sel.value as { m?: Move; target?: number; i?: number; is?: number[] } | null, nm = (i: number) => (i === me ? '나' : g.seats[i].name), has = (r: number) => v.hand.includes(r);
  const story = q && v.phase !== 'act' && <T><b>{nm(q.by)}</b>{q.target !== null && <> → <b>{nm(q.target)}</b></>} · {MOVES[q.m].name}{MOVES[q.m].role !== undefined && <small> ({ROLES[MOVES[q.m].role!].name}{josa(ROLES[MOVES[q.m].role!].name) === '을' ? '이' : ''}라고 했어요)</small>}{v.block && <><br /><b>{nm(v.block.by)}</b> · {ROLES[v.block.role].name}이라며 막았어요</>}</T>;
  if (!mine) return <>{story}<T>{me !== null && !v.hand.length ? '탈락했어요. ' : ''}{wait(g)}</T></>;
  if (v.phase === 'lose') return <>{story}<T>잃을 카드를 골라 주세요</T><Row>{v.hand.map((r, i) => <B k={s?.i === i ? 'red' : 'white'} on={() => (s?.i === i ? act({ t: 'lose', i }) : (sel.value = { i }))}><Face5 r={r} />{s?.i === i ? ' 버리기' : ''}</B>)}</Row></>;
  if (v.phase === 'swap') { const k = v.hand.length - 2, is = s?.is ?? []; return <><T>남길 카드를 {k}장 눌러 주세요</T><B k="red" big off={is.length !== k} on={() => act({ t: 'keep', is })}>이 카드로 바꾸기</B></>; }
  if (v.phase === 'answer') { const can = canBlock(v, me!); return <>{story}<Row>{q!.doubt && <B k="red" on={() => act({ t: 'doubt' })}>거짓말!</B>}{can.map((r) => <B k="blue" on={() => act({ t: 'block', role: r })}><Face5 r={r} />로 막기 {!has(r) && <small>거짓말</small>}</B>)}<B on={() => act({ t: 'pass' })}>{q!.target === me ? '받아들이기' : '넘어가기'}</B></Row></>; }
  if (v.phase === 'blocked') return <>{story}<Row><B k="red" on={() => act({ t: 'doubt' })}>거짓말!</B><B on={() => act({ t: 'pass' })}>{q!.by === me ? '포기하기' : '넘어가기'}</B></Row></>;
  const c = v.coins[me!], foes = g.seats.flatMap((_, i) => (i !== me && v.counts[i] ? [i] : []));
  if (s?.m) { const mv = MOVES[s.m], t = s.target ?? (foes.length === 1 ? foes[0] : undefined); return <><T><b>{mv.name}</b> · 상대를 골라 주세요</T><Row>{foes.map((i) => <B k={t === i ? 'red' : 'white'} on={() => (t === i ? act({ t: 'move', m: s.m, target: i }) : (sel.value = { ...s, target: i }))}>{g.seats[i].name} <small>금화 {v.coins[i]}</small>{t === i ? ` ${mv.name}!` : ''}</B>)}<B on={() => (sel.value = null)}>취소</B></Row></>; }
  return <><T>{c >= 10 ? '금화가 10개라 쿠데타를 해야 해요' : '무엇을 할까요?'} <small>금화 {c}개</small></T><Row>{(Object.keys(MOVES) as Move[]).map((m) => { const mv = MOVES[m]; return <B k={mv.role === undefined ? 'white' : has(mv.role) ? 'blue' : 'white'} off={c < mv.cost || (c >= 10 && m !== 'coup')} on={() => (mv.aim ? (sel.value = { m }) : act({ t: 'move', m }))}>{mv.role !== undefined && <Ic n={ROLES[mv.role].icon} s={28} />}{mv.name} <small>{m === 'income' ? '+1' : m === 'aid' ? '+2' : m === 'tax' ? '+3' : m === 'steal' ? '2개 뺏기' : m === 'swap' ? '카드 바꾸기' : `금화 ${mv.cost}`}{mv.role !== undefined && !has(mv.role) ? ' · 거짓말' : ''}</small></B>; })}</Row></>;
}
function Ruins({ v, mine, g }: P<RuinsView>) {
  const me = g.mySeat; if (v.phase === 'end') return <><T>{v.bust !== null ? `${TRAPS[v.bust].name} 때문에 탐험이 끝났어요!` : '모두 무사히 돌아왔어요'}</T>{mine ? <B k="red" big on={() => act({ t: 'next' })}>다음 탐험 떠나기</B> : <T><small>곧 다음 탐험을 떠나요</small></T>}</>;
  if (!mine) return <T>{me !== null && !v.inside[me] ? `무사히 돌아왔어요. 지금까지 ${ruinsTotal(v, me)}점 ` : me !== null ? '골랐어요. ' : ''}<small>{g.actors.length ? '다른 사람들이 고르는 중이에요' : ''}{me === null ? ' · 관전 중' : ''}</small></T>;
  const floor = v.path.reduce((a, s) => a + (s.card.k === 'gem' ? s.left : 0), 0), relic = v.path.filter((s) => s.card.k === 'relic' && s.left).length;
  return <><T>들고 있는 보석 {v.hand[me!]}개 <small>길에 남은 보석 {floor}{relic ? ` · 유물 ${relic}` : ''} · 함정에 걸릴 확률 {Math.round(danger(v) * 100)}%</small></T><Row><B k="red" big on={() => act({ t: 'stay' })}>더 들어가기</B><B k="blue" big on={() => act({ t: 'home' })}>챙겨서 돌아가기</B></Row></>;
}
function Realm({ v, mine, g }: P<RealmView>) {
  const seat = g.mySeat; if (!mine) return <T>{wait(g)} <small>남은 땅 {v.deck}</small></T>;
  if (v.phase === 'pick') return <T>다음에 놓을 땅을 골라요 <small>왼쪽 땅을 고르면 다음에 먼저 골라요</small></T>;
  const can = spots(v.realms[seat!], v.hold!), s = sel.value as { c: number; r: number } | null, D = DOMINO[v.hold!];
  if (!can.length) return <><T>이 땅은 놓을 자리가 없어요</T><B k="red" big on={() => act({ t: 'drop' })}>버리기</B></>;
  if (!s) return <T>{D[0] === D[2] ? LAND[D[0]] : `${LAND[D[0]]}·${LAND[D[2]]}`} 땅을 놓을 칸을 눌러 주세요 <small>지금 {realmTotal(v.realms[seat!])}점</small></T>;
  const l = can.filter((q) => q.c === s.c || second(q.c, q.r) === s.c), i = l.findIndex((q) => q.c === s.c && q.r === s.r);
  return <><T>여기에 놓으면 {realmTotal(put(v.realms[seat!], v.hold!, s.c, s.r))}점</T><Row>{l.length > 1 && <B on={() => (sel.value = l[(i + 1) % l.length])}>돌리기</B>}<B on={() => (sel.value = null)}>다른 자리</B><B k="red" big on={() => act({ t: 'lay', c: s.c, r: s.r })}>놓기</B></Row></>;
}
function Climb({ v, mine, g }: P<ClimbState>) {
  const on = Object.keys(v.run).map(Number); if (!mine) return <T>{wait(g)}</T>;
  if (v.phase === 'pick') return <><T>어느 길로 오를까요?</T><Row>{options(v).map((o, i) => <B k="blue" big off={busy.value} on={() => act({ t: 'pick', i })}>{o.length === 2 && o[0] === o[1] ? `${o[0] + 2}번 길 두 칸` : `${o.map((c) => c + 2).join('번, ')}번 길`}</B>)}</Row></>;
  return <><T>{v.rolls ? <>오르는 중: {on.map((c) => `${c + 2}번 ${v.run[c]}/${LEN[c]}`).join(' · ')} <small>등반가 {RUNNERS - on.length}명 남음</small></> : '내 차례'}</T><Row><B k="red" big off={busy.value} on={() => act({ t: 'roll' })}>{v.rolls ? '더 굴리기' : '주사위 굴리기'}</B>{v.rolls > 0 && <B k="blue" big on={() => act({ t: 'stop' })}>멈추고 텐트 치기</B>}</Row></>;
}
function Ranks({ v, mine, g }: P<RanksView>) {
  const me = g.mySeat, n = v.order.length, is = (sel.value?.is as number[] | undefined) ?? [], cards = is.map((i) => v.hand[i]), rank = me === null ? '' : `나는 ${placeName(v.order.indexOf(me), n)}`;
  if (v.phase === 'end') return <><T>{v.deal}판 결과: {v.out.map((p, k) => `${k + 1}등 ${p === me ? '나' : g.seats[p].name}`).join(', ')} <small>순위대로 신분이 바뀌어요</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판 시작하기</B>}</>;
  if (!mine) return <T>{me !== null && !v.hand.length ? `${v.out.indexOf(me) + 1}등으로 다 털었어요! ` : ''}{wait(g)} <small>{rank && `${rank} · `}{v.deal}/{HANDS}판</small></T>;
  if (v.phase === 'revolt') { const low = v.order[n - 1] === me; return <><T><Ic n="d_jester" s={38} /> 어릿광대 두 장을 모두 받았어요! {low ? '대혁명을 일으키면 신분이 모두 뒤집혀요' : '혁명을 일으키면 이번 판은 세금이 없어요'}</T><Row><B k="red" big on={() => act({ t: 'revolt', yes: true })}>{low ? '대혁명!' : '혁명!'}</B><B big on={() => act({ t: 'revolt', yes: false })}>조용히 넘어가기</B></Row></>; }
  if (v.phase === 'tax') { const t = v.tax.find((x) => x.from === me)!; return <><T>{g.seats[t.to].name}님에게 세금 {t.n}장을 받았어요. 돌려줄 카드 {t.n}장을 골라 주세요</T><B k="red" big off={is.length !== t.n} on={() => act({ t: 'give', cards })}>{is.length}/{t.n}장 돌려주기</B></>; }
  const err = is.length ? playError(v.pile, cards) : null, r = is.length ? rankOf(cards) : 0;
  return <><T>{is.length ? err ?? `${RANKS[r]}${r === JESTER ? '' : `(${r})`} ${is.length}장` : v.pile ? `${v.pile.rank}보다 낮은 숫자를 ${v.pile.n}장 내 주세요` : '원하는 카드를 골라 시작해 주세요'} <small>{rank} · {v.deal}/{HANDS}판</small></T><Row><B k="red" big off={!is.length || !!err} on={() => act({ t: 'play', cards })}>내기</B>{v.pile && <B big on={() => act({ t: 'pass' })}>넘기기</B>}</Row></>;
}
function Colors({ v, mine, g }: P<ColorsView>) {
  const me = g.mySeat, c = sel.value?.card as number | undefined, turn = v.turn === me, now = <span style={{ color: '#fff', background: HUE[v.hue], borderRadius: '8px', padding: '2px 10px' }}>{HUES[v.hue]}</span>;
  const shout = me === null || v.risk === null ? null : v.risk === me ? <B k="red" big on={() => act({ t: 'call' })}>하나!</B> : <B k="red" big on={() => act({ t: 'catch' })}>잡았다! <small>{g.seats[v.risk].name}</small></B>;
  if (!mine || !turn) return <><T>{v.winner === null ? `${g.seats[v.turn].name}님 차례` : ''} <small>지금 색 {now}</small></T>{mine && shout}</>;
  if (c !== undefined && c >= ANY_HUE) return <><T>{hueName(c)} · 어떤 색으로 바꿀까요?</T><Row>{HUES.map((h, i) => <button class="btn" style={{ background: HUE[i], color: '#fff' }} onClick={() => act({ t: 'play', card: c, hue: i })}>{h}</button>)}<B on={() => (sel.value = null)}>취소</B></Row></>;
  return <><T>{v.drew !== null ? '방금 뽑은 카드를 낼 수 있어요' : '낼 카드를 누르거나 한 장 뽑아 주세요'} <small>지금 색 {now}</small></T><Row>{shout}{v.drew !== null ? <><B k="blue" on={() => (v.drew! >= ANY_HUE ? (sel.value = { card: v.drew }) : act({ t: 'play', card: v.drew }))}>{hueName(v.drew)} 내기</B><B on={() => act({ t: 'pass' })}>그냥 넘기기</B></> : <B on={() => act({ t: 'draw' })}>한 장 뽑기</B>}</Row></>;
}
function Lobo({ v, mine, g }: P<LoboView>) {
  const me = g.mySeat, c = sel.value?.card as number | undefined, dead = me !== null && v.lives[me] < 0;
  if (v.phase === 'end') return <><T>{v.hit && `펑! ${v.hit.seat === me ? '내가' : `${g.seats[v.hit.seat].name}님이`} ${LIMIT}을 넘겨 목숨을 잃었어요`}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판 시작하기</B>}</>;
  if (!mine) return <T>{dead ? '탈락했어요. ' : ''}{wait(g)}</T>;
  const b = c === undefined ? 0 : boom(v.total, c);
  return <><T>{v.need > 1 ? '카드를 두 장 연달아 내야 해요. ' : ''}{c === undefined ? '낼 카드를 골라 주세요' : b ? `합계 ${after(v.total, c)}! 목숨을 잃어요` : `합계 ${v.total} → ${after(v.total, c)}`} <small>목숨 {v.lives[me!]}개</small></T>{c !== undefined && <B k={b ? 'white' : 'red'} big on={() => act({ t: 'play', card: c })}>{cardText(c)} 내기</B>}</>;
}
function Bugs({ v, mine, g }: P<BugsView>) {
  const me = g.mySeat, s = sel.value as { card?: number; to?: number; claim?: number } | null, nm = (i: number) => (i === me ? '나' : g.seats[i].name), r = v.reveal;
  const story = v.phase === 'give' ? r && <T><small><b>{nm(r.to)}</b> "{r.said ? '참말' : '거짓말'}!" → {r.right ? '맞혔어요' : '틀렸어요'}. {BUGS[r.card].name} 카드는 <b>{r.right ? nm(r.from) : nm(r.to)}</b>에게</small></T> : null;
  if (!mine) return <>{story}<T>{v.phase === 'face' ? `${nm(v.from)} → ${nm(v.to)} · ` : ''}{wait(g)}</T></>;
  if (v.phase === 'face') { const can = bugTargets({ ...v, phase: 'pass' }, me!).length > 0; return <><T><Ic n={BUGS[v.claim].icon} s={40} /> <b>{nm(v.from)}</b>님: "이건 {itIs(v.claim)}." 믿을까요?</T><Row><B k="blue" big on={() => act({ t: 'say', yes: true })}>참말!</B><B k="red" big on={() => act({ t: 'say', yes: false })}>거짓말!</B>{can && <B big on={() => act({ t: 'peek' })}>몰래 보고 넘기기</B>}</Row></>; }
  const pass = v.phase === 'pass', card = pass ? v.card! : s?.card; if (card === undefined) return <>{story}<T>건넬 카드를 골라 주세요</T></>;
  const ts = bugTargets(v, me!), to = ts.length === 1 ? ts[0] : s?.to, claim = s?.claim, set = (x: object) => { sel.value = { ...s, ...x }; };
  return <><T><Ic n={BUGS[card].icon} s={38} /> {BUGS[card].name} 카드를 {pass ? '봤어요. ' : ''}누구에게 뭐라고 하며 건넬까요?</T><Row>{ts.map((i) => <B k={to === i ? 'blue' : 'white'} on={() => set({ to: i })}>{g.seats[i].name}</B>)}</Row><div class="eight">{BUGS.map((b, i) => <B k={claim === i ? 'blue' : 'white'} on={() => set({ claim: i })}><Ic n={b.icon} s={28} />{b.name}{i === card ? <small> 진짜</small> : ''}</B>)}</div><B k="red" big off={to === undefined || claim === undefined} on={() => act(pass ? { t: 'pass', to, claim } : { t: 'give', card, to, claim })}>{claim === undefined ? '말할 이름을 골라 주세요' : `"이건 ${itIs(claim)}" 하며 건네기`}</B></>;
}
function Clue({ v, mine, g }: P<ClueView>) {
  const me = g.mySeat, s = (sel.value ?? {}) as { who?: number; with?: number; room?: number; final?: boolean }, nm = (i: number) => (i === me ? '나' : g.seats[i].name), set = (x: object) => { sel.value = { ...s, ...x }; };
  const asked = v.ask && (v.phase === 'show' || v.phase === 'end') && <T><b>{nm(v.ask.by)}</b>: "{v.ask.cards.map((c) => cardOf(c).name).join(', ')}?"</T>;
  if (!mine) return <>{asked}<T>{me !== null && v.out[me] ? '지목이 빗나갔어요. ' : ''}{wait(g)}</T></>;
  if (v.phase === 'show') { const c = v.hand.filter((x) => v.ask!.cards.includes(x)); return <>{asked}<T>{nm(v.ask!.by)}님에게만 보여 줄 카드를 골라 주세요</T><Row>{c.map((x) => <B k="blue" on={() => act({ t: 'show', card: x })}>{x < 12 && <Ic n={cardOf(x).icon} />}{cardOf(x).name}</B>)}</Row></>; }
  const people = <Row>{SUSPECTS.map((x, i) => <B k={s.who === i ? 'blue' : 'white'} on={() => set({ who: i })}><Ic n={x.icon} s={32} />{x.name}</B>)}</Row>, arms = <Row>{WEAPONS.map((x, i) => <B k={s.with === i + 6 ? 'blue' : 'white'} on={() => set({ with: i + 6 })}><Ic n={x.icon} s={28} />{x.name}</B>)}</Row>;
  if (s.final) return <><T>범인을 지목해요. <small>틀리면 더는 추리할 수 없어요</small></T>{people}{arms}<Row>{ROOMS.map((r, i) => <B k={s.room === i + 12 ? 'blue' : 'white'} on={() => set({ room: i + 12 })}>{r}</B>)}</Row><Row><B k="red" big off={s.who === undefined || s.with === undefined || s.room === undefined} on={() => act({ t: 'accuse', who: s.who, with: s.with, room: s.room })}>이 세 장이 정답!</B><B on={() => (sel.value = null)}>다시 생각하기</B></Row></>;
  const final = <B on={() => (sel.value = { final: true })}>범인 지목하기</B>;
  if (v.phase === 'roll') { const r = v.at[me!], to = passage(r); return <><T>내 차례 · <Ic n={SUSPECTS[me!].icon} s={34} /> {SUSPECTS[me!].name} <small>{r < 9 ? `지금 ${ROOMS[r]}` : '지금 복도'}</small></T><Row><B k="red" big off={busy.value} on={() => act({ t: 'roll' })}>주사위 굴리기</B>{to >= 0 && <B k="blue" on={() => act({ t: 'secret' })}>비밀 통로로 {ROOMS[to]} 가기</B>}{v.called[me!] && r < 9 && <B k="blue" on={() => act({ t: 'stay' })}>여기서 물어보기</B>}{final}</Row></>; }
  if (v.phase === 'move') return <><T>{v.dice![0] + v.dice![1]}칸까지 갈 수 있어요. 밝은 칸이나 방을 눌러 주세요</T><Row>{!reach(v, me!).length && <B k="red" on={() => act({ t: 'stay' })}>길이 막혔어요. 넘기기</B>}{final}</Row></>;
  if (v.phase === 'ask') return <><T>{ROOMS[v.at[me!]]}에서 누가 무엇으로?</T>{people}{arms}<Row><B k="red" big off={s.who === undefined || s.with === undefined} on={() => act({ t: 'ask', who: s.who, with: s.with })}>물어보기</B>{final}</Row></>;
  const got = v.ask!.shown === null ? null : v.seen.filter((x) => x.to === me && x.by === v.ask!.shown && v.ask!.cards.includes(x.card)).pop();
  return <>{asked}<T>{got ? <><b>{nm(got.by)}</b>님이 {got.card < 12 && <Ic n={cardOf(got.card).icon} s={36} />} <b>{cardOf(got.card).name}</b> 카드를 보여 줬어요</> : '아무도 보여 주지 못했어요! 큰 단서예요'}</T><Row><B k="red" big on={() => act({ t: 'end' })}>차례 마치기</B>{final}</Row></>;
}
function Dig({ v, mine, g }: P<DigView>) {
  const me = g.mySeat, s = sel.value as DigSel, nm = (i: number) => (i === me ? '나' : g.seats[i].name);
  if (v.phase === 'end') return <><T>{v.won === 'crew' ? '금을 찾았어요! 광부들의 승리' : '금에 닿지 못했어요. 배신자의 승리'} <small>{v.spy!.some(Boolean) ? `배신자: ${v.spy!.flatMap((x, i) => (x ? [nm(i)] : [])).join(', ')}` : '이번 판에는 배신자가 없었어요!'}</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판 시작하기</B>}</>;
  if (!mine) return <><T>{wait(g)} <small>남은 카드 {v.deck} · {v.round}/{DIGS}판</small></T></>;
  const mess = v.broken[me!].flatMap((b, i) => (b ? [TOOLS[i]] : [])), c = s ? v.hand[s.i] : undefined;
  if (!s || c === undefined) return <><T>{mess.length ? `${mess.join(', ')} 고장! 고칠 때까지 길을 놓을 수 없어요` : '쓸 카드를 골라 주세요'} <small>남은 카드 {v.deck} · {v.round}/{DIGS}판</small></T></>;
  const drop = <B on={() => act({ t: 'drop', i: s.i })}>버리기</B>, no = <B on={() => (sel.value = null)}>취소</B>;
  if (isPath(c)) {
    if (mess.length) return <><T>{mess.join(', ')} 고장이라 길을 놓을 수 없어요</T><Row>{drop}{no}</Row></>;
    const l = digSpots(v, c); if (s.x === undefined) return <><T>{l.length ? '길을 놓을 자리를 눌러 주세요' : '이 길은 놓을 자리가 없어요'}</T><Row>{drop}{no}</Row></>;
    const o = l.find((q) => q.x === s.x && q.y === s.y); return <><T>여기에 놓을까요?</T><Row><B k="red" big on={() => act({ t: 'path', i: s.i, x: s.x, y: s.y, flip: !!s.flip })}>놓기</B>{o && o.flips.length > 1 && <B on={() => (sel.value = { ...s, flip: !s.flip })}>돌리기</B>}{no}</Row></>;
  }
  const use = (x: object) => act({ t: 'use', i: s.i, ...x });
  if (c >= BREAK && c < FIX) { const l = v.broken.flatMap((b, i) => (i !== me && !b[c - BREAK] ? [i] : [])); return <><T><Ic n={TOOL_ICON[c - BREAK]} /> 누구의 {TOOLS[c - BREAK]}{josa(TOOLS[c - BREAK])} 망가뜨릴까요?</T><Row>{l.map((i) => <B k="red" on={() => use({ to: i })}>{nm(i)}</B>)}{drop}{no}</Row></>; }
  if (fixes(c).length) { const l = v.broken.flatMap((b, i) => fixes(c).filter((t) => b[t]).map((t) => ({ i, t }))); return <><T>{l.length ? '무엇을 고칠까요?' : '이 카드로 고칠 도구가 없어요'}</T><Row>{l.map((x) => <B k="blue" on={() => use({ to: x.i, tool: x.t })}><Ic n={TOOL_ICON[x.t]} s={26} />{nm(x.i)} · {TOOLS[x.t]}</B>)}{drop}{no}</Row></>; }
  const ready = c === MAP ? s.to !== undefined : s.x !== undefined;
  return <><T>{digName(c)} · {c === ROCK ? '무너뜨릴 길을 판에서 눌러 주세요' : '몰래 볼 도착 카드를 판에서 눌러 주세요'}</T><Row>{ready && <B k="red" big on={() => (c === MAP ? use({ to: s.to }) : use({ x: s.x, y: s.y }))}>{c === MAP ? '몰래 보기' : '무너뜨리기'}</B>}{drop}{no}</Row></>;
}
// ── 체스, 장기, 바둑, 윷놀이, 알까기, 도둑잡기 ─────────────
/** 실수로 누르지 않게 한 번 더 묻는 버튼 */
function Sure({ label, ask, yes, on }: { label: string; ask: string; yes: string; on: () => void }) {
  const [open, set] = useState(false);
  return open ? <><span class="sure">{ask}</span><B k="red" on={() => { set(false); on(); }}>{yes}</B><B on={() => set(false)}>아니요</B></> : <B on={() => set(true)}>{label}</B>;
}
const GiveUp = () => <Sure label="기권" ask="정말 기권할까요?" yes="기권하기" on={() => act({ t: 'resign' })} />;
const eul = (w: string) => w + josa(w);
function Chess({ v, mine, g }: P<ChessState>) {
  const s = sel.value as { at: number; up?: number } | null;
  if (!mine) return <T>{v.check && !v.over ? '체크! ' : ''}{wait(g)}</T>;
  if (s?.up !== undefined) return <><T>폰이 끝까지 갔어요! 어떤 말로 바꿀까요?</T><Row>{[5, 4, 3, 2].map((k) => <B k="blue" on={() => { const { at, up } = s; sel.value = null; act({ t: 'move', from: at, to: up, up: k }); }}>{MEN[k]}</B>)}<B on={() => (sel.value = null)}>취소</B></Row></>;
  return <><T>{v.check ? <b class="alert">체크! 킹을 지켜야 해요. </b> : `내 차례 · ${g.mySeat ? '검은' : '흰'} 말 `}<small>{s ? `${eul(MEN[Math.abs(v.b[s.at])])} 옮길 칸을 눌러 주세요` : '움직일 말을 눌러 주세요'}</small></T><Row><GiveUp /></Row></>;
}
function Janggi({ v, mine, g }: P<JanggiState>) {
  const s = sel.value as { at: number } | null, me = g.mySeat!;
  if (v.phase === 'setup') return !mine ? <T>{wait(g)} <small>상차림을 고르는 중이에요</small></T> : <><T>상차림을 골라 주세요 <small>마와 상을 왼쪽부터 놓는 순서예요{me === 0 && v.form[1] !== null ? ` · 상대는 ${FORMS[v.form[1]].name}` : ''}</small></T><Row>{FORMS.map((f, i) => <B k="blue" on={() => act({ t: 'form', form: i })}>{f.text}</B>)}</Row></>;
  const say = v.check ? '장군! ' : v.face ? '빅장! ' : '';
  if (!mine) return <T>{say}{wait(g)}</T>;
  const k = s ? Math.abs(v.b[s.at]) : 0;
  return <><T>{v.check ? <b class="alert">장군! 궁을 지켜야 해요. </b> : v.face ? <b class="alert">빅장! 그대로 두면 점수로 끝나요. </b> : `내 차례 · ${me ? '한(빨강)' : '초(초록)'} `}<small>{s ? `${eul(k === 7 ? '궁' : TILE[me][k])} 옮길 자리를 눌러 주세요${POINT[k] ? ` · ${POINT[k]}점` : ''}` : '움직일 말을 눌러 주세요'}</small></T><Row>{!v.check && <Sure label="한 수 쉬기" ask={v.passed ? '상대도 쉬어서 점수로 끝나요. 쉴까요?' : '움직이지 않고 쉴까요?'} yes="쉬기" on={() => act({ t: 'pass' })} />}<GiveUp /></Row></>;
}
function Baduk({ v, mine, g }: P<BadukState>) {
  if (v.mark) return <><T>집을 세어 볼까요? <small>흐린 돌은 죽은 돌이에요. 잘못됐으면 그 돌을 눌러 바꿔 주세요</small></T>
    <T>흑 {v.score[0]}집 <small>집 {v.land[0]} + 잡은 돌 {v.pris[0]}</small> · 백 {v.score[1]}집 <small>집 {v.land[1]} + 잡은 돌 {v.pris[1]} + 덤 6.5</small></T>
    {mine ? <Row><B k="red" big on={() => act({ t: 'agree' })}>이대로 끝내기</B><B on={() => act({ t: 'resume' })}>더 두기</B></Row> : g.mySeat !== null && <T><small>상대가 확인하는 중이에요</small></T>}</>;
  if (!mine) return <T>{v.passes ? '한 수 쉬었어요. ' : ''}{wait(g)}</T>;
  const at = omokGhost.value, touch = matchMedia('(pointer: coarse)').matches;
  return <><T>{v.passes ? <b>상대가 쉬었어요. 나도 쉬면 집을 세요. </b> : `내 차례 · ${g.mySeat ? '백' : '흑'} `}<small>{v.ko >= 0 ? '방금 따인 패 자리에는 바로 둘 수 없어요' : '돌을 놓을 곳을 눌러 주세요'} · 따낸 돌 {v.caught[g.mySeat!]}</small></T>
    <Row>{at !== null && touch && canPut(v, at, g.mySeat!) && <B k="red" big on={() => act({ t: 'put', at })}>여기에 놓기</B>}<Sure label="한 수 쉬기" ask={v.passes ? '집을 세러 갈까요?' : '두지 않고 쉴까요?'} yes="쉬기" on={() => act({ t: 'pass' })} /><GiveUp /></Row></>;
}
function Yut({ v, mine, g }: P<YutState>) {
  const pool = v.pool.map((x) => YUT[x]).join(', '), shown = !busy.value;
  if (!mine) return <T>{shown && v.pool.length > 0 && <b>{pool} · </b>}{wait(g)}</T>;
  if (v.phase === 'throw') return <><T>{!shown ? '윷이 날아가요' : v.pool.length ? <><b>{pool}</b> 나왔어요. 한 번 더!</> : v.last?.caught.length && v.last.seat === g.mySeat && v.by === g.mySeat ? '잡았어요! 한 번 더 던져요' : '내 차례예요'}</T><B k="red" big off={busy.value} on={() => act({ t: 'throw' })}>윷 던지기</B></>;
  if (!shown) return <T>윷이 날아가요</T>;
  const { k, mal } = yutPick(v, g.mySeat!, sel.value), r = mal === undefined ? [] : route(v.mals[g.mySeat!][mal], v.pool[k]), to = r[r.length - 1], n = mal === undefined ? 0 : stack(v, g.mySeat!, mal).length;
  const foe = to === undefined ? -1 : v.mals.findIndex((ms, p) => p !== g.mySeat && ms.some((m) => m.at === to && to !== YUT_OUT));
  return <><T><b>{YUT[v.pool[k]]}</b> <small>{mal === undefined ? '움직일 말을 눌러 주세요' : `${n > 1 ? `업은 말 ${n}개, ` : ''}${to === YUT_OUT ? '이 말이 나요!' : foe >= 0 ? `${g.seats[foe].name}님의 말을 잡아요!` : '빨간 자리로 가요'}`}</small></T>
    <Row>{v.pool.length > 1 && v.pool.map((x, i) => <button class={`btn ${i === k ? 'blue' : 'white'}`} aria-pressed={i === k} disabled={!movable(v, g.mySeat!, i).length} onClick={() => (sel.value = { k: i })}>{YUT[x]}</button>)}<B k="red" big off={mal === undefined} on={() => { sel.value = null; act({ t: 'move', mal, k }); }}>말 움직이기</B></Row></>;
}
function Flick({ v, mine, g }: P<FlickState>) {
  const s = sel.value as FlickSel | null;
  if (!mine || busy.value) return <T>{busy.value ? '돌이 굴러가요' : wait(g)}</T>;
  if (!s) return <T>내 돌을 뒤로 당겼다 놓으세요 <small>또는 돌을 눌러서 방향과 힘을 정해요 · 남은 돌 {alive(v, g.mySeat!)}개</small></T>;
  const aimed = !!(s.dx || s.dz);
  return <><T>{aimed ? '힘을 정하고 튕겨요' : '보낼 방향의 판을 눌러 주세요'}</T>{aimed && <label class="power">힘<input type="range" min="10" max="100" value={Math.round(s.p * 100)} aria-label="튕기는 힘" onInput={(e) => (sel.value = { ...s, p: +e.currentTarget.value / 100 })} /></label>}<Row>{aimed && <B k="red" big on={() => { sel.value = null; act({ t: 'flick', i: s.i, dx: s.dx * s.p, dz: s.dz * s.p }); }}>튕기기</B>}<B on={() => (sel.value = null)}>취소</B></Row></>;
}
function Thief({ v, mine, g }: P<ThiefView>) {
  const me = g.mySeat, nm = (i: number) => (i === me ? '나' : g.seats[i].name), l = v.last, at = sel.value?.at as number | undefined;
  const joker = l && l.card === 52 && (l.seat === me || l.from === me) ? (l.seat === me ? '앗, 조커를 뽑았어요! ' : '휴, 조커가 넘어갔어요! ') : '';
  if (!mine) return <T>{joker}{me !== null && v.out.includes(me) ? `${v.out.indexOf(me) + 1}등으로 다 털었어요! ` : ''}{v.loser === null && `${nm(v.turn)}${v.turn === me ? '' : '님'}이 ${v.from === me ? '내' : `${nm(v.from)}님의`} 카드를 뽑는 중`}{me === null && ' · 관전 중'}</T>;
  return <><T>{joker}{nm(v.from)}님의 카드 가운데 한 장을 골라요 <small>내 패 {v.hand.length}장</small></T><B k="red" big off={at === undefined} on={() => act({ t: 'draw', at })}>이 카드 뽑기</B></>;
}
const signed = (n: number) => `${n > 0 ? '+' : ''}${n}`;
function Nope({ v, mine, g }: P<NopeView>) {
  const me = g.mySeat; if (v.over) return <T>카드가 모두 나갔어요</T>; if (!mine) return <T>{wait(g)} <small>{v.card}번 카드에 칩 {v.pot}개</small></T>;
  const add = pain([...v.cards[me!], v.card]) - pain(v.cards[me!]), chips = v.chips[me!]!;
  return <><T>{v.card}번 카드를 가져갈까요? <small>가져가면 {signed(add - v.pot)}점 (카드 {signed(add)}, 칩 -{v.pot})</small></T><Row><B k="red" big on={() => act({ t: 'take' })}>가져가기</B><B k="blue" big off={!chips} on={() => act({ t: 'no' })}>사양하기 <small>칩 1개 · 남은 칩 {chips}</small></B></Row></>;
}
function LineP({ v, mine, g }: P<LineView>) {
  const now = v.now === STAR ? '별(아무 숫자)' : `${v.now}`, at = sel.value?.at as number | undefined, me = g.mySeat, w = <small>{v.round}/{CELLS}번째{me !== null && ` · 지금 ${streams(v.boards[me]).score}점`}</small>;
  if (!mine) return <T>{me !== null ? '적었어요. ' : ''}{v.over ? '모두 적었어요' : `${v.at.filter((x) => x === null).length}명이 고르는 중`}{me === null && ' · 관전 중'} {w}</T>;
  return <><T>이번 숫자는 <b class="num">{now}</b>{at === undefined ? '. 적을 칸을 골라 주세요' : `. ${at + 1}번 칸에 적을까요?`} {w}</T>{at !== undefined && <B k="red" big on={() => act({ t: 'put', at })}>{at + 1}번 칸에 적기</B>}</>;
}
function Pirate({ v, mine, g }: P<PirateView>) {
  const me = g.mySeat, c = sel.value?.card as number | undefined, nm = (i: number) => (i === me ? '나' : g.seats[i].name), r = <small>{v.round}/10 라운드</small>;
  if (v.phase === 'end') return <><T>{v.round}라운드 결과 {me !== null && <b>{signed(v.gain[me])}점</b>} <small>{v.gain.map((x, i) => `${nm(i)} ${signed(x)}`).join(' · ')}</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 라운드</B>}</>;
  if (v.phase === 'bid') return mine ? <><T>카드 {v.size}장으로 몇 번 이길까요? {r}</T><Row>{Array.from({ length: v.size + 1 }, (_, n) => <B on={() => act({ t: 'bid', n })}>{n}</B>)}</Row></> : <T>{me !== null ? `${v.bids[me]}번 이기기로 했어요. ` : ''}다른 사람들이 정하는 중이에요 {r}</T>;
  const my = me === null ? '' : `내 목표 ${v.won[me]}/${v.bids[me]}승`, l = leadSuit(v.trick);
  if (!mine) return <T>{!v.trick.length && v.last ? `${nm(v.last.winner)}${v.last.winner === me ? '가' : '님이'} 이겼어요. ` : ''}{wait(g)} <small>{my}</small></T>;
  return <><T>{c === undefined ? (l >= 0 && v.hand.some((x) => x < 56 && Math.floor(x / 14) === l) ? `${SUIT_NAME[l]} 카드를 내야 해요. 특별 카드는 언제든 낼 수 있어요` : '낼 카드를 골라 주세요') : `${pirateName(c)}${kindOf(c) === 'flee' ? ' · 지는 카드' : ''}`} <small>{my}</small></T>{c !== undefined && <Row>{c === TWIN ? <><B k="red" big on={() => act({ t: 'play', card: c, flee: false })}>해적으로 내기</B><B k="blue" big on={() => act({ t: 'play', card: c, flee: true })}>도망으로 내기</B></> : <B k="red" big on={() => act({ t: 'play', card: c })}>내기</B>}</Row>}</>;
}
function Mancala({ v, mine, g }: P<MancalaState>) {
  const p = sel.value?.pit as number | undefined, me = g.mySeat; if (v.over) return <T>한쪽이 모두 비었어요</T>; if (!mine) return <T>{wait(g)}</T>;
  const q = p === undefined ? null : sow([...v.b], me!, p), got = q ? (() => { const b = [...v.b]; sow(b, me!, p!); return b[store(me!)] - v.b[store(me!)]; })() : 0;
  return <><T>{v.last?.seat === me && v.last.again ? '내 창고에서 끝나서 한 번 더! ' : ''}{!q ? '내 쪽 구멍을 골라 주세요' : q.took ? `맞은편 돌을 잡아요! 창고 +${got}` : q.again ? '내 창고에서 끝나요. 한 번 더!' : got ? `창고 +${got}` : '창고에는 들어가지 않아요'}</T>{q && <B k="red" big on={() => act({ t: 'sow', pit: p })}>돌 {v.b[p!]}개 뿌리기</B>}</>;
}
function Star({ v, mine, g }: P<StarState>) {
  const me = g.mySeat, n = me === null ? null : <small>도착 {arrived(v, me)}/10</small>; if (!mine) return <T>{wait(g)} {n}</T>;
  return <T>{sel.value?.at === undefined ? '움직일 내 말을 골라 주세요' : '초록색 자리 가운데 갈 곳을 골라 주세요'} {n}</T>;
}
function Trek({ v, mine, g }: P<TrekView>) {
  const me = g.mySeat, c = sel.value?.card as number | undefined;
  if (v.phase === 'end') return <><T>{v.round}번째 탐험 결과 <small>{v.gain.map((x, i) => `${i === me ? '나' : g.seats[i].name} ${signed(x)}`).join(' · ')}</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 탐험 떠나기</B>}</>;
  if (!mine) return <T>{wait(g)} <small>남은 카드 {v.deck}장</small></T>;
  if (v.phase === 'draw') return <><T>카드를 한 장 가져오세요 <small>더미나 빛나는 버린 카드를 눌러요</small></T><B k="blue" big on={() => act({ t: 'draw', from: -1 })}>더미에서 가져오기</B></>;
  if (c === undefined) return <T>탐험에 놓거나 버릴 카드를 골라 주세요 <small>남은 카드 {v.deck}장</small></T>;
  const r = v.rows[me!][landOf(c)], ok = fitsRow(r, c), to = ok ? trekWorth([...r, c]) : 0;
  return <><T>{trekName(c)} <small>{!ok ? (numOf(c) ? '앞 카드보다 작아서 놓을 수 없어요' : '숫자를 놓은 뒤에는 투자할 수 없어요') : r.length ? `${signed(trekWorth(r))} → ${signed(to)}점` : `새 탐험 시작! ${signed(to)}점부터`}</small></T><Row><B k="red" big off={!ok} on={() => act({ t: 'play', card: c })}>탐험에 놓기</B><B big on={() => act({ t: 'play', card: c, drop: true })}>버리기</B></Row></>;
}
function Slap({ v, mine, g }: P<SlapView>) {
  const me = g.mySeat, nm = (i: number) => (i === me ? '내가' : `${g.seats[i].name}님이`), hit = (move: number) => act({ t: 'slap', move, tick: v.tick }), done = me !== null && v.slaps.includes(me), turn = mine && v.phase === 'flip' && v.turn === me;
  useEffect(() => { if (me === null) return; const f = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(-1); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  const l = v.last, why = l && `${nm(l.seat)} ${l.why === 'late' ? '가장 늦었어요' : l.why === 'wrong' ? '잘못 쳤어요' : '몸짓이 틀렸어요'} (+${l.got}장)`;
  return <><T>{done ? '쳤어요!' : v.phase === 'slap' ? '지금이에요!' : why ?? (turn ? '내 차례예요. 카드를 펼쳐요' : me === null ? wait(g) : `${g.seats[v.turn].name}님이 펼치는 중`)} <small>다음 말은 "{WORDS[(v.say + 1) % 5]}"</small></T>{me !== null && <><Row><B k="red" big off={done} on={() => hit(-1)}>치기!</B><B k="blue" big off={!turn || !v.down[me]} on={() => act({ t: 'flip' })}>펼치기</B></Row><div class="btns three">{GESTURES.map((m, i) => <B off={done} on={() => hit(i)}><Ic n={m.icon} s={26} /> {m.move.split(' ')[0]}</B>)}</div></>}</>;
}
function Sea({ v, mine, g }: P<SeaView>) {
  const me = g.mySeat, at = sel.value?.at as number | undefined, f = (sel.value?.fleet as Ship[] | undefined) ?? v.start, l = v.last;
  if (me !== null && !v.ready[me]) { const ok = !!f && okFleet(f), k = sel.value?.ship as number | undefined; return <><T>배를 숨겨 주세요 <small>{!ok ? '배가 겹쳤어요. 빨간 배를 옮겨 주세요' : k === undefined ? '배를 끌어서 옮기고, 눌러서 돌려요' : `${SHIPS[k].name}(${SHIPS[k].n}칸) · 한 번 더 누르면 돌아요`}</small></T><Row><B k="red" big off={!ok} on={() => act({ t: 'set', ships: f })}>준비 끝</B><B big on={() => { sel.value = { fleet: randomFleet(Math.random) }; }}>섞기</B></Row></>; }
  const news = l && `${place(l.at)} ${l.sunk !== null ? `${SHIPS[l.sunk].name} 격침!` : l.hit ? '명중!' : '빗나감'}`;
  if (!mine) return <T>{v.ready.every(Boolean) ? wait(g) : '상대가 배를 숨기는 중이에요'} {news && <small>{l!.seat === me ? '내가' : `${g.seats[l!.seat].name}님이`} {news}</small>}</T>;
  return <><T>{at === undefined ? '위쪽 바다에서 쏠 칸을 골라 주세요' : `${place(at)}에 쏠까요?`} {news && <small>{l!.seat === me ? '내가' : '상대가'} {news}</small>}</T>{at !== undefined && <B k="red" big on={() => act({ t: 'fire', at })}>{place(at)} 발사!</B>}</>;
}
function Seq({ v, mine, g }: P<SeqView>) {
  const me = g.mySeat, c = sel.value?.card as number | undefined, n = g.seats.length, t = me === null ? -1 : teamOf(me, n), w = me === null ? null : <small>{v.rows.filter((r) => r.team === t).length}/{goalOf(n)}줄{n === 4 && ` · 우리 편 ${g.seats[(me + 2) % 4].name}`}</small>;
  if (!mine) return <T>{wait(g)} {w}</T>; if (c === undefined) return <T>카드를 고르면 놓을 수 있는 칸이 빛나요 {w}</T>;
  if (!spotsFor(v, t, c).length) return <><T>{seqText(c)}{josa('카드')} 쓸 수 있는 칸이 없어요</T><B k="blue" big off={v.swapped && v.hand.some((x) => spotsFor(v, t, x).length)} on={() => act({ t: 'swap', card: c })}>새 카드로 바꾸기</B></>;
  return <T>{knife(c) ? `${seqText(c)}: 떼어 낼 상대 칩을 눌러 주세요` : wild(c) ? `${seqText(c)}: 빈칸 아무 데나 놓을 수 있어요` : `${seqText(c)} 칸을 눌러 주세요`} {w}</T>;
}
function Gostop({ v, mine, g }: P<GoView>) {
  const me = g.mySeat, c = sel.value?.card as number | undefined, n = g.seats.length, nm = (i: number) => (i === me ? '나' : g.seats[i].name), t = me === null ? null : tally(v.got[me]);
  if (v.phase === 'end') { const w = v.win!; return <><T>{w.seat === null ? '아무도 나지 못했어요. 무승부!' : <>{nm(w.seat)} 승리! +{w.points}점 <small>{[...w.lines.map(([a, k]) => `${a} ${k}점`), ...w.times].join(' · ')}</small></>}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판 ({v.deal + 1}/3)</B>}</>; }
  const s = t && <small>{t.total}점 / {needFor(n)}점{t.lines.length > 0 && ` · ${t.lines.map(([a]) => a).join(', ')}`}</small>; if (!mine) return <T>{wait(g)} {s}</T>;
  if (v.phase === 'go') return <><T>{t!.total}점이에요! 더 모을까요, 끝낼까요? <small>{t!.lines.map(([a, k]) => `${a} ${k}`).join(' · ')}</small></T><Row><B k="red" big on={() => act({ t: 'go' })}>{v.gos[me!] + 1}고!</B><B k="blue" big on={() => act({ t: 'stop' })}>스톱</B></Row></>;
  if (v.phase === 'pick') return <><T>뒤집은 {hwaName(v.flip!)}{josa(hwaName(v.flip!).slice(-1))} 무엇과 맞출까요?</T><Row>{v.floor.filter((x) => monthOf(x) === monthOf(v.flip!) && x !== v.flip).map((x) => <B on={() => act({ t: 'pick', take: x })}>{hwaName(x)}</B>)}</Row></>;
  const bomb = c !== undefined && v.hand.filter((x) => monthOf(x) === monthOf(c)).length === 3 && v.floor.filter((x) => monthOf(x) === monthOf(c)).length === 1, ch = c === undefined ? null : choice(v.floor, c), f = c === undefined ? 0 : v.floor.filter((x) => monthOf(x) === monthOf(c)).length;
  return <><T>{c === undefined ? <>낼 카드를 골라 주세요 <small>초록 테두리는 맞는 짝이 있어요</small></> : ch ? `${hwaName(c)}: 바닥에서 가져갈 카드를 골라 주세요` : `${hwaName(c)}${f ? '' : ' · 맞는 짝이 없어 바닥에 놓여요'}`} {s}</T>{(c !== undefined || v.skip[me!] > 0) && <Row>{bomb && <B k="red" big on={() => act({ t: 'bomb', month: monthOf(c!) })}>폭탄!</B>}{ch ? ch.map((x) => <B on={() => act({ t: 'play', card: c, take: x })}>{hwaName(x)} 먹기</B>) : c !== undefined && <B k={bomb ? 'white' : 'red'} big on={() => act({ t: 'play', card: c })}>{f ? '먹기' : '내기'}</B>}{v.skip[me!] > 0 && <B big on={() => act({ t: 'turn' })}>더미만 뒤집기</B>}</Row>}</>;
}
/** 홀덤, 섯다, 인디언 포커가 함께 쓰는 걸기 버튼 */
function BetRow({ b, me }: { b: Bets; me: number }) {
  const o = betOptions(b, me), to = Math.max(o.min, Math.min(o.max, (sel.value?.to as number | undefined) ?? o.min)), set = (n: number) => { sel.value = { to: Math.max(o.min, Math.min(o.max, Math.round(n))) }; }, pot = potOf(b), all = to === b.bet[me] + b.stack[me];
  return <>
    {o.can && <div class="stake"><button class="btn white" aria-label="하나 줄이기" disabled={to <= o.min} onClick={() => set(to - 1)}>−</button><input type="range" aria-label="걸 칩" min={o.min} max={o.max} value={to} onInput={(e) => set(+e.currentTarget.value)} /><button class="btn white" aria-label="하나 늘리기" disabled={to >= o.max} onClick={() => set(to + 1)}>+</button></div>}
    {o.can && o.max - o.min > 3 && <span class="sorts"><button class="link" onClick={() => set(b.high + pot / 2)}>판돈의 반</button><button class="link" onClick={() => set(b.high + pot)}>판돈만큼</button><button class="link" onClick={() => set(o.max)}>최대</button></span>}
    {o.can && <B k="red" big on={() => act({ t: 'raise', to })}>{all ? `올인 ${to}개` : b.high ? `${to}개로 올리기` : `${to}개 걸기`}</B>}
    <Row><B k="blue" big on={() => act({ t: 'call' })}>{o.call ? (o.call === b.stack[me] ? `올인 콜 ${o.call}개` : `콜 ${o.call}개`) : '체크'}</B><B big on={() => act({ t: 'fold' })}>다이</B></Row>
  </>;
}
const potWin = (g: GameSnapshot, won: number[], seats: number[], names: (string | null)[] | null) => { const nm = (i: number) => (i === g.mySeat ? '나' : g.seats[i].name); return seats.map((i) => `${nm(i)}${names?.[i] ? ` ${names[i]}` : ''} +${won[i]}개`).join(', '); };
function Holdem({ v, mine, g }: P<HoldemView>) {
  const me = g.mySeat, r = <small>{v.hand}/{HOLD}판 · 판돈 {potOf(v.b)}개</small>;
  if (v.phase === 'end') return <><T>{potWin(g, v.win!.won, v.win!.seats, v.win!.names)} <small>{v.hand}/{HOLD}판</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판</B>}</>;
  if (!mine) return <T>{me !== null && v.b.fold[me] && v.b.put[me] > 0 ? '이번 판은 접었어요. ' : ''}{wait(g)} {r}</T>;
  return <><T>{['첫 두 장을 보고 정해요', '플롭! 카드 세 장이 나왔어요', '턴! 네 번째 카드예요', '리버! 마지막 카드예요'][v.street]} {r}</T><BetRow b={v.b} me={me!} /></>;
}
function Indian({ v, mine, g }: P<IndianView>) {
  const me = g.mySeat, r = <small>{v.hand}/{INDH}판 · 판돈 {potOf(v.b)}개</small>;
  if (v.phase === 'end') { const c = me === null ? -1 : v.card[me]; return <><T>{potWin(g, v.win!.won, v.win!.seats, null)} {c !== null && c >= 0 && <small>내 숫자는 {indNum(c)}였어요{v.win!.fine[me!] ? `. 10을 들고 접어서 벌칙 ${v.win!.fine[me!]}개!` : ''}</small>}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판</B>}</>; }
  if (!mine) return <T>{me !== null && v.b.fold[me] && v.b.put[me] > 0 ? '이번 판은 접었어요. ' : ''}{wait(g)} {r}</T>;
  const top = Math.max(...v.card.map((c, i) => (i !== me && c !== null && c >= 0 && !v.b.fold[i] ? indNum(c) : 0)));
  return <><T>상대 가운데 가장 큰 수는 {top}. 내 수는 더 클까요? {r}</T><BetRow b={v.b} me={me!} /></>;
}
function Seotda({ v, mine, g }: P<SeotdaView>) {
  const me = g.mySeat, my = me === null ? null : v.cards[me], r = <small>{v.hand}/{SEOH}판 · 판돈 {potOf(v.b)}개</small>;
  if (v.phase === 'end') return <><T>{potWin(g, v.win!.won, v.win!.seats, v.win!.names)} <small>{v.hand}/{SEOH}판</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판</B>}</>;
  if (!mine) return <T>{me !== null && v.b.fold[me] && v.b.put[me] > 0 ? '이번 판은 죽었어요. ' : ''}{wait(g)} {r}</T>;
  return <><T>{my!.length === 2 ? <>내 패는 <b>{seotdaHand(my![0], my![1]).name}</b></> : `첫 장은 ${seoMon(my![0])}월. 한 장 더 받기 전에 걸어요`} {r}</T><BetRow b={v.b} me={me!} /></>;
}
function Blackjack({ v, mine, g }: P<JackView>) {
  const me = g.mySeat, r = <small>{v.round}/{JACKR}판</small>;
  if (v.phase === 'end') { const q = me === null ? 0 : v.gain[me], d = count(v.dealer).n; return <><T>딜러 {natural(v.dealer) ? '블랙잭' : d > 21 ? `${d}, 버스트!` : d} · {me !== null && v.boxes[me].length > 0 && <b>{q > 0 ? `칩 +${q}개!` : q ? `칩 ${q}개` : '비겼어요'}</b>} {r}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판</B>}</>; }
  if (!mine) return <T>{v.phase === 'bet' ? (me !== null && v.bets[me] ? `칩 ${v.bets[me]}개를 걸었어요. ` : '') + '다른 사람들이 거는 중이에요' : wait(g)} {r}</T>;
  if (v.phase === 'bet') { const x = v.stack[me!], lo = Math.min(JACKMIN, x), n = Math.max(lo, Math.min(x, (sel.value?.n as number | undefined) ?? Math.min(10, x))), set = (k: number) => { sel.value = { n: Math.max(lo, Math.min(x, k)) }; }; return <><T>칩을 얼마나 걸까요? {r}</T><div class="stake"><button class="btn white" aria-label="다섯 개 줄이기" disabled={n <= lo} onClick={() => set(n - 5)}>−</button><input type="range" aria-label="걸 칩" min={lo} max={x} value={n} onInput={(e) => set(+e.currentTarget.value)} /><button class="btn white" aria-label="다섯 개 늘리기" disabled={n >= x} onClick={() => set(n + 5)}>+</button></div><B k="red" big on={() => act({ t: 'bet', n })}>칩 {n}개 걸기 <small>가진 칩 {x}개</small></B></>; }
  const b = v.boxes[me!][v.at], c = count(b.cards);
  return <><T>{v.boxes[me!].length > 1 && `${v.at + 1}번째 묶음 · `}내 합은 <b>{c.n}</b>{c.soft && <small> A를 1로 바꿀 수 있어요</small>}. 더 받을까요?</T><Row><B k="red" big on={() => act({ t: 'hit' })}>한 장 더 (히트)</B><B k="blue" big on={() => act({ t: 'stand' })}>그만 (스탠드)</B>{canDouble(v, me!, b) && <B on={() => act({ t: 'double' })}>더블 <small>{b.bet}개 더 걸고 딱 한 장</small></B>}{canSplit(v, me!, b) && <B on={() => act({ t: 'split' })}>나누기 (스플릿)</B>}</Row></>;
}
function Hula({ v, mine, g }: P<HulaView>) {
  const me = g.mySeat, nm = (i: number) => (i === me ? '나' : g.seats[i].name), at = (sel.value?.cards ?? []) as number[], r = <small>{v.round}/{HULAH}판{me !== null && ` · 내 패 합 ${sumOf(v.hand)}`}</small>;
  if (v.phase === 'end') { const e = v.end!; return <><T>{e.kind === 'hula' ? `${nm(e.seat!)} 훌라! 벌점이 두 배예요` : e.kind === 'out' ? `${e.seat === me ? '내가' : `${nm(e.seat!)}님이`} 손을 다 비웠어요!` : e.kind === 'deck' ? '더미가 떨어졌어요' : e.trap ? `${nm(e.seat!)} 스톱 실패, 바가지!` : `${nm(e.seat!)} 스톱 성공!`} <small>{e.gain.map((x, i) => `${nm(i)} +${x}`).join(' · ')}</small></T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판</B>}</>; }
  if (!mine) return <T>{wait(g)} {r}</T>;
  const top = v.drop[v.drop.length - 1], reg = v.reg[me!];
  if (v.phase === 'draw') {
    const ok = top !== undefined && at.length > 0 && isMeld([...at, top]), on = top !== undefined && reg ? v.melds.flatMap((m, i) => (meldFits(m, top) ? [i] : [])) : [], all = top === undefined ? undefined : melds([...v.hand, top]).find((m) => m.includes(top) && m.length > 1);
    return <><T>{at.length ? (ok ? '버린 카드와 묶음이 돼요!' : '고른 카드는 버린 카드와 묶음이 안 돼요') : '카드를 가져와 주세요'} {r}</T><Row><B k={ok ? 'white' : 'red'} big on={() => act({ t: 'draw' })}>더미에서 가져오기</B>{ok ? <B k="red" big on={() => act({ t: 'thanks', cards: at })}>땡큐로 등록</B> : all && <B k="blue" on={() => (sel.value = { cards: all.filter((c) => c !== top) })}>땡큐할 카드 고르기</B>}{on.map((i) => <B k="blue" on={() => act({ t: 'thanks', cards: [], meld: i })}>{hulaName(top)} 땡큐로 붙이기</B>)}{reg && <B on={() => act({ t: 'stop' })}>스톱 <small>내 합이 가장 작으면 승리</small></B>}</Row></>;
  }
  const good = isMeld(at), one = at.length === 1 ? at[0] : undefined, on = one !== undefined && reg ? v.melds.flatMap((m, i) => (meldFits(m, one) ? [i] : [])) : [], can = melds(v.hand)[0];
  return <><T>{!at.length ? '등록하거나, 한 장을 버리면 차례가 끝나요' : good ? `${[...at].sort((a, b) => a - b).map(hulaName).join(' ')}: 등록할 수 있어요` : on.length ? `${hulaName(one!)}: 깔린 묶음에 붙일 수 있어요` : one !== undefined ? `${hulaName(one)} 버릴까요?` : '같은 숫자나 같은 무늬 연속으로 3장을 모아요'} {r}</T><Row>{good && <B k="red" big on={() => act({ t: 'meld', cards: at })}>등록하기</B>}{on.map((i) => <B k="blue" big on={() => act({ t: 'add', card: one, meld: i })}>{v.melds[i].cards.slice(0, 2).map(hulaName).join(' ')}… 에 붙이기</B>)}{one !== undefined && <B k={good || on.length ? 'white' : 'red'} big on={() => act({ t: 'drop', card: one })}>버리기</B>}{!at.length && can && <B k="blue" on={() => (sel.value = { cards: can })}>등록할 묶음 찾기</B>}</Row></>;
}
function Domino({ v, mine, g }: P<DominoView>) {
  const me = g.mySeat, who = (i: number) => (i === me ? '내가' : `${g.seats[i].name}님이`), at = sel.value?.tile as number | undefined, r = <small>{v.round}번째 판 · {DOMG}점 먼저</small>;
  if (v.phase === 'end') { const w = v.win!; return <><T>{w.seat === null ? '모두 막히고 눈도 같아서 비겼어요' : `${who(w.seat)} ${w.blocked ? '남은 눈이 가장 적어요!' : '손을 비웠어요!'} +${w.points}점`}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 판</B>}</>; }
  if (!mine) return <T>{wait(g)} {r}</T>;
  const can = v.hand.some((t) => domSpots(v.chain, t).length);
  if (!can) return <><T>{v.pool ? '놓을 타일이 없어요. 놓을 수 있을 때까지 가져와요' : '놓을 타일도, 가져올 타일도 없어요'} {r}</T>{v.pool ? <B k="red" big on={() => act({ t: 'draw' })}>한 장 가져오기 <small>남은 타일 {v.pool}</small></B> : <B k="red" big on={() => act({ t: 'pass' })}>패스</B>}</>;
  const sp = at === undefined ? [] : domSpots(v.chain, at);
  return <><T>{at === undefined ? (v.chain.length ? `양 끝의 눈은 ${v.chain[0].a}과 ${v.chain[v.chain.length - 1].b}. 같은 눈이 있는 타일을 골라요`.replace(/([2459])과/, '$1와') : '처음 놓을 타일을 골라 주세요') : !v.chain.length ? '이 타일로 시작할까요?' : '어느 끝에 붙일까요?'} {r}</T>{at !== undefined && <Row>{sp.map((e) => <B k="red" big on={() => act({ t: 'play', tile: at, end: e })}>{!v.chain.length ? '놓기' : `${e === 'l' ? v.chain[0].a : v.chain[v.chain.length - 1].b} 쪽에 놓기${sp.length > 1 && v.chain[0].a === v.chain[v.chain.length - 1].b ? (e === 'l' ? ' (처음)' : ' (끝)') : ''}`}</B>)}</Row>}</>;
}
export const PROMPTS: Record<string, (p: P<any>) => ComponentChildren> = { tour: Tour, runs: Runs, west: West, isle: Isle, gems: Gems, rail: Rail, herd: Herd, snack: Snack, vault: Vault, pearl: Pearl, mine: Mine, fence: Fence, bell: Bell, letter: Letter, paper: Paper, mosaic: Mosaic, shapes: Shapes, spot: Spot, ice: Ice, quest: Quest, castle: Castle, kaiju: Kaiju, coup: Coup, ruins: Ruins, realm: Realm, climb: Climb, ranks: Ranks, colors: Colors, lobo: Lobo, bugs: Bugs, clue: Clue, dig: Dig, chess: Chess, janggi: Janggi, baduk: Baduk, yut: Yut, flick: Flick, thief: Thief, nope: Nope, line: LineP, pirate: Pirate, mancala: Mancala, star: Star, trek: Trek, slap: Slap, sea: Sea, seq: Seq, gostop: Gostop, blackjack: Blackjack, holdem: Holdem, indian: Indian, seotda: Seotda, hula: Hula, domino: Domino };
export function note(g: GameSnapshot, i: number): string | null {
  const v = g.view;
  switch (g.id) {
    case 'ranks': return `${placeName(v.order.indexOf(i), v.order.length)} · ${v.score[i]}점`;
    case 'colors': return `${v.counts[i]}장`;
    case 'lobo': return v.lives[i] < 0 ? '탈락' : `목숨 ${v.lives[i]}`;
    case 'bugs': return `손 ${v.counts[i]}장`;
    case 'clue': return v.out[i] ? '지목 실패' : `${SUSPECTS[i].name} · 카드 ${v.counts[i]}장`;
    case 'dig': return `금 ${v.gold[i]} · 카드 ${v.counts[i]}`;
    case 'tour': return v.alive[i] ? `${won(v.cash[i])}${v.stuck[i] ? ' · 무인도' : ''}` : '파산';
    case 'runs': return `${v.counts[i]}장`;
    case 'west': return v.hp[i] > 0 ? `생명 ${v.hp[i]}${v.roles[i] === 'sheriff' ? ' · 보안관' : ''}` : '탈락';
    case 'isle': return `${points(v, i) + v.vp[i]}점 · 자원 ${v.counts[i]}${v.devs[i] ? ` · 카드 ${v.devs[i]}` : ''}`;
    case 'gems': return `${v.points[i]}점${v.kept[i].length ? ` · 맡음 ${v.kept[i].length}` : ''}`;
    case 'bell': return v.down[i] + v.up[i] ? `카드 ${v.down[i] + v.up[i]}장` : '탈락';
    case 'letter': return `편지 ${v.wins[i]}/${goalFor(v.wins.length)}${v.out[i] ? ' · 탈락' : v.safe[i] ? ' · 보호' : ''}`;
    case 'paper': return `${paperScore(v, i)}점 · 블록 ${v.left[i].length}개`;
    case 'mosaic': case 'shapes': return `${v.score[i]}점`;
    case 'spot': return `${v.score[i]}장${v.miss[i] ? ' · 쉼' : ''}`;
    case 'ice': return `물고기 ${v.score[i]}`;
    case 'quest': return v.phase !== 'done' && i === v.leader ? '대장' : v.roles[i] ? SIDE_NAME[v.roles[i] as Side] : '';
    case 'rail': return `${v.score[i]}점 · 기차 ${v.trains[i]}`;
    case 'herd': return `황소 머리 ${v.score[i]}`;
    case 'snack': return `${v.score[i]}점 · 푸딩 ${v.puddings[i] + v.plates[i].filter((c: number) => dishOf(c) === 6).length * (v.over ? 0 : 1)}`;
    case 'vault': { const n = v.hands[i].filter((x: { open: boolean }) => !x.open).length; return n ? `비밀 ${n}` : '탈락'; }
    case 'pearl': return `${v.wins[i]}승 · 원판 ${v.roses[i] + (v.skull[i] ? 1 : 0)}`;
    case 'mine': return `${v.score[i]}만 달러 · 주사위 ${v.left[i]}`;
    case 'fence': return `벽 ${v.left[i]}`;
    case 'castle': return `${v.score[i]}점 · 일꾼 ${v.men[i]}`;
    case 'kaiju': return v.hp[i] ? `${v.vp[i]}점 · 생명 ${v.hp[i]}` : '쓰러짐';
    case 'coup': return v.counts[i] ? `카드 ${v.counts[i]} · 금화 ${v.coins[i]}` : '탈락';
    case 'ruins': return `${ruinsTotal(v, i)}점${v.inside[i] && v.phase === 'choose' ? ` + ${v.hand[i]}` : ''}`;
    case 'realm': return `${realmTotal(v.realms[i])}점`;
    case 'climb': return `정상 ${tops(v, i)}/3`;
    case 'chess': return i ? '흑' : '백';
    case 'janggi': return `${i ? '한' : '초'} ${janggiPoints(v.b, i)}점`;
    case 'baduk': return `${i ? '백' : '흑'}${v.caught[i] ? ` · 따냄 ${v.caught[i]}` : ''}`;
    case 'yut': return `난 말 ${homeCount(v, i)}/4`;
    case 'flick': return `돌 ${alive(v, i)}개`;
    case 'nope': return v.chips[i] === null ? `벌점 ${pain(v.cards[i])}` : `${pain(v.cards[i]) - v.chips[i]}점`;
    case 'line': return `${streams(v.boards[i]).score}점`;
    case 'pirate': return `${v.score[i]}점${v.phase === 'play' ? ` · ${v.won[i]}/${v.bids[i]}승` : ''}`;
    case 'mancala': return `돌 ${v.b[store(i)]}`;
    case 'star': return `${arrived(v, i)}/10`;
    case 'trek': return `${v.score[i]}점`;
    case 'slap': return v.down[i] ? `${v.down[i]}장` : '0장!';
    case 'sea': return v.ready[i] ? `남은 배 ${5 - v.sunk[i].length}` : '배치 중';
    case 'seq': return `${'파빨초'[teamOf(i, v.counts.length)]}${teamOf(i, v.counts.length) === 1 ? '강' : teamOf(i, v.counts.length) ? '록' : '랑'} ${v.rows.filter((r: { team: number }) => r.team === teamOf(i, v.counts.length)).length}줄`;
    case 'blackjack': return v.stack[i] || v.boxes[i].length ? `칩 ${v.stack[i]}` : '탈락';
    case 'holdem': case 'indian': case 'seotda': return v.b.stack[i] || v.b.put[i] ? `칩 ${v.b.stack[i]}` : '탈락';
    case 'hula': return `벌점 ${v.score[i]}`;
    case 'domino': return `${v.score[i]}점`;
    case 'gostop': return `${v.score[i]}점`;
    case 'thief': return v.out.includes(i) ? `${v.out.indexOf(i) + 1}등` : `${v.counts[i]}장`;
    default: return null;
  }
}
