/** 세계 한 바퀴: 40칸을 돌며 도시를 사고 별장, 빌딩, 호텔을 지어 통행료를 받는 게임. 돈은 천 원 단위로 센다 */
import type { GameEngine, Rng } from '../engine.ts';
import { die, isInt, shuffle } from '../engine.ts';

export interface Space { kind: 'city' | 'spot' | 'ride' | 'event' | 'start' | 'island' | 'give' | 'take' | 'space'; name: string; icon: string; price: number; group: number; /** [땅, 별장 1, 별장 2, 빌딩, 호텔] 통행료 */ rent: number[] }
const RENT: Record<number, number[]> = { 50: [2, 10, 30, 90, 250], 80: [4, 20, 60, 180, 450], 100: [6, 30, 90, 270, 550], 120: [8, 40, 100, 300, 600], 140: [10, 50, 150, 450, 750], 160: [12, 60, 180, 500, 900], 180: [14, 70, 200, 550, 950], 200: [16, 80, 220, 600, 1000], 220: [18, 90, 250, 700, 1050], 240: [20, 100, 300, 750, 1100], 260: [22, 110, 330, 800, 1150], 280: [24, 120, 360, 850, 1200], 300: [26, 130, 390, 900, 1270], 320: [28, 150, 450, 1000, 1400], 350: [35, 170, 500, 1100, 1500] };
const P = (name: string, icon: string, price: number, group: number): Space => ({ kind: 'city', name, icon, price, group, rent: RENT[price] });
const one = (kind: 'spot' | 'ride', name: string, icon: string, price: number, rent: number): Space => ({ kind, name, icon, price, group: -1, rent: [rent] });
const EV: Space = { kind: 'event', name: '황금 열쇠', icon: 'goldkey', price: 0, group: -1, rent: [] };
const box = (kind: Space['kind'], name: string, icon: string): Space => ({ kind, name, icon, price: 0, group: -1, rent: [] });
/** 출발에서 시계 방향으로 40칸 */
export const SPACES: Space[] = [
  box('start', '출발', 'redice'), P('타이베이', 'taipei', 50, 0), EV, P('베이징', 'beijing', 80, 0), P('마닐라', 'manila', 80, 0), one('spot', '제주도', 'jeju', 200, 300), P('싱가포르', 'singapore', 100, 1), EV, P('카이로', 'cairo', 100, 1), P('이스탄불', 'istanbul', 120, 1),
  box('island', '무인도', 'desertisle'), P('아테네', 'athens', 140, 2), EV, P('코펜하겐', 'copenhagen', 160, 2), P('스톡홀름', 'stockholm', 160, 2), one('ride', '여객기', 'airplane', 200, 300), P('취리히', 'zurich', 180, 3), EV, P('베를린', 'berlin', 180, 3), P('오타와', 'ottawa', 200, 3),
  box('take', '복지 기금 받는 곳', 'fund'), P('부에노스아이레스', 'buenosaires', 220, 4), EV, P('상파울루', 'saopaulo', 240, 4), P('시드니', 'sydney', 240, 4), one('spot', '부산', 'busan', 500, 600), P('하와이', 'hawaii', 260, 5), P('리스본', 'lisbon', 260, 5), one('ride', '여객선', 'liner', 300, 250), P('마드리드', 'madrid', 280, 5),
  box('space', '우주여행', 'shuttle'), P('도쿄', 'tokyo', 300, 6), one('ride', '우주왕복선', 'rocket', 450, 400), P('파리', 'paris', 320, 6), P('로마', 'rome', 320, 6), EV, P('런던', 'london', 350, 7), P('뉴욕', 'newyork', 350, 7), box('give', '복지 기금 내는 곳', 'cash'), one('spot', '서울', 'seoul', 1000, 2000),
];
export const SIZE = SPACES.length, SALARY = 200, MAX_ROUNDS = 30, FEE = 150, FARE = 200, SHUTTLE = SPACES.findIndex((x) => x.name === '우주왕복선');
const at = (n: string) => SPACES.findIndex((x) => x.name === n), ISLE = 10, TAKE = 20, SPACE = 30;
/** 지어진 정도. 별장은 두 채까지 */
export const BUILD = ['빈 땅', '별장', '별장 두 채', '빌딩', '호텔'], MAX_LEVEL = 4;
const COST = [[50, 150, 250], [100, 300, 500], [150, 450, 750], [200, 600, 1000]];
export const won = (n: number) => (n === 0 ? '0원' : n % 10 && n < 10 ? `${n}천 원` : `${n / 10}만 원`);
const EVENTS: { text: string; run: (s: TourState, p: number) => void }[] = [
  { text: '우대권을 받았어요. 통행료를 한 번 내지 않아도 돼요', run: (s, p) => { s.free[p]++; } },
  { text: '무인도 탈출권을 받았어요', run: (s, p) => { s.escape[p]++; } },
  { text: '복권에 당첨됐어요! +20만 원', run: (s, p) => { s.cash[p] += 200; } },
  { text: '평화상을 받았어요! +30만 원', run: (s, p) => { s.cash[p] += 300; } },
  { text: '장학금을 받았어요. +10만 원', run: (s, p) => { s.cash[p] += 100; } },
  { text: '연금을 받았어요. +5만 원', run: (s, p) => { s.cash[p] += 50; } },
  { text: '생일이에요! 모두에게 1만 원씩 받아요', run: (s, p) => { s.cash.forEach((_, i) => { if (i !== p && s.alive[i]) pay(s, i, Math.min(10, s.cash[i]), p); }); } },
  { text: '병원비를 냈어요. -5만 원', run: (s, p) => pay(s, p, 50, -1) },
  { text: '과속 벌금을 냈어요. -5만 원', run: (s, p) => pay(s, p, 50, -1) },
  { text: '해외 유학을 떠나요. -10만 원', run: (s, p) => pay(s, p, 100, -1) },
  { text: '건물 수리비를 내요. 호텔 10만, 빌딩 6만, 별장 3만 원씩', run: (s, p) => pay(s, p, upkeep(s, p, [0, 30, 60, 60, 100]), -1) },
  { text: '건물 방범비를 내요. 호텔 5만, 빌딩 3만, 별장 1만 원씩', run: (s, p) => pay(s, p, upkeep(s, p, [0, 10, 20, 30, 50]), -1) },
  { text: '고속도로를 타고 출발로 가요', run: (s, p) => go(s, p, 0) },
  { text: '세계 일주! 한 바퀴를 돌아 월급과 복지 기금을 받아요', run: (s, p) => { s.cash[p] += SALARY + s.pot; s.pot = 0; } },
  { text: '제주도로 여행을 가요', run: (s, p) => go(s, p, at('제주도')) },
  { text: '부산으로 여행을 가요', run: (s, p) => go(s, p, at('부산')) },
  { text: '서울로 여행을 가요', run: (s, p) => go(s, p, at('서울')) },
  { text: '여객기를 타고 타이베이로 가요', run: (s, p) => { ride(s, p, at('여객기')); go(s, p, at('타이베이')); } },
  { text: '여객선을 타고 베이징으로 가요', run: (s, p) => { ride(s, p, at('여객선')); go(s, p, at('베이징')); } },
  { text: '우주여행 초대장! 우주 정거장으로 가요', run: (s, p) => go(s, p, SPACE) },
  { text: '폭풍을 만났어요. 무인도로 가요', run: (s, p) => { s.pos[p] = ISLE; } },
  { text: '복지 기금을 받으러 가요', run: (s, p) => go(s, p, TAKE) },
  { text: '길을 잘못 들었어요. 뒤로 두 칸 가요', run: (s, p) => { s.pos[p] = (s.pos[p] + SIZE - 2) % SIZE; } },
  { text: '길을 잘못 들었어요. 뒤로 세 칸 가요', run: (s, p) => { s.pos[p] = (s.pos[p] + SIZE - 3) % SIZE; } },
  { text: '반값 정리! 가장 비싼 땅을 반값에 팔아요', run: (s, p) => { const own = lands(s, p).sort((a, b) => value(s, b) - value(s, a)); if (own.length) { const i = own[0]; s.cash[p] += value(s, i) / 2; s.owner[i] = -1; s.level[i] = 0; say(s, `{${p}} ${eul(SPACES[i].name)} 반값에 팔았어요.`); } } },
];
export interface TourState {
  cash: number[]; pos: number[]; alive: boolean[]; /** 무인도에서 남은 차례 */ stuck: number[]; /** 다음 차례에 우주여행 */ flying: boolean[]; /** 우대권, 탈출권 */ free: number[]; escape: number[];
  owner: number[]; level: number[]; keys: number[];
  turn: number; round: number; phase: 'roll' | 'buy' | 'build' | 'free' | 'fly'; dice: [number, number]; again: boolean; pot: number;
  log: string[]; tick: number; rollId: number;
}
export type TourView = Omit<TourState, 'keys'>;
export type TourAction = { t: 'roll' } | { t: 'yes' } | { t: 'no' } | { t: 'build'; to: number } | { t: 'out' } | { t: 'fly'; to: number };

