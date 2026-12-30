/** 달빛 해적선: 정체를 숨기고 싸우는 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export type Role = 'captain' | 'mate' | 'rebel' | 'ghost';
export const ROLE_NAME: Record<Role, string> = { captain: '선장', mate: '항해사', rebel: '반란군', ghost: '유령' };
export const ROLE_GOAL: Record<Role, string> = { captain: '반란군과 유령을 모두 물리치세요', mate: '정체를 숨기고 선장을 지키세요', rebel: '선장을 쓰러뜨리면 이겨요', ghost: '마지막에 혼자 살아남으세요' };
export const CARDS = [
  { name: '칼', n: 26, text: '이웃 한 명을 공격해요. 한 차례에 한 번만.' },
  { name: '방패', n: 17, text: '공격받았을 때 내면 막아요. 내 차례에는 못 내요.' },
  { name: '대포', n: 8, text: '거리에 상관없이 한 명을 공격해요. 횟수 제한 없음.' },
  { name: '코코넛', n: 8, text: '체력을 1 회복해요. 쓰러질 때 자동으로 쓰여요.' },
  { name: '갈고리', n: 8, text: '한 명의 손에서 카드 한 장을 빼앗아요.' },
  { name: '보물 상자', n: 6, text: '카드를 두 장 뽑아요.' },
  { name: '큰 파도', n: 4, text: '나를 뺀 모두가 방패를 내지 못하면 체력 1을 잃어요.' },
  { name: '망원경', n: 5, text: '놓아두면 칼이 두 칸 옆까지 닿아요.' },
] as const;
export const SWORD = 0, SHIELD = 1, CANNON = 2, COCO = 3, HOOK = 4, CHEST = 5, WAVE = 6, SCOPE = 7;
export const cardKind = (id: number) => { let k = 0; for (let x = id; x >= CARDS[k].n; k++) x -= CARDS[k].n; return k; };
export const needsTarget = (k: number) => k === SWORD || k === CANNON || k === HOOK;
const DECK = CARDS.reduce((a, c) => a + c.n, 0);
const ROLES: Record<number, Role[]> = { 4: ['ghost', 'rebel', 'rebel'], 5: ['ghost', 'rebel', 'rebel', 'mate'], 6: ['ghost', 'rebel', 'rebel', 'rebel', 'mate'], 7: ['ghost', 'rebel', 'rebel', 'rebel', 'mate', 'mate'], 8: ['ghost', 'rebel', 'rebel', 'rebel', 'mate', 'mate', 'mate'] };

export interface MutinyState {
  roles: Role[]; hp: number[]; max: number[]; hands: number[][]; scope: boolean[]; deck: number[]; pile: number[];
  turn: number; sworded: boolean; phase: 'main' | 'react' | 'discard'; pending: { from: number; kind: number; queue: number[] } | null;
  /** aggr[a][b]: a가 b를 공격한 횟수. 모두가 본 사실이라 AI의 추리에 쓰인다 */
  aggr: number[][]; log: string[]; tick: number; winner: Role | null;
}
export interface MutinyView extends Omit<MutinyState, 'roles' | 'hands' | 'deck' | 'pile'> { roles: (Role | null)[]; hand: number[]; counts: number[]; deck: number; top: number | null }
export type MutinyAction = { t: 'play'; card: number; target?: number } | { t: 'shield' } | { t: 'take' } | { t: 'end' } | { t: 'discard'; card: number };

