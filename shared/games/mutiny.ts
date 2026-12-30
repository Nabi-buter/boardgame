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
  { name: '망원경', n: 4, text: '장비. 내 칼이 한 칸 더 멀리 닿아요.' },
  { name: '나무통', n: 3, text: '장비. 공격받으면 넷 중 한 번은 저절로 피해요.' },
  { name: '안개 돛', n: 3, text: '장비. 다른 사람의 칼에서 내가 한 칸 더 멀어져요.' },
  { name: '쌍칼', n: 2, text: '장비. 칼을 한 차례에 몇 번이든 쓸 수 있어요.' },
  { name: '쇠사슬', n: 3, text: '한 명을 묶어요. 차례가 오면 절반의 확률로 풀려나고, 아니면 한 번 쉬어요. 선장에게는 못 써요.' },
  { name: '화약통', n: 1, text: '내 앞에 놓으면 차례마다 옆으로 넘어가요. 일곱 번에 한 번꼴로 터져 체력 3을 잃어요.' },
  { name: '결투', n: 3, text: '한 명과 번갈아 칼을 내요. 먼저 못 내는 사람이 체력 1을 잃어요.' },
  { name: '갑판 잔치', n: 2, text: '모두 체력을 1씩 회복해요.' },
  { name: '불화살', n: 2, text: '나를 뺀 모두가 칼을 내지 못하면 체력 1을 잃어요.' },
  { name: '빗자루', n: 5, text: '한 명의 카드 한 장을 버리게 해요. 장비가 있으면 장비부터 버려요.' },
] as const;
/** 캐릭터. 모두에게 공개된다 */
export const HEROES = [
  { name: '거북 할멈', icon: 'turtle', text: '공격받으면 넷 중 한 번은 저절로 피해요.' },
  { name: '번개손 수달', icon: 'otter', text: '칼을 한 차례에 몇 번이든 쓸 수 있어요.' },
  { name: '망꾼 앵무', icon: 'parrot', text: '내 칼이 한 칸 더 멀리 닿아요.' },
  { name: '미끌 물범', icon: 'seal', text: '다른 사람의 칼에서 한 칸 더 멀어져요.' },
  { name: '불사신 고양이', icon: 'cat', text: '체력을 잃을 때마다 카드를 한 장 뽑아요.' },
  { name: '손버릇 여우', icon: 'fox', text: '나를 다치게 한 사람의 카드를 한 장 가져와요.' },
  { name: '요리사 곰', icon: 'bear', text: '코코넛으로 체력을 2씩 회복해요.' },
  { name: '셈꾼 문어', icon: 'octopus', text: '차례마다 세 장을 뽑아요. 대신 체력이 1 적어요.' },
  { name: '뾰족 고슴도치', icon: 'hedgehog', text: '내 칼을 막으려면 방패가 두 장 필요해요.' },
  { name: '땅굴 두더지', icon: 'mole', text: '손이 비면 바로 카드를 한 장 뽑아요.' },
  { name: '까마귀 선원', icon: 'crow', text: '누군가 탈락하면 그 사람의 손패를 모두 가져와요.' },
  { name: '꽃게 장군', icon: 'crab', text: '칼과 방패를 서로 바꿔 쓸 수 있어요.' },
] as const;
export const SWORD = 0, SHIELD = 1, CANNON = 2, COCO = 3, HOOK = 4, CHEST = 5, WAVE = 6, SCOPE = 7, BARREL = 8, SAIL = 9, TWIN = 10, CHAIN = 11, POWDER = 12, DUEL = 13, FEAST = 14, ARROWS = 15, BROOM = 16;
const TURTLE = 0, OTTER = 1, PARROT = 2, SEAL = 3, CAT = 4, FOX = 5, BEAR = 6, OCTO = 7, HEDGE = 8, MOLE = 9, CROW = 10, CRAB = 11;
export const cardKind = (id: number) => { let k = 0; for (let x = id; x >= CARDS[k].n; k++) x -= CARDS[k].n; return k; };
export const needsTarget = (k: number) => k === SWORD || k === CANNON || k === HOOK || k === CHAIN || k === DUEL || k === BROOM;
export const isGear = (k: number) => k >= SCOPE && k <= TWIN || k === POWDER;
const DECK = CARDS.reduce((a, c) => a + c.n, 0);
const ROLES: Record<number, Role[]> = { 4: ['ghost', 'rebel', 'rebel'], 5: ['ghost', 'rebel', 'rebel', 'mate'], 6: ['ghost', 'rebel', 'rebel', 'rebel', 'mate'], 7: ['ghost', 'rebel', 'rebel', 'rebel', 'mate', 'mate'], 8: ['ghost', 'rebel', 'rebel', 'rebel', 'mate', 'mate', 'mate'] };

