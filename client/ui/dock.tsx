/** 게임판 옆에 붙는 작은 창: 내 직업·능력은 늘 보이고, 도움과 전체 기록은 눌러서 편다 */
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameSnapshot } from '../../shared/protocol.ts';
import { gameInfo } from '../../shared/catalog.ts';
import type { ClueView } from '../../shared/games/clue.ts';
import { cardOf } from '../../shared/games/clue.ts';
import { ROLES } from '../../shared/games/coup.ts';
import type { CoupView } from '../../shared/games/coup.ts';
import type { DigView } from '../../shared/games/dig.ts';
import { MONSTERS, POWERS } from '../../shared/games/kaiju.ts';
import type { KaijuView } from '../../shared/games/kaiju.ts';
import { COURT, counts } from '../../shared/games/letter.ts';
import type { LetterView } from '../../shared/games/letter.ts';
import { SIDE_GOAL, SIDE_ICON, SIDE_NAME } from '../../shared/games/quest.ts';
import type { QuestView } from '../../shared/games/quest.ts';
import { DEV } from '../../shared/games/isle.ts';
import type { IsleView } from '../../shared/games/isle.ts';
import { TICKETS, TOWNS, linked } from '../../shared/games/rail.ts';
import { tally } from '../../shared/games/gostop.ts';
import type { GoView } from '../../shared/games/gostop.ts';
import { MOVES } from '../../shared/games/slap.ts';
import type { RailView } from '../../shared/games/rail.ts';
import { DISHES } from '../../shared/games/snack.ts';
import { CARDS, HEROES, ROLE_GOAL, ROLE_NAME, cardKind } from '../../shared/games/west.ts';
import type { WestView } from '../../shared/games/west.ts';
import { POINT, TILE } from '../../shared/games/janggi.ts';
import type { JanggiState } from '../../shared/games/janggi.ts';
import { YUT } from '../../shared/games/yut.ts';
import { openBox } from '../state.ts';
import { HANJA } from '../three/hanja.ts';
import { ROLE_ICON } from '../three/views/cards.ts';
import { LogList } from './log.tsx';
import { Ic } from './prompts.tsx';
import { useInset } from './stage-link.ts';

/** 늘 보이는 내 정보 한 줄 */
type Fact = { icon?: string; name: string; text: string; done?: boolean };
type Help = { mine?: Fact[]; title?: string; body?: ComponentChildren };
const Item = ({ icon, name, children, dim }: { icon?: string; name: ComponentChildren; children?: ComponentChildren; dim?: boolean }) => <li class={dim ? 'dead' : ''}>{icon && <Ic n={icon} s={30} />}<span><b>{name}</b>{children && <><br />{children}</>}</span></li>;