type Pub = { hp: number[]; scope: boolean[] };
export function distance(s: Pub, a: number, b: number) { const live = s.hp.flatMap((h, i) => (h > 0 ? [i] : [])), d = Math.abs(live.indexOf(a) - live.indexOf(b)); return Math.min(d, live.length - d); }
export const canTarget = (s: Pub & { counts: number[] }, p: number, k: number, t: number) => t !== p && s.hp[t] > 0 && (k === SWORD ? distance(s, p, t) <= (s.scope[p] ? 2 : 1) : k === HOOK ? s.counts[t] > 0 : true);
const say = (s: MutinyState, t: string) => { s.log = [...s.log.slice(-5), t]; };
function draw(s: MutinyState, p: number, n: number, rng: Rng) { while (n-- > 0) { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } if (!s.deck.length) return; s.hands[p].push(s.deck.pop()!); } }
const drop = (s: MutinyState, p: number, card: number) => { s.hands[p].splice(s.hands[p].indexOf(card), 1); s.pile.push(card); };
function hurt(s: MutinyState, p: number, by: number, rng: Rng) {
  s.hp[p]--;
  if (s.hp[p] <= 0) { const c = s.hands[p].find((x) => cardKind(x) === COCO); if (c !== undefined) { drop(s, p, c); s.hp[p] = 1; say(s, `{${p}} 코코넛으로 겨우 버텼어요!`); return; } }
  else { say(s, `{${p}} 체력 1을 잃었어요.`); return; }
  s.hp[p] = 0; s.pile.push(...s.hands[p].splice(0)); s.scope[p] = false;
  say(s, `{${p}} 탈락! 정체는 ${ROLE_NAME[s.roles[p]]}이었어요.`);
  if (s.roles[p] === 'rebel' && s.hp[by] > 0) { draw(s, by, 2, rng); }
  if (s.roles[p] === 'mate' && s.roles[by] === 'captain') { s.pile.push(...s.hands[by].splice(0)); say(s, `{${by}} 아군을 쓰러뜨려 손패를 모두 잃었어요.`); }
  const live = s.roles.filter((_, i) => s.hp[i] > 0);
  if (!live.includes('captain')) s.winner = live.length === 1 && live[0] === 'ghost' ? 'ghost' : 'rebel';
  else if (!live.includes('rebel') && !live.includes('ghost')) s.winner = 'captain';
}
function next(s: MutinyState, rng: Rng) {
  do s.turn = (s.turn + 1) % s.hp.length; while (s.hp[s.turn] <= 0);
  s.phase = 'main'; s.sworded = false; s.pending = null; draw(s, s.turn, 2, rng);
}
function settle(s: MutinyState, rng: Rng) {
  if (s.winner) return;
  if (s.pending && !s.pending.queue.length) { s.pending = null; s.phase = 'main'; }
  if (!s.pending && s.hp[s.turn] <= 0) next(s, rng);
}
export const mutiny: GameEngine<MutinyState, MutinyAction, MutinyView> = {
  create(n, rng) {
    const roles: Role[] = ['captain', ...shuffle([...ROLES[n]], rng)], deck = shuffle(Array.from({ length: DECK }, (_, i) => i), rng);
    const max = roles.map((r) => (r === 'captain' ? (n === 4 ? 7 : n === 6 ? 6 : 5) : 4));
    const s: MutinyState = { roles, hp: [...max], max, hands: max.map((m) => deck.splice(0, m)), scope: Array(n).fill(false), deck, pile: [], turn: 0, sworded: false, phase: 'main', pending: null, aggr: max.map(() => Array(n).fill(0)), log: [], tick: 0, winner: null };
    draw(s, 0, 2, rng);
    return s;
  },
  actors: (s) => (s.winner ? [] : s.phase === 'react' ? [s.pending!.queue[0]] : [s.turn]),
  act(s, p, a, rng) {
    const hand = s.hands[p];
    if (s.phase === 'react') {
      const pd = s.pending!;
      if (a.t === 'shield') { const c = hand.find((x) => cardKind(x) === SHIELD); if (c === undefined) return '방패가 없어요.'; drop(s, p, c); say(s, `{${p}} 방패로 막았어요!`); }
      else if (a.t === 'take') hurt(s, p, pd.from, rng); else return '방패를 내거나 맞아야 해요.';
      pd.queue = pd.queue.slice(1).filter((x) => s.hp[x] > 0);
      settle(s, rng);
    } else if (s.phase === 'discard') {
      if (a.t !== 'discard' || !hand.includes(a.card)) return '버릴 카드를 골라 주세요.';
      drop(s, p, a.card);
      if (hand.length <= s.hp[p]) next(s, rng);
    } else if (a.t === 'end') { if (hand.length > s.hp[p]) s.phase = 'discard'; else next(s, rng); }
    else if (a.t === 'play') {
      if (!hand.includes(a.card)) return '손에 없는 카드예요.';
      const k = cardKind(a.card), pub = { hp: s.hp, scope: s.scope, counts: s.hands.map((h) => h.length) }, t = a.target ?? -1;
      if (k === SHIELD) return '방패는 공격받았을 때만 낼 수 있어요.';
      if (k === SWORD && s.sworded) return '칼은 한 차례에 한 번만 쓸 수 있어요.';
      if (k === COCO && s.hp[p] >= s.max[p]) return '이미 체력이 가득해요.';
      if (k === SCOPE && s.scope[p]) return '이미 망원경이 있어요.';
      if (needsTarget(k) && (!Number.isInteger(t) || t < 0 || t >= s.hp.length || !canTarget(pub, p, k, t))) return '닿지 않는 상대예요.';
      if (k === SCOPE) { hand.splice(hand.indexOf(a.card), 1); s.scope[p] = true; s.pile.push(a.card); say(s, `{${p}} 망원경을 펼쳤어요. 칼이 두 칸까지 닿아요.`); }
      else drop(s, p, a.card);
      if (k === SWORD || k === CANNON) { if (k === SWORD) s.sworded = true; s.aggr[p][t]++; s.pending = { from: p, kind: k, queue: [t] }; s.phase = 'react'; say(s, `{${p}} → {${t}} ${CARDS[k].name} 공격!`); }
      if (k === COCO) { s.hp[p]++; say(s, `{${p}} 코코넛으로 체력 회복`); }
      if (k === CHEST) { draw(s, p, 2, rng); say(s, `{${p}} 보물 상자를 열었어요.`); }
      if (k === HOOK) { const h = s.hands[t], c = h.splice(Math.floor(rng() * h.length), 1)[0]; hand.push(c); s.aggr[p][t] += 0.4; say(s, `{${p}} → {${t}} 갈고리로 카드를 빼앗았어요.`); }
      if (k === WAVE) { const q: number[] = []; for (let i = 1; i < s.hp.length; i++) { const x = (p + i) % s.hp.length; if (s.hp[x] > 0) q.push(x); } s.pending = { from: p, kind: k, queue: q }; s.phase = 'react'; say(s, `{${p}} 큰 파도가 덮쳐요!`); }
    } else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ roles, hands, deck, pile, ...s }, seat) => ({ ...s, roles: roles.map((r, i) => (i === seat || r === 'captain' || s.hp[i] <= 0 || s.winner ? r : null)), hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, top: pile.length ? cardKind(pile[pile.length - 1]) : null }),
  bot(v, p, rng) {
    const kinds = v.hand.map((c) => [c, cardKind(c)] as const), has = (k: number) => kinds.find(([, x]) => x === k)?.[0], me = v.roles[p]!, cap = v.roles.indexOf('captain');
    if (v.phase === 'react') return has(SHIELD) !== undefined ? { t: 'shield' } : { t: 'take' };
    if (v.phase === 'discard') { const order = [SWORD, HOOK, SCOPE, WAVE, CHEST, CANNON, COCO, SHIELD]; return { t: 'discard', card: [...kinds].sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]))[0][0] }; }
    // 얼마나 적으로 보이는지. 선장을 때린 사람은 반란군, 반란군을 때린 사람은 선장 편으로 본다
    const foe = (t: number): number => {
      const hitCap = v.aggr[t][cap], hitRebel = v.aggr[t].reduce((a, n, i) => a + (v.roles[i] === 'rebel' || v.aggr[i][cap] > 0 ? n : 0), 0);
      if (me === 'rebel') return t === cap ? 6 : hitRebel - hitCap * 2;
      if (me === 'ghost') return t === cap ? (v.hp.filter((h) => h > 0).length === 2 ? 9 : -4) : 1.5 + v.hp[t] * 0.2;
      return t === cap ? -99 : hitCap * 2 + (me === 'captain' ? v.aggr[t][p] : 0) - hitRebel + (me === 'captain' ? 0.4 : 0.1);
    };
    const target = (k: number, min: number) => { let b = -1, top = min; v.hp.forEach((_, t) => { if (!canTarget(v, p, k, t)) return; const f = foe(t) + rng() * 0.8 + (v.hp[t] === 1 ? 0.6 : 0); if (f > top) { top = f; b = t; } }); return b; };
    let c: number | undefined;
    if ((c = has(CHEST)) !== undefined) return { t: 'play', card: c };
    if ((c = has(SCOPE)) !== undefined && !v.scope[p]) return { t: 'play', card: c };
    if ((c = has(COCO)) !== undefined && v.hp[p] < v.max[p]) return { t: 'play', card: c };
    if ((c = has(HOOK)) !== undefined) { const t = target(HOOK, 0.3); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(CANNON)) !== undefined) { const t = target(CANNON, 0.7); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(SWORD)) !== undefined && !v.sworded) { const t = target(SWORD, 0.5); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(WAVE)) !== undefined && me !== 'mate' && (me !== 'captain' || rng() < 0.5)) return { t: 'play', card: c };
    return { t: 'end' };
  },
  result(s) {
    if (!s.winner) return null;
    const win = (r: Role) => r === s.winner || (s.winner === 'captain' && r === 'mate');
    return { winners: s.roles.flatMap((r, i) => (win(r) ? [i] : [])), notes: s.roles.map((r, i) => `${ROLE_NAME[r]}${s.hp[i] > 0 ? '' : ' · 탈락'}`) };
  },
  botDelay: (v) => (v.phase === 'react' ? 1300 : 1700),
};
