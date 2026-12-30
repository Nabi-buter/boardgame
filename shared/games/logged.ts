/** 스스로 기록을 남기지 않는 게임에 "누가 무엇을 했는지"를 적어 준다 */
import type { GameEngine } from '../engine.ts';
import type { GridState } from './grid.ts';
import { countOf } from './grid.ts';
import type { LiarState } from './liar.ts';
import { SUITS, rankOf, suitOf } from './onecard.ts';
import type { OneCardState } from './onecard.ts';
import type { SnakesState } from './snakes.ts';
import { CATS } from './yacht.ts';
import type { YachtState } from './yacht.ts';

type Say<S> = (s: S, seat: number, a: any) => string[];
export function logged<S extends object>(e: GameEngine<S, any, any>, say: Say<S>): GameEngine<any, any, any> {
  return {
    ...e,
    create: (n, rng) => ({ ...e.create(n, rng), log: [] }),
    act(s, seat, a, rng) { const err = e.act(s, seat, a, rng); if (!err) s.log = [...(s.log ?? []).slice(-299), ...say(s, seat, a)]; return err; },
    view: (s, seat) => ({ ...e.view(s, seat), log: s.log ?? [] }),
  };
}
const card = (c: number) => (c === 53 ? '컬러 조커' : c === 52 ? '흑백 조커' : `${SUITS[suitOf(c)]}${['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][rankOf(c)]}`);
export const sayYacht: Say<YachtState> = (s, p, a) => (a.t === 'roll' ? [] : [`{${p}} ${CATS[a.cat].name}에 ${s.sheets[p][a.cat]}점 (${s.dice.join(' ')})`]);
export const sayLiar: Say<LiarState> = (s, p, a) => (a.t === 'bid' ? [`{${p}} "${a.face}이 ${a.count}개 이상"`.replace(/"(\d)이/, (_, f) => `"${f}${'245'.includes(f) ? '가' : '이'}`)] : a.t === 'liar' ? [`{${p}} "라이어!"`, `실제로는 ${s.reveal!.actual}개. {${s.reveal!.loser}} 주사위 1개를 잃었어요.`] : [`${s.round}라운드 시작`]);
export const sayOneCard: Say<OneCardState> = (s, p, a) => {
  if (a.t === 'draw') return [`{${p}} ${s.last!.count}장을 먹었어요.`, ...(s.last!.bust ? [`{${p}} 15장이 넘어 파산했어요.`] : [])];
  return [`{${p}} ${card(a.card)}${rankOf(a.card) === 7 ? ` → 무늬를 ${SUITS[a.suit]}로` : ''}${s.attack ? ` · 공격 ${s.attack}장` : ''}`, ...(s.hands[p].length === 1 ? [`{${p}} 한 장 남았어요!`] : [])];
};
export const saySnakes: Say<SnakesState> = (s, p) => { const { roll, path, slide } = s.last!, at = path[path.length - 1]; return [`{${p}} 주사위 ${roll} → ${at}번 칸${slide ? (slide > at ? `, 사다리를 타고 ${slide}번으로` : `, 뱀을 만나 ${slide}번으로`) : ''}`]; };
export const sayGrid = (kind: 'omok' | 'connect4' | 'reversi'): Say<GridState> => (s, p) => {
  const x = s.last! % s.w, y = Math.floor(s.last! / s.w), end = s.over ? [s.winner === null ? '비겼어요.' : `{${s.winner}} 이겼어요!`] : [];
  if (kind === 'connect4') return [`{${p}} ${x + 1}번째 줄`, ...end];
  const at = `${String.fromCharCode(65 + x)}${y + 1}`;
  return [kind === 'omok' ? `{${p}} ${at}` : `{${p}} ${at} · 흑 ${countOf(s, 0)} 백 ${countOf(s, 1)}`, ...(s.passed !== null ? [`{${s.passed}} 둘 곳이 없어 건너뛰었어요.`] : []), ...end];
};
