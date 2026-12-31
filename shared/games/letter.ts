/** 공주의 편지: 손에 단 한 장. 한 장 뽑고 한 장 내며 상대의 카드를 알아낸다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const COURT = [
  { name: '', icon: '', text: '' },
  { name: '경비병', icon: 'p_guard', text: '한 명의 카드를 맞혀요. 맞으면 그 사람은 탈락해요. (경비병은 못 불러요)' },
  { name: '사제', icon: 'p_priest', text: '한 명의 카드를 나만 몰래 봐요.' },
  { name: '남작', icon: 'p_baron', text: '한 명과 카드를 비교해 작은 쪽이 탈락해요.' },
  { name: '시녀', icon: 'p_maid', text: '다음 내 차례까지 아무도 나를 고를 수 없어요.' },
  { name: '왕자', icon: 'p_prince', text: '한 명(나도 돼요)이 카드를 버리고 새로 뽑아요. 공주를 버리면 탈락!' },
  { name: '왕', icon: 'p_king', text: '한 명과 카드를 서로 바꿔요.' },
  { name: '백작 부인', icon: 'p_countess', text: '아무 일도 없어요. 단, 왕이나 왕자와 함께 들면 꼭 이 카드를 내야 해요.' },
  { name: '공주', icon: 'p_princess', text: '내거나 버리면 바로 탈락해요. 끝까지 지키세요!' },
];
const deckFor = (n: number) => (n <= 4 ? [0, 5, 2, 2, 2, 2, 1, 1, 1] : [0, 7, 3, 3, 3, 2, 1, 1, 1]).flatMap((k, i) => Array(k).fill(i) as number[]);
export const goalFor = (n: number) => (n === 2 ? 7 : n === 3 ? 5 : n === 4 ? 4 : 3);
export const counts = (n: number) => { const c = Array(9).fill(0); for (const x of deckFor(n)) c[x]++; return c as number[]; };
export interface LetterState { hands: number[][]; deck: number[]; hidden: number; /** 둘이서 할 때 앞면으로 빼 둔 세 장 */ aside: number[]; played: number[][]; out: boolean[]; safe: boolean[]; wins: number[]; /** know[a][b]: a가 알고 있는 b의 카드 */ know: (number | null)[][]; turn: number; phase: 'play' | 'end'; round: number; shown: (number | null)[]; best: number[]; last: { seat: number; card: number; target: number | null } | null; log: string[]; tick: number; over: boolean }
export interface LetterView extends Omit<LetterState, 'hands' | 'deck' | 'hidden' | 'know'> { hand: number[]; counts: number[]; deck: number; know: (number | null)[] }
export type LetterAction = { t: 'play'; card: number; target?: number; guess?: number } | { t: 'next' };
export const aims = (k: number) => k === 1 || k === 2 || k === 3 || k === 5 || k === 6;
export const targets = (v: { out: boolean[]; safe: boolean[] }, p: number, k: number) => v.out.flatMap((o, i) => (!o && !v.safe[i] && (i !== p || k === 5) ? [i] : []));
export const mustCountess = (hand: number[]) => hand.includes(7) && (hand.includes(5) || hand.includes(6));
const say = (s: LetterState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const forget = (s: LetterState, p: number) => { for (const k of s.know) k[p] = null; };
function deal(s: LetterState, first: number, rng: Rng) {
  const n = s.wins.length; s.deck = shuffle(deckFor(n), rng); s.hidden = s.deck.pop()!; s.aside = n === 2 ? s.deck.splice(-3) : []; s.hands = s.wins.map(() => [s.deck.pop()!]); s.played = s.wins.map(() => []);
  s.out = Array(n).fill(false); s.safe = Array(n).fill(false); s.know = s.wins.map(() => Array(n).fill(null)); s.shown = Array(n).fill(null); s.best = []; s.last = null; s.phase = 'play'; s.turn = first; s.hands[first].push(s.deck.pop()!);
}
function kick(s: LetterState, p: number) { s.played[p].push(...s.hands[p].splice(0)); s.out[p] = true; forget(s, p); say(s, `{${p}} 탈락!`); }
function finish(s: LetterState) {
  const live = s.out.flatMap((o, i) => (o ? [] : [i])), hi = Math.max(...live.map((i) => s.hands[i][0]));
  s.shown = s.hands.map((h, i) => (s.out[i] ? null : h[0])); s.best = live.length === 1 ? live : live.filter((i) => s.hands[i][0] === hi);
  for (const i of s.best) { s.wins[i]++; say(s, `{${i}} 공주에게 편지를 전했어요! (${s.wins[i]}통)`); }
  s.phase = 'end'; if (s.wins.some((w) => w >= goalFor(s.wins.length))) s.over = true;
}
export const letter: GameEngine<LetterState, LetterAction, LetterView> = {
  create(n, rng) { const s = { wins: Array(n).fill(0), round: 1, log: [], tick: 0, over: false } as unknown as LetterState; deal(s, 0, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? [s.best[0]] : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 라운드를 시작해 주세요.'; s.round++; deal(s, s.best[0], rng); s.tick++; return null; }
    if (a.t !== 'play' || !s.hands[p].includes(a.card)) return '낼 카드를 골라 주세요.';
    const k = a.card, hand = s.hands[p];
    if (mustCountess(hand) && k !== 7) return '왕이나 왕자와 함께 들면 백작 부인을 내야 해요.';
    const can = aims(k) ? targets(s, p, k) : [], t = can.length ? a.target ?? -1 : null;
    if (t !== null && !can.includes(t)) return '고를 수 없는 상대예요.';
    if (k === 1 && t !== null && !isInt(a.guess, 2, 8)) return '맞힐 카드를 골라 주세요.';
    hand.splice(hand.indexOf(k), 1); s.played[p].push(k); s.safe[p] = false; s.last = { seat: p, card: k, target: t };
    // 알고 있던 카드를 냈다면 더는 모른다
    for (const kn of s.know) if (kn[p] === k) kn[p] = null;
    const c = COURT[k].name;
    if (t === null) say(s, `{${p}} ${c}${aims(k) ? ' (고를 상대가 없어요)' : ''}`);
    if (k === 1 && t !== null) { const ok = s.hands[t][0] === a.guess; say(s, `{${p}} → {${t}} "${COURT[a.guess!].name}?" ${ok ? '맞았어요!' : '아니에요.'}`); if (ok) kick(s, t); }
    if (k === 2 && t !== null) { s.know[p][t] = s.hands[t][0]; say(s, `{${p}} → {${t}} 카드를 몰래 봤어요.`); }
    if (k === 3 && t !== null) { const x = hand[0], y = s.hands[t][0]; say(s, `{${p}} → {${t}} 결투!${x === y ? ' 비겼어요.' : ''}`); if (x !== y) kick(s, x < y ? p : t); s.know[p][t] = s.out[t] ? null : y; s.know[t][p] = s.out[p] ? null : x; }
    if (k === 4) s.safe[p] = true;
    if (k === 5 && t !== null) { const x = s.hands[t][0]; say(s, `{${p}} → {${t}} ${COURT[x].name}을(를) 버리게 했어요.`); if (x === 8) kick(s, t); else { s.played[t].push(s.hands[t].pop()!); s.hands[t].push(s.deck.pop() ?? s.hidden); forget(s, t); } }
    if (k === 6 && t !== null) { const x = hand[0], y = s.hands[t][0]; s.hands[p] = [y]; s.hands[t] = [x]; forget(s, p); forget(s, t); s.know[p][t] = x; s.know[t][p] = y; say(s, `{${p}} ↔ {${t}} 카드를 바꿨어요.`); }
    if (k === 8) kick(s, p);
    if (s.out.filter((o) => !o).length < 2 || !s.deck.length) finish(s);
    else { do s.turn = (s.turn + 1) % s.out.length; while (s.out[s.turn]); s.safe[s.turn] = false; s.hands[s.turn].push(s.deck.pop()!); }
    s.tick++;
    return null;
  },
  view: ({ hands, deck, hidden, know, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, know: seat === null ? hands.map(() => null) : know[seat] }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    if (mustCountess(v.hand)) return { t: 'play', card: 7 };
    const left = counts(v.out.length); for (const x of [...v.played.flat(), ...v.hand, ...v.aside]) left[x]--;
    const play = (k: number): { score: number; a: LetterAction } => {
      const keep = v.hand[v.hand.indexOf(k) ? 0 : 1], can = aims(k) ? targets(v, p, k) : [], base = 3 - k * 0.45 + rng() * 0.6;
      if (k === 8) return { score: -99, a: { t: 'play', card: 8 } };
      if (!can.length) return { score: k === 4 ? 2.6 : base - (aims(k) ? 0.6 : 0), a: { t: 'play', card: k } };
      const foes = can.filter((i) => i !== p), known = foes.find((i) => v.know[i] !== null), t = known ?? foes[Math.floor(rng() * foes.length)] ?? p;
      if (k === 1) { const kn = foes.find((i) => (v.know[i] ?? 0) > 1); if (kn !== undefined) return { score: 9, a: { t: 'play', card: 1, target: kn, guess: v.know[kn]! } }; let g = 2; for (let x = 3; x <= 8; x++) if (left[x] + rng() * 0.5 > left[g]) g = x; return { score: 3, a: { t: 'play', card: 1, target: t, guess: g } }; }
      if (k === 3) { const w = foes.find((i) => v.know[i] !== null && v.know[i]! < keep); return w !== undefined ? { score: 8, a: { t: 'play', card: 3, target: w } } : { score: keep >= 5 ? 3 : keep >= 4 ? 1.8 : 0, a: { t: 'play', card: 3, target: t } }; }
      if (k === 5) { const w = foes.find((i) => v.know[i] === 8); return w !== undefined ? { score: 10, a: { t: 'play', card: 5, target: w } } : { score: keep === 8 ? 1.5 : 1.2, a: { t: 'play', card: 5, target: foes.length ? t : p } }; }
      return { score: base - (k === 6 ? 1 : 0), a: { t: 'play', card: k, target: t } };
    };
    return v.hand.map(play).sort((a, b) => b.score - a.score)[0].a;
  },
  result(s) { if (!s.over) return null; const top = Math.max(...s.wins); return { winners: s.wins.flatMap((w, i) => (w === top ? [i] : [])), notes: s.wins.map((w) => `편지 ${w}통`) }; },
  botDelay: (v) => (v.phase === 'end' ? 4200 : 2300),
};
