/** 황야의 결투: 보안관과 무법자가 정체를 숨기고 싸우는 서부 총잡이 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export type Role = 'sheriff' | 'deputy' | 'outlaw' | 'renegade';
export const ROLE_NAME: Record<Role, string> = { sheriff: '보안관', deputy: '부관', outlaw: '무법자', renegade: '배신자' };
export const ROLE_GOAL: Record<Role, string> = { sheriff: '무법자와 배신자를 모두 쓰러뜨리세요', deputy: '정체를 숨기고 보안관을 지키세요', outlaw: '보안관을 쓰러뜨리면 이겨요', renegade: '마지막에 보안관까지 쓰러뜨리고 혼자 남으세요' };
/** range: 이 총을 들었을 때 닿는 거리. short: 카드에 적는 짧은 말 */
export const CARDS: { name: string; icon: string; n: number; short: string; text: string; range?: number }[] = [
  { name: '탕!', icon: 'gun', n: 25, short: '총 쏘기', text: '사거리 안의 한 명을 쏴요. 한 차례에 한 번만.' },
  { name: '빗나감!', icon: 'dodge', n: 12, short: '총알 피하기', text: '총에 맞을 때 내면 피해요. 내 차례에는 못 내요.' },
  { name: '기병 권총', icon: 'pistol2', n: 3, short: '사거리 2', range: 2, text: '총. 사거리가 2가 돼요. 총은 한 자루만 들 수 있어요.' },
  { name: '맥주', icon: 'beer', n: 6, short: '생명 +1', text: '생명을 1 회복해요. 쓰러질 때는 저절로 마셔요. 두 명만 남으면 효과가 없어요.' },
  { name: '강탈', icon: 'robbery', n: 4, short: '옆 사람 카드 뺏기', text: '거리 1인 한 명의 카드 한 장을 빼앗아요. 손패는 무작위로, 앞에 놓은 장비는 골라서 가져와요. 총의 사거리는 상관없어요.' },
  { name: '역마차', icon: 'coach', n: 2, short: '카드 2장', text: '카드를 두 장 뽑아요.' },
  { name: '기관총', icon: 'gatling', n: 1, short: '모두에게 발사', text: '나를 뺀 모두를 쏴요. 빗나감!을 내지 못하면 생명 1을 잃어요.' },
  { name: '조준경', icon: 'scope', n: 1, short: '사거리 +1', text: '장비. 다른 사람이 한 칸 더 가까워져요.' },
  { name: '술통', icon: 'cask', n: 2, short: '♥면 피하기', text: '장비. 총에 맞을 때 더미 맨 위 카드를 뒤집어 ♥가 나오면 저절로 피해요.' },
  { name: '야생마', icon: 'mustang', n: 2, short: '나를 멀리', text: '장비. 다른 사람에게서 내가 한 칸 더 멀어져요.' },
  { name: '연발총', icon: 'volcanic', n: 2, short: '무제한 · 사거리 1', range: 1, text: '총. 사거리는 1이지만 탕!을 한 차례에 몇 번이든 쓸 수 있어요.' },
  { name: '감옥', icon: 'jail', n: 3, short: '가두기', text: '한 명을 가둬요. 차례가 오면 더미 맨 위 카드를 뒤집어 ♥면 바로 나오고, 아니면 한 번 쉰 뒤 풀려나요. 보안관은 못 가둬요.' },
  { name: '다이너마이트', icon: 'dynamite', n: 1, short: '언젠가 쾅!', text: '내 앞에 놓아요. 차례가 돌아오면 더미 맨 위 카드를 뒤집어 ♠2~♠9면 터져 생명 3을 잃고, 아니면 옆 사람에게 넘어가요.' },
  { name: '결투', icon: 'duelguns', n: 3, short: '번갈아 탕!', text: '거리에 상관없이 한 명과 번갈아 탕!을 내요. 먼저 못 내는 사람이 생명 1을 잃어요.' },
  { name: '술집', icon: 'saloon', n: 1, short: '모두 생명 +1', text: '모두 생명을 1씩 회복해요.' },
  { name: '마적단 습격', icon: 'raid', n: 2, short: '모두 탕! 내기', text: '나를 뺀 모두가 탕!을 내지 못하면 생명 1을 잃어요.' },
  { name: '날려 버리기', icon: 'blowaway', n: 4, short: '카드 버리게 하기', text: '거리에 상관없이 한 명의 카드 한 장을 버리게 해요. 손패는 무작위로, 앞에 놓은 장비는 골라서 버려요.' },
  { name: '긴 권총', icon: 'pistol3', n: 1, short: '사거리 3', range: 3, text: '총. 사거리가 3이 돼요. 총은 한 자루만 들 수 있어요.' },
  { name: '기병총', icon: 'carbine', n: 1, short: '사거리 4', range: 4, text: '총. 사거리가 4가 돼요. 총은 한 자루만 들 수 있어요.' },
  { name: '장총', icon: 'winchester', n: 1, short: '사거리 5', range: 5, text: '총. 사거리가 5가 돼요. 총은 한 자루만 들 수 있어요.' },
  { name: '은행 금고', icon: 'bankcoach', n: 1, short: '카드 3장', text: '카드를 세 장 뽑아요.' },
  { name: '잡화점', icon: 'store', n: 2, short: '모두 한 장씩', text: '남은 사람 수만큼 카드를 펼치고, 나부터 돌아가며 한 장씩 골라 가져요.' },
];
/** 캐릭터. 모두에게 공개된다 */
export const HEROES = [
  { name: '술통 장수 오스카', icon: 'p_cooper', text: '늘 술통이 있는 것과 같아요. 총에 맞을 때 카드를 뒤집어 ♥면 피해요. 진짜 술통도 함께 쓸 수 있어요.' },
  { name: '속사수 로지', icon: 'p_quick', text: '탕!을 한 차례에 몇 번이든 쓸 수 있어요.' },
  { name: '정찰대 아야나', icon: 'p_hawk', text: '다른 사람이 한 칸 더 가까워 보여요.' },
  { name: '말몰이꾼 제롬', icon: 'p_rider', text: '다른 사람에게서 한 칸 더 멀어져요.' },
  { name: '맷집꾼 브루노', icon: 'p_tough', text: '생명을 잃을 때마다 카드를 한 장 뽑아요.' },
  { name: '소매치기 핀', icon: 'p_pick', text: '나를 다치게 한 사람의 카드를 한 장 가져와요.' },
  { name: '술집 주인 마벨', icon: 'p_barkeep', text: '맥주로 생명을 2씩 회복해요.' },
  { name: '도박사 에드먼드', icon: 'p_gambler', text: '차례마다 세 장을 뽑아요. 대신 생명이 1 적어요.' },
  { name: '명사수 하워드', icon: 'p_sniper', text: '내 탕!을 피하려면 빗나감!이 두 장 필요해요.' },
  { name: '꼬마 총잡이 줄리', icon: 'p_kid', text: '손이 비면 바로 카드를 한 장 뽑아요.' },
  { name: '장의사 모티머', icon: 'p_undertaker', text: '누군가 쓰러지면 그 사람의 카드를 모두 가져와요.' },
  { name: '곡예사 카르멘', icon: 'p_acrobat', text: '탕!과 빗나감!을 서로 바꿔 쓸 수 있어요.' },
  { name: '카드꾼 데이지', icon: 'p_dealer', text: '카드를 뽑을 때 두 번째 카드를 모두에게 보여 줘요. ♥나 ♦면 한 장 더 뽑아요.' },
  { name: '열차 강도 델', icon: 'p_bandit', text: '첫 번째 카드를 더미 대신 다른 사람의 손에서 무작위로 가져올 수 있어요.' },
  { name: '측량사 노라', icon: 'p_scout', text: '카드를 뽑을 때 세 장을 보고 두 장을 골라 가져요.' },
  { name: '행운아 처키', icon: 'p_lucky', text: '술통, 감옥, 다이너마이트 때문에 카드를 뒤집을 때 두 장을 뒤집어 좋은 쪽을 써요.' },
  { name: '고물상 라미로', icon: 'p_junk', text: '첫 번째 카드를 더미 대신 버린 카드 맨 위에서 가져올 수 있어요.' },
  { name: '떠돌이 의사 핍스', icon: 'p_doctor', text: '내 차례에 손에서 두 장을 버리고 생명을 1 회복할 수 있어요. 몇 번이든 돼요.' },
] as const;
export const BANG = 0, MISS = 1, PISTOL = 2, BEER = 3, ROB = 4, COACH = 5, GATLING = 6, SCOPE = 7, CASK = 8, MUSTANG = 9, VOLCANIC = 10, JAIL = 11, DYNAMITE = 12, DUEL = 13, SALOON = 14, RAID = 15, BLOW = 16, WINCHESTER = 19, BANK = 20, STORE = 21;
const COOPER = 0, QUICK = 1, HAWK = 2, RIDER = 3, TOUGH = 4, PICK = 5, BARKEEP = 6, GAMBLER = 7, SNIPER = 8, KID = 9, UNDERTAKER = 10, ACROBAT = 11;
export const DEALER = 12, BANDIT = 13, SCOUT = 14, LUCKY = 15, JUNK = 16, DOCTOR = 17;
/** 인물마다 시작 생명. 보안관은 여기에 1을 더한다 */
export const lifeOf = (h: number) => (h === PICK || h === RIDER || h === GAMBLER ? 3 : 4);
const SUITS = (() => {
  const R = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], run = (s: string, a: string, b: string) => R.slice(R.indexOf(a), R.indexOf(b) + 1).map((r) => s + r);
  return [['♠A', ...run('♥', 'Q', 'A'), ...run('♦', '2', 'A'), ...run('♣', '2', '9')], [...run('♣', '10', 'A'), ...run('♠', '2', '8')], ['♣J', '♣Q', '♠K'], run('♥', '6', 'J'), ['♥J', '♥Q', '♥A', '♦8'], ['♠9', '♠9'], ['♥10'], ['♠A'], ['♠Q', '♠K'], ['♥8', '♥9'], ['♠10', '♣10'], ['♠J', '♥4', '♠10'], ['♥2'], ['♦Q', '♠J', '♣8'], ['♥5'], ['♦K', '♦A'], ['♥K', '♦9', '♦10', '♦J'], ['♣K'], ['♣A'], ['♠8'], ['♥3'], ['♣9', '♠Q']].flat();
})();
/** 카드 구석의 무늬와 숫자. 술통·감옥·다이너마이트 판정에 쓴다 */
export const suitOf = (id: number) => SUITS[id];
export const cardKind = (id: number) => { let k = 0; for (let x = id; x >= CARDS[k].n; k++) x -= CARDS[k].n; return k; };
export const needsTarget = (k: number) => k === BANG || k === ROB || k === JAIL || k === DUEL || k === BLOW;
export const isGun = (k: number) => CARDS[k].range !== undefined;
export const isGear = (k: number) => isGun(k) || (k >= SCOPE && k <= MUSTANG) || k === DYNAMITE;
const DECK = CARDS.reduce((a, c) => a + c.n, 0);
const ROLES: Record<number, Role[]> = { 4: ['renegade', 'outlaw', 'outlaw'], 5: ['renegade', 'outlaw', 'outlaw', 'deputy'], 6: ['renegade', 'outlaw', 'outlaw', 'outlaw', 'deputy'], 7: ['renegade', 'outlaw', 'outlaw', 'outlaw', 'deputy', 'deputy'], 8: ['renegade', 'renegade', 'outlaw', 'outlaw', 'outlaw', 'deputy', 'deputy'] };

