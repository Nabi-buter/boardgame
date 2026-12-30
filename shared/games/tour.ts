/** 세계 한 바퀴: 도시를 사고 별장, 빌딩, 호텔을 지어 통행료를 받는 게임 */
import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt } from '../engine.ts';

export interface Space { kind: 'city' | 'port' | 'event' | 'start' | 'island' | 'fund' | 'space'; name: string; icon: string; price: number; group: number }
const P = (name: string, icon: string, price: number, group: number): Space => ({ kind: 'city', name, icon, price, group });
const EV: Space = { kind: 'event', name: '황금 열쇠', icon: 'goldkey', price: 0, group: -1 };
const port = (name: string, icon: string): Space => ({ kind: 'port', name, icon, price: 150, group: -1 });
const corner = (kind: Space['kind'], name: string, icon: string): Space => ({ kind, name, icon, price: 0, group: -1 });
/** 출발에서 시계 방향으로 28칸 */
export const SPACES: Space[] = [
  corner('start', '출발', 'redice'), P('타이베이', 'taipei', 60, 0), P('마닐라', 'manila', 70, 0), EV, port('여객선', 'liner'), P('싱가포르', 'singapore', 100, 1), P('카이로', 'cairo', 110, 1),
  corner('island', '무인도', 'desertisle'), P('이스탄불', 'istanbul', 140, 2), P('아테네', 'athens', 150, 2), EV, port('고속 열차', 'express'), P('스톡홀름', 'stockholm', 180, 3), P('베를린', 'berlin', 190, 3),
  corner('fund', '복지 기금', 'fund'), P('시드니', 'sydney', 220, 4), P('하와이', 'hawaii', 230, 4), EV, port('여객기', 'airplane'), P('로마', 'rome', 260, 5), P('도쿄', 'tokyo', 270, 5),
  corner('space', '우주여행', 'shuttle'), P('파리', 'paris', 300, 6), P('런던', 'london', 310, 6), EV, port('기차역', 'train'), P('뉴욕', 'newyork', 360, 7), P('서울', 'seoul', 400, 7),
];
export const SIZE = SPACES.length, SALARY = 200, MAX_ROUNDS = 20, MAX_LEVEL = 3;
/** 지을 때마다 한 단계씩 커진다 */
export const BUILD = ['빈 땅', '별장', '빌딩', '호텔'];
const EVENTS: { text: string; run: (s: TourState, p: number) => void }[] = [
  { text: '복권에 당첨됐어요. +150', run: (s, p) => { s.cash[p] += 150; } },
  { text: '병원비를 냈어요. -100', run: (s, p) => pay(s, p, 100, -1) },
  { text: '복지 기금에 기부했어요. -60', run: (s, p) => pay(s, p, 60, -1) },
  { text: '생일 파티! 모두에게 40씩 받아요', run: (s, p) => { s.cash.forEach((_, i) => { if (i !== p && s.alive[i]) pay(s, i, Math.min(40, s.cash[i]), p); }); } },
  { text: '고속도로를 탔어요! 출발로 가서 월급을 받아요', run: (s, p) => { s.pos[p] = 0; s.cash[p] += SALARY; } },
  { text: '길을 잘못 들었어요! 뒤로 3칸 가요', run: (s, p) => { s.pos[p] = (s.pos[p] + SIZE - 3) % SIZE; } },
  { text: '건물 수리비를 냈어요. 한 단계에 25', run: (s, p) => pay(s, p, 25 * s.level.reduce((a, l, i) => a + (s.owner[i] === p ? l : 0), 0), -1) },
  { text: '관광객이 몰려왔어요. 내 땅 하나에 +30', run: (s, p) => { s.cash[p] += 30 * s.owner.filter((o) => o === p).length; } },
];
export interface TourState {
  cash: number[]; pos: number[]; alive: boolean[]; skip: boolean[]; owner: number[]; level: number[];
  turn: number; round: number; phase: 'roll' | 'buy' | 'build' | 'fly'; dice: [number, number]; again: boolean; pot: number;
  log: string[]; tick: number; rollId: number;
}
export type TourAction = { t: 'roll' } | { t: 'yes' } | { t: 'no' } | { t: 'fly'; to: number };

