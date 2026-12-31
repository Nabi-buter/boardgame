/** 비밀 금고: 상대가 세워 둔 숫자를 추리해 맞히는 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { isInt, shuffle } from '../engine.ts';

/** 번호 n(0~11), 색 c(0 남색, 1 흰색). 같은 숫자면 남색이 왼쪽 */
export interface Lock { n: number; c: number; open: boolean }
export interface VaultState { hands: Lock[][]; pool: Lock[]; drawn: Lock | null; turn: number; again: boolean; /** 뽑을 색 고르기, 맞히기, 틀려서 내 것 하나 열기 */ phase: 'draw' | 'guess' | 'open'; last: { by: number; target: number; index: number; n: number; ok: boolean } | null; log: string[]; tick: number }
/** 못 보는 숫자는 -1 */
export interface VaultView extends Omit<VaultState, 'pool'> { pool: number[] }
export type VaultAction = { t: 'guess'; target: number; index: number; n: number } | { t: 'stop' } | { t: 'draw'; c: number } | { t: 'open'; index: number };
const order = (a: Lock, b: Lock) => a.n - b.n || a.c - b.c;
const alive = (h: Lock[]) => h.some((x) => !x.open);
const say = (s: VaultState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function pass(s: VaultState) {
  if (s.drawn) { s.hands[s.turn].push(s.drawn); s.hands[s.turn].sort(order); s.drawn = null; }
  s.again = false;
  if (s.hands.filter(alive).length < 2) return;
  do s.turn = (s.turn + 1) % s.hands.length; while (!alive(s.hands[s.turn]));
  begin(s);
}
/** 두 색이 다 남아 있으면 뽑을 색을 고른다 */
function begin(s: VaultState) { const both = s.pool.some((x) => x.c) && s.pool.some((x) => !x.c); s.phase = both ? 'draw' : 'guess'; if (!both) s.drawn = s.pool.pop() ?? null; }
/** 보이는 정보로 그 자리에 올 수 있는 숫자들 */
export function options(v: VaultView, me: number, target: number, index: number): number[] {
  const seen = new Set<string>(), add = (x: Lock | null) => { if (x && x.n >= 0) seen.add(`${x.n}${x.c}`); };
  v.hands.forEach((h) => h.forEach(add)); add(v.drawn);
  const h = v.hands[target], c = h[index].c, out: number[] = [], key = (n: number, col: number) => n * 2 + col;
  let lo = -1, hi = 99;
  for (let i = 0; i < h.length; i++) if (h[i].n >= 0) { const k = key(h[i].n, h[i].c); if (i < index) lo = Math.max(lo, k + (index - i - 1)); if (i > index) hi = Math.min(hi, k - (i - index - 1)); }
  for (let n = 0; n < 12; n++) { const k = key(n, c); if (!seen.has(`${n}${c}`) && k > lo && k < hi && k >= index && k <= 23 - (h.length - 1 - index)) out.push(n); }
  void me;
  return out;
}
export const vault: GameEngine<VaultState, VaultAction, VaultView> = {
  create(n, rng: Rng) {
    const pool = shuffle(Array.from({ length: 24 }, (_, i) => ({ n: i >> 1, c: i % 2, open: false })), rng);
    const hands = Array.from({ length: n }, () => pool.splice(0, n === 4 ? 3 : 4).sort(order));
    return { hands, drawn: null, pool, turn: 0, again: false, phase: 'draw', last: null, log: [], tick: 0 };
  },
  actors: (s) => (vault.result(s) ? [] : [s.turn]),
  act(s, p, a) {
    if (s.phase === 'draw') { const i = a.t === 'draw' ? s.pool.findIndex((x) => x.c === a.c) : -1; if (i < 0) return '뽑을 색을 골라 주세요.'; s.drawn = s.pool.splice(i, 1)[0]; s.phase = 'guess'; say(s, `{${p}} ${s.drawn.c ? '흰색' : '남색'} 자물쇠를 뽑았어요.`); s.tick++; return null; }
    if (s.phase === 'open') { const x = a.t === 'open' ? s.hands[p][a.index] : undefined; if (!x || x.open) return '열 자물쇠를 골라 주세요.'; x.open = true; say(s, `{${p}} 자기 자물쇠 ${x.n}번을 열었어요.`); pass(s); s.tick++; return null; }
    if (a.t === 'stop') { if (!s.again) return '한 번은 맞혀 봐야 해요.'; say(s, `{${p}} 여기서 멈췄어요.`); pass(s); s.tick++; return null; }
    if (a.t !== 'guess' || !isInt(a.target, 0, s.hands.length - 1) || a.target === p || !isInt(a.n, 0, 11)) return '맞힐 자물쇠와 숫자를 골라 주세요.';
    const x = s.hands[a.target][a.index];
    if (!x || x.open) return '이미 열린 자물쇠예요.';
    const ok = x.n === a.n;
    s.last = { by: p, target: a.target, index: a.index, n: a.n, ok };
    say(s, `{${p}} → {${a.target}} ${a.index + 1}번째는 ${a.n}! ${ok ? '정답!' : '틀렸어요.'}`);
    if (ok) { x.open = true; s.again = true; if (s.hands.filter(alive).length < 2 || !alive(s.hands[a.target]) && s.hands.filter((h, i) => i !== p && alive(h)).length === 0) { /* 끝 */ } }
    else {
      if (s.drawn) s.drawn.open = true;
      else { s.phase = 'open'; s.tick++; return null; }
      pass(s);
    }
    s.tick++;
    return null;
  },
  view: ({ pool, ...s }, seat) => { const all = s.hands.filter(alive).length < 2, hide = (x: Lock, i: number): Lock => (x.open || i === seat || all ? x : { ...x, n: -1 }); return { ...s, hands: s.hands.map((h, i) => h.map((x) => hide(x, i))), drawn: s.drawn && hide(s.drawn, s.turn), pool: [0, 1].map((c) => pool.filter((x) => x.c === c).length) }; },
  bot(v, p, rng) {
    if (v.phase === 'draw') return { t: 'draw', c: rng() < v.pool[1] / (v.pool[0] + v.pool[1]) ? 1 : 0 };
    if (v.phase === 'open') { const h = v.hands[p].flatMap((x, i) => (x.open ? [] : [i])); return { t: 'open', index: h[Math.floor(rng() * h.length)] }; }
    let best: VaultAction | null = null, few = 99;
    v.hands.forEach((h, target) => { if (target !== p) h.forEach((x, index) => { if (x.open) return; const o = options(v, p, target, index); if (o.length && o.length + rng() * 0.5 < few) { few = o.length; best = { t: 'guess', target, index, n: o[Math.floor(rng() * o.length)] }; } }); });
    if (v.again && few > 2 && rng() < 0.85) return { t: 'stop' };
    return best ?? { t: 'stop' };
  },
  result(s) { const w = s.hands.flatMap((h, i) => (alive(h) ? [i] : [])); return w.length > 1 ? null : { winners: w, notes: s.hands.map((h) => { const k = h.filter((x) => !x.open).length; return k ? `비밀 ${k}개를 지켰어요` : '모두 열렸어요'; }) }; },
  botDelay: (v) => (v.phase === 'draw' ? 1100 : 2400),
};
