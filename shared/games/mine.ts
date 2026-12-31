/** 카지노 거리: 주사위를 카지노에 보내 지폐를 다투는 게임. 동점이면 서로 밀려난다 */
import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt, shuffle } from '../engine.ts';

export const DICE = 8, ROUNDS = 4;
export interface MineState { gold: number[][]; placed: number[][]; left: number[]; score: number[]; bars: number[]; deck: number[]; turn: number; starter: number; round: number; roll: number[]; phase: 'roll' | 'pick' | 'pay'; pay: { mine: number; seat: number; bar: number }[]; rollId: number; log: string[]; tick: number; over: boolean }
export type MineAction = { t: 'roll' } | { t: 'pick'; face: number } | { t: 'next' };
export type MineView = Omit<MineState, 'deck'>;
const say = (s: MineState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function open(s: MineState, rng: Rng) {
  // 지폐 54장: 1·4·5만 6장, 2·3만 8장, 6~9만 5장
  const fresh = () => shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((v) => Array([0, 6, 8, 8, 6, 6, 5, 5, 5, 5][v]).fill(v)), rng); if (!s.deck.length) s.deck = fresh();
  s.gold = Array.from({ length: 6 }, () => { const g: number[] = []; while (g.reduce((a, b) => a + b, 0) < 5) { if (!s.deck.length) s.deck = fresh(); g.push(s.deck.pop()!); }; return g.sort((a, b) => b - a); });
  s.placed = s.gold.map(() => s.score.map(() => 0)); s.left = s.score.map(() => DICE); s.pay = []; s.phase = 'roll'; s.turn = s.starter; s.roll = [];
}
/** 지금 끝난다면 누가 무엇을 가져가는지 */
export function payout(gold: number[], placed: number[]): { seat: number; bar: number }[] {
  const ok = placed.flatMap((n, seat) => (n && placed.filter((x) => x === n).length === 1 ? [{ seat, n }] : [])).sort((a, b) => b.n - a.n);
  return ok.slice(0, gold.length).map((x, i) => ({ seat: x.seat, bar: gold[i] }));
}
export const mine: GameEngine<MineState, MineAction, MineView> = {
  create(n, rng) { const s = { score: Array(n).fill(0), bars: Array(n).fill(0), deck: [], starter: 0, round: 1, rollId: 0, log: [], tick: 0, over: false } as unknown as MineState; open(s, rng); return s; },
  actors: (s) => (s.over ? [] : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'pay') { if (a.t !== 'next') return '다음 라운드를 시작해 주세요.'; s.round++; s.starter = (s.starter + 1) % s.score.length; open(s, rng); }
    else if (s.phase === 'roll') { if (a.t !== 'roll') return '주사위를 굴려 주세요.'; s.roll = Array.from({ length: s.left[p] }, () => die(rng)).sort(); s.rollId++; s.phase = 'pick'; }
    else {
      if (a.t !== 'pick' || !isInt(a.face, 1, 6) || !s.roll.includes(a.face)) return '굴린 눈 중에서 골라 주세요.';
      const n = s.roll.filter((x) => x === a.face).length;
      s.placed[a.face - 1][p] += n; s.left[p] -= n; s.roll = []; s.phase = 'roll'; say(s, `{${p}} ${a.face}번 카지노에 주사위 ${n}개`);
      if (s.left.some(Boolean)) do s.turn = (s.turn + 1) % s.left.length; while (!s.left[s.turn]);
      else {
        s.pay = s.gold.flatMap((g, m) => payout(g, s.placed[m]).map((x) => ({ mine: m, ...x })));
        for (const x of s.pay) { s.score[x.seat] += x.bar; s.bars[x.seat]++; }
        s.phase = 'pay'; s.turn = s.starter; say(s, `${s.round}라운드 정산!`); s.score.forEach((_, i) => { const got = s.pay.filter((x) => x.seat === i).reduce((q, x) => q + x.bar, 0); say(s, `{${i}} ${got ? `+${got}만 달러를 받았어요.` : '이번에는 빈손이에요.'}`); });
        if (s.round >= ROUNDS) s.over = true;
      }
    }
    s.tick++;
    return null;
  },
  view: ({ deck: _d, ...s }) => s,
  bot(v, p, rng) {
    if (v.phase === 'pay') return { t: 'next' };
    if (v.phase === 'roll') return { t: 'roll' };
    let best = v.roll[0], top = -Infinity;
    for (const f of new Set(v.roll)) {
      const n = v.roll.filter((x) => x === f).length, m = f - 1, now = v.placed[m], after = now.map((x, i) => x + (i === p ? n : 0));
      const gain = (pl: number[]) => payout(v.gold[m], pl).reduce((a, x) => a + (x.seat === p ? x.bar : -x.bar * 0.15), 0);
      const score = gain(after) - gain(now) - n * 0.55 + rng() * 0.7;
      if (score > top) { top = score; best = f; }
    }
    return { t: 'pick', face: best };
  },
  result(s) { if (!s.over) return null; const k = s.score.map((x, i) => x * 100 + s.bars[i]), top = Math.max(...k); return { winners: k.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x, i) => `${x}만 달러 · 지폐 ${s.bars[i]}장`) }; },
  botDelay: (v) => (v.phase === 'pay' ? 6000 : v.phase === 'pick' ? 1900 : 1000),
};