export const fullGroup = (s: TourState, i: number) => { const g = SPACES[i].group, o = s.owner[i]; return g >= 0 && o >= 0 && SPACES.every((x, k) => x.group !== g || s.owner[k] === o); };
export function toll(s: TourState, i: number): number {
  const x = SPACES[i];
  if (s.owner[i] < 0) return 0;
  if (x.kind === 'port') return [0, 30, 70, 130, 220][s.owner.filter((o, k) => o === s.owner[i] && SPACES[k].kind === 'port').length];
  const base = Math.round((x.price * [0.2, 0.6, 1.2, 2][s.level[i]]) / 5) * 5;
  return s.level[i] === 0 && fullGroup(s, i) ? base * 2 : base;
}
export const buildCost = (i: number) => Math.round(SPACES[i].price * 0.05) * 10;
export const worth = (s: TourState, p: number) => s.cash[p] + s.owner.reduce((a, o, i) => a + (o === p ? SPACES[i].price + s.level[i] * buildCost(i) : 0), 0);
const say = (s: TourState, t: string) => { s.log = [...s.log.slice(-299), t]; };

/** 모자라면 건물과 땅을 싼 것부터 반값에 판다. 그래도 모자라면 파산 */
function pay(s: TourState, p: number, amount: number, to: number) {
  while (s.cash[p] < amount) {
    const own = s.owner.flatMap((o, i) => (o === p ? [i] : [])).sort((a, b) => SPACES[a].price - SPACES[b].price);
    if (!own.length) break;
    const dome = own.find((i) => s.level[i] > 0);
    if (dome !== undefined) { s.level[dome]--; s.cash[p] += buildCost(dome) / 2; } else { s.owner[own[0]] = -1; s.cash[p] += SPACES[own[0]].price / 2; }
  }
  const paid = Math.min(amount, s.cash[p]);
  s.cash[p] -= paid;
  if (to >= 0) s.cash[to] += paid; else s.pot += paid;
  if (paid < amount) { s.alive[p] = false; s.cash[p] = 0; s.owner.forEach((o, i) => { if (o === p) { s.owner[i] = -1; s.level[i] = 0; } }); say(s, `{${p}} 파산! 빈손으로 지구에 돌아갔어요.`); }
}
function endTurn(s: TourState) {
  if (s.again && s.alive[s.turn]) { s.again = false; s.phase = 'roll'; return; }
  s.again = false; s.phase = 'roll';
  for (let k = 0; k < s.alive.length * 2; k++) {
    s.turn = (s.turn + 1) % s.alive.length;
    if (s.turn === 0) s.round++;
    if (!s.alive[s.turn]) continue;
    if (s.skip[s.turn]) { s.skip[s.turn] = false; say(s, `{${s.turn}} 무인도에서 배를 기다리며 한 번 쉬어요.`); continue; }
    return;
  }
}
function land(s: TourState, p: number, rng: Rng, depth = 0) {
  const i = s.pos[p], x = SPACES[i];
  switch (x.kind) {
    case 'city': case 'port':
      if (s.owner[i] < 0) { if (s.cash[p] >= x.price) { s.phase = 'buy'; return; } }
      else if (s.owner[i] === p) { if (x.kind === 'city' && s.level[i] < MAX_LEVEL && s.cash[p] >= buildCost(i)) { s.phase = 'build'; return; } }
      else { const t = toll(s, i), o = s.owner[i]; say(s, `{${p}} → {${o}} ${x.name} 통행료 ${t}`); pay(s, p, t, o); }
      break;
    case 'island': s.skip[p] = true; s.again = false; say(s, `{${p}} 무인도에 갇혔어요. 다음 차례를 쉬어요.`); break;
    case 'fund': if (s.pot) { say(s, `{${p}} 복지 기금 ${s.pot}을 받았어요!`); s.cash[p] += s.pot; s.pot = 0; } break;
    case 'space': s.phase = 'fly'; return;
    case 'event': {
      const e = EVENTS[Math.floor(rng() * EVENTS.length)], before = s.pos[p];
      say(s, `{${p}} 황금 열쇠: ${e.text}`); e.run(s, p);
      if (s.alive[p] && s.pos[p] !== before && depth < 2) return land(s, p, rng, depth + 1);
    }
  }
  endTurn(s);
}
export const tour: GameEngine<TourState, TourAction> = {
  create: (n) => ({ cash: Array(n).fill(1200), pos: Array(n).fill(0), alive: Array(n).fill(true), skip: Array(n).fill(false), owner: Array(SIZE).fill(-1), level: Array(SIZE).fill(0), turn: 0, round: 1, phase: 'roll', dice: [1, 1], again: false, pot: 0, log: [], tick: 0, rollId: 0 }),
  actors: (s) => (tour.result(s) ? [] : [s.turn]),
  act(s, p, a, rng) {
    const i = s.pos[p];
    if (s.phase === 'roll') {
      if (a.t !== 'roll') return '주사위를 굴려 주세요.';
      s.dice = [die(rng), die(rng)]; s.rollId++;
      s.again = s.dice[0] === s.dice[1];
      const to = i + s.dice[0] + s.dice[1];
      if (to >= SIZE) { s.cash[p] += SALARY; say(s, `{${p}} 출발을 지나 월급 ${SALARY}`); }
      s.pos[p] = to % SIZE;
      land(s, p, rng);
    } else if (s.phase === 'fly') {
      if (a.t !== 'fly' || !isInt(a.to, 0, SIZE - 1) || a.to === i) return '가고 싶은 칸을 골라 주세요.';
      if (a.to < i) s.cash[p] += SALARY;
      s.pos[p] = a.to; s.phase = 'roll'; say(s, `{${p}} 우주여행! 도착지는 ${SPACES[a.to].name}`);
      land(s, p, rng);
    } else {
      if (a.t !== 'yes' && a.t !== 'no') return '살지 말지 골라 주세요.';
      if (a.t === 'yes') {
        if (s.phase === 'buy') { s.cash[p] -= SPACES[i].price; s.owner[i] = p; say(s, `{${p}} ${SPACES[i].name} 구입`); }
        else { s.cash[p] -= buildCost(i); s.level[i]++; say(s, `{${p}} ${SPACES[i].name}에 ${BUILD[s.level[i]]} 완성`); }
      }
      endTurn(s);
    }
    s.tick++;
    return null;
  },
  view: (s) => s,
  bot(v, p, rng) {
    if (v.phase === 'roll') return { t: 'roll' };
    const i = v.pos[p];
    if (v.phase === 'fly') {
      let best = 0, top = -Infinity;
      SPACES.forEach((x, k) => {
        if (k === i || x.kind === 'island') return;
        let g = rng() * 20 + (k < i ? SALARY : 0);
        if (v.owner[k] < 0 && x.price) g += v.cash[p] > x.price + 100 ? x.price * 0.7 + (SPACES.some((y, j) => j !== k && y.group === x.group && v.owner[j] === p) ? 200 : 0) : 0;
        else if (v.owner[k] === p) g += v.level[k] < MAX_LEVEL && v.cash[p] > buildCost(k) + 100 ? x.price : 0; else g -= toll(v, k);
        if (x.kind === 'fund') g += v.pot;
        if (g > top) { top = g; best = k; }
      });
      return { t: 'fly', to: best };
    }
    const cost = v.phase === 'buy' ? SPACES[i].price : buildCost(i);
    return { t: v.cash[p] - cost >= 80 + rng() * 80 ? 'yes' : 'no' };
  },
  result(s) {
    const live = s.alive.flatMap((a, i) => (a ? [i] : []));
    if (live.length > 1 && s.round <= MAX_ROUNDS) return null;
    const w = s.cash.map((_, i) => (s.alive[i] ? worth(s, i) : -1)), top = Math.max(...w);
    return { winners: w.flatMap((x, i) => (x === top ? [i] : [])), notes: w.map((x) => (x < 0 ? '파산' : `재산 ${x}`)) };
  },
  botDelay: (v) => (v.phase === 'roll' ? 1900 : 2300),
};