/** 방금 누가 무슨 카드를 냈는지. why가 있으면 더미에서 뒤집은 판정 카드 */
export interface Play { seat: number; card: number; to: number | null; why?: string; ok?: boolean }
export interface WestState {
  /** 이번에 오간 카드들. 새 카드를 쓰면 비운다 */ plays: Play[];
  roles: Role[]; hp: number[]; max: number[]; hands: number[][]; heroes: number[]; /** 앞에 놓인 장비 카드 */ gear: number[][]; deck: number[]; pile: number[];
  /** 잡화점에 펼쳐진 카드 */ shop: number[];
  turn: number; fired: boolean; phase: 'draw' | 'main' | 'react' | 'discard'; pending: { from: number; kind: number; queue: number[]; /** 앞사람이 더 내야 하는 빗나감! 수 */ need?: number; judged?: number } | null;
  /** aggr[a][b]: a가 b를 공격한 횟수. 모두가 본 사실이라 AI의 추리에 쓰인다 */
  aggr: number[][]; log: string[]; tick: number; winner: Role | null;
}
export interface WestView extends Omit<WestState, 'roles' | 'hands' | 'deck' | 'pile'> { roles: (Role | null)[]; hand: number[]; counts: number[]; deck: number; top: number | null }
export type WestAction = { t: 'play'; card: number; target?: number; /** 고른 장비. 없으면 손패에서 무작위 */ pick?: number } | { t: 'draw'; from?: number } | { t: 'heal'; cards: number[] } | { t: 'shield' } | { t: 'take' } | { t: 'end' } | { t: 'discard'; card: number } | { t: 'pick'; card: number };

