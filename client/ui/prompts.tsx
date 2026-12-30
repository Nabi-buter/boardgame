/** 새 게임들의 안내 문구와 버튼 */
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameSnapshot } from '../../shared/protocol.ts';
import { wallError } from '../../shared/games/fence.ts';
import type { FenceState } from '../../shared/games/fence.ts';
import { rowFor, rowHeads, heads } from '../../shared/games/herd.ts';
import type { HerdView } from '../../shared/games/herd.ts';
import { COST, RATE, RES, VERTS, afford, hutOk, pathOk, EDGES, points } from '../../shared/games/isle.ts';
import type { IsleView } from '../../shared/games/isle.ts';
import { counts, goalFor, COURT, aims, mustCountess, targets } from '../../shared/games/letter.ts';
import type { LetterView } from '../../shared/games/letter.ts';
import type { BellView } from '../../shared/games/bell.ts';
import { covered, eachMove, placeError, shape } from '../../shared/games/paper.ts';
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
import { GLASS_HEX, paperTurn } from '../three/views/party.ts';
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
import { DISHES, ROUNDS, dishOf } from '../../shared/games/snack.ts';
import type { SnackView } from '../../shared/games/snack.ts';
import { BUILD, MAX_ROUNDS, SPACES, buildCost, toll } from '../../shared/games/tour.ts';
import type { TourState } from '../../shared/games/tour.ts';
import type { VaultView } from '../../shared/games/vault.ts';
import { send } from '../net.ts';
import { busy, byNumber, sel, say } from '../state.ts';
import { iconUrl } from '../three/assets.ts';
import { RAIL_HEX, RES_ICON } from '../three/views/boards.ts';
import { GEM_ICON, ROLE_ICON } from '../three/views/cards.ts';
import { runsDraft, runsMove } from '../three/views/tiles.ts';

const act = (action: unknown) => { sel.value = null; send({ t: 'act', action }); };
type P<V> = { g: GameSnapshot; v: V; mine: boolean };
const Ic = ({ n, s = 30 }: { n: string; s?: number }) => <img class="ic" src={iconUrl(n)} width={s} height={s} alt="" />;
const T = ({ children }: { children: ComponentChildren }) => <p class="turn">{children}</p>;
const Row = ({ children }: { children: ComponentChildren }) => <div class="btns">{children}</div>;
const B = ({ on, k = 'white', off, big, children }: { on: () => void; k?: string; off?: boolean; big?: boolean; children: ComponentChildren }) => <button class={`btn ${k} ${big ? 'big' : ''}`} disabled={off} onClick={on}>{children}</button>;
const wait = (g: GameSnapshot) => (g.actors.length === 0 ? '' : g.actors.length > 1 ? '다른 사람들이 고르는 중이에요' : `${g.seats[g.actors[0]].name}님 차례`) + (g.mySeat === null ? ' · 관전 중' : '');
/** 기록 속 {0}을 이름으로 */
export const named = (g: GameSnapshot, t: string) => t.replace(/\{(\d)\}/g, (_, i) => g.seats[+i]?.name ?? '');
const josa = (w: string) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');