const lands = (s: TourView, p: number) => s.owner.flatMap((o, i) => (o === p ? [i] : []));
export const toll = (s: Pick<TourState, 'owner' | 'level'>, i: number) => (s.owner[i] < 0 ? 0 : SPACES[i].rent[s.level[i]]);
/** i칸을 지금 단계에서 to 단계까지 짓는 값 */
export function buildCost(i: number, from: number, to: number) { const [v, b, h] = COST[Math.floor(i / 10)]; return to === 4 ? h : to === 3 ? b : v * (to - from); }
const spent = (i: number, l: number) => { const [v, b, h] = COST[Math.floor(i / 10)]; return [0, v, v * 2, b, h][l]; };
const value = (s: TourView, i: number) => SPACES[i].price + spent(i, s.level[i]);
export const worth = (s: TourView, p: number) => s.cash[p] + lands(s, p).reduce((a, i) => a + value(s, i), 0);
const upkeep = (s: TourState, p: number, fee: number[]) => lands(s, p).reduce((a, i) => a + fee[s.level[i]], 0);
const eul = (w: string) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');
const say = (s: TourState, t: string) => { s.log = [...s.log.slice(-299), t]; };
function salary(s: TourState, p: number) { s.cash[p] += SALARY; say(s, `{${p}} 출발을 지나 월급을 받았어요. +${SALARY / 10}만 원`); }
function go(s: TourState, p: number, to: number) { if (to < s.pos[p]) salary(s, p); s.pos[p] = to; }
function ride(s: TourState, p: number, i: number) { const o = s.owner[i]; if (o >= 0 && o !== p) { say(s, `{${p}} → {${o}} ${SPACES[i].name} 요금 -${won(toll(s, i))}`); pay(s, p, toll(s, i), o); } }