type Pub = { hp: number[]; heroes: number[]; gear: number[][] };
export const holds = (s: Pub, p: number, k: number) => s.gear[p].some((c) => cardKind(c) === k);
export function distance(s: Pub, a: number, b: number) { const live = s.hp.flatMap((h, i) => (h > 0 ? [i] : [])), d = Math.abs(live.indexOf(a) - live.indexOf(b)); return Math.min(d, live.length - d); }
/** 들고 있는 총의 사거리. 총이 없으면 1 */
export const gunRange = (s: Pub, p: number) => s.gear[p].reduce((a, c) => CARDS[cardKind(c)].range ?? a, 1);
/** a가 본 b까지의 거리. 조준경은 가깝게, 야생마는 멀게 한다 */
export const away = (s: Pub, a: number, b: number) => Math.max(1, distance(s, a, b) + +holds(s, b, MUSTANG) + +(s.heroes[b] === RIDER) - +holds(s, a, SCOPE) - +(s.heroes[a] === HAWK));
export const canTarget = (s: Pub & { counts: number[] }, p: number, k: number, t: number) => t !== p && s.hp[t] > 0 && (k === BANG ? away(s, p, t) <= gunRange(s, p) : k === ROB ? away(s, p, t) <= 1 && s.counts[t] + s.gear[t].length > 0 : k === BLOW ? s.counts[t] + s.gear[t].length > 0 : k === JAIL ? t !== 0 && !holds(s, t, JAIL) : true);
/** 곡예사는 탕!과 빗나감!을 바꿔 쓴다 */
export const actsAs = (hero: number, k: number, want: number) => k === want || (hero === ACROBAT && ((k === BANG && want === MISS) || (k === MISS && want === BANG)));
/** 지금 공격에 맞서 내야 하는 카드 종류와 장수 */
export const answer = (v: { pending: WestState['pending']; heroes: number[] }) => { const p = v.pending!; return { kind: p.kind === DUEL || p.kind === RAID ? BANG : MISS, n: p.need ?? 1 }; };
export const manyShots = (s: Pub, p: number) => s.heroes[p] === QUICK || holds(s, p, VOLCANIC);
const say = (s: WestState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function draw(s: WestState, p: number, n: number, rng: Rng) { while (n-- > 0) { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } if (!s.deck.length) return; s.hands[p].push(s.deck.pop()!); } }
/** 더미 맨 위를 뒤집어 판정한다 */
function judge(s: WestState, p: number, why: string, good: (suit: string) => boolean, rng: Rng) {
  const c: number[] = []; for (let k = 0; k < (s.heroes[p] === LUCKY ? 2 : 1); k++) { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } if (s.deck.length) c.push(s.deck.pop()!); }
  s.pile.push(...c); const hit = c.find((x) => good(suitOf(x))), ok = hit !== undefined; if (c.length) s.plays.push({ seat: p, card: hit ?? c[0], to: null, why, ok }); return ok;
}
const heart = (x: string) => x[0] === '♥';
/** 차례를 시작하며 카드를 뽑는다. 고를 것이 있는 인물은 draw 단계에서 기다린다 */
function deal(s: WestState, p: number, rng: Rng) {
  const h = s.heroes[p]; s.phase = 'main';
  if (h === SCOUT) { const n = s.hands[p].length; draw(s, p, 3, rng); s.shop = s.hands[p].splice(n); if (s.shop.length > 2) { s.phase = 'draw'; return; } s.hands[p].push(...s.shop.splice(0)); return; }
  if ((h === JUNK && s.pile.length) || (h === BANDIT && s.hands.some((x, i) => i !== p && s.hp[i] > 0 && x.length))) { s.phase = 'draw'; return; }
  draw(s, p, h === GAMBLER ? 3 : 2, rng);
  if (h === DEALER) { const c = s.hands[p].at(-1); if (c !== undefined && '♥♦'.includes(suitOf(c)[0])) { s.plays = [{ seat: p, card: c, to: null, why: '두 번째 카드', ok: true }]; say(s, `{${p}} 두 번째 카드가 ${suitOf(c)}! 한 장 더 뽑았어요.`); draw(s, p, 1, rng); } }
}
const drop = (s: WestState, p: number, card: number) => { s.hands[p].splice(s.hands[p].indexOf(card), 1); s.pile.push(card); };
const shed = (s: WestState, p: number, k: number) => { const i = s.gear[p].findIndex((c) => cardKind(c) === k); return i < 0 ? undefined : s.gear[p].splice(i, 1)[0]; };
function hurt(s: WestState, p: number, by: number, rng: Rng) {
  s.hp[p]--;
  if (s.hp[p] <= 0 && s.hp.filter((h) => h > 0).length > 1) { const c = s.hands[p].find((x) => cardKind(x) === BEER); if (c !== undefined) { drop(s, p, c); s.hp[p] = 1; say(s, `{${p}} 맥주를 마시고 겨우 버텼어요!`); } }
  else say(s, `{${p}} 생명을 잃었어요. (-1)`);
  if (s.hp[p] > 0) {
    if (s.heroes[p] === TOUGH) draw(s, p, 1, rng);
    if (s.heroes[p] === PICK && by !== p && s.hands[by].length) { s.hands[p].push(s.hands[by].splice(Math.floor(rng() * s.hands[by].length), 1)[0]); say(s, `{${p}} → {${by}} 카드 한 장을 슬쩍했어요.`); }
    return;
  }
  s.hp[p] = 0; const digger = s.heroes.findIndex((h, i) => h === UNDERTAKER && i !== p && s.hp[i] > 0), left = s.hands[p].splice(0);
  if (digger >= 0) s.hands[digger].push(...left); else s.pile.push(...left);
  s.pile.push(...s.gear[p].splice(0));
  say(s, `{${p}} 탈락! 정체는 ${ROLE_NAME[s.roles[p]]}이었어요.`);
  if (s.roles[p] === 'outlaw' && s.hp[by] > 0) draw(s, by, 3, rng);
  if (s.roles[p] === 'deputy' && s.roles[by] === 'sheriff') { s.pile.push(...s.hands[by].splice(0), ...s.gear[by].splice(0)); say(s, `{${by}} 아군을 쓰러뜨려 카드를 모두 잃었어요.`); }
  const live = s.roles.filter((_, i) => s.hp[i] > 0);
  if (!live.includes('sheriff')) s.winner = live.length === 1 && live[0] === 'renegade' ? 'renegade' : 'outlaw';
  else if (!live.includes('outlaw') && !live.includes('renegade')) s.winner = 'sheriff';
}
function next(s: WestState, rng: Rng) {
  s.fired = false; s.pending = null; s.phase = 'main'; s.plays = [];
  for (;;) {
    do s.turn = (s.turn + 1) % s.hp.length; while (s.hp[s.turn] <= 0);
    const p = s.turn, bomb = shed(s, p, DYNAMITE);
    if (bomb !== undefined) {
      if (!judge(s, p, '다이너마이트', (x) => !/^♠[2-9]$/.test(x), rng)) { s.pile.push(bomb); say(s, `{${p}} ${suitOf(s.plays.at(-1)!.card)}! 다이너마이트가 터졌어요. (-3)`); for (let k = 0; k < 3 && s.hp[p] > 0; k++) hurt(s, p, p, rng); if (s.winner) return; if (s.hp[p] <= 0) continue; }
      else { let q = p; do q = (q + 1) % s.hp.length; while (s.hp[q] <= 0); s.gear[q].push(bomb); say(s, `다이너마이트가 {${q}}에게 넘어갔어요.`); }
    }
    const cell = shed(s, p, JAIL);
    if (cell !== undefined) { s.pile.push(cell); const free = judge(s, p, '감옥', heart, rng), suit = suitOf(s.plays.at(-1)!.card); if (free) say(s, `{${p}} ${suit}! 감옥에서 빠져나왔어요!`); else { say(s, `{${p}} ${suit}. 감옥에 갇혀 한 번 쉬어요.`); continue; } }
    deal(s, p, rng); return;
  }
}
/** 맨 앞 사람이 저절로 피하는지 본다 */
function dodge(s: WestState, rng: Rng) {
  const pd = s.pending;
  while (pd && pd.queue.length && pd.kind !== DUEL && pd.kind !== RAID && pd.kind !== STORE) {
    const t = pd.queue[0], tries = +(s.heroes[t] === COOPER) + +holds(s, t, CASK);
    if (pd.judged === t) return; // 한 번 맞을 때 술통은 한 번만
    pd.judged = t; pd.need = pd.kind === BANG && s.heroes[pd.from] === SNIPER ? 2 : 1;
    for (let k = 0; k < tries && pd.need; k++) if (judge(s, t, '술통', heart, rng)) { pd.need--; say(s, `{${t}} 술통 판정 ${suitOf(s.plays.at(-1)!.card)}! ${pd.need ? '한 발은 막았어요.' : '총알을 피했어요!'}`); }
    if (pd.need) return;
    pd.queue.shift();
  }
}
/** 상대 카드 한 장을 집는다. 장비를 고르지 않았으면 손패에서 무작위로 */
function lift(s: WestState, t: number, pick: number | undefined, rng: Rng) { const src = pick !== undefined || !s.hands[t].length ? s.gear[t] : s.hands[t]; return src.splice(pick !== undefined ? src.indexOf(pick) : Math.floor(rng() * src.length), 1)[0]; }
const josa = (w: string) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');
function settle(s: WestState, rng: Rng) {
  if (s.winner) return;
  dodge(s, rng);
  if (s.pending && !s.pending.queue.length) { s.pending = null; s.phase = 'main'; }
  if (!s.pending && s.hp[s.turn] <= 0) next(s, rng);
  s.hands.forEach((h, i) => { if (s.heroes[i] === KID && s.hp[i] > 0 && !h.length) draw(s, i, 1, rng); });
}
export const west: GameEngine<WestState, WestAction, WestView> = {
  create(n, rng) {
    const roles: Role[] = ['sheriff', ...shuffle([...ROLES[n]], rng)], deck = shuffle(Array.from({ length: DECK }, (_, i) => i), rng);
    const heroes = shuffle(HEROES.map((_, i) => i), rng).slice(0, n), max = roles.map((r, i) => lifeOf(heroes[i]) + +(r === 'sheriff'));
    const s: WestState = { plays: [], roles, hp: [...max], max, hands: max.map((m) => deck.splice(0, m)), heroes, gear: max.map(() => []), deck, pile: [], turn: 0, fired: false, phase: 'main', pending: null, aggr: max.map(() => Array(n).fill(0)), shop: [], log: [], tick: 0, winner: null };
    deal(s, 0, rng);
    return s;
  },
  actors: (s) => (s.winner ? [] : s.phase === 'react' ? [s.pending!.queue[0]] : [s.turn]),
  act(s, p, a, rng) {
    const hand = s.hands[p];
    if (s.phase === 'draw') {
      const h = s.heroes[p];
      if (h === SCOUT) { if (a.t !== 'pick' || !s.shop.includes(a.card)) return '돌려놓을 카드를 한 장 골라 주세요.'; s.deck.push(a.card); hand.push(...s.shop.splice(0).filter((c) => c !== a.card)); say(s, `{${p}} 세 장을 보고 두 장을 골랐어요.`); }
      else {
        if (a.t !== 'draw') return '첫 번째 카드를 어디서 가져올지 골라 주세요.';
        const from = a.from ?? -1;
        if (from < 0) draw(s, p, 1, rng);
        else if (h === JUNK) { const c = s.pile.pop(); if (c === undefined) return '버린 카드가 없어요.'; hand.push(c); say(s, `{${p}} 버린 카드 더미에서 ${CARDS[cardKind(c)].name} 카드를 주웠어요.`); }
        else { if (from === p || !Number.isInteger(from) || !(s.hp[from] > 0) || !s.hands[from]?.length) return '카드가 있는 상대를 골라 주세요.'; hand.push(s.hands[from].splice(Math.floor(rng() * s.hands[from].length), 1)[0]); say(s, `{${p}} → {${from}} 손에서 카드 한 장을 가져왔어요.`); }
        draw(s, p, 1, rng);
      }
      s.phase = 'main'; settle(s, rng);
    } else if (s.phase === 'react') {
      const pd = s.pending!;
      if (pd.kind === STORE) {
        if (a.t !== 'pick' || !s.shop.includes(a.card)) return '펼쳐진 카드 가운데 하나를 골라 주세요.';
        s.shop.splice(s.shop.indexOf(a.card), 1); hand.push(a.card); pd.queue.shift(); say(s, `{${p}} 잡화점에서 ${CARDS[cardKind(a.card)].name} 카드를 골랐어요.`);
        settle(s, rng); s.tick++; return null;
      }
      const need = answer(s), use = hand.filter((c) => actsAs(s.heroes[p], cardKind(c), need.kind)).sort((x, y) => +(cardKind(x) !== need.kind) - +(cardKind(y) !== need.kind)).slice(0, need.n);
      if (a.t === 'shield') {
        if (use.length < need.n) return need.n > 1 ? '빗나감! 카드가 두 장 필요해요.' : `${CARDS[need.kind].name} 카드가 없어요.`;
        use.forEach((c) => { drop(s, p, c); s.plays.push({ seat: p, card: c, to: pd.from }); }); say(s, `{${p}} → {${pd.from}} ${need.kind === BANG ? (pd.kind === DUEL ? '탕!으로 맞받아 쐈어요' : '탕!을 내고 버텼어요') : `빗나감!${use.length > 1 ? ' 두 장' : ''}으로 피했어요`}`);
        if (pd.kind === DUEL) { s.pending = { from: p, kind: DUEL, queue: [pd.from] }; s.tick++; settle(s, rng); return null; }
      } else if (a.t === 'take') hurt(s, p, pd.from, rng); else return '카드를 내거나 맞아야 해요.';
      pd.queue = pd.queue.slice(1).filter((x) => s.hp[x] > 0); delete pd.judged; delete pd.need;
      settle(s, rng);
    } else if (s.phase === 'discard') {
      if (a.t !== 'discard' || !hand.includes(a.card)) return '버릴 카드를 골라 주세요.';
      drop(s, p, a.card);
      if (hand.length <= s.hp[p]) next(s, rng);
    } else if (a.t === 'heal') {
      const c = Array.isArray(a.cards) ? [...new Set(a.cards)] : [];
      if (s.heroes[p] !== DOCTOR || c.length !== 2 || !c.every((x) => hand.includes(x))) return '버릴 카드 두 장을 골라 주세요.';
      if (s.hp[p] >= s.max[p]) return '이미 생명이 가득해요.';
      s.plays = c.map((card) => ({ seat: p, card, to: null })); c.forEach((x) => drop(s, p, x)); s.hp[p]++; say(s, `{${p}} 카드 두 장을 버리고 생명을 회복했어요. (+1)`);
    } else if (a.t === 'end') { if (hand.length > s.hp[p]) s.phase = 'discard'; else next(s, rng); }
    else if (a.t === 'play') {
      if (!hand.includes(a.card)) return '손에 없는 카드예요.';
      const own = cardKind(a.card), k = own === MISS && s.heroes[p] === ACROBAT ? BANG : own, pub = { hp: s.hp, heroes: s.heroes, gear: s.gear, counts: s.hands.map((h) => h.length) }, t = a.target ?? -1;
      if (k === MISS) return '빗나감!은 총에 맞을 때만 낼 수 있어요.';
      if (k === BANG && s.fired && !manyShots(s, p)) return '탕!은 한 차례에 한 번만 쓸 수 있어요.';
      if (k === BEER && s.hp.filter((h) => h > 0).length <= 2) return '두 명만 남으면 맥주는 효과가 없어요.';
      if (k === BEER && s.hp[p] >= s.max[p]) return '이미 생명이 가득해요.';
      if (isGear(k) && holds(s, p, k)) return '이미 놓은 장비예요.';
      if (needsTarget(k) && (!Number.isInteger(t) || t < 0 || t >= s.hp.length || !canTarget(pub, p, k, t))) return '고를 수 없는 상대예요.';
      const all = () => { const q: number[] = []; for (let i = 1; i < s.hp.length; i++) { const x = (p + i) % s.hp.length; if (s.hp[x] > 0) q.push(x); } return q; };
      const strike = (queue: number[]) => { s.pending = { from: p, kind: k, queue }; s.phase = 'react'; };
      if ((k === ROB || k === BLOW) && a.pick !== undefined && !s.gear[t].includes(a.pick)) return '가져올 카드를 다시 골라 주세요.';
      s.plays = [{ seat: p, card: a.card, to: needsTarget(k) ? t ?? null : null }];
      if (isGear(k) || k === JAIL) { hand.splice(hand.indexOf(a.card), 1); if (isGun(k)) { const old = s.gear[p].findIndex((c) => isGun(cardKind(c))); if (old >= 0) s.pile.push(...s.gear[p].splice(old, 1)); } s.gear[k === JAIL ? t : p].push(a.card); say(s, k === JAIL ? `{${p}} → {${t}} 감옥에 가뒀어요.` : `{${p}} ${CARDS[k].name} 카드를 앞에 놓았어요.`); if (k === JAIL) s.aggr[p][t] += 0.5; }
      else drop(s, p, a.card);
      if (k === BANG || k === DUEL) { if (k === BANG) s.fired = true; s.aggr[p][t]++; strike([t]); say(s, `{${p}} → {${t}} ${k === DUEL ? '결투를 신청했어요!' : '탕!'}`); }
      if (k === BEER) { s.hp[p] = Math.min(s.max[p], s.hp[p] + (s.heroes[p] === BARKEEP ? 2 : 1)); say(s, `{${p}} 맥주로 생명을 회복했어요. (+${s.heroes[p] === BARKEEP ? 2 : 1})`); }
      if (k === COACH || k === BANK) { draw(s, p, k === BANK ? 3 : 2, rng); say(s, `{${p}} ${k === BANK ? '은행 금고에서 카드 세 장' : '역마차에서 카드 두 장'}을 가져왔어요.`); }
      if (k === STORE) { const q = [p, ...all()]; s.shop = []; while (s.shop.length < q.length) { if (!s.deck.length) { s.deck = shuffle(s.pile, rng); s.pile = []; } if (!s.deck.length) break; s.shop.push(s.deck.pop()!); } say(s, `{${p}} 잡화점이 문을 열었어요.`); if (s.shop.length) strike(q.slice(0, s.shop.length)); }
      if (k === SALOON) { s.hp = s.hp.map((h, i) => (h > 0 ? Math.min(s.max[i], h + 1) : 0)); say(s, `{${p}} 술집에서 한턱! 모두 생명 회복`); }
      if (k === ROB) { const c = lift(s, t, a.pick, rng), g = a.pick !== undefined || !s.hands[t].length; hand.push(c); s.aggr[p][t] += 0.4; say(s, `{${p}} → {${t}} ${g && a.pick !== undefined ? `${CARDS[cardKind(c)].name}${josa(CARDS[cardKind(c)].name)}` : '카드 한 장을'} 빼앗았어요.`); }
      if (k === BLOW) { const c = lift(s, t, a.pick, rng); s.pile.push(c); s.aggr[p][t] += 0.4; say(s, `{${p}} → {${t}} ${CARDS[cardKind(c)].name} 카드를 날려 버렸어요.`); }
      if (k === GATLING || k === RAID) { strike(all()); say(s, `{${p}} ${k === GATLING ? '기관총을 난사해요!' : '마적단이 습격해요!'}`); }
      settle(s, rng);
    } else return '잘못된 요청이에요.';
    s.tick++;
    return null;
  },
  view: ({ roles, hands, deck, pile, ...s }, seat) => ({ ...s, shop: s.phase === 'draw' && seat !== s.turn ? [] : s.shop, roles: roles.map((r, i) => (i === seat || r === 'sheriff' || s.hp[i] <= 0 || s.winner ? r : null)), hand: seat === null ? [] : hands[seat], counts: hands.map((h) => h.length), deck: deck.length, top: pile.length ? pile[pile.length - 1] : null }),
  bot(v, p, rng) {
    const kinds = v.hand.map((c) => [c, cardKind(c)] as const), has = (k: number) => kinds.find(([, x]) => x === k)?.[0], me = v.roles[p]!, boss = v.roles.indexOf('sheriff');
    if (v.phase === 'draw') { if (v.heroes[p] === SCOUT) { const pref = [DYNAMITE, SALOON, PISTOL, JAIL]; return { t: 'pick', card: [...v.shop].sort((x, y) => pref.indexOf(cardKind(y)) - pref.indexOf(cardKind(x)))[0] }; } if (v.heroes[p] === JUNK) return { t: 'draw', from: v.top !== null && [BANG, MISS, BEER, ROB, COACH, BANK, BLOW, DUEL].includes(cardKind(v.top)) ? 0 : -1 }; const o = v.hp.flatMap((h, i) => (i !== p && h > 0 && v.counts[i] && !(i === 0 && me === 'deputy') ? [i] : [])); return { t: 'draw', from: o.length ? o[Math.floor(rng() * o.length)] : -1 }; }
    if (v.phase === 'react' && v.pending!.kind === STORE) { const pref = [MISS, BANG, BEER, BANK, COACH, WINCHESTER, 18, SCOPE, MUSTANG, CASK, 17, ROB, BLOW, PISTOL, GATLING, DUEL, JAIL, VOLCANIC, RAID, SALOON, STORE, DYNAMITE], low = v.hp[p] < v.max[p] - 1; return { t: 'pick', card: [...v.shop].sort((a, b) => { const w = (c: number) => (low && cardKind(c) === BEER ? -1 : pref.indexOf(cardKind(c))); return w(a) - w(b); })[0] }; }
    if (v.phase === 'react') { const need = answer(v); return kinds.filter(([, k]) => actsAs(v.heroes[p], k, need.kind)).length >= need.n ? { t: 'shield' } : { t: 'take' }; }
    if (v.phase === 'discard') { const order = [DYNAMITE, PISTOL, 17, 18, WINCHESTER, VOLCANIC, MUSTANG, CASK, SALOON, SCOPE, STORE, RAID, GATLING, BLOW, BANG, ROB, DUEL, JAIL, COACH, BANK, BEER, MISS]; return { t: 'discard', card: [...kinds].sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]))[0][0] }; }
    // 얼마나 적으로 보이는지. 보안관을 쏜 사람은 무법자, 무법자를 쏜 사람은 보안관 편으로 본다
    const foe = (t: number): number => {
      const hitSheriff = v.aggr[t][boss], hitOutlaw = v.aggr[t].reduce((a, n, i) => a + (v.roles[i] === 'outlaw' || v.aggr[i][boss] > 0 ? n : 0), 0);
      if (me === 'outlaw') return t === boss ? 6 : hitOutlaw - hitSheriff * 2;
      if (me === 'renegade') return t === boss ? (v.hp.filter((h) => h > 0).length === 2 ? 9 : -4) : 1.5 + v.hp[t] * 0.2;
      return t === boss ? -99 : hitSheriff * 2 + (me === 'sheriff' ? v.aggr[t][p] : 0) - hitOutlaw + (me === 'sheriff' ? 0.4 : 0.1);
    };
    const target = (k: number, min: number) => { let b = -1, top = min; v.hp.forEach((_, t) => { if (!canTarget(v, p, k, t)) return; const f = foe(t) + rng() * 0.8 + (v.hp[t] === 1 ? 0.6 : 0); if (f > top) { top = f; b = t; } }); return b; };
    let c: number | undefined;
    if ((c = has(BANK) ?? has(COACH) ?? has(STORE)) !== undefined) return { t: 'play', card: c };
    { const now = gunRange(v, p), best = kinds.filter(([, k]) => isGun(k) && CARDS[k].range! > now && !holds(v, p, VOLCANIC)).sort((a, b) => CARDS[b[1]].range! - CARDS[a[1]].range!)[0]; if (best) return { t: 'play', card: best[0] }; if ((c = has(VOLCANIC)) !== undefined && now === 1 && !holds(v, p, VOLCANIC)) return { t: 'play', card: c }; }
    for (const k of [SCOPE, CASK, MUSTANG]) if ((c = has(k)) !== undefined && !holds(v, p, k)) return { t: 'play', card: c };
    if ((c = has(DYNAMITE)) !== undefined && !holds(v, p, DYNAMITE) && me !== 'deputy' && rng() < 0.4) return { t: 'play', card: c };
    if ((c = has(BEER)) !== undefined && v.hp.filter((h) => h > 0).length > 2 && v.hp[p] < v.max[p]) return { t: 'play', card: c };
    if ((c = has(SALOON)) !== undefined && v.max[p] - v.hp[p] > 0) return { t: 'play', card: c };
    const grab = (t: number) => { const g = v.gear[t].filter((x) => cardKind(x) !== DYNAMITE && cardKind(x) !== JAIL); return g.length && (!v.counts[t] || rng() < 0.6) ? g[Math.floor(rng() * g.length)] : v.counts[t] ? undefined : v.gear[t][0]; };
    for (const k of [JAIL, BLOW]) if ((c = has(k)) !== undefined) { const t = target(k, 0.4); if (t >= 0) return { t: 'play', card: c, target: t, ...(k === BLOW && { pick: grab(t) }) }; }
    if ((c = has(ROB)) !== undefined) { const t = target(ROB, 0.3); if (t >= 0) return { t: 'play', card: c, target: t, pick: grab(t) }; }
    if (v.heroes[p] === DOCTOR && v.hp[p] < v.max[p] && v.hand.length > Math.max(3, v.hp[p])) { const junk = kinds.filter(([, k]) => k !== MISS && k !== BEER).map(([x]) => x); if (junk.length > 1) return { t: 'heal', cards: junk.slice(0, 2) }; }
    if ((c = has(DUEL)) !== undefined && kinds.filter(([, k]) => k === BANG).length > 1) { const t = target(DUEL, 0.6); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(BANG) ?? (v.heroes[p] === ACROBAT && kinds.filter(([, k]) => k === MISS).length > 1 ? has(MISS) : undefined)) !== undefined && (!v.fired || manyShots(v, p))) { const t = target(BANG, 0.5); if (t >= 0) return { t: 'play', card: c, target: t }; }
    if ((c = has(GATLING) ?? has(RAID)) !== undefined && me !== 'deputy' && (me !== 'sheriff' || rng() < 0.5)) return { t: 'play', card: c };
    return { t: 'end' };
  },
  result(s) {
    if (!s.winner) return null;
    const win = (r: Role, i: number) => (r === s.winner && (r !== 'renegade' || s.hp[i] > 0)) || (s.winner === 'sheriff' && r === 'deputy');
    return { winners: s.roles.flatMap((r, i) => (win(r, i) ? [i] : [])), notes: s.roles.map((r, i) => `${ROLE_NAME[r]}${s.hp[i] > 0 ? '' : ' · 탈락'}`) };
  },
  botDelay: (v) => (v.phase === 'react' ? 1300 : 1700),
};
