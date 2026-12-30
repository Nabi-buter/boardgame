/** 괴수 대격돌: 주사위로 할퀴고 회복하며 도심을 차지한다 */
import type { GameEngine, Rng } from '../engine.ts';
import { shuffle } from '../engine.ts';

export const MONSTERS = [{ name: '용암룡', icon: 'k_lizard' }, { name: '설산 원숭이', icon: 'k_ape' }, { name: '강철 거인', icon: 'k_robot' }, { name: '심해 문어', icon: 'k_squid' }, { name: '우주 벌레', icon: 'k_alien' }, { name: '번개 토끼', icon: 'k_bunny' }];
/** 주사위 눈. 0~2는 숫자 1~3, 3 하트, 4 발톱, 5 번개 */
export const HEART = 3, CLAW = 4, BOLT = 5, GOAL = 20, LIFE = 10, REFRESH = 2;
export interface Power { name: string; cost: number; keep: boolean; icon: string; text: string }
const P = (name: string, cost: number, keep: boolean, icon: string, text: string): Power => ({ name, cost, keep, icon, text });
export const POWERS: Power[] = [
  P('머리가 하나 더', 7, true, 'k_head', '주사위를 하나 더 굴려요.'), P('비늘 갑옷', 4, true, 'k_armor', '한 번에 1만 다치는 공격은 무시해요.'), P('독침 꼬리', 6, true, 'k_tail', '공격할 때 피해를 1 더 줘요.'), P('거대한 두뇌', 5, true, 'k_brain', '주사위를 한 번 더 다시 굴려요.'),
  P('더 크게!', 4, true, 'k_big', '최대 생명이 12가 되고 바로 2 회복해요.'), P('빠른 재생', 4, true, 'k_regen', '회복할 때 1 더 회복해요.'), P('발전기 심장', 3, true, 'k_core', '번개를 얻을 때 1개 더 얻어요.'), P('도심 사냥꾼', 4, true, 'k_city', '도심에서 차례를 시작하면 1점 더 받아요.'),
  P('단골 할인', 3, true, 'k_shop', '카드를 번개 1개 싸게 사요.'), P('미식가', 4, true, 'k_food', '1을 세 개 이상 모으면 2점 더 받아요.'), P('인기 스타', 5, true, 'k_star', '카드를 살 때마다 1점을 받아요.'), P('파고들기', 5, true, 'k_drill', '도심에 들어갈 때 모두에게 피해를 1 줘요.'),
  P('편의점 습격', 3, false, 'k_store', '1점을 받아요.'), P('아파트 습격', 5, false, 'k_apart', '3점을 받아요.'), P('마천루 습격', 6, false, 'k_tower', '4점을 받아요.'), P('탱크 부대', 4, false, 'k_tank', '4점을 받고 3 다쳐요.'), P('전투기 편대', 5, false, 'k_jet', '5점을 받고 4 다쳐요.'),
  P('불 뿜기', 3, false, 'k_breath', '다른 모두에게 피해를 2 줘요.'), P('정유소 폭발', 6, false, 'k_oil', '2점을 받고 다른 모두에게 피해를 3 줘요.'), P('구급상자', 3, false, 'k_heal', '생명을 2 회복해요.'), P('충전 완료', 8, false, 'k_charge', '번개를 9개 받아요.'), P('대피 명령', 7, false, 'k_siren', '다른 모두가 5점을 잃어요.'), P('대폭격', 4, false, 'k_bomb', '나를 포함한 모두가 3 다쳐요.'), P('발전소 습격', 6, false, 'k_plant', '2점을 받고 생명을 3 회복해요.'),
];
export interface KaijuState { who: number[]; vp: number[]; hp: number[]; bolts: number[]; keep: number[][]; city: (number | null)[]; turn: number; phase: 'roll' | 'yield' | 'buy'; dice: number[]; kept: boolean[]; rolls: number; rollId: number; ask: number[]; market: number[]; deck: number[]; used: number[]; winner: number[] | null; hurt: { seat: number; n: number }[]; log: string[]; tick: number }
export interface KaijuView extends Omit<KaijuState, 'deck' | 'used'> { deck: number }
export type KaijuAction = { t: 'roll'; keep: boolean[] } | { t: 'done' } | { t: 'stay' } | { t: 'flee' } | { t: 'buy'; id: number } | { t: 'sweep' } | { t: 'end' };
const say = (s: KaijuState, t: string) => { s.log = [...s.log.slice(-299), t]; };
type Has = { keep: number[][] };
export const has = (s: Has, p: number, name: string) => s.keep[p].some((c) => POWERS[c].name === name);
export const maxHp = (s: Has, p: number) => (has(s, p, '더 크게!') ? 12 : LIFE);
export const maxRolls = (s: Has, p: number) => 3 + (has(s, p, '거대한 두뇌') ? 1 : 0);
export const costOf = (s: Has, p: number, c: number) => Math.max(0, POWERS[c].cost - (has(s, p, '단골 할인') ? 1 : 0));
const alive = (s: { hp: number[] }) => s.hp.flatMap((h, i) => (h > 0 ? [i] : []));
export const inCity = (s: { city: (number | null)[] }, p: number) => s.city.includes(p);
const slots = (s: KaijuState) => (alive(s).length >= 5 ? 2 : 1);
const gain = (s: KaijuState, p: number, n: number) => { s.vp[p] = Math.max(0, s.vp[p] + n); };
const heal = (s: KaijuState, p: number, n: number) => { s.hp[p] = Math.min(maxHp(s, p), s.hp[p] + n); };
function hurt(s: KaijuState, p: number, n: number) {
  if (s.hp[p] <= 0 || n <= 0 || (n === 1 && has(s, p, '비늘 갑옷'))) return false;
  s.hp[p] = Math.max(0, s.hp[p] - n); s.hurt.push({ seat: p, n });
  if (!s.hp[p]) { say(s, `{${p}} 쓰러졌어요!`); s.used.push(...s.keep[p]); s.keep[p] = []; s.city = s.city.map((c) => (c === p ? null : c)); s.ask = s.ask.filter((x) => x !== p); }
  return true;
}
function over(s: KaijuState) {
  const live = alive(s), top = live.filter((i) => s.vp[i] >= GOAL);
  if (live.length <= 1) s.winner = live; else if (top.length) { const hi = Math.max(...top.map((i) => s.vp[i])); s.winner = top.filter((i) => s.vp[i] === hi); }
  return s.winner !== null;
}
function squeeze(s: KaijuState) { // 네 명 이하로 줄면 도심은 한 자리
  if (slots(s) === 1 && s.city.length > 1) { const out = s.city[1]; s.city = [s.city[0] ?? out]; if (out !== null && s.city[0] !== out) say(s, `{${out}} 항구가 닫혀 밖으로 나왔어요.`); }
}
function enter(s: KaijuState) {
  squeeze(s); const p = s.turn;
  if (s.hp[p] > 0 && !inCity(s, p)) { const k = s.city.indexOf(null); if (k >= 0) { s.city[k] = p; gain(s, p, 1); say(s, `{${p}} ${k ? '항구' : '도심'}에 들어갔어요! +1점`); if (has(s, p, '파고들기')) for (const i of alive(s)) if (i !== p) hurt(s, i, 1); } }
  if (over(s)) return; if (s.hp[p] <= 0) nextTurn(s); else s.phase = 'buy';
}
function nextTurn(s: KaijuState) {
  squeeze(s); do s.turn = (s.turn + 1) % s.hp.length; while (s.hp[s.turn] <= 0);
  const p = s.turn, n = 6 + (has(s, p, '머리가 하나 더') ? 1 : 0); s.phase = 'roll'; s.rolls = 0; s.dice = Array(n).fill(0); s.kept = Array(n).fill(false);
  if (inCity(s, p)) { const g = 2 + (has(s, p, '도심 사냥꾼') ? 1 : 0); gain(s, p, g); say(s, `{${p}} 도심을 지켜 +${g}점`); over(s); }
}
function resolve(s: KaijuState) {
  const p = s.turn, c = Array(6).fill(0) as number[]; for (const d of s.dice) c[d]++;
  s.hurt = []; let pts = 0; for (let i = 0; i < 3; i++) if (c[i] >= 3) pts += i + 1 + c[i] - 3;
  if (c[0] >= 3 && has(s, p, '미식가')) pts += 2;
  gain(s, p, pts); if (c[BOLT]) s.bolts[p] += c[BOLT] + (has(s, p, '발전기 심장') ? 1 : 0);
  const h0 = s.hp[p]; if (c[HEART] && !inCity(s, p)) heal(s, p, c[HEART] + (has(s, p, '빠른 재생') ? 1 : 0));
  const dmg = c[CLAW] ? c[CLAW] + (has(s, p, '독침 꼬리') ? 1 : 0) : 0, mine = inCity(s, p), what = [pts && `+${pts}점`, s.hp[p] > h0 && `생명 +${s.hp[p] - h0}`, c[BOLT] && `번개 +${c[BOLT]}`, dmg && `공격 ${dmg}`].filter(Boolean);
  say(s, `{${p}} ${what.join(', ') || '아무 일도 없었어요.'}`);
  const hit = dmg ? alive(s).filter((i) => i !== p && inCity(s, i) !== mine) : [];
  s.ask = []; const asked = hit.filter((i) => hurt(s, i, dmg) && !mine && s.hp[i] > 0); s.ask = asked;
  if (over(s)) return;
  if (s.ask.length) s.phase = 'yield'; else enter(s);
}
function refill(s: KaijuState, rng: Rng) { while (s.market.length < 3) { if (!s.deck.length) { s.deck = shuffle(s.used, rng); s.used = []; } if (!s.deck.length) return; s.market.push(s.deck.pop()!); } }
export const kaiju: GameEngine<KaijuState, KaijuAction, KaijuView> = {
  create(n, rng) {
    const s: KaijuState = { who: shuffle(MONSTERS.map((_, i) => i), rng).slice(0, n), vp: Array(n).fill(0), hp: Array(n).fill(LIFE), bolts: Array(n).fill(0), keep: Array.from({ length: n }, () => []), city: Array(n >= 5 ? 2 : 1).fill(null), turn: 0, phase: 'roll', dice: Array(6).fill(0), kept: Array(6).fill(false), rolls: 0, rollId: 0, ask: [], market: [], deck: shuffle(POWERS.map((_, i) => i), rng), used: [], winner: null, hurt: [], log: [], tick: 0 };
    refill(s, rng); return s;
  },
  actors: (s) => (s.winner ? [] : s.phase === 'yield' ? s.ask.slice(0, 1) : [s.turn]),
  act(s, p, a, rng) {
    if (s.phase === 'roll') {
      if (a.t === 'roll') {
        if (s.rolls >= maxRolls(s, p)) return '더 굴릴 수 없어요.';
        const keep = s.rolls && Array.isArray(a.keep) ? s.dice.map((_, i) => a.keep[i] === true) : s.dice.map(() => false);
        if (keep.every(Boolean)) return '다시 굴릴 주사위가 없어요.';
        s.dice = s.dice.map((d, i) => (keep[i] ? d : Math.floor(rng() * 6))); s.kept = keep; s.rolls++; s.rollId++;
      } else if (a.t === 'done') { if (!s.rolls) return '먼저 주사위를 굴려 주세요.'; resolve(s); } else return '주사위를 굴려 주세요.';
    } else if (s.phase === 'yield') {
      if (a.t !== 'stay' && a.t !== 'flee') return '버틸지 나갈지 골라 주세요.';
      s.ask.shift(); if (a.t === 'flee') { s.city = s.city.map((c) => (c === p ? null : c)); say(s, `{${p}} 도심을 내주고 물러났어요.`); }
      if (!s.ask.length) enter(s);
    } else if (a.t === 'buy') {
      if (!s.market.includes(a.id)) return '살 카드를 골라 주세요.';
      const c = POWERS[a.id], cost = costOf(s, p, a.id); if (s.bolts[p] < cost) return '번개가 모자라요.';
      s.hurt = []; s.bolts[p] -= cost; s.market = s.market.filter((x) => x !== a.id); say(s, `{${p}} '${c.name}' 카드를 샀어요. ${c.text}`);
      if (has(s, p, '인기 스타')) gain(s, p, 1);
      const rest = alive(s).filter((i) => i !== p);
      if (c.keep) { s.keep[p].push(a.id); if (c.name === '더 크게!') heal(s, p, 2); } else s.used.push(a.id);
      switch (c.name) {
        case '편의점 습격': gain(s, p, 1); break; case '아파트 습격': gain(s, p, 3); break; case '마천루 습격': gain(s, p, 4); break;
        case '탱크 부대': gain(s, p, 4); hurt(s, p, 3); break; case '전투기 편대': gain(s, p, 5); hurt(s, p, 4); break;
        case '불 뿜기': rest.forEach((i) => hurt(s, i, 2)); break; case '정유소 폭발': gain(s, p, 2); rest.forEach((i) => hurt(s, i, 3)); break;
        case '구급상자': heal(s, p, 2); break; case '충전 완료': s.bolts[p] += 9; break; case '대피 명령': rest.forEach((i) => gain(s, i, -5)); break;
        case '대폭격': alive(s).forEach((i) => hurt(s, i, 3)); break; case '발전소 습격': gain(s, p, 2); heal(s, p, 3); break;
      }
      refill(s, rng); squeeze(s); if (!over(s) && s.hp[p] <= 0) nextTurn(s);
    } else if (a.t === 'sweep') {
      if (s.bolts[p] < REFRESH) return '번개가 모자라요.';
      s.bolts[p] -= REFRESH; s.used.push(...s.market.splice(0)); refill(s, rng); say(s, `{${p}} 카드 세 장을 새로 깔았어요.`);
    } else if (a.t === 'end') nextTurn(s); else return '카드를 사거나 차례를 마쳐 주세요.';
    s.tick++; return null;
  },
  view: ({ deck, used: _u, ...s }) => ({ ...s, deck: deck.length }),
  bot(v, p, rng) {
    const live = alive(v), me = v.hp[p], city = inCity(v, p);
    if (v.phase === 'yield') return { t: me <= 4 || (me <= 6 && live.length > 2 && rng() < 0.6) ? 'flee' : 'stay' };
    if (v.phase === 'buy') {
      const want = v.market.filter((c) => costOf(v, p, c) <= v.bolts[p]).map((c): [number, number] => {
        const q = POWERS[c], foes = live.filter((i) => i !== p); let x = q.keep ? 3 + q.cost * 0.4 : 2;
        if (q.name === '탱크 부대') x = me > 5 ? 4 : -9; if (q.name === '전투기 편대') x = me > 6 ? 5 : -9; if (q.name === '대폭격') x = me > 3 && foes.every((i) => v.hp[i] <= me) ? 3 : -9;
        if (q.name === '구급상자') x = me <= 7 ? 4 : -9; if (q.name === '불 뿜기') x = foes.some((i) => v.hp[i] <= 2) ? 9 : 2.5; if (q.name === '정유소 폭발') x = 5; if (q.name === '마천루 습격') x = 5; if (q.name === '아파트 습격') x = 4; if (q.name === '대피 명령') x = foes.reduce((a, i) => a + Math.min(5, v.vp[i]), 0) * 0.4;
        return [x + rng(), c];
      }).sort((a, b) => b[0] - a[0])[0];
      return want && want[0] > 1.5 ? { t: 'buy', id: want[1] } : { t: 'end' };
    }
    if (!v.rolls) return { t: 'roll', keep: [] };
    if (v.rolls >= maxRolls(v, p)) return { t: 'done' };
    const c = Array(6).fill(0) as number[]; for (const d of v.dice) c[d]++;
    const set = [2, 1, 0].find((n) => c[n] >= 3) ?? [2, 1, 0].find((n) => c[n] >= 2 && v.rolls < 2), need = maxHp(v, p) - me, foe = live.some((i) => i !== p && inCity(v, i) !== city && v.hp[i] <= c[CLAW] + 2);
    let hearts = 0; const keep = v.dice.map((d) => d === set || (d === HEART && !city && hearts++ < need && me <= 7) || (d === CLAW && (me > 4 || foe || city)) || (d === BOLT && (v.bolts[p] < 7 || v.rolls > 1)));
    return keep.every(Boolean) ? { t: 'done' } : { t: 'roll', keep };
  },
  result: (s) => (s.winner ? { winners: s.winner, notes: s.vp.map((x, i) => (s.hp[i] > 0 ? `${x}점 · 생명 ${s.hp[i]}` : '쓰러짐')) } : null),
  botDelay: (v) => (v.phase === 'roll' ? (v.rolls ? 1900 : 1500) : 1500),
};
