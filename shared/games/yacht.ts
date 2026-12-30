import type { GameEngine } from '../engine.ts';
import { die, isInt } from '../engine.ts';

export const CATS = [
  { key: 'ones', name: '에이스', hint: '1의 합' }, { key: 'twos', name: '듀스', hint: '2의 합' },
  { key: 'threes', name: '트레이', hint: '3의 합' }, { key: 'fours', name: '포', hint: '4의 합' },
  { key: 'fives', name: '파이브', hint: '5의 합' }, { key: 'sixes', name: '식스', hint: '6의 합' },
  { key: 'choice', name: '초이스', hint: '전부 합' }, { key: 'four', name: '포커', hint: '같은 눈 4개, 전부 합' },
  { key: 'full', name: '풀하우스', hint: '3개+2개, 전부 합' }, { key: 'small', name: 'S. 스트레이트', hint: '4개 연속 15점' },
  { key: 'large', name: 'L. 스트레이트', hint: '5개 연속 30점' }, { key: 'yacht', name: '요트', hint: '5개 같은 눈 50점' },
] as const;

export interface YachtState {
  sheets: (number | null)[][];
  turn: number;
  dice: number[];
  keep: boolean[];
  rolls: number;
  /** 굴릴 때마다 1씩 커진다. 화면이 연출을 시작하는 신호 */
  rollId: number;
}
export type YachtAction = { t: 'roll'; keep: boolean[] } | { t: 'score'; cat: number };

export function scoreFor(dice: number[], cat: number): number {
  const n = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) n[d]++;
  const sum = dice.reduce((a, b) => a + b, 0), max = Math.max(...n);
  if (cat < 6) return n[cat + 1] * (cat + 1);
  const run = (len: number) => [1, 2, 3].some((s) => s + len <= 7 && Array.from({ length: len }, (_, k) => n[s + k]).every(Boolean));
  switch (cat) {
    case 6: return sum;
    case 7: return max >= 4 ? sum : 0;
    case 8: return max === 5 || (n.includes(3) && n.includes(2)) ? sum : 0;
    case 9: return run(4) ? 15 : 0;
    case 10: return run(5) ? 30 : 0;
    default: return max === 5 ? 50 : 0;
  }
}
export const upper = (s: (number | null)[]) => s.slice(0, 6).reduce<number>((a, b) => a + (b ?? 0), 0);
export const total = (s: (number | null)[]) => s.reduce<number>((a, b) => a + (b ?? 0), 0) + (upper(s) >= 63 ? 35 : 0);

/** 각 칸의 평균적인 기대 점수. 이보다 높으면 그 칸을 쓰기 좋은 때다 */
const PAR = [2.1, 5.3, 8.6, 12.2, 15.7, 19.2, 22, 13, 15, 11, 12, 9];
const worth = (dice: number[], sheet: (number | null)[]) => {
  let best = -Infinity, cat = 0;
  for (let c = 0; c < 12; c++) {
    if (sheet[c] !== null) continue;
    const s = scoreFor(dice, c);
    const v = s - PAR[c] + (c < 6 && s >= 3 * (c + 1) ? 4 : 0);
    if (v > best) { best = v; cat = c; }
  }
  return { best, cat };
};
const done = (s: YachtState) => s.sheets.every((x) => x.every((v) => v !== null));

export const yacht: GameEngine<YachtState, YachtAction, YachtState> = {
  create: (n) => ({
    sheets: Array.from({ length: n }, () => Array(12).fill(null)), turn: 0,
    dice: [1, 2, 3, 4, 5], keep: Array(5).fill(false), rolls: 0, rollId: 0,
  }),
  actors: (s) => (done(s) ? [] : [s.turn]),
  act(s, seat, a, rng) {
    if (a?.t === 'roll') {
      if (s.rolls >= 3) return '세 번 모두 굴렸어요. 점수 칸을 골라 주세요.';
      if (!Array.isArray(a.keep) || a.keep.length !== 5) return '잘못된 요청이에요.';
      const keep = s.rolls === 0 ? Array(5).fill(false) : a.keep.map(Boolean);
      if (keep.every(Boolean)) return '다시 굴릴 주사위가 없어요.';
      s.dice = s.dice.map((d, i) => (keep[i] ? d : die(rng)));
      s.keep = keep;
      s.rolls++;
      s.rollId++;
      return null;
    }
    if (a?.t === 'score') {
      if (s.rolls === 0) return '먼저 주사위를 굴려 주세요.';
      if (!isInt(a.cat, 0, 11) || s.sheets[seat][a.cat] !== null) return '이미 채운 칸이에요.';
      s.sheets[seat][a.cat] = scoreFor(s.dice, a.cat);
      s.turn = (s.turn + 1) % s.sheets.length;
      s.rolls = 0;
      s.keep = Array(5).fill(false);
      return null;
    }
    return '잘못된 요청이에요.';
  },
  view: (s) => s,
  bot(v, seat, rng) {
    if (v.rolls === 0) return { t: 'roll', keep: Array(5).fill(false) };
    const sheet = v.sheets[seat], now = worth(v.dice, sheet);
    if (v.rolls < 3) {
      let best = now.best + 0.5, keep: boolean[] | null = null;
      for (let m = 0; m < 31; m++) {
        const k = v.dice.map((_, i) => !!(m & (1 << i)));
        let t = 0;
        for (let j = 0; j < 80; j++) t += worth(v.dice.map((d, i) => (k[i] ? d : die(rng))), sheet).best;
        if (t / 80 > best) { best = t / 80; keep = k; }
      }
      if (keep) return { t: 'roll', keep };
    }
    return { t: 'score', cat: now.cat };
  },
  result(s) {
    if (!done(s)) return null;
    const t = s.sheets.map(total), max = Math.max(...t);
    return { winners: t.flatMap((v, i) => (v === max ? [i] : [])), notes: t.map((v) => `${v}점`) };
  },
  botDelay: (v) => (v.rolls ? 2100 : 1100),
};
