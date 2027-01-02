/** 화투(맞고·고스톱): 같은 달끼리 맞춰 먹고 점수가 나면 고와 스톱을 정한다. 점수로만 겨룬다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export type Sort = 'gwang' | 'yeol' | 'tti' | 'pi';
/** 달마다 네 장. 카드 번호 = (달-1)×4 + 순서 */
const M: [Sort, string?][][] = [
  [['gwang'], ['tti', 'hong'], ['pi'], ['pi']], [['yeol', 'bird'], ['tti', 'hong'], ['pi'], ['pi']], [['gwang'], ['tti', 'hong'], ['pi'], ['pi']], [['yeol', 'bird'], ['tti', 'cho'], ['pi'], ['pi']],
  [['yeol'], ['tti', 'cho'], ['pi'], ['pi']], [['yeol'], ['tti', 'cheong'], ['pi'], ['pi']], [['yeol'], ['tti', 'cho'], ['pi'], ['pi']], [['gwang'], ['yeol', 'bird'], ['pi'], ['pi']],
  [['yeol', 'cup'], ['tti', 'cheong'], ['pi'], ['pi']], [['yeol'], ['tti', 'cheong'], ['pi'], ['pi']], [['gwang'], ['pi', 'two'], ['pi'], ['pi']], [['gwang', 'rain'], ['yeol'], ['tti', 'rain'], ['pi', 'two']],
];
export const PLANT = ['솔', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산', '국진', '단풍', '오동', '비'];
export const monthOf = (c: number) => Math.floor(c / 4), sortOf = (c: number) => M[monthOf(c)][c % 4][0], markOf = (c: number) => M[monthOf(c)][c % 4][1];
export const piOf = (c: number) => (sortOf(c) === 'pi' ? (markOf(c) === 'two' ? 2 : 1) : 0);
export const SORT_NAME = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피' } as const;
export const cardName = (c: number) => `${monthOf(c) + 1}월 ${markOf(c) === 'two' ? '쌍피' : SORT_NAME[sortOf(c)]}`;
export interface Tally { total: number; lines: [string, number][]; pi: number; gwang: number; yeol: number }
function count(h: number[], cup: boolean): Tally {
  const is = (k: Sort) => h.filter((c) => sortOf(c) === k && !(cup && markOf(c) === 'cup')), g = is('gwang'), y = is('yeol'), t = is('tti'), pi = h.reduce((a, c) => a + piOf(c), 0) + (cup ? 2 : 0), L: [string, number][] = [], mk = (k: string, a = h) => a.filter((c) => markOf(c) === k).length;
  if (g.length === 5) L.push(['오광', 15]); else if (g.length === 4) L.push(['사광', 4]); else if (g.length === 3) L.push(mk('rain', g) ? ['비삼광', 2] : ['삼광', 3]);
  if (mk('bird') === 3) L.push(['고도리', 5]); if (y.length >= 5) L.push([`열끗 ${y.length}장`, y.length - 4]);
  for (const [k, n] of [['hong', '홍단'], ['cheong', '청단'], ['cho', '초단']]) if (mk(k) === 3) L.push([n, 3]); if (t.length >= 5) L.push([`띠 ${t.length}장`, t.length - 4]); if (pi >= 10) L.push([`피 ${pi}장`, pi - 9]);
  return { total: L.reduce((a, [, n]) => a + n, 0), lines: L, pi, gwang: g.length, yeol: y.length };
}
/** 9월 국진은 열끗과 쌍피 가운데 점수가 커지는 쪽으로 센다 */
export function tally(h: number[]): Tally { const a = count(h, false); if (!h.some((c) => markOf(c) === 'cup')) return a; const b = count(h, true); return b.total > a.total || (b.total === a.total && a.yeol < 5) ? b : a; }
export const DEALS = 3, needFor = (n: number) => (n === 2 ? 7 : 3);
export interface GoState { hands: number[][]; floor: number[]; deck: number[]; got: number[][]; skip: number[]; bomb: number[]; gos: number[]; mark: number[]; turn: number; phase: 'play' | 'pick' | 'go' | 'end'; /** 뒤집어서 고르는 중인 카드 */ flip: number | null; score: number[]; gain: number[]; deal: number; lead: number; last: { seat: number; put: number[]; flip: number | null; took: number[]; note: string } | null; win: { seat: number | null; lines: [string, number][]; times: string[]; points: number } | null; log: string[]; tick: number; over: boolean }
export interface GoView extends Omit<GoState, 'hands' | 'deck'> { hand: number[]; counts: number[]; deck: number }
export type GoAction = { t: 'play'; card: number; take?: number } | { t: 'bomb'; month: number } | { t: 'turn' } | { t: 'pick'; take: number } | { t: 'go' } | { t: 'stop' } | { t: 'next' };
const say = (s: GoState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const same = (a: number[], c: number) => a.filter((x) => monthOf(x) === monthOf(c));
/** 바닥의 두 장이 서로 다른 값이면 골라야 한다 */
export const choice = (floor: number[], c: number) => { const f = same(floor, c); return f.length === 2 && (sortOf(f[0]) !== sortOf(f[1]) || markOf(f[0]) !== markOf(f[1])) ? f : null; };
function deal(s: GoState, rng: Rng) {
  const n = s.score.length, h = n === 2 ? 10 : 7, f = n === 2 ? 8 : 6, four = (a: number[]) => a.some((c) => same(a, c).length === 4);
  do { const d = shuffle(Array.from({ length: 48 }, (_, i) => i), rng); s.hands = s.score.map(() => d.splice(0, h).sort((a, b) => a - b)); s.floor = d.splice(0, f); s.deck = d; } while (four(s.floor) || s.hands.some(four));
  s.got = s.score.map(() => []); s.skip = s.score.map(() => 0); s.bomb = s.score.map(() => 0); s.gos = s.score.map(() => 0); s.mark = s.score.map(() => 0); s.turn = s.lead; s.phase = 'play'; s.flip = null; s.last = null; s.win = null;
}
const grab = (s: GoState, p: number, c: number[]) => { s.floor = s.floor.filter((x) => !c.includes(x)); s.got[p].push(...c); s.last!.took.push(...c); };
/** 다른 사람들에게서 피를 한 장씩 받는다 */
function steal(s: GoState, p: number) { s.got.forEach((g, i) => { if (i === p) return; const c = g.find((x) => piOf(x) === 1) ?? g.find((x) => piOf(x) === 2); if (c === undefined) return; s.got[i] = g.filter((x) => x !== c); s.got[p].push(c); }); }
const shout = (s: GoState, t: string) => { s.last!.note = s.last!.note ? `${s.last!.note} ${t}` : t; say(s, `{${s.turn}} ${t}`); };
function finish(s: GoState, p: number) {
  const n = s.score.length, t = tally(s.got[p]), times: string[] = []; let pt = t.total + s.gos[p], m = 1; if (s.gos[p]) times.push(`${s.gos[p]}고`); if (s.gos[p] >= 3) m *= 2 ** (s.gos[p] - 2); if (s.bomb[p]) { m *= 2 ** s.bomb[p]; times.push('폭탄 ×2'); } if (t.yeol >= 7) { m *= 2; times.push('멍따 ×2'); }
  let sum = 0; s.gain = s.score.map(() => 0); s.got.forEach((g, i) => { if (i === p) return; const q = tally(g); let k = m; if (t.pi >= 10 && q.pi < (n === 2 ? 8 : 6)) { k *= 2; times.push('피박 ×2'); } if (t.gwang >= 3 && !q.gwang) { k *= 2; times.push('광박 ×2'); } s.gain[i] = -pt * k; sum += pt * k; }); s.gain[p] = sum;
  s.score = s.score.map((x, i) => x + s.gain[i]); s.win = { seat: p, lines: t.lines, times: [...new Set(times)], points: sum }; s.lead = p; say(s, `{${p}} 스톱! ${t.lines.map(([a]) => a).join(', ')}${times.length ? ` · ${[...new Set(times)].join(', ')}` : ''} → +${sum}점`); close(s);
}
function close(s: GoState) { if (s.deal >= DEALS) s.over = true; else s.phase = 'end'; }
function after(s: GoState, p: number) {
  s.flip = null; if (!s.floor.length && s.hands[p].length + s.skip[p] > 0) { steal(s, p); shout(s, '싹쓸이! 피 한 장씩 받아요.'); }
  const t = tally(s.got[p]).total, done = s.hands.every((h, i) => !h.length && !s.skip[i]), mine = s.hands[p].length + s.skip[p];
  if (t >= needFor(s.score.length) && t > s.mark[p]) { if (!mine) finish(s, p); else s.phase = 'go'; return; }
  if (done) { s.gain = s.score.map(() => 0); s.win = { seat: null, lines: [], times: [], points: 0 }; say(s, '아무도 나지 못해 무승부예요.'); close(s); return; }
  pass(s, p);
}
function pass(s: GoState, p: number) { const n = s.score.length; s.phase = 'play'; for (let k = 1; k <= n; k++) { const q = (p + k) % n; if (s.hands[q].length + s.skip[q]) { s.turn = q; return; } } }
/** 손에서 낸 카드를 처리한 뒤 더미를 한 장 뒤집는다. held는 아직 먹지 않고 바닥에 둔 짝 */
function flip(s: GoState, p: number, c: number | null, before: number, held: number[]) {
  const d = s.deck.pop()!; s.last!.flip = d;
  if (c !== null && monthOf(d) === monthOf(c) && before < 3) {
    if (before === 0) { s.floor.push(d); grab(s, p, [c, d]); steal(s, p); shout(s, '쪽! 피 한 장씩 받아요.'); }
    else if (before === 1) { s.floor.push(d); shout(s, '뻑! 세 장이 바닥에 쌓였어요.'); }
    else { s.floor.push(d); grab(s, p, same(s.floor, c)); steal(s, p); shout(s, '따닥! 피 한 장씩 받아요.'); }
    return after(s, p);
  }
  if (held.length) { grab(s, p, held); if (before === 3) { steal(s, p); shout(s, '쌓인 카드를 모두 먹었어요! 피 한 장씩 받아요.'); } }
  const f = same(s.floor, d); s.floor.push(d);
  if (!f.length) return after(s, p);
  if (f.length === 2) { if (choice(s.floor.filter((x) => x !== d), d)) { s.flip = d; s.phase = 'pick'; return; } grab(s, p, [d, f[0]]); return after(s, p); }
  grab(s, p, [d, ...f]); if (f.length === 3) { steal(s, p); shout(s, '쌓인 카드를 모두 먹었어요! 피 한 장씩 받아요.'); } after(s, p);
}
export const gostop: GameEngine<GoState, GoAction, GoView> = {
  create(n, rng) { const z = () => Array(n).fill(0) as number[], s: GoState = { hands: [], floor: [], deck: [], got: [], skip: z(), bomb: z(), gos: z(), mark: z(), turn: 0, phase: 'play', flip: null, score: z(), gain: z(), deal: 1, lead: 0, last: null, win: null, log: [], tick: 0, over: false }; deal(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? s.score.map((_, i) => i) : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 판을 시작해 주세요.'; s.deal++; deal(s, rng); }
    else if (s.phase === 'go') {
      if (a.t === 'stop') finish(s, p);
      else if (a.t === 'go') { s.gos[p]++; s.mark[p] = tally(s.got[p]).total; say(s, `{${p}} ${s.gos[p]}고!`); pass(s, p); } else return '고와 스톱 가운데 골라 주세요.';
    } else if (s.phase === 'pick') {
      const f = same(s.floor, s.flip!).filter((x) => x !== s.flip); if (a.t !== 'pick' || !f.includes(a.take)) return '가져갈 카드를 골라 주세요.';
      grab(s, p, [s.flip!, a.take]); after(s, p);
    } else if (a.t === 'turn') { if (!s.skip[p]) return '카드를 한 장 내 주세요.'; s.skip[p]--; s.last = { seat: p, put: [], flip: null, took: [], note: '' }; say(s, `{${p}} 더미만 뒤집었어요.`); flip(s, p, null, 9, []); }
    else if (a.t === 'bomb') {
      const b = s.hands[p].filter((c) => monthOf(c) === a.month), f = s.floor.filter((c) => monthOf(c) === a.month); if (b.length !== 3 || f.length !== 1) return '같은 달 세 장이 손에 있고 바닥에 한 장이 있어야 해요.';
      s.hands[p] = s.hands[p].filter((c) => !b.includes(c)); s.floor.push(...b); s.last = { seat: p, put: b, flip: null, took: [], note: '' }; s.skip[p] += 2; s.bomb[p]++; grab(s, p, [...b, ...f]); steal(s, p); shout(s, `폭탄! ${a.month + 1}월 넉 장을 모두 먹었어요.`); flip(s, p, null, 9, []);
    } else {
      if (a.t !== 'play' || !s.hands[p].includes(a.card)) return '낼 카드를 골라 주세요.';
      const c = a.card, f = same(s.floor, c), ch = choice(s.floor, c); if (ch && !ch.includes(a.take as number)) return '바닥에서 가져갈 카드를 골라 주세요.';
      s.hands[p] = s.hands[p].filter((x) => x !== c); s.last = { seat: p, put: [c], flip: null, took: [], note: '' }; say(s, `{${p}} ${cardName(c)}${f.length ? '' : ' (바닥에 놓음)'}`); s.floor.push(c);
      flip(s, p, c, f.length, f.length === 0 ? [] : f.length === 2 ? [c, ch ? a.take! : f[0]] : [c, ...f]);
    }
    s.tick++; return null;
  },
  view: ({ hands, deck, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const price = (c: number) => { const k = markOf(c), set = k && ['bird', 'hong', 'cheong', 'cho'].includes(k) ? v.got[p].filter((x) => markOf(x) === k).length * 2.2 + Math.max(...v.got.map((g, i) => (i === p ? 0 : g.filter((x) => markOf(x) === k).length))) * 1.6 : 0; return ({ gwang: k === 'rain' ? 3.5 : 5, yeol: 1.8, tti: 1.8, pi: piOf(c) * 1.3 })[sortOf(c)] + (k === 'cup' ? 1.5 : 0) + set; };
    if (v.phase === 'pick') return { t: 'pick', take: v.floor.filter((c) => monthOf(c) === monthOf(v.flip!) && c !== v.flip).sort((a, b) => price(b) - price(a))[0] };
    if (v.phase === 'go') { const rival = Math.max(...v.got.map((g, i) => (i === p ? 0 : tally(g).total))), need = needFor(v.score.length); return { t: v.hand.length >= 3 && rival < need * 0.4 && v.gos[p] < 3 && rng() < 0.3 + v.hand.length * 0.07 ? 'go' : 'stop' }; }
    for (const c of v.hand) if (v.hand.filter((x) => monthOf(x) === monthOf(c)).length === 3 && v.floor.filter((x) => monthOf(x) === monthOf(c)).length === 1) return { t: 'bomb', month: monthOf(c) };
    if (v.skip[p] && (!v.hand.length || !v.hand.some((c) => v.floor.some((x) => monthOf(x) === monthOf(c))))) return { t: 'turn' };
    let best = v.hand[0], top = -Infinity, take: number | undefined; const gone = [...v.got.flat(), ...v.hand, ...v.floor];
    for (const c of v.hand) { const f = v.floor.filter((x) => monthOf(x) === monthOf(c)).sort((a, b) => price(b) - price(a)); let s = f.length ? price(c) + price(f[0]) * 1.1 + (f.length === 3 ? price(f[1]) + price(f[2]) + 4 : 0) + 1 : -price(c) - (4 - gone.filter((x) => monthOf(x) === monthOf(c)).length) * 0.8 + (v.hand.filter((x) => monthOf(x) === monthOf(c)).length > 1 ? 1 : 0); s += rng() * 0.8; if (s > top) { top = s; best = c; take = f[0]; } }
    return { t: 'play', card: best, ...(take !== undefined && { take }) };
  },
  result(s) { if (!s.over) return null; const hi = Math.max(...s.score); return { winners: s.score.every((x) => x === hi) ? [] : s.score.flatMap((x, i) => (x === hi ? [i] : [])), notes: s.score.map((x) => `${x > 0 ? '+' : ''}${x}점`) }; },
  botDelay: (v) => (v.phase === 'end' ? 9000 : v.phase === 'pick' || v.phase === 'go' ? 1200 : v.last?.note ? 2500 : 1700),
};
