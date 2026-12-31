/** 체스, 장기, 윷놀이, 바둑, 알까기, 도둑잡기의 세부 규칙 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../shared/catalog.ts';
import { ENGINES } from '../shared/games/index.ts';
import { attacked, chess, legal, square } from '../shared/games/chess.ts';
import type { ChessState } from '../shared/games/chess.ts';
import * as J from '../shared/games/janggi.ts';
import * as Y from '../shared/games/yut.ts';
import * as B from '../shared/games/baduk.ts';
import { thief, JOKER } from '../shared/games/thief.ts';
import { flick } from '../shared/games/flick.ts';

function seeded(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sq = (n: string) => 'abcdefgh'.indexOf(n[0]) + (8 - +n[1]) * 8;
function setup(men: Record<string, number>, turn = 0, castle = [false, false, false, false]): ChessState { const s = chess.create(2, Math.random); s.b.fill(0); for (const [k, v] of Object.entries(men)) s.b[sq(k)] = v; s.turn = turn; s.castle = castle; s.seen = {}; return s; }
const mv = (s: ChessState, f: string, t: string, up?: number) => chess.act(s, s.turn, { t: 'move', from: sq(f), to: sq(t), ...(up && { up }) }, Math.random);

test('체스: 바보 메이트로 끝난다', () => {
  const s = chess.create(2, Math.random);
  for (const [f, t] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) assert.equal(mv(s, f, t), null);
  assert.equal(s.over, 'mate'); assert.deepEqual(chess.result(s)!.winners, [1]);
});
test('체스: 캐슬링은 길이 비고 공격받지 않을 때만', () => {
  const all = [true, true, true, true], base = { e1: 6, h1: 4, a1: 4, e8: -6 };
  const s = setup(base, 0, all); assert.equal(mv(s, 'e1', 'g1'), null); assert.equal(s.b[sq('f1')], 4); assert.equal(s.b[sq('h1')], 0);
  assert.notEqual(mv(setup({ ...base, f8: -4 }, 0, all), 'e1', 'g1'), null);
  assert.equal(mv(setup({ ...base, b8: -4 }, 0, all), 'e1', 'c1'), null); // b1이 공격받는 건 괜찮다
  assert.notEqual(mv(setup({ ...base, b1: 2 }, 0, all), 'e1', 'c1'), null);
});
test('체스: 앙파상은 바로 다음 수에만, 승격은 고른 말로', () => {
  const s = setup({ e1: 6, e8: -6, e5: 1, d7: -1, a2: 1, a7: -1 }, 1);
  mv(s, 'd7', 'd5'); const late = structuredClone(s);
  assert.equal(mv(s, 'e5', 'd6'), null); assert.equal(s.b[sq('d5')], 0);
  mv(late, 'a2', 'a3'); mv(late, 'a7', 'a6'); assert.notEqual(mv(late, 'e5', 'd6'), null);
  const p = setup({ e1: 6, h8: -6, a7: 1 }); assert.equal(mv(p, 'a7', 'a8', 2), null); assert.equal(p.b[sq('a8')], 2);
});
test('체스: 스테일메이트와 남은 말 부족은 무승부', () => {
  const s = setup({ f7: 6, g5: 5, h8: -6 }); mv(s, 'g5', 'g6'); assert.equal(s.over, 'stale'); assert.equal(chess.result(s)!.winners.length !== 1, true);
  const f = setup({ e1: 6, e8: -6, d2: -4 }); mv(f, 'e1', 'd2'); assert.equal(f.over, 'few');
});
test('체스: 묶인 말은 움직이지 못한다', () => {
  const s = setup({ e1: 6, e2: 3, e8: -4, a8: -6 });
  assert.equal(legal(s).some((m) => square(m.from) === 'e2'), false); assert.equal(attacked(s.b, sq('e2'), -1), true);
});

const jg = (men: [number, number, number][], turn = 0) => { const s = J.janggi.create(2, Math.random); s.phase = 'play'; s.b.fill(0); for (const [x, y, p] of men) s.b[y * 9 + x] = p; s.turn = turn; return s; };
const can = (s: J.JanggiState, x: number, y: number) => J.legal(s).filter((m) => m.from === y * 9 + x).map((m) => [m.to % 9, (m.to / 9) | 0].join());
test('장기: 포는 하나를 넘어야 하고 포끼리는 넘지도 잡지도 못한다', () => {
  const s = jg([[4, 8, 7], [3, 1, -7], [0, 7, 5], [0, 5, 1], [0, 2, -5], [2, 7, 5], [6, 7, -1]]), m = can(s, 0, 7);
  assert.ok(m.includes('0,4') && m.includes('0,3')); assert.ok(!m.includes('0,2')); assert.ok(!m.some((x) => x.endsWith(',7')));
});
test('장기: 궁과 사는 궁성 안에서 선을 따라서만, 졸은 뒤로 못 간다', () => {
  const s = jg([[4, 8, 7], [3, 1, -7], [4, 7, 2], [0, 5, 1]]);
  assert.equal(can(s, 4, 7).some((x) => ['3,8', '5,8'].includes(x)), false); // 변의 가운데에는 대각선이 없다
  assert.deepEqual(can(s, 0, 5).sort(), ['0,4', '1,5']);
  assert.equal(can(jg([[4, 8, 7], [3, 1, -7]]), 4, 8).length, 8);
});
test('장기: 마와 상은 길이 막히면 못 간다', () => {
  const s = jg([[4, 8, 7], [3, 1, -7], [4, 4, 4], [4, 3, 1]]), m = can(s, 4, 4);
  assert.ok(!m.includes('3,2') && !m.includes('5,2')); assert.ok(m.includes('2,3') && m.includes('6,5'));
  const e = jg([[4, 8, 7], [3, 1, -7], [4, 5, 3]]); assert.ok(can(e, 4, 5).includes('6,2'));
  e.b[3 * 9 + 5] = 1; assert.ok(!can(e, 4, 5).includes('6,2'));
});
test('장기: 빅장을 풀지 않거나 둘 다 쉬면 점수로 가린다', () => {
  const s = jg([[4, 8, 7], [3, 1, -7], [0, 9, 6]]);
  s.turn = 1; assert.equal(J.janggi.act(s, 1, { t: 'move', from: 12, to: 13 }, Math.random), null); assert.equal(s.face, true); assert.equal(s.over, '');
  assert.equal(J.janggi.act(s, 0, { t: 'move', from: 81, to: 82 }, Math.random), null); assert.equal(s.over, 'score'); assert.equal(s.winner, 0);
  const p = jg([[4, 8, 7], [3, 1, -7]]); J.janggi.act(p, 0, { t: 'pass' }, Math.random); J.janggi.act(p, 1, { t: 'pass' }, Math.random); assert.equal(p.winner, 1);
});

const mal = (...trail: number[]): Y.Mal => ({ at: trail.at(-1) ?? Y.HOME, trail });
test('윷놀이: 모서리에 멈춰야 지름길로 가고, 뒷도는 온 길로 물러난다', () => {
  assert.deepEqual(Y.route(mal(3, 5), 2), [20, 21]); assert.deepEqual(Y.route(mal(3, 4), 2), [5, 6]);
  assert.deepEqual(Y.route(mal(5, 22), 3), [27, 28, 0]); assert.deepEqual(Y.route(mal(18, 19), 1), [0]); assert.deepEqual(Y.route(mal(19, 0), 1), [Y.OUT]);
  assert.deepEqual(Y.route(mal(5, 20), -1), [5]); assert.deepEqual(Y.route(mal(1), -1), [0]); assert.deepEqual(Y.route(mal(), -1), []);
});
test('윷놀이: 잡으면 한 번 더, 업은 말은 함께 움직이고 함께 잡힌다', () => {
  const s = Y.yut.create(2, seeded(1)); s.phase = 'move'; s.pool = [2]; s.rolls = 0; s.turn = 0;
  s.mals[0][0] = mal(1); s.mals[0][1] = mal(1); s.mals[1][0] = mal(3); s.mals[1][1] = mal(3);
  assert.equal(Y.yut.act(s, 0, { t: 'move', mal: 0, k: 0 }, seeded(2)), null);
  assert.deepEqual(s.mals[0].slice(0, 2).map((m) => m.at), [3, 3]); assert.deepEqual(s.mals[1].slice(0, 2).map((m) => m.at), [Y.HOME, Y.HOME]);
  assert.equal(s.turn, 0); assert.equal(s.phase, 'throw');
});

test('바둑: 따내기, 자살수, 패', () => {
  const s = B.baduk.create(2, Math.random), at = (x: number, y: number) => y * B.N + x, lay = (seat: number, ...p: [number, number][]) => { for (const [x, y] of p) s.b[at(x, y)] = seat + 1; };
  lay(1, [0, 0]); lay(0, [1, 0]); s.turn = 0;
  assert.equal(B.baduk.act(s, 0, { t: 'put', at: at(0, 1) }, Math.random), null); assert.equal(s.b[at(0, 0)], 0);
  assert.equal(B.canPut(s, at(0, 0), 1), false);
  const k = B.baduk.create(2, Math.random), L = (seat: number, ...p: [number, number][]) => { for (const [x, y] of p) k.b[at(x, y)] = seat + 1; };
  L(0, [3, 2], [2, 3], [3, 4]); L(1, [4, 2], [5, 3], [4, 4], [3, 3]); k.turn = 0;
  assert.equal(B.baduk.act(k, 0, { t: 'put', at: at(4, 3) }, Math.random), null); assert.equal(k.b[at(3, 3)], 0);
  assert.notEqual(B.baduk.act(k, 1, { t: 'put', at: at(3, 3) }, Math.random), null);
});
test('바둑: 둘 다 쉬면 집을 세고 덤을 준다', () => {
  const s = B.baduk.create(2, seeded(3)); for (let y = 0; y < B.N; y++) { s.b[y * B.N + 8] = 1; s.b[y * B.N + 10] = 2; }
  const act = (p: number, a: B.BadukAction) => B.baduk.act(s, p, a, seeded(5));
  act(0, { t: 'pass' }); act(1, { t: 'pass' });
  assert.equal(B.baduk.result(s), null); assert.ok(s.mark); assert.deepEqual(B.baduk.actors(s), [0, 1]);
  assert.equal(act(0, { t: 'agree' }), null); assert.deepEqual(B.baduk.actors(s), [1]);
  // 죽은 돌을 바꾸면 둘 다 다시 확인한다
  assert.equal(act(1, { t: 'mark', at: 8 }), null); assert.equal(s.dead.length, B.N); assert.equal(act(1, { t: 'mark', at: 8 }), null); assert.equal(s.dead.length, 0); assert.deepEqual(B.baduk.actors(s), [0, 1]);
  act(0, { t: 'agree' }); act(1, { t: 'agree' });
  assert.deepEqual(s.land, [B.N * 8, B.N * 8]); assert.deepEqual(B.baduk.result(s)!.winners, [1]);
});
test('바둑: 집을 세다가 더 두기로 돌아갈 수 있다', () => {
  const s = B.baduk.create(2, seeded(3)); s.b[60] = 1; s.b[300] = 2; const act = (p: number, a: B.BadukAction) => B.baduk.act(s, p, a, seeded(5));
  act(0, { t: 'pass' }); act(1, { t: 'pass' }); assert.equal(act(1, { t: 'resume' }), null); assert.equal(s.mark, null); assert.equal(B.baduk.actors(s).length, 1); assert.deepEqual(s.dead, []);
  assert.equal(act(B.baduk.actors(s)[0], { t: 'put', at: 0 }), null);
});
test('도둑잡기: 남의 패와 조커 자리는 보이지 않고, 조커를 든 사람이 진다', () => {
  const rng = seeded(8), s = thief.create(4, rng); let n = 0;
  const v = thief.view(s, 0); assert.equal(v.hands, null); assert.equal(JSON.stringify(thief.view(s, null)).includes('"hand":[]'), true);
  while (!thief.result(s) && n++ < 900) { const p = thief.actors(s)[0]; assert.equal(thief.act(s, p, thief.bot(thief.view(s, p), p, rng), rng), null); }
  const r = thief.result(s)!, bad = s.hands.findIndex((h) => h.includes(JOKER)); assert.ok(bad >= 0 && !r.winners.includes(bad)); assert.equal(r.winners.length, 3);
});
test('알까기: 같은 힘과 방향이면 언제나 같은 결과', () => {
  const a = flick.create(2, seeded(1)), b = structuredClone(a), shot = flick.bot(flick.view(a, 0), 0, seeded(6));
  flick.act(a, 0, shot, Math.random); flick.act(b, 0, shot, Math.random); assert.deepEqual(a, b);
});

test('모든 게임은 도중에 저장했다 다시 열어도 그대로 이어진다', () => {
  for (const g of CATALOG) {
    const e = ENGINES[g.id], rng = seeded(5); let s = e.create(g.max, rng);
    for (let k = 0; k < (['chess', 'janggi', 'baduk'].includes(g.id) ? 6 : 60) && !e.result(s); k++) {
      const back = JSON.parse(JSON.stringify(s)); assert.deepEqual(JSON.stringify(back), JSON.stringify(s));
      const p = e.actors(back)[0]; assert.ok(p !== undefined, g.id);
      for (const i of [null, 0, g.max - 1]) assert.deepEqual(JSON.parse(JSON.stringify(e.view(back, i))), JSON.parse(JSON.stringify(e.view(s, i))), g.id);
      assert.deepEqual(structuredClone(s), back, `${g.id}: JSON으로 적을 수 없는 값`);
      const err = e.act(back, p, e.bot(e.view(back, p), p, rng), rng); if (err && !e.botSeat) assert.equal(err, null, g.id); s = back;
    }
  }
});
