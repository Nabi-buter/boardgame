/** 장미와 해골: 장미를 몇 장이나 뒤집을 수 있는지 허세를 부리는 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt } from '../engine.ts';

export interface SkullState {
  /** 남은 원판: 장미 수, 해골이 있는지 */
  roses: number[]; skull: boolean[];
  /** 엎어 둔 원판. true면 해골. 뒤쪽이 맨 위 */
  stacks: boolean[][]; flipped: number[]; wins: number[];
  phase: 'first' | 'turn' | 'bid' | 'flip' | 'lose' | 'end'; turn: number; starter: number; bid: number; bidder: number; passed: boolean[];
  round: number; outcome: { seat: number; ok: boolean; skullOf: number } | null; log: string[]; tick: number;
}
export interface SkullView extends Omit<SkullState, 'stacks'> { sizes: number[]; stacks: (boolean | null)[][] }
export type SkullAction = { t: 'place'; skull: boolean } | { t: 'bid'; n: number } | { t: 'pass' } | { t: 'flip'; seat: number } | { t: 'lose'; skull: boolean } | { t: 'next' };
const held = (s: { roses: number[]; skull: boolean[] }, i: number) => s.roses[i] + (s.skull[i] ? 1 : 0);
const inIt = (s: { roses: number[]; skull: boolean[] }) => s.roses.flatMap((_, i) => (held(s, i) ? [i] : []));
const say = (s: SkullState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const total = (x: { stacks: unknown[][] }) => x.stacks.reduce((a, b) => a + b.length, 0);
/** 손에 남은 원판 */
export const inHand = (s: { roses: number[]; skull: boolean[]; stacks: (boolean | null)[][] }, i: number) => ({ skull: s.skull[i] && !s.stacks[i].includes(true), roses: s.roses[i] - s.stacks[i].filter((x) => x === false).length });
function step(s: SkullState, ok: (i: number) => boolean) { for (let k = 1; k <= s.roses.length; k++) { const n = (s.turn + k) % s.roses.length; if (held(s, n) && ok(n)) { s.turn = n; return; } } }
function lose(s: SkullState, skull: boolean) { const me = s.bidder; if (skull) s.skull[me] = false; else s.roses[me]--; s.phase = 'end'; say(s, `{${me}} 원판 하나를 잃었어요. (-1개)`); if (!held(s, me)) say(s, `{${me}} 원판이 모두 없어져 탈락했어요.`); }
function reveal(s: SkullState, seat: number, rng: Rng) {
  const st = s.stacks[seat], x = st[st.length - 1 - s.flipped[seat]], me = s.bidder;
  s.flipped[seat]++;
  if (x) {
    s.outcome = { seat: me, ok: false, skullOf: seat }; say(s, seat === me ? `{${me}} 자기 해골을 뒤집었어요!` : `{${me}} → {${seat}} 해골이 나왔어요!`);
    // 내 해골이면 잃을 원판을 내가 고르고, 남의 해골이면 무작위로 잃는다
    if (seat === me && s.roses[me] && s.skull[me]) s.phase = 'lose';
    else lose(s, s.skull[me] && Math.floor(rng() * held(s, me)) === 0);
  } else if (s.flipped.reduce((a, b) => a + b, 0) >= s.bid) { s.wins[me]++; s.outcome = { seat: me, ok: true, skullOf: -1 }; s.phase = 'end'; say(s, `{${me}} 장미 ${s.bid}장을 모두 찾았어요! (${s.wins[me]}승)`); }
}
function startFlip(s: SkullState, rng: Rng) {
  s.phase = 'flip'; s.turn = s.bidder; say(s, `{${s.bidder}} 장미 ${s.bid}장에 도전!`);
  while (s.phase === 'flip' && s.flipped[s.bidder] < s.stacks[s.bidder].length) reveal(s, s.bidder, rng);
}
export const pearl: GameEngine<SkullState, SkullAction, SkullView> = {
  create: (n) => ({ roses: Array(n).fill(3), skull: Array(n).fill(true), stacks: Array.from({ length: n }, () => []), flipped: Array(n).fill(0), wins: Array(n).fill(0), phase: 'first', turn: 0, starter: 0, bid: 0, bidder: -1, passed: Array(n).fill(false), round: 1, outcome: null, log: [], tick: 0 }),
  actors: (s) => (pearl.result(s) ? [] : s.phase === 'first' ? inIt(s).filter((i) => !s.stacks[i].length) : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') {
      if (a.t !== 'next') return '다음 라운드를 시작해 주세요.';
      // 탈락했다면 해골의 주인이, 자기 해골이었다면 다음 사람이 시작한다
      s.starter = held(s, s.bidder) ? s.bidder : s.outcome && s.outcome.skullOf !== s.bidder && s.outcome.skullOf >= 0 && held(s, s.outcome.skullOf) ? s.outcome.skullOf : (s.turn = s.bidder, step(s, () => true), s.turn);
      s.stacks = s.stacks.map(() => []); s.flipped.fill(0); s.passed.fill(false); s.bid = 0; s.bidder = -1; s.outcome = null; s.phase = 'first'; s.round++;
    } else if (s.phase === 'lose') {
      if (a.t !== 'lose' || (a.skull ? !s.skull[p] : !s.roses[p])) return '버릴 원판을 골라 주세요.';
      lose(s, !!a.skull);
    } else if (s.phase === 'flip') {
      if (a.t !== 'flip' || !isInt(a.seat, 0, s.roses.length - 1) || s.flipped[a.seat] >= s.stacks[a.seat].length) return '뒤집을 원판을 골라 주세요.';
      reveal(s, a.seat, rng);
    } else if (a.t === 'place') {
      const h = inHand(s, p);
      if (s.phase === 'bid') return '도전이 시작되어 더 놓을 수 없어요.';
      if (a.skull ? !h.skull : h.roses < 1) return '남은 원판이 없어요.';
      s.stacks[p].push(!!a.skull);
      if (s.phase === 'first') { if (inIt(s).every((i) => s.stacks[i].length)) { s.phase = 'turn'; s.turn = s.starter; } } else step(s, () => true);
    } else if (a.t === 'bid' && s.phase !== 'first') {
      if (!isInt(a.n, s.bid + 1, total(s))) return '더 큰 수를 불러야 해요.';
      s.bid = a.n; s.bidder = p; s.phase = 'bid'; say(s, `{${p}} 장미 ${a.n}장!`);
      if (a.n === total(s) || inIt(s).every((i) => i === p || s.passed[i])) startFlip(s, rng); else step(s, (i) => !s.passed[i]);
    } else if (a.t === 'pass' && s.phase === 'bid') {
      s.passed[p] = true; say(s, `{${p}} 포기`);
      if (inIt(s).every((i) => i === s.bidder || s.passed[i])) startFlip(s, rng); else step(s, (i) => !s.passed[i]);
    } else return '지금은 할 수 없어요.';
    s.tick++;
    return null;
  },
  view: (s, seat) => ({ ...s, sizes: s.stacks.map((x) => x.length), skull: s.skull.map((o, i) => (i === seat ? o : true)), roses: s.roses.map((x, i) => (i === seat ? x : held(s, i) - 1)), stacks: s.stacks.map((st, i) => st.map((x, k) => (i === seat || k >= st.length - s.flipped[i] ? x : null))) }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    if (v.phase === 'lose') return { t: 'lose', skull: v.roses[p] < 2 };
    const h = inHand(v, p), trap = v.stacks[p].includes(true), n = total(v);
    if (v.phase === 'flip') { const c = v.sizes.flatMap((x, i) => (v.flipped[i] < x && i !== p ? [i] : [])); return { t: 'flip', seat: c.sort((a, b) => v.sizes[a] - v.flipped[a] - (v.sizes[b] - v.flipped[b]) + rng() - 0.5)[0] }; }
    const place = (): SkullAction => ({ t: 'place', skull: h.skull && (h.roses < 1 || rng() < 0.3) });
    if (v.phase === 'first') return place();
    const safe = trap ? 0 : v.stacks[p].length, comfy = trap ? Math.min(n - 1, 1 + Math.floor(rng() * 2)) : safe + (rng() < 0.55 ? 1 : 0);
    if (v.phase === 'turn' && h.roses + (h.skull ? 1 : 0) > 0 && rng() < 0.62) return place();
    if (v.bid < comfy && v.bid + 1 <= n) return { t: 'bid', n: Math.min(n, Math.max(v.bid + 1, rng() < 0.5 ? comfy : v.bid + 1)) };
    if (v.phase === 'turn') return h.roses + (h.skull ? 1 : 0) > 0 ? place() : { t: 'bid', n: v.bid + 1 };
    return { t: 'pass' };
  },
  result(s) {
    const two = s.wins.findIndex((w) => w >= 2), live = inIt(s);
    if (two < 0 && live.length > 1) return null;
    const w = two >= 0 ? two : live[0];
    return { winners: [w], notes: s.wins.map((x, i) => `${x}승 · 원판 ${held(s, i)}개`) };
  },
  botDelay: (v) => (v.phase === 'lose' ? 2600 : v.phase === 'end' ? 4200 : v.phase === 'first' ? 700 : v.phase === 'flip' ? 1700 : 1600),
};