function Tour({ v, mine, g }: P<TourState>) {
  const i = v.pos[v.turn], x = SPACES[i];
  if (!mine) return <T>{wait(g)} <small>{Math.min(v.round, MAX_ROUNDS)}/{MAX_ROUNDS}바퀴</small></T>;
  if (v.phase === 'roll') return <><T>내 차례 · 내 돈 {v.cash[g.mySeat!]} <small>{v.round}/{MAX_ROUNDS}바퀴</small></T><B k="red" big off={busy.value} on={() => act({ t: 'roll' })}>{v.dice[0] === v.dice[1] && v.rollId > 0 && v.log.length > 0 && v.again ? '한 번 더 굴리기' : '주사위 굴리기'}</B></>;
  if (v.phase === 'fly') { const to = sel.value?.to as number | undefined; return <><T>우주여행! 가고 싶은 칸을 판에서 눌러 주세요</T>{to !== undefined && <B k="red" big on={() => act({ t: 'fly', to })}>{SPACES[to].name}{v.owner[to] >= 0 && v.owner[to] !== g.mySeat ? ` (통행료 ${toll(v, to)})` : ''} 가기</B>}</>; }
  const cost = v.phase === 'buy' ? x.price : buildCost(i), after = { ...v, owner: v.owner.map((o, k) => (k === i ? v.turn : o)), level: v.level.map((l, k) => (k === i && v.phase === 'build' ? l + 1 : l)) };
  return <><T><Ic n={x.icon} s={38} /> {v.phase === 'buy' ? `${x.name}${josa(x.name)} 살까요?` : `${x.name}에 ${BUILD[v.level[i] + 1]}${josa(BUILD[v.level[i] + 1])} 지을까요?`} <small>내 돈 {v.cash[v.turn]} · 통행료 {toll(v, i) || 0} → {toll(after, i)}</small></T><Row><B k="red" big off={busy.value} on={() => act({ t: 'yes' })}>{cost} 내고 {v.phase === 'buy' ? '사기' : '짓기'}</B><B big off={busy.value} on={() => act({ t: 'no' })}>넘어가기</B></Row></>;
}
function Runs({ v, mine, g }: P<RunsView>) {
  const seat = g.mySeat!, d = runsDraft(v), sort = <button class="link" onClick={() => (byNumber.value = !byNumber.value)}>{byNumber.value ? '색깔별로 정렬' : '숫자별로 정렬'}</button>;
  if (!mine) return <><T>{wait(g)}</T>{g.mySeat !== null && sort}</>;
  const laid = d.sets.flat().filter((t) => v.hand.includes(t)).length, err = laid ? checkPlay(v.table, v.hand, v.opened[seat], d.sets) : null, sum = v.opened[seat] ? 0 : d.sets.filter((s) => s.some((t) => v.hand.includes(t))).reduce((a, s) => a + setValue(s), 0);
  return <>
    <T>{d.up.length ? `${d.up.length}장을 들었어요. 새 묶음으로 놓거나, 붙일 묶음을 눌러요` : laid ? (err ?? '좋아요! 확정하면 차례가 끝나요') : '내려놓을 타일을 눌러 주세요'}{!v.opened[seat] && <small> 첫 등록 {sum}/{OPEN}</small>}</T>
    <Row>{d.up.length > 0 && <B k="blue" on={() => runsMove(v, -1)}>새 묶음으로 놓기</B>}{laid > 0 && !d.up.length && <B k="red" off={!!err} on={() => act({ t: 'play', sets: d.sets })}>확정하기</B>}{(laid > 0 || d.up.length > 0 || sel.value) && <B on={() => (sel.value = null)}>되돌리기</B>}{!laid && !d.up.length && <><B k="red" on={() => act({ t: 'draw' })}>{v.pool ? '한 장 가져오고 넘기기' : '넘기기'}</B><Hint v={v} seat={seat} /></>}{sort}</Row>
  </>;
}
function Hint({ v, seat }: { v: RunsView; seat: number }) {
  const [none, set] = useState(false);
  useEffect(() => set(false), [v.tick]);
  return <B off={none} on={() => { const s = suggest({ hand: v.hand, table: v.table, opened: v.opened[seat] }); if (s) sel.value = { sets: s, up: [] }; else set(true); }}>{none ? '낼 것이 없어요' : '힌트'}</B>;
}
function West({ v, mine, g }: P<WestView>) {
  const seat = g.mySeat, r = seat === null ? null : v.roles[seat], h = seat === null ? null : HEROES[v.heroes[seat]];
  const id = <>{r && <p class="role"><Ic n={ROLE_ICON(r)} s={38} /><b>{ROLE_NAME[r]}</b> {ROLE_GOAL[r]}</p>}<Crew v={v} g={g} h={h} /></>;
  if (!mine) return <>{id}<T>{wait(g)}</T></>;
  const c = sel.value?.card as number | undefined, k = c === undefined ? -1 : cardKind(c), hero = v.heroes[seat!];
  if (v.phase === 'react' && v.pending!.kind === STORE) return <>{id}<T>잡화점이에요. 가져갈 카드를 하나 골라요</T><Row>{v.shop.map((x) => <B on={() => act({ t: 'pick', card: x })}><Ic n={CARDS[cardKind(x)].icon} /> {CARDS[cardKind(x)].name}</B>)}</Row></>;
  if (v.phase === 'react') {
    const need = answer(v), n = v.hand.filter((x) => actsAs(hero, cardKind(x), need.kind)).length, ok = n >= need.n, what = CARDS[need.kind].name;
    return <>{id}<T>{g.seats[v.pending!.from].name}님의 {CARDS[v.pending!.kind].name} <small>{what} 카드가 {need.n}장 필요해요{hero === 11 ? ' (탕!과 빗나감!을 바꿔 쓸 수 있어요)' : ''}</small></T><Row><B k="blue" big off={!ok} on={() => act({ t: 'shield' })}>{ok ? (need.kind ? `빗나감!${need.n > 1 ? ' 두 장' : ''} 내고 피하기` : '탕! 내기') : `${what} 카드가 ${n ? '모자라요' : '없어요'}`}</B><B k={ok ? 'white' : 'red'} big on={() => act({ t: 'take' })}>맞기 (생명 -1)</B></Row></>;
  }
  if (v.phase === 'discard') return <>{id}<T>생명 수만큼만 들고 있을 수 있어요. 버릴 카드를 눌러 주세요 <small>{v.hand.length - v.hp[seat!]}장 더</small></T></>;
  const aim = needsTarget(k) || actsAs(hero, k, 0);
  return <>{id}<T>{k < 0 ? <>낼 카드를 누르거나 차례를 마쳐요 <small>내 총의 사거리 {gunRange(v, seat!)}</small></> : <><Ic n={CARDS[k].icon} /> <b>{CARDS[k].name}</b> {aim ? (v.hp.some((_, t) => canTarget(v, seat!, k === 1 ? 0 : k, t)) ? '· 노랗게 빛나는 상대를 눌러 주세요' : '· 지금은 닿는 상대가 없어요') : ''}</>}{k >= 0 && <><br /><small>{k === 1 ? '곡예사 카르멘은 빗나감!을 탕!처럼 쓸 수 있어요.' : CARDS[k].text}</small></>}</T><Row>{k >= 0 && !aim && <B k="red" on={() => act({ t: 'play', card: c })}>{CARDS[k].name} 쓰기</B>}<B on={() => act({ t: 'end' })}>차례 마치기</B></Row></>;
}
/** 모두의 캐릭터와 장비 */
const Crew = ({ v, g, h }: { v: WestView; g: GameSnapshot; h: (typeof HEROES)[number] | null }) => <details class="crew"><summary>{h ? <span class="role"><Ic n={h.icon} s={34} /><b>{h.name}</b> {h.text} <u>모두 보기</u></span> : '모두의 캐릭터 보기'}</summary><ul>{g.seats.map((s, i) => <li class={v.hp[i] ? '' : 'dead'}><Ic n={HEROES[v.heroes[i]].icon} s={30} /><span><b>{s.name}</b> · {HEROES[v.heroes[i]].name}<br />{HEROES[v.heroes[i]].text}{v.gear[i].map((c) => <i> [{CARDS[cardKind(c)].name}] {CARDS[cardKind(c)].text.replace(/^(장비|총)\. /, '')}</i>)}</span></li>)}</ul></details>;
const Cost = ({ c }: { c: number[] }) => <span class="cost">{c.flatMap((n, i) => Array.from({ length: n }, () => <Ic n={RES_ICON[i]} s={20} />))}</span>;
function Isle({ v, mine, g }: P<IsleView>) {
  const seat = g.mySeat!, hand = g.mySeat !== null && <div class="res">{RES.map((n, i) => <span title={n} class={v.mine[i] ? '' : 'zero'}><Ic n={RES_ICON[i]} s={30} />{v.mine[i]}</span>)}</div>;
  const [give, setGive] = useState<number | null>(null), mode = sel.value?.mode as string | undefined;
  useEffect(() => setGive(null), [v.tick]);
  if (!mine) return <>{hand}<T>{wait(g)}</T></>;
  const msg: Record<string, string> = { hut: '마을을 지을 모퉁이를 눌러 주세요', path: '길을 놓을 변을 눌러 주세요', house: '도시로 키울 마을을 눌러 주세요', robber: '도둑을 옮길 땅을 눌러 주세요. 그 땅은 자원이 나오지 않아요' };
  if (v.phase === 'hut' || v.phase === 'path' || v.phase === 'robber') return <>{hand}<T>{msg[v.phase]}</T></>;
  if (v.phase === 'roll') return <>{hand}<T>내 차례 <small>{points(v, seat)}점</small></T><B k="red" big on={() => act({ t: 'roll' })}>주사위 굴리기</B></>;
  if (v.phase === 'gain') return <><T>풍년이에요! 자원을 {v.gain}개 더 골라요</T><Row>{RES.map((n, i) => <B on={() => act({ t: 'gain', r: i })}><Ic n={RES_ICON[i]} /> {n}</B>)}</Row></>;
  if (mode === 'trade') return <>{hand}<T>{give === null ? `${RATE}개를 내놓을 자원을 골라요` : `${RES[give]} ${RATE}개로 무엇을 받을까요?`}</T><Row>{RES.map((n, i) => (give === null ? v.mine[i] >= RATE : i !== give) && <B on={() => (give === null ? setGive(i) : act({ t: 'trade', give, get: i }))}><Ic n={RES_ICON[i]} /> {n}</B>)}<B on={() => { setGive(null); sel.value = null; }}>취소</B></Row></>;
  if (mode) return <>{hand}<T>{msg[mode]}</T><B on={() => (sel.value = null)}>취소</B></>;
  const go = (m: string) => () => (sel.value = { mode: m });
  return <>{hand}<Row>
    <B k="blue" off={!afford(v.mine, COST.path) || !EDGES.some((_, e) => pathOk(v, seat, e))} on={go('path')}>길 <Cost c={COST.path} /></B>
    <B k="blue" off={!afford(v.mine, COST.hut) || !VERTS.some((_, i) => hutOk(v, seat, i, false))} on={go('hut')}>마을 <Cost c={COST.hut} /></B>
    <B k="blue" off={!afford(v.mine, COST.house) || !v.huts.some((h) => h.seat === seat && h.lv === 1)} on={go('house')}>도시 <Cost c={COST.house} /></B>
    <B k="blue" off={!afford(v.mine, COST.card)} on={() => act({ t: 'card' })}>발전 카드 <Cost c={COST.card} /></B>
    <B off={!v.mine.some((n) => n >= RATE)} on={go('trade')}>교환</B><B k="red" on={() => act({ t: 'end' })}>차례 마치기</B></Row></>;
}
function Gems({ v, mine, g }: P<GemsView>) {
  if (!mine) return <T>{wait(g)}</T>;
  const s = sel.value as { c?: number[]; id?: number } | null, seat = g.mySeat!;
  if (s?.id !== undefined) { const p = JEWELS[s.id], lack = missing(v, seat, s.id), ok = lack <= v.tokens[seat][WILD], held = v.kept[seat].includes(s.id), full = v.kept[seat].length >= KEEP; return <><T><Ic n={GEM_ICON[p.color]} s={36} /> {STONES[p.color]} 카드{p.points ? ` · ${p.points}점` : ''} <small>{ok ? (lack ? `황금 ${lack}개를 써요` : '보석이 충분해요') : `보석 ${lack - v.tokens[seat][WILD]}개가 모자라요`}</small></T><Row><B k="red" big off={!ok} on={() => act({ t: 'buy', id: s.id })}>사기</B>{held ? <small>맡아 둔 카드예요</small> : <B big off={full} on={() => act({ t: 'keep', id: s.id })}>{full ? '세 장까지만 맡을 수 있어요' : v.bank[WILD] ? <>맡아 두기 <small>+ 황금 1</small></> : '맡아 두기'}</B>}</Row></>; }
  if (s?.c?.length) { const e = takeError(v.bank, s.c); return <><T>{s.c.map((c) => <Ic n={GEM_ICON[c]} s={34} />)} <small>{e}</small></T><B k="red" big off={!!e} on={() => act({ t: 'take', c: s.c })}>가져오기</B></>; }
  return <><T>보석 칩을 고르거나(다른 것 3개 / 같은 것 2개), 카드를 눌러 사거나 맡아 둬요</T>{!v.bank.some(Boolean) && <B on={() => act({ t: 'pass' })}>넘기기</B>}</>;
}
function Rail({ v, mine, g }: P<RailView>) {
  const seat = g.mySeat, r = sel.value?.route as number | undefined, hand = seat !== null && <><div class="res">{v.hand.map((n, i) => <span class={n ? '' : 'zero'} title={COLORS[i] ?? '기관차'}><i class={`swatch ${i === 6 ? 'rainbow' : ''}`} style={i < 6 ? { background: RAIL_HEX[i] } : undefined} />{n}</span>)}<span title="남은 기차"><Ic n="train" s={28} />{v.trains[seat]}</span></div>
    <ul class="tickets">{v.mine.map((t) => { const k = TICKETS[t], ok = linked(v.owner, seat, k); return <li class={ok ? 'ok' : ''}>{TOWNS[k.a][0]} → {TOWNS[k.b][0]} <b>{ok ? '완성' : `${k.points}점`}</b></li>; })}</ul></>;
  if (!mine) return <>{hand}<T>{wait(g)}{v.lastTurns > 0 && ' · 마지막 차례예요'}</T></>;
  if (r !== undefined) { const [a, b, n] = ROUTES[r], can = [0, 1, 2, 3, 4, 5, 6].filter((c) => (c < 6 ? v.hand[c] > 0 : true) && canClaim(v, seat!, v.hand, r, c)); return <>{hand}<T>{TOWNS[a][0]} – {TOWNS[b][0]} · {n}칸 · {ROUTE_POINTS[n]}점 {!can.length && <small>카드나 기차가 모자라요</small>}</T><Row>{can.map((c) => { const own = Math.min(n, v.hand[c]); return <B k="blue" on={() => act({ t: 'claim', route: r, color: c })}>{COLORS[c] ?? '기관차'} {own}장{own < n && ` + 기관차 ${n - own}장`}</B>; })}<B on={() => (sel.value = null)}>취소</B></Row></>; }
  return <>{hand}<T>{v.drawn ? '카드를 한 장 더 가져가요' : '카드를 가져가거나, 지도에서 놓을 철길을 눌러요'}{v.lastTurns > 0 && ' · 마지막 차례예요'}</T>{!v.drawn && <Row>{v.tdeck > 0 && v.mine.length < 6 && <B on={() => act({ t: 'ticket' })}>노선표 더 받기</B>}{!v.deck && !v.market.length && <B on={() => act({ t: 'pass' })}>넘기기</B>}</Row>}{v.drawn > 0 && !v.deck && !v.market.some((c) => c !== 6) && <B on={() => act({ t: 'pass' })}>마치기</B>}</>;
}
function Herd({ v, mine, g }: P<HerdView>) {
  const c = sel.value?.card as number | undefined;
  if (!mine) return <T>{v.mine !== null && v.choosing === null ? '카드를 냈어요. 다른 사람을 기다려요' : wait(g)} <small>{v.deal}/2판</small></T>;
  if (v.choosing !== null) return <T>낸 카드가 모든 줄보다 작아요. 가져갈 줄을 눌러 주세요 <small>{v.rows.map((r) => `황소 머리 ${rowHeads(r)}`).join(' · ')}</small></T>;
  if (c === undefined) return <T>낼 카드를 한 장 골라요. 모두 동시에 공개돼요 <small>{v.deal}/2판</small></T>;
  const r = rowFor(v.rows, c);
  return <><T>{c}번 (황소 머리 {heads(c)}개) <small>{r < 0 ? '지금은 놓을 줄이 없어요. 한 줄을 가져가야 할 수 있어요' : `지금대로라면 ${r + 1}번째 줄로 가요`}</small></T><B k="red" big on={() => act({ t: 'pick', card: c })}>이 카드 내기</B></>;
}
function Snack({ v, mine, g }: P<SnackView>) {
  const c = sel.value?.card as number | undefined;
  if (!mine) return <T>{v.mine !== null ? '골랐어요. 다른 사람을 기다려요' : wait(g)} <small>{v.round}/{ROUNDS}라운드</small></T>;
  return <><T>{c === undefined ? <>먹고 싶은 접시를 하나 골라요. 나머지는 옆 사람에게 가요 <small>{v.round}/{ROUNDS}라운드</small></> : <><b>{DISHES[dishOf(c)].name}</b> <small>{DISHES[dishOf(c)].text}</small></>}</T>{c !== undefined && <B k="red" big on={() => act({ t: 'pick', card: c })}>{DISHES[dishOf(c)].name} 고르기</B>}</>;
}
function Vault({ v, mine, g }: P<VaultView>) {
  const s = sel.value as { target: number; index: number } | null;
  if (!mine) return <T>{wait(g)}</T>;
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
  if (v.phase === 'first') return <T>원판을 하나 골라 엎어 놓아요. 장미일까요, 해골일까요?</T>;
  if (v.phase === 'flip') return <T>장미 {v.bid}장에 도전 중! 뒤집을 다른 사람의 원판을 눌러요 <small>{v.flipped.reduce((a, b) => a + b, 0)}/{v.bid}</small></T>;
  const left = v.roses[me] + (v.skull[me] ? 1 : 0) - v.stacks[me].length;
  return <><T>{v.phase === 'turn' ? (left ? '원판을 더 놓거나, 장미를 몇 장 뒤집을 수 있는지 불러요' : '남은 원판이 없어요. 몇 장을 뒤집을 수 있나요?') : `${g.seats[v.bidder].name}님이 ${v.bid}장을 불렀어요`} <small>놓인 원판 {total}장</small></T><div class="bid"><div class="step"><button aria-label="하나 줄이기" onClick={() => setN(Math.max(v.bid + 1, n - 1))}>−</button><output>{n}장</output><button aria-label="하나 늘리기" onClick={() => setN(Math.min(total, n + 1))}>+</button></div><B k="red" off={n <= v.bid || n > total} on={() => act({ t: 'bid', n })}>뒤집을 수 있어요!</B>{v.phase === 'bid' && <B on={() => act({ t: 'pass' })}>포기</B>}</div></>;
}
function Mine({ v, mine, g }: P<MineView>) {
  if (v.phase === 'pay') return <><T>{v.round}라운드 정산! {g.seats.map((s, i) => [s.name, v.pay.filter((p) => p.seat === i).reduce((a, p) => a + p.bar, 0)] as const).filter(([, n]) => n).map(([s, n]) => `${s} +${n}만 달러`).join(' · ')}</T>{mine && <B k="red" big on={() => act({ t: 'next' })}>다음 라운드</B>}</>;
  if (!mine) return <T>{wait(g)} <small>{v.round}/3라운드</small></T>;
  if (v.phase === 'roll') return <><T>내 차례 <small>남은 주사위 {v.left[g.mySeat!]}개 · {v.round}/3라운드</small></T><B k="red" big on={() => act({ t: 'roll' })}>주사위 굴리기</B></>;
  return <><T>보낼 눈을 하나 골라요. 그 눈의 주사위가 모두 그 카지노로 가요</T><Row>{[...new Set(v.roll)].map((f) => <B k="blue" off={busy.value} on={() => act({ t: 'pick', face: f })}>{f}번 카지노 · {v.roll.filter((x) => x === f).length}개</B>)}</Row></>;
}
function Fence({ v, mine, g }: P<FenceState>) {
  const s = sel.value as { o: 'h' | 'v'; i: number } | null;
  if (!mine) return <T>{wait(g)}</T>;
  if (!s) return <T>노란 점으로 움직이거나, 칸 사이 틈을 눌러 벽을 세워요 <small>벽 {v.left[g.mySeat!]}개</small></T>;
  const e = wallError(v, g.mySeat!, s.o, s.i);
  return <><T>{e ?? '여기에 세울까요?'}</T><Row><B k="red" off={!!e} on={() => act({ t: 'wall', ...s })}>벽 세우기</B><B on={() => (sel.value = { o: s.o === 'h' ? 'v' : 'h', i: s.i })}>돌리기</B><B on={() => (sel.value = null)}>취소</B></Row></>;
}

