/** 다섯 탐험대: 다섯 길에 숫자를 오름차순으로 놓는다. 시작한 탐험은 20점 빚부터 갚아야 한다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const LANDS = ['사막', '바다', '설산', '밀림', '화산'], HAND = 8, GAMES = 3;
/** 카드 0~59: 색 = 몫, 나머지 0~2는 투자, 3~11은 숫자 2~10 */
export const landOf = (c: number) => Math.floor(c / 12), numOf = (c: number) => (c % 12 < 3 ? 0 : (c % 12) - 1);
export const cardName = (c: number) => `${LANDS[landOf(c)]} ${numOf(c) || '투자'}`;
export function worth(row: number[]) { if (!row.length) return 0; const bets = row.filter((c) => !numOf(c)).length, sum = row.reduce((a, c) => a + numOf(c), 0); return (sum - 20) * (1 + bets) + (row.length >= 8 ? 20 : 0); }
export const fitsRow = (row: number[], c: number) => !row.length || numOf(c) > numOf(row[row.length - 1]) || (!numOf(c) && !numOf(row[row.length - 1]));
export interface TrekState { hands: number[][]; rows: number[][][]; drops: number[][]; deck: number[]; turn: number; phase: 'card' | 'draw' | 'end'; fresh: number; score: number[]; gain: number[]; round: number; last: { seat: number; card: number; own: boolean } | null; log: string[]; tick: number; over: boolean }
export interface TrekView extends Omit<TrekState, 'hands' | 'deck'> { hand: number[]; counts: number[]; deck: number }
export type TrekAction = { t: 'play'; card: number; drop?: boolean } | { t: 'draw'; from: number } | { t: 'next' };
const say = (s: TrekState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function deal(s: TrekState, rng: Rng) { const d = shuffle(Array.from({ length: 60 }, (_, i) => i), rng); s.hands = [0, 1].map(() => d.splice(0, HAND).sort((a, b) => a - b)); s.deck = d; s.rows = [0, 1].map(() => LANDS.map(() => [])); s.drops = LANDS.map(() => []); s.phase = 'card'; s.fresh = -1; s.last = null; s.turn = (s.round - 1) % 2; }
export const trek: GameEngine<TrekState, TrekAction, TrekView> = {
  create(_n, rng) { const s: TrekState = { hands: [], rows: [], drops: [], deck: [], turn: 0, phase: 'card', fresh: -1, score: [0, 0], gain: [0, 0], round: 1, last: null, log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? [0, 1] : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 탐험을 시작해 주세요.'; s.round++; deal(s, rng); }
    else if (s.phase === 'card') {
      if (a.t !== 'play' || !s.hands[p].includes(a.card)) return '카드를 골라 주세요.';
      const l = landOf(a.card); if (!a.drop && !fitsRow(s.rows[p][l], a.card)) return '앞에 놓은 카드보다 큰 숫자만 놓을 수 있어요.';
      s.hands[p] = s.hands[p].filter((c) => c !== a.card); if (a.drop) { s.drops[l].push(a.card); s.fresh = l; } else { s.rows[p][l].push(a.card); s.fresh = -1; }
      s.last = { seat: p, card: a.card, own: !a.drop }; say(s, `{${p}} ${cardName(a.card)} ${a.drop ? '버림' : '탐험'}`); s.phase = 'draw';
    } else {
      if (a.t !== 'draw' || !isInt(a.from, -1, 4)) return '가져올 카드를 골라 주세요.';
      if (a.from >= 0) { if (a.from === s.fresh) return '방금 버린 카드는 다시 가져올 수 없어요.'; if (!s.drops[a.from].length) return '버린 카드가 없는 곳이에요.'; }
      const c = a.from < 0 ? s.deck.pop()! : s.drops[a.from].pop()!; s.hands[p] = [...s.hands[p], c].sort((x, y) => x - y); if (a.from >= 0) say(s, `{${p}} 버려진 ${cardName(c)} 카드를 가져갔어요.`);
      s.phase = 'card'; s.fresh = -1; s.turn = 1 - p;
      if (!s.deck.length) { s.gain = s.rows.map((r) => r.reduce((x, y) => x + worth(y), 0)); s.score = s.score.map((x, i) => x + s.gain[i]); s.gain.forEach((g, i) => say(s, `{${i}} ${s.round}번째 탐험 ${g >= 0 ? '+' : ''}${g}점`)); if (s.round >= GAMES) s.over = true; else s.phase = 'end'; }
    }
    s.tick++; return null;
  },
  view: ({ hands, deck, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const mine = v.rows[p], foe = v.rows[1 - p], turns = v.deck / 2;
    const plan = (l: number, hand = v.hand) => { const r = mine[l], h = hand.filter((c) => landOf(c) === l && fitsRow(r, c)); return { h, v: worth([...r, ...h]), n: h.length }; };
    if (v.phase === 'draw') { let best = -1, top = 0; for (let l = 0; l < 5; l++) { const d = v.drops[l]; if (!d.length || l === v.fresh) continue; const c = d[d.length - 1]; if (!fitsRow(mine[l], c)) continue; const g = mine[l].length ? numOf(c) + 1 : plan(l, [...v.hand, c]).v > 2 ? numOf(c) : 0; if (g > Math.max(top, 3.5)) { top = g; best = l; } } return { t: 'draw', from: best }; }
    let best: TrekAction = { t: 'play', card: v.hand[0], drop: true }, top = -Infinity;
    for (const c of v.hand) {
      const l = landOf(c), n = numOf(c), r = mine[l], pl = plan(l);
      if (fitsRow(r, c)) {
        const low = pl.h[0] === c || (!n && pl.h.every((x) => !numOf(x) || x > c)), skip = pl.h.filter((x) => numOf(x) < n).reduce((a, x) => a + numOf(x), 0), gap = n - (r.length ? numOf(r[r.length - 1]) : 1);
        let s = r.length ? 9 - gap * (turns > 6 ? 1 : 0.15) + n * 0.25 - skip * 2 : pl.v + Math.min(turns, 9) * 0.9 - 7 - gap * 0.4; if (!n) s += r.length ? 2 : pl.v > 6 && turns > 9 ? 2 : -9; if (!low) s -= 5; if (turns < pl.n + 1 && r.length) s += 4;
        if (s > top) { top = s; best = { t: 'play', card: c }; }
      }
      // 상대가 쓸 수 있는 카드는 되도록 버리지 않는다
      const use = foe[l].length && fitsRow(foe[l], c) ? n + 3 : foe[l].length ? 0 : n * 0.25 + 0.6, keep = fitsRow(r, c) ? (r.length ? n + 2 : Math.max(0, pl.v + 8) * 0.35 + 0.5) : 0, s = 3.5 - use * 0.9 - keep + rng() * 0.5; if (s > top) { top = s; best = { t: 'play', card: c, drop: true }; }
    }
    return best;
  },
  result(s) { if (!s.over) return null; const [a, b] = s.score; return { winners: a === b ? [] : [a > b ? 0 : 1], notes: s.score.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.phase === 'end' ? 8000 : v.phase === 'draw' ? 700 : 1300),
};
