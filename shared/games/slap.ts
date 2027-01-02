/** 김밥 고양이 만두: 외친 말과 펼친 카드가 같으면 누구보다 먼저 손바닥으로 친다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const WORDS = ['김밥', '고양이', '만두', '치즈', '토끼'], WORD_ICON = ['gimbap', 'cat', 'gyoza', 'cheese', 'rabbit'];
/** 특별 카드: 정해진 몸짓을 먼저 해야 한다 */
export const MOVES = [{ name: '고릴라', icon: 'k_ape', move: '가슴 두드리기' }, { name: '곰', icon: 'bear', move: '만세 하기' }, { name: '문어', icon: 'octopus', move: '손 흔들기' }];
/** 카드 0~4는 말, 5~7은 특별 카드 */
export const isMove = (c: number) => c >= 5;
const DECK = [...WORDS.flatMap((_, i) => Array(11).fill(i) as number[]), 5, 5, 5, 6, 6, 6, 7, 7, 7], CAP = 320;
export interface SlapState { down: number[][]; pile: number[]; say: number; turn: number; phase: 'flip' | 'slap'; slaps: number[]; flips: number; by: number; last: { seat: number; got: number; why: 'late' | 'wrong' | 'move' } | null; log: string[]; tick: number; winner: number | null; over: boolean }
export interface SlapView extends Omit<SlapState, 'down' | 'pile'> { down: number[]; pile: number; top: number[] }
export type SlapAction = { t: 'flip' } | { t: 'slap'; move: number; tick: number };
const say = (s: SlapState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function take(s: SlapState, p: number, why: 'late' | 'wrong' | 'move', rng: Rng) {
  const got = s.pile.length; s.down[p].unshift(...shuffle(s.pile.splice(0), rng)); s.last = { seat: p, got, why }; s.phase = 'flip'; s.slaps = []; s.say = -1; s.turn = p;
  say(s, `{${p}} ${why === 'late' ? '가장 늦었어요!' : why === 'wrong' ? '잘못 쳤어요!' : '몸짓이 틀렸어요!'} 카드 ${got}장을 가져갔어요.`); if (!s.down[p].length) step(s);
}
function step(s: SlapState) { const n = s.down.length; for (let k = 1; k <= n; k++) { const q = (s.turn + k) % n; if (s.down[q].length) { s.turn = q; return; } } s.over = true; }
export const slap: GameEngine<SlapState, SlapAction, SlapView> = {
  create(n, rng) { const d = shuffle([...DECK], rng), k = Math.floor(d.length / n); return { down: Array.from({ length: n }, () => d.splice(0, k)), pile: [], say: -1, turn: 0, phase: 'flip', slaps: [], flips: 0, by: 0, last: null, log: [], tick: 0, winner: null, over: false }; },
  actors: (s) => (s.over ? [] : s.phase === 'slap' ? s.down.flatMap((_, i) => (s.slaps.includes(i) ? [] : [i])) : [s.turn, ...s.down.map((_, i) => i).filter((i) => i !== s.turn)]),
  act(s, p, a, rng) {
    if (a.t === 'flip') {
      if (s.phase !== 'flip' || p !== s.turn) return '아직 내 차례가 아니에요.';
      const c = s.down[p].pop()!; s.pile.push(c); s.say = (s.say + 1) % 5; s.flips++; s.by = p; s.last = null;
      if (isMove(c) || c === s.say) { s.phase = 'slap'; s.slaps = []; } else if (s.flips >= CAP) s.over = true; else step(s);
    } else if (a.t === 'slap' && isInt(a.move, -1, 2)) {
      if (a.tick !== s.tick && s.phase === 'flip') return '조금 늦었어요!';
      if (s.phase === 'flip') { if (!s.pile.length) return '아직 펼친 카드가 없어요.'; take(s, p, 'wrong', rng); }
      else {
        const c = s.pile[s.pile.length - 1], need = isMove(c) ? c - 5 : -1;
        if (a.move !== need) take(s, p, 'move', rng);
        else {
          s.slaps.push(p); if (s.slaps.length === 1) say(s, `{${p}} ${need < 0 ? `${WORDS[c]}! 가장 먼저 쳤어요.` : `${MOVES[need].move}! 가장 빨랐어요.`}`);
          // 카드를 다 턴 사람이 늦지 않게 치면 이긴다
          if (!s.down[p].length) { s.winner = p; s.over = true; say(s, `{${p}} 카드를 모두 털고 승리!`); }
          else if (s.slaps.length === s.down.length - 1) take(s, s.down.findIndex((_, i) => !s.slaps.includes(i)), 'late', rng);
        }
        if (s.flips >= CAP && !s.slaps.length) s.over = true;
      }
    } else return '잘못된 요청이에요.';
    s.tick++; return null;
  },
  view: ({ down, pile, ...s }) => ({ ...s, down: down.map((d) => d.length), pile: pile.length, top: pile.slice(-4) }),
  bot: (v) => { if (v.phase === 'flip') return { t: 'flip' }; const c = v.top[v.top.length - 1]; return { t: 'slap', move: isMove(c) ? c - 5 : -1, tick: v.tick }; },
  botSeat: (s, autos, rng) => (s.phase === 'slap' ? autos[Math.floor(rng() * autos.length)] : autos.find((x) => x === s.turn)),
  result(s) { if (!s.over) return null; const n = s.down.map((d) => d.length), lo = Math.min(...n); return { winners: s.winner !== null ? [s.winner] : n.flatMap((x, i) => (x === lo ? [i] : [])), notes: n.map((x) => (x ? `남은 카드 ${x}장` : '모두 털었어요')) }; },
  botDelay: (v) => (v.phase === 'slap' ? (v.slaps.length ? 260 : 950 + ((v.tick * 7919) % 900)) : v.last ? 2000 : 850),
};