/** 모자라면 건물과 땅을 싼 것부터 반값에 판다. 그래도 모자라면 파산 */
function pay(s: TourState, p: number, amount: number, to: number) {
  while (s.cash[p] < amount) {
    const own = lands(s, p).sort((a, b) => SPACES[a].price - SPACES[b].price);
    if (!own.length) break;
    const b = own.find((i) => s.level[i] > 0), i = b ?? own[0];
    if (b !== undefined) { s.cash[p] += spent(b, s.level[b]) / 2; s.level[b] = 0; } else { s.owner[i] = -1; s.cash[p] += SPACES[i].price / 2; }
    say(s, `{${p}} 돈이 모자라 ${SPACES[i].name}${b !== undefined ? '의 건물을' : ' 땅을'} 반값에 팔았어요.`);
  }
  const paid = Math.min(amount, s.cash[p]);
  s.cash[p] -= paid;
  if (to >= 0) s.cash[to] += paid; else s.pot += paid;
  if (paid < amount) { s.alive[p] = false; s.cash[p] = 0; s.owner.forEach((o, i) => { if (o === p) { s.owner[i] = -1; s.level[i] = 0; } }); say(s, `{${p}} 파산했어요!`); }
}
function endTurn(s: TourState) {
  s.phase = 'roll';
  if (s.again && s.alive[s.turn]) { s.again = false; return; }
  s.again = false;
  if (s.alive.filter(Boolean).length < 2) return;
  do { s.turn = (s.turn + 1) % s.alive.length; if (s.turn === 0) s.round++; } while (!s.alive[s.turn]);
  if (s.flying[s.turn]) { s.flying[s.turn] = false; s.phase = 'fly'; }
}
/** 지금 돈으로 지을 수 있는 단계들 */
export const builds = (s: TourView, i: number) => (SPACES[i].kind === 'city' ? [1, 2, 3, 4].filter((l) => l > s.level[i] && s.cash[s.owner[i]] >= buildCost(i, s.level[i], l)) : []);
function land(s: TourState, p: number, rng: Rng, depth = 0) {
  const i = s.pos[p], x = SPACES[i];
  switch (x.kind) {
    case 'city': case 'spot': case 'ride':
      if (s.owner[i] < 0) { if (s.cash[p] >= x.price) { s.phase = 'buy'; return; } }
      else if (s.owner[i] === p) { if (builds(s, i).length) { s.phase = 'build'; return; } }
      else if (s.free[p]) { s.phase = 'free'; return; }
      else charge(s, p, i);
      break;
    case 'island': s.stuck[p] = 3; s.again = false; say(s, `{${p}} 무인도에 갇혔어요.`); break;
    case 'give': say(s, `{${p}} 복지 기금을 냈어요. -${won(FEE)}`); pay(s, p, FEE, -1); break;
    case 'take': if (s.pot) { say(s, `{${p}} 복지 기금을 받았어요! +${won(s.pot)}`); s.cash[p] += s.pot; s.pot = 0; } break;
    case 'space': { const o = s.owner[SHUTTLE]; s.again = false; if (o >= 0 && o !== p) { say(s, `{${p}} → {${o}} 우주왕복선 요금 -${won(FARE)}`); pay(s, p, FARE, o); } if (s.alive[p]) { s.flying[p] = true; say(s, `{${p}} 우주 정거장에 도착! 다음 차례에 원하는 곳으로 가요.`); } break; }
    case 'event': {
      if (!s.keys.length) s.keys = shuffle(EVENTS.map((_, k) => k), rng);
      const e = EVENTS[s.keys.pop()!], before = s.pos[p];
      say(s, `{${p}} 황금 열쇠: ${e.text}`); e.run(s, p);
      if (s.alive[p] && s.pos[p] !== before && depth < 3) return land(s, p, rng, depth + 1);
    }
  }
  endTurn(s);
}
function charge(s: TourState, p: number, i: number) { const t = toll(s, i), o = s.owner[i]; say(s, `{${p}} → {${o}} ${SPACES[i].name} 통행료 -${won(t)}`); pay(s, p, t, o); }
export const tour: GameEngine<TourState, TourAction, TourView> = {
  create: (n) => ({ cash: Array(n).fill(n === 2 ? 5860 : 2930), pos: Array(n).fill(0), alive: Array(n).fill(true), stuck: Array(n).fill(0), flying: Array(n).fill(false), free: Array(n).fill(0), escape: Array(n).fill(0), owner: Array(SIZE).fill(-1), level: Array(SIZE).fill(0), keys: [], turn: 0, round: 1, phase: 'roll', dice: [1, 1], again: false, pot: 0, log: [], tick: 0, rollId: 0 }),
  actors: (s) => (tour.result(s) ? [] : [s.turn]),
  act(s, p, a, rng) {
    const i = s.pos[p], x = SPACES[i];
    if (s.phase === 'roll') {
      if (a.t === 'out') { if (!s.stuck[p] || !s.escape[p]) return '탈출권이 없어요.'; s.escape[p]--; s.stuck[p] = 0; say(s, `{${p}} 탈출권으로 무인도를 떠났어요.`); s.tick++; return null; }
      if (a.t !== 'roll') return '주사위를 굴려 주세요.';
      s.dice = [die(rng), die(rng)]; s.rollId++;
      const same = s.dice[0] === s.dice[1], n = s.dice[0] + s.dice[1]; s.again = same;
      if (s.stuck[p]) {
        s.again = false;
        if (same) { s.stuck[p] = 0; say(s, `{${p}} 같은 눈 ${s.dice[0]}! 무인도에서 탈출했어요.`); }
        else { s.stuck[p]--; say(s, `{${p}} ${s.dice[0]}, ${s.dice[1]}. ${s.stuck[p] ? `아직 무인도예요. 남은 차례 ${s.stuck[p]}번` : '다음 차례에는 떠날 수 있어요.'}`); endTurn(s); s.tick++; return null; }
      }
      const to = (i + n) % SIZE; say(s, `{${p}} ${s.dice[0]} + ${s.dice[1]} = ${n}칸, ${SPACES[to].name}`);
      if (i + n >= SIZE) salary(s, p);
      s.pos[p] = to; land(s, p, rng);
    } else if (s.phase === 'fly') {
      if (a.t !== 'fly' || !isInt(a.to, 0, SIZE - 1) || a.to === i) return '가고 싶은 칸을 골라 주세요.';
      say(s, `{${p}} 우주여행! 도착지는 ${SPACES[a.to].name}`); go(s, p, a.to); s.phase = 'roll'; land(s, p, rng);
    } else if (s.phase === 'build') {
      if (a.t === 'build') { if (!builds(s, i).includes(a.to)) return '지을 건물을 다시 골라 주세요.'; const c = buildCost(i, s.level[i], a.to); s.cash[p] -= c; s.level[i] = a.to; say(s, `{${p}} ${x.name}에 ${BUILD[a.to]} 완성! -${won(c)}`); }
      else if (a.t !== 'no') return '무엇을 지을지 골라 주세요.';
      endTurn(s);
    } else {
      if (a.t !== 'yes' && a.t !== 'no') return '어떻게 할지 골라 주세요.';
      if (s.phase === 'free') { if (a.t === 'yes') { s.free[p]--; say(s, `{${p}} 우대권으로 ${x.name} 통행료를 내지 않았어요.`); } else charge(s, p, i); }
      else if (a.t === 'yes') { s.cash[p] -= x.price; s.owner[i] = p; say(s, `{${p}} ${eul(x.name)} 샀어요. -${won(x.price)}`); }
      endTurn(s);
    }
    s.tick++;
    return null;
  },
  view: ({ keys: _k, ...s }) => s,
  bot(v, p, rng) {
    const i = v.pos[p];
    if (v.phase === 'roll') return v.stuck[p] && v.escape[p] && v.round < 20 ? { t: 'out' } : { t: 'roll' };
    if (v.phase === 'fly') {
      let best = 0, top = -Infinity;
      SPACES.forEach((x, k) => {
        if (k === i || x.kind === 'island') return;
        let g = rng() * 20 + (k < i ? SALARY : 0);
        if (v.owner[k] < 0 && x.price) g += v.cash[p] > x.price + 200 ? x.rent[x.rent.length > 1 ? 3 : 0] * 0.8 : 0;
        else if (v.owner[k] === p) { const b = builds(v, k).filter((l) => v.cash[p] - buildCost(k, v.level[k], l) > 300); if (b.length) g += (x.rent[b[b.length - 1]] - x.rent[v.level[k]]) * 0.9; } else g -= toll(v, k);
        if (x.kind === 'take') g += v.pot;
        if (g > top) { top = g; best = k; }
      });
      return { t: 'fly', to: best };
    }
    if (v.phase === 'free') return { t: toll(v, i) >= 100 ? 'yes' : 'no' };
    const keep = 250 + rng() * 250;
    if (v.phase === 'build') { const b = builds(v, i).filter((l) => v.cash[p] - buildCost(i, v.level[i], l) >= keep); return b.length ? { t: 'build', to: b[b.length - 1] } : { t: 'no' }; }
    return { t: v.cash[p] - SPACES[i].price >= keep ? 'yes' : 'no' };
  },
  result(s) {
    const live = s.alive.flatMap((a, i) => (a ? [i] : []));
    if (live.length > 1 && s.round <= MAX_ROUNDS) return null;
    const w = s.cash.map((_, i) => (s.alive[i] ? worth(s, i) : -1)), top = Math.max(...w);
    return { winners: w.flatMap((x, i) => (x === top ? [i] : [])), notes: w.map((x) => (x < 0 ? '파산' : `재산 ${won(x)}`)) };
  },
  botDelay: (v) => (v.phase === 'roll' ? 1900 : 2300),
};
