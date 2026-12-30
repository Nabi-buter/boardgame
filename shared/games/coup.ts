/** 가면 궁정: 가진 척 속이고, 거짓말을 잡아낸다 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

export const ROLES = [
  { name: '공작', icon: 'p_duke', text: '금화 3개를 받아요. 남의 외국 원조를 막아요.' },
  { name: '암살자', icon: 'p_hitman', text: '금화 3개를 내고 한 명의 카드를 잃게 해요.' },
  { name: '사령관', icon: 'p_captain', text: '한 명에게서 금화 2개를 빼앗아요. 나를 노린 갈취를 막아요.' },
  { name: '대사', icon: 'p_envoy', text: '카드 두 장을 보고 원하는 것과 바꿔요. 나를 노린 갈취를 막아요.' },
  { name: '귀부인', icon: 'p_lady', text: '나를 노린 암살을 막아요.' },
];
export type Move = 'income' | 'aid' | 'coup' | 'tax' | 'kill' | 'steal' | 'swap';
/** role: 있다고 주장하는 신분, block: 막을 수 있는 신분, any: 아무나 막을 수 있음 */
export const MOVES: Record<Move, { name: string; text: string; cost: number; role?: number; block?: number[]; any?: boolean; aim?: boolean }> = {
  income: { name: '수입', text: '금화 1개. 아무도 못 막아요', cost: 0 }, aid: { name: '외국 원조', text: '금화 2개. 공작이 막을 수 있어요', cost: 0, block: [0], any: true },
  tax: { name: '세금', text: '공작: 금화 3개', cost: 0, role: 0 }, steal: { name: '갈취', text: '사령관: 금화 2개 빼앗기', cost: 0, role: 2, block: [2, 3], aim: true },
  swap: { name: '교환', text: '대사: 카드 바꾸기', cost: 0, role: 3 }, kill: { name: '암살', text: '암살자: 금화 3개로 카드 한 장 잃게 하기', cost: 3, role: 1, block: [4], aim: true },
  coup: { name: '쿠데타', text: '금화 7개로 카드 한 장 잃게 하기. 못 막아요', cost: 7, aim: true },
};
export interface CoupState {
  hands: number[][]; dead: number[][]; coins: number[]; deck: number[]; turn: number;
  phase: 'act' | 'answer' | 'blocked' | 'lose' | 'swap';
  play: { by: number; m: Move; target: number | null; doubt: boolean } | null; block: { by: number; role: number } | null;
  passed: boolean[]; lose: number | null; then: 'next' | 'effect' | 'window'; show: { seat: number; role: number; ok: boolean; by: number } | null; log: string[]; tick: number;
}
export interface CoupView extends Omit<CoupState, 'hands' | 'deck'> { hand: number[]; counts: number[]; deck: number }
export type CoupAction = { t: 'move'; m: Move; target?: number } | { t: 'pass' } | { t: 'doubt' } | { t: 'block'; role: number } | { t: 'lose'; i: number } | { t: 'keep'; is: number[] };
const say = (s: CoupState, t: string) => { s.log = [...s.log.slice(-299), t]; };
const live = (c: number[]) => c.flatMap((n, i) => (n ? [i] : []));
const counts = (s: CoupState) => s.hands.map((h) => h.length);
type Pub = Pick<CoupState, 'phase' | 'play' | 'block' | 'passed' | 'turn' | 'lose'>;
/** 지금 답해야 하는 사람들 */
function asked(s: Pub, c: number[]): number[] {
  if (s.phase === 'answer') { const q = s.play!, mv = MOVES[q.m]; return live(c).filter((i) => i !== q.by && !s.passed[i] && (q.doubt || (mv.block && (mv.any || i === q.target)))); }
  if (s.phase === 'blocked') return live(c).filter((i) => i !== s.block!.by && !s.passed[i]);
  return [];
}
export const canBlock = (v: Pub, p: number) => (v.phase === 'answer' && (MOVES[v.play!.m].any || v.play!.target === p) ? MOVES[v.play!.m].block ?? [] : []);
function next(s: CoupState) { s.play = null; s.block = null; s.lose = null; s.passed = s.passed.map(() => false); s.phase = 'act'; do s.turn = (s.turn + 1) % s.hands.length; while (!s.hands[s.turn].length); }
function wound(s: CoupState, p: number, then: CoupState['then']) { s.then = then; if (!s.hands[p].length) { after(s); return; } s.lose = p; s.phase = 'lose'; if (s.hands[p].length === 1) drop(s, p, 0); }
function drop(s: CoupState, p: number, i: number) { const [r] = s.hands[p].splice(i, 1); s.dead[p].push(r); s.lose = null; say(s, `{${p}} ${ROLES[r].name} 카드를 잃었어요.${s.hands[p].length ? '' : ' 탈락!'}`); after(s); }
function after(s: CoupState) {
  if (live(counts(s)).length < 2) { s.play = null; s.block = null; s.phase = 'act'; s.turn = live(counts(s))[0]; return; }
  if (s.then === 'next') next(s); else if (s.then === 'effect') effect(s); else window_(s, false);
}
function window_(s: CoupState, doubt: boolean) { s.play!.doubt = doubt; s.block = null; s.passed = s.passed.map(() => false); s.phase = 'answer'; if (!asked(s, counts(s)).length) effect(s); }
function effect(s: CoupState) {
  const { by, m, target: t } = s.play!;
  if (m === 'income') s.coins[by]++; if (m === 'aid') s.coins[by] += 2; if (m === 'tax') s.coins[by] += 3;
  if (m === 'steal') { const k = Math.min(2, s.coins[t!]); s.coins[t!] -= k; s.coins[by] += k; say(s, `{${by}} → {${t}} 금화 ${k}개를 빼앗았어요.`); }
  if (m === 'kill' || m === 'coup') { wound(s, t!, 'next'); return; }
  if (m === 'swap') { s.hands[by].push(...s.deck.splice(-2)); s.phase = 'swap'; return; }
  next(s);
}
/** p가 role을 가졌다는 말을 q가 의심했다. 진짜면 그 카드를 섞고 새로 받는다 */
function check(s: CoupState, p: number, roles: number[], q: number, rng: Rng) {
  const r = roles.find((x) => s.hands[p].includes(x)), ok = r !== undefined;
  s.show = { seat: p, role: ok ? r : roles[0], ok, by: q }; say(s, `{${q}} "거짓말!" → {${p}} ${ok ? `진짜 ${ROLES[r].name} 카드를 보여 줬어요!` : '거짓말이었어요!'}`);
  if (ok) { s.hands[p].splice(s.hands[p].indexOf(r), 1); s.deck.push(r); shuffle(s.deck, rng); s.hands[p].push(s.deck.pop()!); }
  return ok;
}
export const coup: GameEngine<CoupState, CoupAction, CoupView> = {
  create(n, rng) { const deck = shuffle([0, 1, 2, 3, 4].flatMap((r) => [r, r, r]), rng); return { hands: Array.from({ length: n }, () => deck.splice(-2)), dead: Array.from({ length: n }, () => []), coins: Array.from({ length: n }, (_, i) => (n === 2 && i === 0 ? 1 : 2)), deck, turn: 0, phase: 'act', play: null, block: null, passed: Array(n).fill(false), lose: null, then: 'next', show: null, log: [], tick: 0 }; },
  actors: (s) => (live(counts(s)).length < 2 ? [] : s.phase === 'act' || s.phase === 'swap' ? [s.turn] : s.phase === 'lose' ? [s.lose!] : asked(s, counts(s))),
  act(s, p, a, rng) {
    if (s.phase === 'act') {
      if (a.t !== 'move' || typeof a.m !== 'string' || !Object.hasOwn(MOVES, a.m)) return '할 일을 골라 주세요.';
      const mv = MOVES[a.m]; if (s.coins[p] >= 10 && a.m !== 'coup') return '금화가 10개 이상이면 쿠데타를 해야 해요.';
      if (s.coins[p] < mv.cost) return '금화가 모자라요.';
      if (mv.aim && (!isInt(a.target, 0, s.hands.length - 1) || a.target === p || !s.hands[a.target].length)) return '상대를 골라 주세요.';
      s.show = null; s.coins[p] -= mv.cost; s.play = { by: p, m: a.m, target: mv.aim ? a.target! : null, doubt: mv.role !== undefined };
      say(s, `{${p}}${mv.aim ? ` → {${a.target}}` : ''} ${mv.role !== undefined ? `"나는 ${ROLES[mv.role].name}!" ` : ''}${mv.name}`);
      window_(s, mv.role !== undefined);
    } else if (s.phase === 'answer') {
      const q = s.play!, mv = MOVES[q.m];
      if (a.t === 'pass') { s.passed[p] = true; if (!asked(s, counts(s)).length) effect(s); }
      else if (a.t === 'doubt') {
        if (!q.doubt) return '지금은 의심할 수 없어요.';
        if (check(s, q.by, [mv.role!], p, rng)) wound(s, p, mv.block && s.hands[q.target!]?.length ? 'window' : 'effect');
        else { s.coins[q.by] += mv.cost; wound(s, q.by, 'next'); }
      } else if (a.t === 'block') { if (!canBlock(s, p).includes(a.role)) return '막을 수 없어요.'; s.block = { by: p, role: a.role }; s.passed = s.passed.map(() => false); s.phase = 'blocked'; s.show = null; say(s, `{${p}} "나는 ${ROLES[a.role].name}!" 막았어요.`); }
      else return '넘어갈지 의심할지 골라 주세요.';
    } else if (s.phase === 'blocked') {
      if (a.t === 'pass') { s.passed[p] = true; if (!asked(s, counts(s)).length) next(s); }
      else if (a.t === 'doubt') { if (check(s, s.block!.by, [s.block!.role], p, rng)) wound(s, p, 'next'); else wound(s, s.block!.by, 'effect'); }
      else return '넘어갈지 의심할지 골라 주세요.';
    } else if (s.phase === 'lose') { if (a.t !== 'lose' || !isInt(a.i, 0, s.hands[p].length - 1)) return '잃을 카드를 골라 주세요.'; drop(s, p, a.i); }
    else {
      const h = s.hands[p], k = h.length - 2;
      if (a.t !== 'keep' || !Array.isArray(a.is) || a.is.length !== k || new Set(a.is).size !== k || !a.is.every((i) => isInt(i, 0, h.length - 1))) return `남길 카드를 ${k}장 골라 주세요.`;
      s.hands[p] = a.is.map((i) => h[i]); s.deck.push(...h.filter((_, i) => !a.is.includes(i))); shuffle(s.deck, rng); say(s, `{${p}} 카드를 바꿨어요.`); next(s);
    }
    s.tick++; return null;
  },
  view: ({ hands, deck, ...s }, seat) => ({ ...s, hand: seat === null ? [] : [...hands[seat]], counts: hands.map((h) => h.length), deck: deck.length }),
  bot(v, p, rng) {
    const seen = Array(5).fill(0) as number[]; for (const r of [...v.dead.flat(), ...v.hand]) seen[r]++;
    /** 상대가 그 신분이 아닐 것 같은 정도 */
    const lie = (r: number, who: number) => { if (seen[r] >= 3) return 1; const left = 3 - seen[r], hidden = 15 - v.dead.flat().length - v.hand.length; return Math.max(0, 1 - (left / hidden) * v.counts[who] * 2.6); };
    const foes = live(v.counts).filter((i) => i !== p), rich = [...foes].sort((a, b) => v.coins[b] + v.counts[b] * 2 - v.coins[a] - v.counts[a] * 2 + (rng() - 0.5) * 2)[0];
    if (v.phase === 'lose') { const worthy = [4, 3, 3, 1, 2]; return { t: 'lose', i: v.hand.map((r, i) => [worthy[r] + (v.hand.indexOf(r) !== i ? -3 : 0), i]).sort((a, b) => a[0] - b[0])[0][1] }; }
    if (v.phase === 'swap') { const w = [4, 3.2, 3, 1.5, 2.4], left = v.hand.map((r, i) => ({ r, i })), is: number[] = []; while (is.length < v.hand.length - 2) { left.sort((a, b) => w[b.r] - w[a.r]); const t = left.shift()!; is.push(t.i); w[t.r] -= 3; } return { t: 'keep', is }; }
    if (v.phase === 'answer') {
      const q = v.play!, mv = MOVES[q.m], can = canBlock(v, p), real = can.find((r) => v.hand.includes(r)), aimed = q.target === p;
      if (q.doubt) { const l = lie(mv.role!, q.by); if (l >= 1 || rng() < (l - 0.35) * (aimed ? 0.45 : 0.13) * (v.hand.length > 1 ? 1 : 0.6)) return { t: 'doubt' }; }
      if (real !== undefined && (aimed || rng() < 0.8)) return { t: 'block', role: real };
      if (aimed && can.length) { const r = can[Math.floor(rng() * can.length)]; if (seen[r] < 3 && rng() < (q.m === 'kill' ? (v.hand.length === 1 ? 0.85 : 0.35) : 0.16)) return { t: 'block', role: r }; }
      return { t: 'pass' };
    }
    if (v.phase === 'blocked') { const l = lie(v.block!.role, v.block!.by), mine = v.play!.by === p; return l >= 1 || rng() < (l - 0.3) * (mine ? 0.4 : 0.06) ? { t: 'doubt' } : { t: 'pass' }; }
    const c = v.coins[p]; if (c >= 7 && (c >= 10 || rng() < 0.85)) return { t: 'move', m: 'coup', target: rich };
    const h = v.hand, bluff = (r: number, k: number) => h.includes(r) || (seen[r] < 3 && rng() < k), purse = foes.filter((i) => v.coins[i] >= 2), t = purse[Math.floor(rng() * purse.length)];
    if (c >= 3 && bluff(1, 0.1) && rng() < (c >= 5 ? 0.35 : 0.65)) return { t: 'move', m: 'kill', target: rich };
    if (h.includes(0) && rng() < 0.8) return { t: 'move', m: 'tax' };
    if (t !== undefined && h.includes(2) && rng() < 0.8) return { t: 'move', m: 'steal', target: t };
    if (h.includes(3) && rng() < 0.4) return { t: 'move', m: 'swap' };
    if (bluff(0, 0.32)) return { t: 'move', m: 'tax' };
    if (t !== undefined && bluff(2, 0.14)) return { t: 'move', m: 'steal', target: t };
    return { t: 'move', m: rng() < 0.55 ? 'aid' : 'income' };
  },
  /** 여럿이 답할 때는 노려진 사람이 먼저, 아니면 아무나 */
  botSeat(s, autos, rng) { const t = s.phase === 'blocked' ? s.play?.by : s.play?.target; return t !== null && t !== undefined && autos.includes(t) ? t : autos[Math.floor(rng() * autos.length)]; },
  result(s) { const l = live(counts(s)); return l.length < 2 ? { winners: l, notes: s.hands.map((h) => (h.length ? '끝까지 남음' : '탈락')) } : null; },
  botDelay: (v) => (v.phase === 'act' ? (v.show ? 2600 : 1900) : v.phase === 'answer' || v.phase === 'blocked' ? (v.passed.some(Boolean) ? 450 : 1900) : 1900),
};
