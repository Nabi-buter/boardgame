/** 황금 유적: 더 들어갈까, 챙겨서 나갈까. 모두 동시에 고른다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const TRAPS = [{ name: '독사', icon: 'r_snake' }, { name: '독거미', icon: 'r_spider' }, { name: '미라', icon: 'r_mummy' }, { name: '불길', icon: 'r_fire' }, { name: '무너지는 돌', icon: 'r_rock' }];
export const RELICS = [{ name: '황금 가면', icon: 'r_mask', v: 5 }, { name: '비취 신상', icon: 'r_idol', v: 7 }, { name: '태양 원반', icon: 'r_sun', v: 8 }, { name: '제왕의 잔', icon: 'r_cup', v: 10 }, { name: '수정 해골', icon: 'r_skull', v: 12 }];
export const ROUNDS = 5;
export type Card = { k: 'gem'; n: number } | { k: 'trap'; n: number } | { k: 'relic'; n: number };
export interface Step { card: Card; left: number; taken?: number }
export interface RuinsState { round: number; phase: 'choose' | 'end'; deck: Card[]; gone: number[]; used: number[]; path: Step[]; inside: boolean[]; hand: number[]; bank: number[]; relics: number[][]; picks: (boolean | null)[]; moved: { seat: number; stay: boolean }[]; bust: number | null; log: string[]; tick: number; over: boolean }
export interface RuinsView extends Omit<RuinsState, 'deck' | 'picks'> { deck: number; picked: boolean[]; mine: boolean | null }
export type RuinsAction = { t: 'stay' } | { t: 'home' } | { t: 'next' };
const GEMS = [1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17];
const say = (s: RuinsState, t: string) => { s.log = [...s.log.slice(-299), t]; };
/** 지금 남은 카드 중 이미 나온 함정과 같은 카드가 나올 확률 */
export function danger(v: { path: Step[]; gone: number[]; deck: number }) {
  if (!v.deck) return 0;
  return v.path.reduce((a, s) => a + (s.card.k === 'trap' ? 2 - v.gone[s.card.n] : 0), 0) / v.deck;
}
function open(s: RuinsState) {
  const c = s.deck.pop()!, live = s.inside.flatMap((x, i) => (x ? [i] : [])), step: Step = { card: c, left: 0 };
  s.path.push(step);
  if (c.k === 'gem') { const each = Math.floor(c.n / live.length); step.left = c.n - each * live.length; for (const i of live) s.hand[i] += each; say(s, `보석 ${c.n}개 발견! ${live.length > 1 ? `${each}개씩 나눴어요.` : ''}`); }
  else if (c.k === 'relic') { step.left = 1; say(s, `유물 발견: ${RELICS[c.n].name}! 혼자 돌아가는 사람이 가져가요.`); }
  else if (s.path.some((x) => x !== step && x.card.k === 'trap' && x.card.n === c.n)) { s.bust = c.n; s.gone[c.n]++; for (const i of live) { s.hand[i] = 0; s.inside[i] = false; } say(s, `${TRAPS[c.n].name}이(가) 두 번째! 안에 있던 사람은 모두 빈손으로 도망쳤어요.`.replace('이(가)', TRAPS[c.n].name.match(/[돌길]$/) ? '이' : '가')); finish(s); }
  else say(s, `함정: ${TRAPS[c.n].name}! 한 번 더 나오면 큰일이에요.`);
}
function finish(s: RuinsState) { s.phase = 'end'; for (const x of s.path) if (x.card.k === 'relic' && x.taken === undefined && !s.used.includes(x.card.n)) s.used.push(x.card.n); if (s.round >= ROUNDS) s.over = true; }
function begin(s: RuinsState, rng: Rng) {
  const n = s.bank.length; s.phase = 'choose'; s.path = []; s.bust = null; s.moved = []; s.inside = Array(n).fill(true); s.hand = Array(n).fill(0); s.picks = Array(n).fill(null);
  // 라운드마다 유물이 하나씩 더 섞인다. 이미 나왔던 유물은 다시 나오지 않는다
  s.deck = shuffle([...GEMS.map((g): Card => ({ k: 'gem', n: g })), ...TRAPS.flatMap((_, t) => Array.from({ length: 3 - s.gone[t] }, (): Card => ({ k: 'trap', n: t }))), ...RELICS.flatMap((_, r): Card[] => (r < s.round && !s.used.includes(r) ? [{ k: 'relic', n: r }] : []))], rng);
  open(s);
}
export const total = (s: { bank: number[]; relics: number[][] }, i: number) => s.bank[i] + s.relics[i].reduce((a, r) => a + RELICS[r].v, 0);
export const ruins: GameEngine<RuinsState, RuinsAction, RuinsView> = {
  create(n, rng) { const s = { round: 1, gone: Array(5).fill(0), used: [], bank: Array(n).fill(0), relics: Array.from({ length: n }, () => []), log: [], tick: 0, over: false } as unknown as RuinsState; begin(s, rng); return s; },
  actors: (s) => (s.over ? [] : s.phase === 'end' ? [(s.round - 1) % s.bank.length] : s.inside.flatMap((x, i) => (x && s.picks[i] === null ? [i] : []))),
  act(s, p, a, rng) {
    if (s.phase === 'end') { if (a.t !== 'next') return '다음 탐험을 시작해 주세요.'; s.round++; begin(s, rng); s.tick++; return null; }
    if (a.t !== 'stay' && a.t !== 'home') return '더 들어갈지 돌아갈지 골라 주세요.';
    s.picks[p] = a.t === 'stay';
    if (s.inside.every((x, i) => !x || s.picks[i] !== null)) {
      const back = s.inside.flatMap((x, i) => (x && !s.picks[i] ? [i] : []));
      s.moved = s.inside.flatMap((x, i) => (x ? [{ seat: i, stay: !!s.picks[i] }] : []));
      if (back.length) {
        for (const st of s.path) {
          if (st.card.k === 'gem' && st.left) { const each = Math.floor(st.left / back.length); for (const i of back) s.hand[i] += each; st.left -= each * back.length; }
          if (st.card.k === 'relic' && st.left && back.length === 1) { st.left = 0; st.taken = back[0]; s.used.push(st.card.n); s.relics[back[0]].push(st.card.n); say(s, `{${back[0]}} ${RELICS[st.card.n].name} 획득했어요!`); }
        }
        for (const i of back) { s.bank[i] += s.hand[i]; say(s, `{${i}} 보석 ${s.hand[i]}개를 챙겨 돌아갔어요.`); s.hand[i] = 0; s.inside[i] = false; }
      }
      s.picks = s.picks.map(() => null);
      if (s.inside.some(Boolean) && s.deck.length) open(s); else { if (s.inside.some(Boolean)) s.inside.forEach((x, i) => { if (x) { s.bank[i] += s.hand[i]; s.hand[i] = 0; s.inside[i] = false; } }); finish(s); }
    }
    s.tick++; return null;
  },
  view: ({ deck, picks, ...s }, seat) => ({ ...s, deck: deck.length, picked: picks.map((x) => x !== null), mine: seat === null ? null : picks[seat] }),
  bot(v, p, rng) {
    if (v.phase === 'end') return { t: 'next' };
    const live = v.inside.filter(Boolean).length, floor = v.path.reduce((a, s) => a + (s.card.k === 'gem' ? s.left : 0), 0), relic = v.path.reduce((a, s) => a + (s.card.k === 'relic' && s.left ? RELICS[s.card.n].v : 0), 0);
    const now = v.hand[p] + floor / Math.max(1, live * 0.5) + relic * (live <= 2 ? 0.8 : 0.35), risk = danger(v), behind = Math.max(...v.bank) - v.bank[p];
    // 잃을 것과 더 얻을 것을 견준다
    const gain = (6 / live + 1) * (1 - risk), nerve = 0.55 + ((p * 7) % 5) * 0.05 + rng() * 0.35 + (v.round === ROUNDS && behind > 5 ? 0.6 : 0);
    return { t: risk === 0 || risk * now < gain * nerve ? 'stay' : 'home' };
  },
  result(s) { if (!s.over) return null; const t = s.bank.map((_, i) => total(s, i)), hi = Math.max(...t); return { winners: t.flatMap((x, i) => (x === hi ? [i] : [])), notes: t.map((x) => `${x}점`) }; },
  botDelay: (v) => (v.phase === 'end' ? 4200 : v.picked.some(Boolean) ? 350 : 1900),
};
