/** 땡! 과일종: 같은 과일이 딱 다섯 개 보이면 누구보다 먼저 종을 친다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const FRUITS = ['딸기', '바나나', '자두', '라임'], TURNS = 25;
const COUNT = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5];
/** 카드 0~55: 과일 = 몫, 개수 = COUNT */
export const fruitOf = (c: number) => Math.floor(c / 14), countOf = (c: number) => COUNT[c % 14];
export interface BellState { down: number[][]; up: number[][]; /** 잘못 친 뒤 종 아래에 모인 카드. 다음에 맞게 친 사람이 가져간다 */ pot: number[]; turn: number; flips: number; limit: number; /** 막 종을 친 결과 */ rang: { seat: number; ok: boolean; got: number } | null; log: string[]; tick: number; over: boolean }
export interface BellView extends Omit<BellState, 'down' | 'up'> { down: number[]; up: number[]; top: (number | null)[] }
export type BellAction = { t: 'flip' } | { t: 'bell'; tick: number };
export const sums = (top: (number | null)[]) => { const n = [0, 0, 0, 0]; for (const c of top) if (c !== null) n[fruitOf(c)] += countOf(c); return n; };
export const five = (top: (number | null)[]) => sums(top).includes(5);
const tops = (s: BellState) => s.up.map((u) => u.at(-1) ?? null);
const say = (s: BellState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 아직 뒤집을 카드가 있거나 앞에 쌓인 카드가 있으면 살아 있다 */
const alive = (s: BellState) => s.down.flatMap((d, i) => (d.length || s.up[i].length ? [i] : []));
function step(s: BellState, from: number) {
  const n = s.down.length;
  for (let k = 1; k <= n; k++) { const p = (from + k) % n; if (s.down[p].length) { s.turn = p; return; } }
  if (!five(tops(s))) s.over = true;
}
export const bell: GameEngine<BellState, BellAction, BellView> = {
  create(n, rng) { const d = shuffle(Array.from({ length: 56 }, (_, i) => i), rng), k = Math.floor(56 / n); return { down: Array.from({ length: n }, () => d.splice(0, k)), up: Array.from({ length: n }, () => []), pot: [], turn: 0, flips: 0, limit: TURNS * n, rang: null, log: [], tick: 0, over: false }; },
  actors: (s) => { if (s.over) return []; const a = alive(s); return [s.turn, ...a.filter((x) => x !== s.turn)]; },
  act(s, p, a) {
    if (a.t === 'flip') {
      if (p !== s.turn || !s.down[p].length) return '아직 내 차례가 아니에요.';
      s.up[p].push(s.down[p].pop()!); s.flips++; s.rang = null; step(s, p);
      if (s.flips >= s.limit && !five(tops(s))) s.over = true;
    } else if (a.t === 'bell') {
      const ok = five(tops(s));
      if (!ok && !s.down[p].length) return '나눠 줄 카드가 없어서 지금은 칠 수 없어요.';
      if (!ok && a.tick !== s.tick) return '조금 늦었어요!';
      if (ok) {
        const last = s.down.length > 2 && alive(s).length <= 2, pot = [...s.pot.splice(0), ...s.up.flatMap((u) => u.splice(0))]; s.down[p].unshift(...pot); s.rang = { seat: p, ok, got: pot.length };
        say(s, `{${p}} 땡! 카드 ${pot.length}장을 가져갔어요.`); s.turn = p;
        if (last || s.flips >= s.limit || alive(s).length < 2) s.over = true;
      } else {
        // 지금까지 펼친 카드는 모두 종 아래로 모으고, 잘못 친 사람부터 새로 시작한다
        const under = s.up.reduce((a, u) => a + u.length, 0); s.pot.push(...s.up.flatMap((u) => u.splice(0))); s.turn = p;
        let got = 0; for (let k = 1; k < s.down.length; k++) { const q = (p + k) % s.down.length; if (s.down[q].length && s.down[p].length) { s.down[q].unshift(s.down[p].pop()!); got++; } }
        s.rang = { seat: p, ok, got }; say(s, `{${p}} 잘못 쳤어요! 한 장씩 나눠 줬어요. (-${got}장)`); if (under) say(s, `펼친 카드 ${under}장을 종 아래에 모았어요. 다음에 맞게 친 사람이 가져가요.`);
        if (!s.down[s.turn].length) step(s, s.turn);
        if (alive(s).length < 2) s.over = true;
      }
    } else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ down, up, ...s }) => ({ ...s, down: down.map((d) => d.length), up: up.map((u) => u.length), top: up.map((u) => u.at(-1) ?? null) }),
  bot: (v) => (five(v.top) ? { t: 'bell', tick: v.tick } : { t: 'flip' }),
  botSeat: (s, autos, rng) => (five(tops(s)) ? autos[Math.floor(rng() * autos.length)] : autos.find((x) => x === s.turn)),
  result(s) { if (!s.over) return null; const n = s.down.map((d, i) => d.length + s.up[i].length), top = Math.max(...n); return { winners: n.flatMap((x, i) => (x === top ? [i] : [])), notes: n.map((x) => `카드 ${x}장`) }; },
  // 다섯 개가 보여도 사람이 먼저 칠 틈을 준다
  botDelay: (v) => (five(v.top) ? 1300 + ((v.tick * 7919) % 1500) : 1250),
};
