/** 칩 걸기: 콜, 올리기, 접기, 올인과 나눠 갖는 판돈. 홀덤, 섯다, 인디언 포커가 함께 쓴다 */
export interface Bets { stack: number[]; /** 이번 바퀴에 낸 칩 */ bet: number[]; /** 이번 판에 낸 칩 모두 */ put: number[]; fold: boolean[]; acted: boolean[]; /** 맞춰야 하는 칩 */ high: number; /** 최소로 더 올려야 하는 칩 */ step: number; turn: number; said: (string | null)[] }
export type BetMove = { t: 'fold' } | { t: 'call' } | { t: 'raise'; to: number };
export const START = 100;
export const newBets = (n: number): Bets => ({ stack: Array(n).fill(START), bet: Array(n).fill(0), put: Array(n).fill(0), fold: Array(n).fill(false), acted: Array(n).fill(false), high: 0, step: 2, turn: -1, said: Array(n).fill(null) });
export const potOf = (b: Bets) => b.put.reduce((a, x) => a + x, 0);
/** 아직 겨루는 사람들 */
export const inHand = (b: Bets) => b.fold.flatMap((f, i) => (f ? [] : [i]));
/** 새 판. 칩이 없는 사람은 접은 것으로 둔다 */
export function openHand(b: Bets, step: number) { const n = b.stack.length; b.fold = b.stack.map((x) => x <= 0); b.put = Array(n).fill(0); openRound(b, step); b.said = Array(n).fill(null); }
export function openRound(b: Bets, step: number) { const n = b.stack.length; b.bet = Array(n).fill(0); b.acted = Array(n).fill(false); b.high = 0; b.step = step; b.said = b.said.map((x, i) => (b.fold[i] || x === '올인' ? x : null)); }
/** 칩이 모자라면 있는 만큼만 낸다 */
export function pay(b: Bets, p: number, n: number) { const x = Math.min(n, b.stack[p]); b.stack[p] -= x; b.bet[p] += x; b.put[p] += x; b.high = Math.max(b.high, b.bet[p]); return x; }
export function options(b: Bets, p: number) {
  const need = Math.max(0, b.high - b.bet[p]), all = b.bet[p] + b.stack[p], rival = inHand(b).filter((i) => i !== p && b.stack[i] > 0);
  // 상대가 가진 것보다 많이 걸어도 돌려받기만 하므로, 가장 많은 상대에 맞춘다
  const cap = Math.min(all, Math.max(0, ...rival.map((i) => b.bet[i] + b.stack[i]))), min = Math.min(b.high + b.step, cap);
  return { call: Math.min(need, b.stack[p]), can: cap > b.high, min, max: cap };
}
export function move(b: Bets, p: number, a: BetMove): string | null {
  const o = options(b, p);
  if (a.t === 'fold') { b.fold[p] = true; b.said[p] = '다이'; }
  else if (a.t === 'call') { const x = pay(b, p, o.call); b.said[p] = b.stack[p] === 0 && x ? '올인' : x ? '콜' : '체크'; }
  else if (a.t === 'raise') {
    if (!o.can) return '더 걸 수 없어요.';
    if (!Number.isInteger(a.to) || a.to < o.min || a.to > o.max) return `${o.min}개에서 ${o.max}개 사이로 걸 수 있어요.`;
    const first = b.high === 0; b.step = Math.max(b.step, a.to - b.high); pay(b, p, a.to - b.bet[p]); b.acted = b.acted.map(() => false); b.said[p] = b.stack[p] ? `${first ? '벳' : '레이즈'} ${a.to}` : '올인';
  } else return '콜, 레이즈, 다이 가운데 골라 주세요.';
  b.acted[p] = true; return null;
}
/** from부터 돌면서 아직 말해야 하는 사람을 찾는다. 없으면 -1 */
export function seek(b: Bets, from: number): number {
  const n = b.stack.length, alive = inHand(b), free = alive.filter((i) => b.stack[i] > 0); if (alive.length < 2) return -1;
  for (let k = 0; k < n; k++) { const i = (from + k) % n; if (b.fold[i] || !b.stack[i]) continue; if (b.bet[i] < b.high || (!b.acted[i] && free.length > 1)) return i; }
  return -1;
}
/** 걸린 만큼만 겨루도록 판돈을 나눠 준다. best는 후보들 가운데 이긴 사람들 */
export function share(b: Bets, best: (who: number[]) => number[]): number[] {
  const n = b.stack.length, won = Array(n).fill(0) as number[], alive = inHand(b);
  // 아무도 따라오지 않은 만큼은 말없이 돌려준다
  const top = b.put.indexOf(Math.max(...b.put)), over = b.put[top] - Math.max(...b.put.filter((_, i) => i !== top)); if (over > 0) { b.put[top] -= over; b.stack[top] += over; }
  const left = [...b.put];
  for (;;) {
    const who = alive.filter((i) => left[i] > 0); if (!who.length) break;
    const cut = Math.min(...who.map((i) => left[i])); let pot = 0; for (let i = 0; i < n; i++) { const x = Math.min(cut, left[i]); left[i] -= x; pot += x; }
    const w = best(who), each = Math.floor(pot / w.length); w.forEach((i, k) => { won[i] += each + (k < pot - each * w.length ? 1 : 0); });
  }
  // 접은 사람이 더 많이 걸어 둔 몫은 이긴 사람에게
  const rest = left.reduce((a, x) => a + x, 0); if (rest) won[best(alive)[0]] += rest;
  won.forEach((x, i) => { b.stack[i] += x; }); return won;
}
/** 남은 사람 가운데 from 다음 */
export function nextSeat(b: Bets, from: number): number { const n = b.stack.length; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (b.stack[i] > 0) return i; } return from; }
/** 이길 확률(0~1)에 맞춰 걸기 */
export function betBot(b: Bets, p: number, win: number, rng: () => number): BetMove {
  const o = options(b, p), pot = potOf(b), odds = o.call / (pot + o.call || 1), rivals = inHand(b).length - 1, strong = win * (rivals + 1), bluff = rng() < 0.07;
  if (o.can && (strong > 1.45 + rng() * 0.5 || (bluff && o.call <= pot / 3))) {
    if (b.step > 30 && win < 0.75) return { t: 'call' };
    const want = b.high + Math.max(b.step, Math.round(pot * (win > 0.8 ? 0.55 + rng() * 0.6 : 0.35 + rng() * 0.3))), to = win > 0.85 && want > o.max * 0.7 ? o.max : want; return { t: 'raise', to: Math.max(o.min, Math.min(o.max, to)) };
  }
  if (!o.call) return { t: 'call' };
  return win > odds * (0.95 + rng() * 0.2) ? { t: 'call' } : { t: 'fold' };
}