const Tile = ({ side, c }: { side: number; c: string }) => <svg class="tile" viewBox="-80 -80 160 160" width="34" height="34" aria-hidden="true"><path d="M31-75H-31L-75-31V31L-31 75H31L75 31V-31Z" fill="#f8e2b4" stroke={side ? '#c01c14' : '#0f6a3c'} stroke-width="7" /><path d={HANJA[c]} fill={side ? '#c01c14' : '#0f6a3c'} /></svg>;
const JANGGI: [string, string, string][] = [['楚漢', '궁', '궁성 안에서 선을 따라 한 칸'], ['車車', '차', '가로세로로 원하는 만큼. 궁성 안에서는 대각선도'], ['包包', '포', '말 하나를 넘어서 가로세로로. 포는 넘거나 잡지 못해요'], ['馬馬', '마', '곧게 한 칸, 이어서 대각선 한 칸'], ['象象', '상', '곧게 한 칸, 이어서 대각선 두 칸'], ['士士', '사', '궁성 안에서 선을 따라 한 칸'], ['卒兵', '졸·병', '앞이나 옆으로 한 칸. 적의 궁성 안에서는 대각선 앞으로도']];
const HELP: Record<string, (v: any, g: GameSnapshot) => Help> = {
  west(v: WestView, g) {
    const me = g.mySeat, r = me === null ? null : v.roles[me], h = me === null ? null : HEROES[v.heroes[me]];
    return {
      mine: [...(r ? [{ icon: ROLE_ICON(r), name: ROLE_NAME[r], text: ROLE_GOAL[r] }] : []), ...(h ? [{ icon: h.icon, name: h.name, text: h.text }] : [])],
      title: '모두의 능력과 장비',
      body: g.seats.map((s, i) => <Item icon={HEROES[v.heroes[i]].icon} dim={!v.hp[i]} name={<>{i === me ? '나' : s.name} · {HEROES[v.heroes[i]].name}</>}>{HEROES[v.heroes[i]].text}{!!v.hp[i] && !v.gear[i].some((c) => CARDS[cardKind(c)].range !== undefined) && <i>[기본 권총] 사거리 1</i>}{v.gear[i].map((c) => <i>[{CARDS[cardKind(c)].name}] {CARDS[cardKind(c)].text.replace(/^(장비|총)\. /, '')}</i>)}</Item>),
    };
  },
  quest(v: QuestView, g) {
    const r = g.mySeat === null ? null : v.roles[g.mySeat];
    return { mine: r ? [{ icon: SIDE_ICON[r], name: SIDE_NAME[r], text: SIDE_GOAL[r] }] : [], ...(v.history.length > 0 && { title: '지난 원정', body: v.history.map((h, i) => <Item name={`${i + 1}번째 ${h.ok ? '성공' : `실패 (방해 ${h.fails})`}`}>대장 {g.seats[h.by].name}<br />{h.team.map((k) => g.seats[k].name).join(', ')}</Item>) }) };
  },
  dig: (v: DigView) => ({ mine: v.me === null ? [] : [v.me ? { icon: 'p_hitman', name: '배신자', text: '금에 닿지 못하게 몰래 막으세요' } : { icon: 'd_miner', name: '광부', text: `굴을 이어 금을 찾으세요${v.spies ? `. 배신자는 최대 ${v.spies}명` : ''}` }] }),
  coup: (v: CoupView) => ({ mine: [...new Set(v.hand)].map((r) => ROLES[r]), title: '신분 다섯 가지', body: ROLES.map((r) => <Item icon={r.icon} name={r.name}>{r.text}</Item>) }),
  kaiju(v: KaijuView, g) {
    const me = g.mySeat, any = v.keep.some((k) => k.length);
    return { mine: me === null ? [] : v.keep[me].map((c) => ({ name: POWERS[c].name, text: POWERS[c].text })), ...(any && { title: '모두의 능력', body: g.seats.map((s, i) => v.keep[i].length > 0 && <Item icon={MONSTERS[v.who[i]].icon} name={i === me ? '나' : s.name}>{v.keep[i].map((c) => <i>{POWERS[c].name}: {POWERS[c].text}</i>)}</Item>) }) };
  },
  letter(v: LetterView, g) {
    const seen = Array(9).fill(0) as number[], n = g.seats.length; for (const p of v.played) for (const c of p) seen[c]++;
    return { title: '카드 설명과 나온 장수', body: COURT.map((c, k) => k > 0 && <Item icon={c.icon} name={`${k} ${c.name} · ${seen[k]}/${counts(n)[k]}장 나옴`}>{c.text}</Item>) };
  },
  isle: (v: IsleView, g) => ({ mine: g.mySeat === null ? [] : DEV.flatMap((d, k) => (v.cards[k] ? [{ name: `${d.name}${v.cards[k] > 1 ? ` ×${v.cards[k]}` : ''}`, text: d.text }] : [])), title: '발전 카드 25장', body: DEV.map((d) => <Item name={`${d.name} · ${d.n}장`}>{d.text}</Item>) }),
  rail: (v: RailView, g) => ({ mine: g.mySeat === null ? [] : v.mine.map((t) => { const k = TICKETS[t], done = linked(v.owner, g.mySeat!, k); return { name: `${TOWNS[k.a][0]} → ${TOWNS[k.b][0]}`, text: done ? `완성! +${k.points}점` : `이으면 ${k.points}점`, done }; }) }),
  snack: () => ({ title: '접시마다 받는 점수', body: DISHES.map((d) => <Item name={d.name}>{d.text}</Item>) }),
  clue(v: ClueView, g) {
    const me = g.mySeat, nm = (i: number) => (i === me ? '나' : g.seats[i].name);
    const from = (c: number) => { if (v.hand.includes(c)) return '내 카드'; const x = v.seen.find((s) => s.card === c && s.to === me); return x ? nm(x.by) : ''; };
    return {
      title: '추리 수첩', body: <>
        {([['사람', 0, 6], ['흉기', 6, 12], ['장소', 12, 21]] as const).map(([t, a, b]) => <Item name={t}>{Array.from({ length: b - a }, (_, k) => a + k).map((c) => { const f = me === null ? '' : from(c); return <span class={f ? 'crossed' : 'maybe'}>{f ? <><s>{cardOf(c).name}</s> <small>({f})</small></> : cardOf(c).name}</span>; })}</Item>)}
        {[...v.history].reverse().map((h) => <Item name={`${nm(h.by)}: ${h.cards.map((c) => cardOf(c).name).join(', ')}`}><small>{h.passed.length ? `${h.passed.map(nm).join(', ')} 없음 · ` : ''}{h.shown === null ? '아무도 못 보여 줌!' : `${nm(h.shown)} 한 장 보여 줌`}</small></Item>)}
      </>,
    };
  },
  chess: () => ({ title: '말이 가는 길', body: [['킹', '모든 방향으로 한 칸. 잡히면 안 돼요'], ['퀸', '모든 방향으로 원하는 만큼 · 9점'], ['룩', '가로세로로 원하는 만큼 · 5점'], ['비숍', '대각선으로 원하는 만큼 · 3점'], ['나이트', '두 칸 가고 옆으로 한 칸. 다른 말을 뛰어넘어요 · 3점'], ['폰', '앞으로 한 칸, 처음에는 두 칸도. 잡을 때는 대각선 앞으로 · 1점'], ['캐슬링', '킹을 룩 쪽으로 두 칸 옮기면 룩이 킹을 넘어와요']].map(([a, b]) => <Item name={a}>{b}</Item>) }),
  janggi: (_v: JanggiState, g) => ({ title: '말이 가는 길', body: JANGGI.map(([h, n, t], i) => { const side = g.mySeat ?? 0, p = POINT[[7, 6, 5, 4, 3, 2, 1][i]]; return <li><Tile side={side} c={h[side]} /><span><b>{n === '졸·병' ? TILE[side][1] : n}</b><br />{t}{p > 0 && ` · ${p}점`}</span></li>; }) }),
  pirate: () => ({ title: '카드 세기와 점수', body: <><Item icon="p_pking" name="해적왕">가장 세요. 해적을 모두 이기지만 인어에게는 져요</Item><Item icon="p_pirate" name="해적 · 두 얼굴의 선장">숫자 카드와 인어를 이겨요. 선장은 낼 때 해적과 도망 가운데 골라요</Item><Item icon="p_siren" name="인어">숫자 카드와 해적왕을 이겨요</Item><Item icon="x_flag" name="검은 깃발">다른 세 무늬를 모두 이겨요</Item><Item icon="x_white" name="도망">언제나 져요. 모두 도망이면 처음 낸 사람이 이겨요</Item><Item name="외친 만큼 딱 맞히면">1번마다 20점. 0번은 카드 장수 × 10점</Item><Item name="틀리면">차이 1번마다 -10점. 0번을 외쳤다면 카드 장수 × -10점</Item><Item name="맞혔을 때만 받는 덤">14 카드 10점(검은 깃발 20점), 해적왕이 잡은 해적마다 30점, 해적이 잡은 인어마다 20점, 인어가 해적왕을 잡으면 40점</Item></> }),
  gostop(v: GoView, g) {
    const t = g.mySeat === null ? null : tally(v.got[g.mySeat]);
    return { mine: t?.lines.map(([name, n]) => ({ name, text: `${n}점`, done: true })) ?? [], title: '점수 나는 법', body: [['광 3장', '3점. 비(12월)가 끼면 2점'], ['광 4장 · 5장', '4점 · 15점'], ['고도리', '2·4·8월의 새 세 장 · 5점'], ['홍단', '1·2·3월 빨간 띠 · 3점'], ['청단', '6·9·10월 파란 띠 · 3점'], ['초단', '4·5·7월 빨간 띠 · 3점'], ['띠 5장', '1점, 한 장 늘 때마다 1점'], ['열끗 5장', '1점, 한 장 늘 때마다 1점'], ['피 10장', '1점, 한 장 늘 때마다 1점. 쌍피는 두 장'], ['고', '한 번에 1점 더. 세 번째부터 두 배씩'], ['피박', '피로 점수가 났는데 진 사람 피가 모자라면 두 배'], ['광박', '광으로 점수가 났는데 진 사람이 광이 없으면 두 배'], ['멍따', '열끗 7장 이상이면 두 배'], ['뻑', '낸 카드, 바닥 카드, 뒤집은 카드가 같은 달이면 바닥에 쌓여요'], ['쪽 · 따닥 · 싹쓸이 · 폭탄', '모두에게서 피를 한 장씩 받아요']].map(([a, b]) => <Item name={a}>{b}</Item>) };
  },
  holdem: () => ({ title: '족보 (위가 세요)', body: [['로열 플러시', '같은 무늬 10·J·Q·K·A'], ['스트레이트 플러시', '같은 무늬로 이어진 다섯 장'], ['포카드', '같은 숫자 네 장'], ['풀하우스', '같은 숫자 세 장 + 두 장'], ['플러시', '같은 무늬 다섯 장'], ['스트레이트', '이어진 숫자 다섯 장. A는 1로도 써요'], ['트리플', '같은 숫자 세 장'], ['투 페어', '같은 숫자 두 장씩 두 쌍'], ['원 페어', '같은 숫자 두 장'], ['하이 카드', '아무것도 없으면 가장 큰 카드. A가 가장 커요'], ['족보가 같으면', '숫자가 큰 쪽이 이겨요. 다 같으면 판돈을 나눠요. 무늬는 따지지 않아요']].map(([a, b]) => <Item name={a}>{b}</Item>) }),
  seotda: () => ({ title: '족보 (위가 세요)', body: [['38광땡', '3월 광 + 8월 광. 아무도 못 이겨요'], ['18광땡 · 13광땡', '1월 광 + 8월 광이나 3월 광'], ['장땡 ~ 1땡', '같은 달 두 장. 10월 두 장이 장땡'], ['알리', '1월 + 2월'], ['독사', '1월 + 4월'], ['구삥', '1월 + 9월'], ['장삥', '1월 + 10월'], ['장사', '4월 + 10월'], ['세륙', '4월 + 6월'], ['갑오 ~ 1끗', '두 달을 더한 끝자리. 9가 갑오'], ['망통', '끝자리가 0. 가장 약해요'], ['암행어사', '4월 열끗 + 7월 열끗. 18·13광땡을 잡아요. 아니면 1끗'], ['땡잡이', '3월 광 + 7월 열끗. 9땡 이하 땡을 잡아요. 아니면 망통'], ['구사', '4월 + 9월. 가장 센 패가 알리 이하면 카드를 다시 나눠요'], ['멍텅구리 구사', '4월 열끗 + 9월 열끗. 가장 센 패가 9땡 이하면 다시 나눠요']].map(([a, b]) => <Item name={a}>{b}</Item>) }),
  blackjack: () => ({ title: '카드 값과 버튼', body: [['2 ~ 10', '숫자 그대로'], ['J · Q · K', '모두 10'], ['A', '11. 합이 21을 넘으면 1로 바뀌어요'], ['블랙잭', '처음 두 장이 A와 10짜리. 건 칩의 1.5배를 받아요'], ['히트', '한 장 더 받아요. 21을 넘으면 바로 져요'], ['스탠드', '그만 받아요'], ['더블', '건 만큼 더 걸고 딱 한 장만 받아요'], ['스플릿', '값이 같은 두 장을 두 묶음으로 나눠요. 건 만큼 더 걸어야 해요'], ['딜러', '17 이상이 될 때까지 꼭 받아요'], ['11일 때는', '10짜리 카드가 가장 많아서 더블하기 좋아요']].map(([a, b]) => <Item name={a}>{b}</Item>) }),
  hula: () => ({ title: '모으기와 벌점', body: [['같은 숫자', '3장이나 4장'], ['이어진 숫자', '같은 무늬로 3장 이상. A는 2 앞에만 이어져요'], ['7', '혼자서도 등록할 수 있어요'], ['붙이기', '한 번이라도 등록했다면 깔린 묶음에 이어 붙여요'], ['땡큐', '내 차례에 바로 앞 사람이 버린 카드를 가져와 묶음을 만들어요'], ['훌라', '등록한 적 없다가 한 차례에 모두 털기. 모두의 벌점이 두 배'], ['스톱', '손에 남은 합이 가장 작으면 이겨요. 아니면 바가지로 두 배'], ['벌점', '남은 카드 숫자의 합. J는 11, Q는 12, K는 13'], ['등록을 못 했다면', '벌점이 두 배예요']].map(([a, b]) => <Item name={a}>{b}</Item>) }),
  slap: () => ({ title: '특별 카드 몸짓', body: MOVES.map((m) => <Item icon={m.icon} name={m.name}>{m.move} 버튼을 눌러요</Item>) }),
  seq: () => ({ title: 'J 카드 쓰는 법', body: [['♦J · ♣J', '빈칸 아무 데나 내 칩을 놓아요'], ['♠J · ♥J', '상대 칩 하나를 떼어요. 완성된 줄은 못 떼요'], ['별 칸', '네 귀퉁이는 누구나 자기 칩으로 쳐요']].map(([a, b]) => <Item name={a}>{b}</Item>) }),
  yut: () => ({ title: '윷 읽는 법', body: [[1, '평평한 쪽 1개 · 한 칸'], [2, '평평한 쪽 2개 · 두 칸'], [3, '평평한 쪽 3개 · 세 칸'], [4, '평평한 쪽 4개 · 네 칸, 한 번 더'], [5, '모두 둥근 쪽 · 다섯 칸, 한 번 더'], [-1, '화살표 가락만 평평한 쪽 · 뒤로 한 칸']].map(([k, t]) => <Item name={YUT[k as number]}>{t}</Item>) }),
};

