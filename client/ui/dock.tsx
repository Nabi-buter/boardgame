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