export interface MutinyState {
  roles: Role[]; hp: number[]; max: number[]; hands: number[][]; heroes: number[]; /** 앞에 놓인 장비 카드 */ gear: number[][]; deck: number[]; pile: number[];
  turn: number; sworded: boolean; phase: 'main' | 'react' | 'discard'; pending: { from: number; kind: number; queue: number[] } | null;
  /** aggr[a][b]: a가 b를 공격한 횟수. 모두가 본 사실이라 AI의 추리에 쓰인다 */
  aggr: number[][]; log: string[]; tick: number; winner: Role | null;
}
export interface MutinyView extends Omit<MutinyState, 'roles' | 'hands' | 'deck' | 'pile'> { roles: (Role | null)[]; hand: number[]; counts: number[]; deck: number; top: number | null }
export type MutinyAction = { t: 'play'; card: number; target?: number } | { t: 'shield' } | { t: 'take' } | { t: 'end' } | { t: 'discard'; card: number };

type Pub = { hp: number[]; heroes: number[]; gear: number[][] };
export const holds = (s: Pub, p: number, k: number) => s.gear[p].some((c) => cardKind(c) === k);
export function distance(s: Pub, a: number, b: number) { const live = s.hp.flatMap((h, i) => (h > 0 ? [i] : [])), d = Math.abs(live.indexOf(a) - live.indexOf(b)); return Math.min(d, live.length - d); }
export const reach = (s: Pub, p: number) => 1 + +holds(s, p, SCOPE) + +(s.heroes[p] === PARROT);
export const canTarget = (s: Pub & { counts: number[] }, p: number, k: number, t: number) => t !== p && s.hp[t] > 0 && (k === SWORD ? distance(s, p, t) + +holds(s, t, SAIL) + +(s.heroes[t] === SEAL) <= reach(s, p) : k === HOOK ? s.counts[t] > 0 : k === BROOM ? s.counts[t] + s.gear[t].length > 0 : k === CHAIN ? t !== 0 && !holds(s, t, CHAIN) : true);
/** 꽃게 장군은 칼과 방패를 바꿔 쓴다 */
export const actsAs = (hero: number, k: number, want: number) => k === want || (hero === CRAB && ((k === SWORD && want === SHIELD) || (k === SHIELD && want === SWORD)));
/** 지금 공격에 맞서 내야 하는 카드 종류와 장수 */
export const answer = (v: { pending: MutinyState['pending']; heroes: number[] }) => { const p = v.pending!; return { kind: p.kind === DUEL || p.kind === ARROWS ? SWORD : SHIELD, n: p.kind === SWORD && v.heroes[p.from] === HEDGE ? 2 : 1 }; };
export const manySwords = (s: Pub, p: number) => s.heroes[p] === OTTER || holds(s, p, TWIN);
const say = (s: MutinyState, t: string) => { s.log = [...s.log.slice(-5), t]; };
function draw(s: MutinyState, p: number, n: number, rng: Rng) { while (n-- > 0) { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } if (!s.deck.length) return; s.hands[p].push(s.deck.pop()!); } }
const drop = (s: MutinyState, p: number, card: number) => { s.hands[p].splice(s.hands[p].indexOf(card), 1); s.pile.push(card); };
const shed = (s: MutinyState, p: number, k: number) => { const i = s.gear[p].findIndex((c) => cardKind(c) === k); return i < 0 ? undefined : s.gear[p].splice(i, 1)[0]; };
function hurt(s: MutinyState, p: number, by: number, rng: Rng) {
  s.hp[p]--;
  if (s.hp[p] <= 0) { const c = s.hands[p].find((x) => cardKind(x) === COCO); if (c !== undefined) { drop(s, p, c); s.hp[p] = 1; say(s, `{${p}} 코코넛으로 겨우 버텼어요!`); } }
  else say(s, `{${p}} 체력 1을 잃었어요.`);
  if (s.hp[p] > 0) {
    if (s.heroes[p] === CAT) draw(s, p, 1, rng);
    if (s.heroes[p] === FOX && by !== p && s.hands[by].length) { s.hands[p].push(s.hands[by].splice(Math.floor(rng() * s.hands[by].length), 1)[0]); say(s, `{${p}} → {${by}} 카드 한 장을 슬쩍했어요.`); }
    return;
  }
  s.hp[p] = 0; const crow = s.heroes.findIndex((h, i) => h === CROW && i !== p && s.hp[i] > 0), left = s.hands[p].splice(0);
  if (crow >= 0) s.hands[crow].push(...left); else s.pile.push(...left);
  s.pile.push(...s.gear[p].splice(0));
  say(s, `{${p}} 탈락! 정체는 ${ROLE_NAME[s.roles[p]]}이었어요.`);
  if (s.roles[p] === 'rebel' && s.hp[by] > 0) draw(s, by, 2, rng);
  if (s.roles[p] === 'mate' && s.roles[by] === 'captain') { s.pile.push(...s.hands[by].splice(0), ...s.gear[by].splice(0)); say(s, `{${by}} 아군을 쓰러뜨려 카드를 모두 잃었어요.`); }
  const live = s.roles.filter((_, i) => s.hp[i] > 0);
  if (!live.includes('captain')) s.winner = live.length === 1 && live[0] === 'ghost' ? 'ghost' : 'rebel';
  else if (!live.includes('rebel') && !live.includes('ghost')) s.winner = 'captain';
}
function next(s: MutinyState, rng: Rng) {
  s.sworded = false; s.pending = null; s.phase = 'main';
  for (;;) {
    do s.turn = (s.turn + 1) % s.hp.length; while (s.hp[s.turn] <= 0);
    const p = s.turn, bomb = shed(s, p, POWDER);
    if (bomb !== undefined) {
      if (rng() < 1 / 7) { s.pile.push(bomb); say(s, `{${p}} 쾅! 화약통이 터졌어요.`); for (let k = 0; k < 3 && s.hp[p] > 0; k++) hurt(s, p, p, rng); if (s.winner) return; if (s.hp[p] <= 0) continue; }
      else { let q = p; do q = (q + 1) % s.hp.length; while (s.hp[q] <= 0); s.gear[q].push(bomb); say(s, `화약통이 {${q}}에게 굴러갔어요.`); }
    }
    const chain = shed(s, p, CHAIN);
    if (chain !== undefined) { s.pile.push(chain); if (rng() < 0.5) say(s, `{${p}} 쇠사슬을 풀었어요!`); else { say(s, `{${p}} 쇠사슬에 묶여 한 번 쉬어요.`); continue; } }
    draw(s, p, s.heroes[p] === OCTO ? 3 : 2, rng); return;
  }
}
/** 맨 앞 사람이 저절로 피하는지 본다 */
function dodge(s: MutinyState, rng: Rng) {
  const pd = s.pending;
  while (pd && pd.queue.length && pd.kind !== DUEL && pd.kind !== ARROWS) {
    const t = pd.queue[0], tries = +(s.heroes[t] === TURTLE) + +holds(s, t, BARREL);
    if (!tries || rng() >= 1 - 0.75 ** tries) return;
    say(s, `{${t}} 날쌔게 피했어요!`); pd.queue.shift();
  }
}
function settle(s: MutinyState, rng: Rng) {
  if (s.winner) return;
  dodge(s, rng);
  if (s.pending && !s.pending.queue.length) { s.pending = null; s.phase = 'main'; }
  if (!s.pending && s.hp[s.turn] <= 0) next(s, rng);
  s.hands.forEach((h, i) => { if (s.heroes[i] === MOLE && s.hp[i] > 0 && !h.length) draw(s, i, 1, rng); });
}
export const mutiny: GameEngine<MutinyState, MutinyAction, MutinyView> = {
  create(n, rng) {
    const roles: Role[] = ['captain', ...shuffle([...ROLES[n]], rng)], deck = shuffle(Array.from({ length: DECK }, (_, i) => i), rng);
    const heroes = shuffle(HEROES.map((_, i) => i), rng).slice(0, n), max = roles.map((r, i) => (r === 'captain' ? (n === 5 || n === 8 ? 5 : 6) : 4) - +(heroes[i] === OCTO));
    const s: MutinyState = { roles, hp: [...max], max, hands: max.map((m) => deck.splice(0, m)), heroes, gear: max.map(() => []), deck, pile: [], turn: 0, sworded: false, phase: 'main', pending: null, aggr: max.map(() => Array(n).fill(0)), log: [], tick: 0, winner: null };
    draw(s, 0, 2, rng);
    return s;
  },
  actors: (s) => (s.winner ? [] : s.phase === 'react' ? [s.pending!.queue[0]] : [s.turn]),
  act(s, p, a, rng) {
    const hand = s.hands[p];
    if (s.phase === 'react') {
      const pd = s.pending!, need = answer(s), use = hand.filter((c) => actsAs(s.heroes[p], cardKind(c), need.kind)).sort((x, y) => +(cardKind(x) !== need.kind) - +(cardKind(y) !== need.kind)).slice(0, need.n);
      if (a.t === 'shield') {
        if (use.length < need.n) return need.n > 1 ? '방패가 두 장 필요해요.' : `${CARDS[need.kind].name} 카드가 없어요.`;
        use.forEach((c) => drop(s, p, c)); say(s, `{${p}} ${need.kind === SWORD ? '칼로 맞섰어요!' : '방패로 막았어요!'}`);
        if (pd.kind === DUEL) { s.pending = { from: p, kind: DUEL, queue: [pd.from] }; s.tick++; settle(s, rng); return null; }
      } else if (a.t === 'take') hurt(s, p, pd.from, rng); else return '카드를 내거나 맞아야 해요.';
      pd.queue = pd.queue.slice(1).filter((x) => s.hp[x] > 0);
      settle(s, rng);
    } else if (s.phase === 'discard') {
      if (a.t !== 'discard' || !hand.includes(a.card)) return '버릴 카드를 골라 주세요.';
      drop(s, p, a.card);
      if (hand.length <= s.hp[p]) next(s, rng);
    } else if (a.t === 'end') { if (hand.length > s.hp[p]) s.phase = 'discard'; else next(s, rng); }
    else if (a.t === 'play') {
      if (!hand.includes(a.card)) return '손에 없는 카드예요.';
      const own = cardKind(a.card), k = own === SHIELD && s.heroes[p] === CRAB ? SWORD : own, pub = { hp: s.hp, heroes: s.heroes, gear: s.gear, counts: s.hands.map((h) => h.length) }, t = a.target ?? -1;
      if (k === SHIELD) return '방패는 공격받았을 때만 낼 수 있어요.';
      if (k === SWORD && s.sworded && !manySwords(s, p)) return '칼은 한 차례에 한 번만 쓸 수 있어요.';
      if (k === COCO && s.hp[p] >= s.max[p]) return '이미 체력이 가득해요.';
      if (isGear(k) && holds(s, p, k)) return '이미 놓은 장비예요.';
      if (needsTarget(k) && (!Number.isInteger(t) || t < 0 || t >= s.hp.length || !canTarget(pub, p, k, t))) return '고를 수 없는 상대예요.';
      const all = () => { const q: number[] = []; for (let i = 1; i < s.hp.length; i++) { const x = (p + i) % s.hp.length; if (s.hp[x] > 0) q.push(x); } return q; };
      const strike = (queue: number[]) => { s.pending = { from: p, kind: k, queue }; s.phase = 'react'; };
      if (isGear(k) || k === CHAIN) { hand.splice(hand.indexOf(a.card), 1); s.gear[k === CHAIN ? t : p].push(a.card); say(s, k === CHAIN ? `{${p}} → {${t}} 쇠사슬로 묶었어요.` : `{${p}} ${CARDS[k].name} 장비를 놓았어요.`); if (k === CHAIN) s.aggr[p][t] += 0.5; }
      else drop(s, p, a.card);
      if (k === SWORD || k === CANNON || k === DUEL) { if (k === SWORD) s.sworded = true; s.aggr[p][t]++; strike([t]); say(s, `{${p}} → {${t}} ${k === DUEL ? '결투를 신청했어요!' : `${CARDS[k].name} 공격!`}`); }
      if (k === COCO) { s.hp[p] = Math.min(s.max[p], s.hp[p] + (s.heroes[p] === BEAR ? 2 : 1)); say(s, `{${p}} 코코넛으로 체력 회복`); }
      if (k === CHEST) { draw(s, p, 2, rng); say(s, `{${p}} 보물 상자를 열었어요.`); }
      if (k === FEAST) { s.hp = s.hp.map((h, i) => (h > 0 ? Math.min(s.max[i], h + 1) : 0)); say(s, `{${p}} 갑판 잔치! 모두 체력 회복`); }
      if (k === HOOK) { const h = s.hands[t], c = h.splice(Math.floor(rng() * h.length), 1)[0]; hand.push(c); s.aggr[p][t] += 0.4; say(s, `{${p}} → {${t}} 갈고리로 카드를 빼앗았어요.`); }
      if (k === BROOM) { const src = s.gear[t].length ? s.gear[t] : s.hands[t], c = src.splice(Math.floor(rng() * src.length), 1)[0]; s.pile.push(c); s.aggr[p][t] += 0.4; say(s, `{${p}} → {${t}} ${CARDS[cardKind(c)].name} 카드를 쓸어 버렸어요.`); }
      if (k === WAVE || k === ARROWS) { strike(all()); say(s, `{${p}} ${k === WAVE ? '큰 파도가 덮쳐요!' : '불화살이 쏟아져요!'}`); }
      settle(s, rng);
    } else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ roles, hands, deck, pile, ...s }, seat) => ({ ...s, roles: roles.map((r, i) => (i === seat || r === 'captain' || s.hp[i] <= 0 || s.winner ? r : null)), hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, top: pile.length ? cardKind(pile[pile.length - 1]) : null }),
  bot(v, p, rng) {
    const kinds = v.hand.map((c) => [c, cardKind(c)] as const), has = (k: number) => kinds.find(([, x]) => x === k)?.[0], me = v.roles[p]!, cap = v.roles.indexOf('captain');
    if (v.phase === 'react') { const need = answer(v); return kinds.filter(([, k]) => actsAs(v.heroes[p], k, need.kind)).length >= need.n ? { t: 'shield' } : { t: 'take' }; }
    if (v.phase === 'discard') { const order = [POWDER, SAIL, BARREL, TWIN, FEAST, SCOPE, ARROWS, WAVE, BROOM, SWORD, HOOK, DUEL, CHAIN, CHEST, CANNON, COCO, SHIELD]; return { t: 'discard', card: [...kinds].sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]))[0][0] }; }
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
    for (const k of [SCOPE, BARREL, SAIL, TWIN]) if ((c = has(k)) !== undefined && !holds(v, p, k)) return { t: 'play', card: c };
    if ((c = has(POWDER)) !== undefined && !holds(v, p, POWDER) && me !== 'mate' && rng() < 0.4) return { t: 'play', card: c };
    if ((c = has(COCO)) !== undefined && v.hp[p] < v.max[p]) return { t: 'play', card: c };
    if ((c = has(FEAST)) !== undefined && v.max[p] - v.hp[p] > 0) return { t: 'play', card: c };
    for (const k of [CHAIN, BROOM]) if ((c = has(k)) !== undefined) { const t = target(k, 0.4); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(HOOK)) !== undefined) { const t = target(HOOK, 0.3); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(CANNON)) !== undefined) { const t = target(CANNON, 0.7); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(DUEL)) !== undefined && kinds.filter(([, k]) => k === SWORD).length > 1) { const t = target(DUEL, 0.6); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(SWORD) ?? (v.heroes[p] === CRAB && kinds.filter(([, k]) => k === SHIELD).length > 1 ? has(SHIELD) : undefined)) !== undefined && (!v.sworded || manySwords(v, p))) { const t = target(SWORD, 0.5); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(WAVE) ?? has(ARROWS)) !== undefined && me !== 'mate' && (me !== 'captain' || rng() < 0.5)) return { t: 'play', card: c };
    return { t: 'end' };
  },
  result(s) {
    if (!s.winner) return null;
    const win = (r: Role) => r === s.winner || (s.winner === 'captain' && r === 'mate');
    return { winners: s.roles.flatMap((r, i) => (win(r) ? [i] : [])), notes: s.roles.map((r, i) => `${ROLE_NAME[r]}${s.hp[i] > 0 ? '' : ' · 탈락'}`) };
  },
  botDelay: (v) => (v.phase === 'react' ? 1300 : 1700),
};
