/** 번쩍 찾기: 어떤 두 카드에도 똑같은 그림이 딱 하나 있다 */
import type { GameEngine } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const PICTURES = ['sheep', 'octopus', 'cat', 'fox', 'bear', 'turtle', 'parrot', 'crab', 'hedgehog', 'penguin', 'rabbit', 'mushroom', 'heart', 'star', 'anchor', 'carrot', 'cheese', 'train', 'rocket', 'lock', 'crown', 'fishy', 'strawberry', 'banana', 'coconut', 'cannon', 'spyglass', 'flower', 'bell', 'ghost', 'gimbap', 'rose', 'lime', 'plum', 'pudding', 'shield', 'airplane', 'liner', 'gold', 'letter', 'tree', 'dynamite', 'beer', 'mustang', 'badge', 'k_robot', 'k_ape', 'k_lizard', 'r_mummy', 'r_spider', 'r_snake', 'b_toad', 'b_bat', 'w_candle', 'goldkey', 'roulette', 'skull'];
// 7차 사영평면: 57장, 한 장에 그림 8개, 두 장은 반드시 하나만 겹친다
export const FACES: number[][] = (() => { const q = 7, out: number[][] = [], line = Array.from({ length: q }, (_, k) => k); out.push([0, ...line.map((k) => k + 1)]); for (let a = 0; a < q; a++) out.push([0, ...line.map((k) => 8 + a * q + k)]); for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) out.push([a + 1, ...line.map((k) => 8 + k * q + ((a * k + b) % q))]); return out; })();
export const common = (a: number, b: number) => FACES[a].find((x) => FACES[b].includes(x))!;
export interface SpotState { cards: number[]; middle: number; deck: number[]; score: number[]; miss: boolean[]; last: { seat: number; pic: number } | null; log: string[]; tick: number; over: boolean }
export interface SpotView extends Omit<SpotState, 'deck'> { deck: number }
export type SpotAction = { t: 'pick'; pic: number; tick: number };
export const DECK = 55;
export const spot: GameEngine<SpotState, SpotAction, SpotView> = {
  create(n, rng) { const d = shuffle(FACES.map((_, i) => i), rng).slice(0, DECK); return { cards: d.splice(0, n), middle: d.pop()!, deck: d, score: Array(n).fill(0), miss: Array(n).fill(false), last: null, log: [], tick: 0, over: false }; },
  actors: (s) => (s.over ? [] : s.miss.flatMap((m, i) => (m ? [] : [i]))),
  act(s, p, a) {
    if (a.t !== 'pick' || !isInt(a.pic, 0, 56)) return '그림을 골라 주세요.';
    if (a.tick !== s.tick) return '조금 늦었어요!';
    if (common(s.cards[p], s.middle) !== a.pic) { s.miss[p] = true; s.log = [...s.log.slice(-299), `{${p}} 아쉬워요! 이번 카드는 쉬어요.`]; if (s.miss.every(Boolean)) s.miss.fill(false); return null; }
    s.score[p]++; s.cards[p] = s.middle; s.last = { seat: p, pic: a.pic }; s.miss.fill(false); s.log = [...s.log.slice(-299), `{${p}} 찾았다! (+1장, 모두 ${s.score[p]}장)`];
    const next = s.deck.pop(); if (next === undefined) s.over = true; else s.middle = next;
    s.tick++;
    return null;
  },
  view: ({ deck, ...s }) => ({ ...s, deck: deck.length }),
  bot: (v, p) => ({ t: 'pick', pic: common(v.cards[p], v.middle), tick: v.tick }),
  botSeat: (_s, autos, rng) => autos[Math.floor(rng() * autos.length)],
  result(s) { if (!s.over) return null; const top = Math.max(...s.score); return { winners: s.score.flatMap((x, i) => (x === top ? [i] : [])), notes: s.score.map((x) => `카드 ${x}장`) }; },
  // AI가 많을수록 조금 빨라진다
  botDelay: (v) => 3600 + ((v.tick * 7919 + v.middle * 131) % 4200) * (v.score.length > 4 ? 0.7 : 1),
};