/** 가로 화면에서는 판을 옆으로 밀어 주고, 세로 화면에서는 판 위쪽만 덮는다 */
function Drawer({ label, children }: { label: string; children: ComponentChildren }) { return <section class="drawer" ref={useInset<HTMLElement>('left', null)} aria-label={label}>{children}</section>; }

export function Dock({ g }: { g: GameSnapshot }) {
  const [tab, setTab] = useState<'' | 'help' | 'log'>(''), [full, setFull] = useState(false);
  const h = HELP[g.id]?.(g.view, g) ?? {}, info = gameInfo(g.id)!, log = (g.view.log ?? []) as string[], flip = (t: 'help' | 'log') => () => setTab(tab === t ? '' : t);
  return (
    <aside class={`dock ${full ? 'full' : ''} ${g.seats.length > 4 ? 'many' : ''}`} aria-label="내 정보와 기록">
      {!!h.mine?.length && <button class="facts" aria-expanded={full} onClick={() => setFull(!full)}>{h.mine.map((f) => <span class={f.done ? 'fact done' : 'fact'}>{f.icon && <Ic n={f.icon} s={30} />}<span><b>{f.name}</b><small>{f.text}</small></span></span>)}</button>}
      <div class="dock-tabs"><button aria-pressed={tab === 'help'} onClick={flip('help')}>도움</button><button aria-pressed={tab === 'log'} onClick={flip('log')}>기록</button></div>
      {tab !== '' && <Drawer label={tab === 'log' ? '전체 기록' : '도움'}>
        <header><h2>{tab === 'log' ? '전체 기록' : h.title ?? '이렇게 해요'}</h2><button class="link" onClick={() => setTab('')}>닫기</button></header>
        {tab === 'log'
          ? <LogList g={g} log={log} />
          : <ul>{h.body ?? <><Item name="이기는 방법">{info.goal}</Item>{info.how.map((x, i) => <Item name={`${i + 1}`}>{x}</Item>)}</>}<li><button class="link" onClick={() => (openBox.value = g.id)}>자세한 규칙 보기</button></li></ul>}
      </Drawer>}
    </aside>
  );
}