function Bell({ v, mine, g }: P<BellView>) {
  const seat = g.mySeat, turn = mine && v.turn === seat, ring = () => act({ t: 'bell', tick: v.tick });
  useEffect(() => { if (!mine) return; const f = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) ring(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return <><T>{seat === null ? wait(g) : !mine ? '카드가 다 떨어졌어요. 응원해 주세요!' : turn ? '내 차례예요. 카드를 뒤집어요' : `${g.seats[v.turn].name}님이 뒤집는 중`} <small>같은 과일이 딱 5개면 땡! · 남은 뒤집기 {Math.max(0, v.limit - v.flips)}</small></T>{mine && <Row><B k="red" big on={ring}>땡!</B><B k="blue" big off={!turn || !v.down[seat!]} on={() => act({ t: 'flip' })}>카드 뒤집기</B></Row>}</>;
}
function Letter({ v, mine, g }: P<LetterView>) {
  const [left, open] = useState(false), n = g.seats.length, seen = Array(9).fill(0) as number[]; for (const p of v.played) for (const c of p) seen[c]++;
  const list = <details class="crew" open={left} onToggle={(e) => open((e.target as HTMLDetailsElement).open)}><summary>카드 설명과 나온 장수</summary><ul>{COURT.map((c, k) => k > 0 && <li><Ic n={c.icon} s={30} /><span><b>{k} {c.name}</b> · {seen[k]}/{counts(n)[k]}장 나옴<br />{c.text}</span></li>)}</ul></details>;
  if (v.phase === 'end') return <><T><Ic n="letter" /> {v.best.map((i) => g.seats[i].name).join(', ')}님이 편지를 전했어요!</T>{mine ? <B k="red" big on={() => act({ t: 'next' })}>다음 라운드</B> : <T><small>곧 다음 라운드를 시작해요</small></T>}</>;
  if (!mine) return <>{list}<T>{g.mySeat !== null && v.out[g.mySeat] ? '이번 라운드는 탈락했어요. ' : ''}{wait(g)}</T></>;
  const seat = g.mySeat!, k = sel.value?.card as number | undefined, can = k && aims(k) ? targets(v, seat, k) : [], t = (sel.value?.target as number | undefined) ?? (can.length === 1 ? can[0] : undefined), go = (guess?: number) => act({ t: 'play', card: k, target: t, guess });
  if (!k) return <>{list}<T>두 장 중 낼 카드를 눌러 주세요{mustCountess(v.hand) && <small> 왕이나 왕자와 함께 들면 백작 부인을 내야 해요</small>}</T></>;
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
  const seat = g.mySeat; if (seat === null || v.out[seat]) return <T>{seat !== null ? '더 놓을 자리가 없어 마쳤어요. ' : ''}{wait(g)}</T>;
  const s = sel.value as { piece: number; o: number; x?: number; y?: number } | null, turn = paperTurn(v, seat), color = seatColor(g, seat);
  const all = (piece: number) => { const out: { piece: number; o: number; x: number; y: number }[] = []; eachMove(v, seat, [piece], (m) => { out.push(m); }); return out; };
  const next = (piece: number) => { const m = all(piece), i = s && s.piece === piece ? m.findIndex((q) => q.o === s.o && q.x === s.x && q.y === s.y) : -1; if (!m.length) { sel.value = { piece, o: 0 }; say('이 블록은 지금 놓을 자리가 없어요.'); } else sel.value = m[i < 0 ? Math.floor(Math.random() * m.length) : (i + Math.max(1, Math.floor(m.length / 7))) % m.length]; };
  const spin = (o: number) => { const c = shape(s!.piece, o), fit = (n: number | undefined, k: 0 | 1) => (n === undefined ? undefined : Math.min(n, v.size - 1 - Math.max(...c.map((q) => q[k])))); sel.value = { piece: s!.piece, o, x: fit(s!.x, 0), y: fit(s!.y, 1) }; };
  const err = s && s.x !== undefined ? placeError(v, seat, s.piece, s.o, s.x, s.y!) : null;
  return <><T>{!mine ? wait(g) : !s ? '놓을 블록을 골라 주세요' : err ?? (s.x === undefined ? '판을 눌러 놓을 자리를 정해요' : '여기에 놓을까요? 판을 누르면 옮겨져요')}</T>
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
  const id = <>{me && <p class="role"><Ic n={SIDE_ICON[me]} s={34} /><b>{SIDE_NAME[me]}</b> {SIDE_GOAL[me]}</p>}{v.history.length > 0 && <details class="crew"><summary>지난 원정 보기</summary><ul>{v.history.map((h, i) => <li><span><b>{i + 1}번째 {h.ok ? '성공' : `실패 (방해 ${h.fails})`}</b> · 대장 {g.seats[h.by].name}<br />{name(h.team)}</span></li>)}</ul></details>}</>;
  if (v.phase === 'team') { const s = (sel.value?.seats as number[] | undefined) ?? []; return <>{id}{mine ? <><T>내가 대장이에요. 원정 갈 {size}명을 골라요 <small>{s.length}/{size}</small></T><Row>{g.seats.map((x, i) => <B k={s.includes(i) ? 'blue' : 'white'} off={!s.includes(i) && s.length >= size} on={() => (sel.value = { seats: s.includes(i) ? s.filter((q) => q !== i) : [...s, i] })}>{i === seat ? '나' : x.name}</B>)}</Row><B k="red" big off={s.length !== size} on={() => act({ t: 'team', seats: s })}>이 원정대로 정하기</B></> : <T>{g.seats[v.leader].name}님이 원정 갈 {size}명을 고르는 중{seat === null ? ' · 관전 중' : ''}</T>}</>; }
  const team = <T><b>{name(v.team)}</b> <small>대장 {g.seats[v.leader].name} · {v.quest + 1}번째 원정{needFail(n, v.quest) > 1 ? ' · 방해가 두 장이어야 실패' : ''}</small></T>;
  if (v.phase === 'vote') return <>{id}{team}{mine ? <Row><B k="blue" big on={() => act({ t: 'vote', yes: true })}>찬성</B><B k="red" big on={() => act({ t: 'vote', yes: false })}>반대</B></Row> : <T><small>투표를 기다리는 중 {v.voted.filter(Boolean).length}/{n}</small></T>}</>;
  if (v.phase === 'go') return <>{id}{team}{mine ? <Row><B k="blue" big on={() => act({ t: 'go', ok: true })}>성공 내기</B>{bad(me) ? <B k="red" big on={() => act({ t: 'go', ok: false })}>방해 내기</B> : <small>선의 편은 성공만 낼 수 있어요</small>}</Row> : <T><small>원정대가 몰래 카드를 내는 중 {v.played.filter(Boolean).length}/{v.team.length}</small></T>}</>;
  const t = sel.value?.seat as number | undefined, can = v.roles.flatMap((r, i) => (bad(r) ? [] : [i]));
  return <>{id}<T>{mine ? '멀린은 누구일까요? 맞히면 역전승이에요!' : '암살자가 멀린을 찾는 중이에요…'}</T>{mine && <Row>{can.map((i) => <B k={t === i ? 'red' : 'white'} on={() => (t === i ? act({ t: 'hunt', seat: i }) : (sel.value = { seat: i }))}>{g.seats[i].name}{t === i ? ' 지목!' : ''}</B>)}</Row>}</>;
}
export const PROMPTS: Record<string, (p: P<any>) => ComponentChildren> = { tour: Tour, runs: Runs, west: West, isle: Isle, gems: Gems, rail: Rail, herd: Herd, snack: Snack, vault: Vault, pearl: Pearl, mine: Mine, fence: Fence, bell: Bell, letter: Letter, paper: Paper, mosaic: Mosaic, shapes: Shapes, spot: Spot, ice: Ice, quest: Quest };
export function note(g: GameSnapshot, i: number): string | null {
  const v = g.view;
  switch (g.id) {
    case 'tour': return v.alive[i] ? `${v.cash[i]}` : '파산';
    case 'runs': return `${v.counts[i]}장`;
    case 'west': return v.hp[i] > 0 ? `생명 ${v.hp[i]}${v.roles[i] === 'sheriff' ? ' · 보안관' : ''}` : '탈락';
    case 'isle': return `${points(v, i)}점 · 자원 ${v.counts[i]}`;
    case 'gems': return `${v.points[i]}점${v.kept[i].length ? ` · 맡음 ${v.kept[i].length}` : ''}`;
    case 'bell': return v.down[i] + v.up[i] ? `카드 ${v.down[i] + v.up[i]}장` : '탈락';
    case 'letter': return `편지 ${v.wins[i]}/${goalFor(v.wins.length)}${v.out[i] ? ' · 탈락' : v.safe[i] ? ' · 보호' : ''}`;
    case 'paper': return `${covered(v.left[i])}칸${v.out[i] ? ' · 마침' : ''}`;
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
    default: return null;
  }
}
