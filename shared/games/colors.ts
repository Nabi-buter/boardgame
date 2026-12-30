/** 마지막 한 장: 색이나 숫자를 맞춰 내고, 한 장 남으면 "하나!"를 외친다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

/** 카드 = 색 * 13 + 값(0~9, 10 건너뛰기, 11 거꾸로, 12 두 장), 52 색 바꾸기, 53 네 장 */
export const WILD = 52, FOUR = 53, HUES = ['빨강', '노랑', '초록', '파랑'], START = 7;
export const hueOf = (c: number) => (c >= WILD ? -1 : Math.floor(c / 13)), valOf = (c: number) => (c >= WILD ? c : c % 13);
export const cardName = (c: number) => (c === WILD ? '색 바꾸기' : c === FOUR ? '네 장 먹이기' : `${HUES[hueOf(c)]} ${valOf(c) < 10 ? valOf(c) : ['건너뛰기', '거꾸로', '두 장 먹이기'][valOf(c) - 10]}`);
export interface ColorsState { hands: number[][]; deck: number[]; pile: number[]; hue: number; turn: number; dir: 1 | -1; drew: number | null; /** 한 장 남았는데 아직 외치지 않은 사람 */ risk: number | null; log: string[]; tick: number; winner: number | null; idle: number; /** 맨 위 카드를 낸 사람 */ by: number }
export interface ColorsView extends Omit<ColorsState, 'hands' | 'deck' | 'pile'> { hand: number[]; counts: number[]; deck: number; piled: number; top: number; under: number[] }
export type ColorsAction = { t: 'play'; card: number; hue?: number } | { t: 'draw' } | { t: 'pass' } | { t: 'call' } | { t: 'catch' };
const say = (s: ColorsState, t: string) => { s.log = [...s.log.slice(-299), t]; };
export function canPlay(top: number, hue: number, hand: number[], c: number) { if (c === WILD) return true; if (c === FOUR) return !hand.some((x) => hueOf(x) === hue); return hueOf(c) === hue || (top < WILD && valOf(c) === valOf(top)); }
function take(s: ColorsState, p: number, n: number, rng: Rng) { let k = 0; for (; k < n; k++) { if (!s.deck.length) { if (s.pile.length < 2) break; s.deck = shuffle(s.pile.splice(0, s.pile.length - 1), rng); } s.hands[p].push(s.deck.pop()!); } s.hands[p].sort((a, b) => a - b); return k; }
const step = (s: ColorsState, k = 1) => { const n = s.hands.length; s.turn = (((s.turn + s.dir * k) % n) + n) % n; s.drew = null; };
export const colors: GameEngine<ColorsState, ColorsAction, ColorsView> = {
  create(n, rng) {
    const all: number[] = []; for (let h = 0; h < 4; h++) for (let v = 0; v < 13; v++) all.push(...Array(v ? 2 : 1).fill(h * 13 + v)); all.push(...Array(4).fill(WILD), ...Array(4).fill(FOUR));
    const deck = shuffle(all, rng), hands = Array.from({ length: n }, () => deck.splice(0, START).sort((a, b) => a - b)), i = deck.findIndex((c) => c < WILD && valOf(c) < 10), top = deck.splice(i, 1)[0];
    return { hands, deck, pile: [top], hue: hueOf(top), turn: 0, dir: 1, drew: null, risk: null, log: [], tick: 0, winner: null, idle: 0, by: 0 };
  },
  actors: (s) => (s.winner !== null ? [] : s.risk === null ? [s.turn] : [s.turn, ...s.hands.map((_, i) => i).filter((i) => i !== s.turn)]),
  act(s, p, a, rng) {
    const h = s.hands[p], top = s.pile[s.pile.length - 1];
    if (a.t === 'call') { if (s.risk !== p) return '지금은 외칠 때가 아니에요.'; s.risk = null; say(s, `{${p}} "하나!"`); }
    else if (a.t === 'catch') { if (s.risk === null || s.risk === p) return '이미 늦었어요!'; const r = s.risk; s.risk = null; take(s, r, 2, rng); say(s, `{${p}} "잡았다!" {${r}} 두 장을 받았어요.`); }
    else if (p !== s.turn) return '아직 내 차례가 아니에요.';
    else if (a.t === 'draw') { if (s.drew !== null) return '이미 한 장 뽑았어요.'; const old = [...h], k = take(s, p, 1, rng); s.risk = null; say(s, `{${p}} 한 장 뽑았어요.`); if (!k) { s.idle++; step(s); } else { s.idle = 0; const c = s.hands[p].find((x) => { const i = old.indexOf(x); if (i < 0) return true; old.splice(i, 1); return false; })!; if (canPlay(top, s.hue, s.hands[p], c)) s.drew = c; else step(s); } }
    else if (a.t === 'pass') { if (s.drew === null) return '낼 카드가 없으면 한 장 뽑아 주세요.'; step(s); }
    else if (a.t === 'play') {
      if (!h.includes(a.card)) return '낼 카드를 골라 주세요.';
      if (s.drew !== null && a.card !== s.drew) return '방금 뽑은 카드만 낼 수 있어요.';
      if (!canPlay(top, s.hue, h, a.card)) return a.card === FOUR ? '지금 색의 카드가 없을 때만 낼 수 있어요.' : '색이나 숫자가 같아야 해요.';
      if (a.card >= WILD && ![0, 1, 2, 3].includes(a.hue as number)) return '바꿀 색을 골라 주세요.';
      const v = valOf(a.card); h.splice(h.indexOf(a.card), 1); s.pile.push(a.card); s.by = p; s.hue = a.card >= WILD ? a.hue! : hueOf(a.card); s.idle = 0;
      say(s, `{${p}} ${cardName(a.card)}${a.card >= WILD ? ` → ${HUES[s.hue]}` : ''}`); s.risk = h.length === 1 ? p : null;
      if (!h.length) { s.winner = p; s.tick++; return null; }
      if (v === 11) { s.dir = s.dir === 1 ? -1 : 1; step(s, s.hands.length === 2 ? 2 : 1); }
      else if (v === 10) { step(s); say(s, `{${s.turn}} 차례를 건너뛰어요.`); step(s); }
      else if (v === 12 || v === FOUR) { step(s); const k = v === 12 ? 2 : 4; take(s, s.turn, k, rng); say(s, `{${s.turn}} ${k}장 먹고 쉬어요!`); step(s); }
      else step(s);
    } else return '잘못된 요청이에요.';
    if (s.idle > s.hands.length) { const m = Math.min(...s.hands.map((x) => x.length)); s.winner = s.hands.findIndex((x) => x.length === m); }
    s.tick++; return null;
  },
  view: ({ hands, deck, pile, ...s }, seat) => ({ ...s, hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, piled: pile.length, top: pile[pile.length - 1], under: pile.slice(-5, -1), drew: seat === s.turn ? s.drew : null }),
  botSeat: (s, autos, rng) => { if (s.risk !== null) { if (autos.includes(s.risk) && rng() < 0.8) return s.risk; const o = autos.filter((x) => x !== s.risk); if (o.length && rng() < 0.7) return o[Math.floor(rng() * o.length)]; } return autos.find((x) => x === s.turn); },
  bot(v, p, rng) {
    if (v.risk === p) return { t: 'call' };
    if (v.risk !== null) return { t: 'catch' };
    const n = [0, 1, 2, 3].map((h) => v.hand.filter((c) => hueOf(c) === h).length), hue = n.indexOf(Math.max(...n)), next = (((p + v.dir) % v.counts.length) + v.counts.length) % v.counts.length, danger = v.counts[next] <= 2;
    const can = v.hand.filter((c) => canPlay(v.top, v.hue, v.hand, c) && (v.drew === null || c === v.drew));
    if (!can.length) return v.drew === null ? { t: 'draw' } : { t: 'pass' };
    const score = (c: number) => (c >= WILD ? (danger && c === FOUR ? 9 : -3) : valOf(c) >= 10 ? (danger ? 8 : 3) : 2 + valOf(c) * 0.1) + (c < WILD ? n[hueOf(c)] * 0.5 : 0) + rng();
    return { t: 'play', card: can.sort((a, b) => score(b) - score(a))[0], hue };
  },
  result(s) { return s.winner === null ? null : { winners: [s.winner], notes: s.hands.map((h) => (h.length ? `${h.length}장 남음` : '다 털었어요!')) }; },
  botDelay: (v) => (v.risk !== null ? 2300 : 1250),
};
