import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG, POPULAR, sortGames } from '../shared/catalog.ts';
import { ENGINES } from '../shared/games/index.ts';
import { omok, connect4, reversi } from '../shared/games/grid.ts';
import { scoreFor, total } from '../shared/games/yacht.ts';
import { liar } from '../shared/games/liar.ts';
import { onecard, playable } from '../shared/games/onecard.ts';
import { snakes } from '../shared/games/snakes.ts';

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('준비된 게임마다 엔진이 있다', () => {
  assert.deepEqual(CATALOG.map((g) => g.id).sort(), Object.keys(ENGINES).sort());
});

/** AI가 오래 생각하는 게임. 여러 판은 longplay.test.ts에서 따로, 나란히 돌린다 */
const DEEP = ['chess', 'janggi', 'baduk'];
for (const g of CATALOG.filter((x) => !DEEP.includes(x.id))) {
  test(`${g.name}: AI끼리 모든 인원으로 끝까지 둔다`, () => {
    for (let n = g.min; n <= g.max; n++) for (let seed = 0; seed < (g.id === 'yacht' ? 1 : 6); seed++) {
      const e = ENGINES[g.id], rng = seeded(seed * 100 + n);
      let s = e.create(n, rng);
      let steps = 0;
      while (!e.result(s)) {
        const as = e.actors(s), seat = (e.botSeat ? e.botSeat(s, as, rng) : as[0]) ?? as[0];
        assert.ok(seat !== undefined, '끝나지 않았는데 둘 사람이 없다');
        const v = structuredClone(e.view(s, seat));
        assert.equal(e.act(s, seat, e.bot(v, seat, rng), rng), null);
        // 방장이 새로고침하면 상태를 글자로 적었다가 되살린다
        if (seed % 2) s = JSON.parse(JSON.stringify(s));
        assert.ok(++steps < 5000, '게임이 끝나지 않는다');
      }
      assert.deepEqual(e.actors(s), []);
      if (g.id === 'onecard') assert.equal(s.hands.flat().length + s.draw.length + s.pile.length, 54);
    }
  });
}

test('요트 점수', () => {
  assert.equal(scoreFor([3, 3, 3, 1, 1], 8), 11);
  assert.equal(scoreFor([3, 3, 3, 1, 2], 8), 0);
  assert.equal(scoreFor([2, 3, 4, 5, 5], 9), 15);
  assert.equal(scoreFor([2, 3, 4, 5, 6], 10), 30);
  assert.equal(scoreFor([6, 6, 6, 6, 1], 7), 25);
  assert.equal(scoreFor([4, 4, 4, 4, 4], 11), 50);
  assert.equal(total([3, 6, 9, 12, 15, 18, null, null, null, null, null, null]), 98);
});

test('오목·사목 AI는 이길 수를 두고, 질 수를 막는다', () => {
  for (const seat of [0, 1]) {
    const s = omok.create(2, Math.random);
    for (const c of [63, 64, 65, 66]) s.cells[c] = 0;
    s.cells[62] = 1;
    assert.equal(omok.bot(s, seat, Math.random).cell, 67);
    const c = connect4.create(2, Math.random);
    c.cells[0] = c.cells[1] = c.cells[2] = 0;
    assert.equal(connect4.bot(c, seat, Math.random).cell % 7, 3);
  }
});

test('리버시는 끼울 수 없는 곳을 거절한다', () => {
  const s = reversi.create(2, Math.random);
  assert.ok(reversi.act(s, 0, { cell: 0 }, Math.random));
  assert.equal(reversi.act(s, 0, { cell: 19 }, Math.random), null);
  assert.equal(s.cells[27], 0);
});

test('라이어 다이스: 남의 주사위는 가려지고 판정이 맞다', () => {
  const s = liar.create(3, Math.random);
  s.dice = [[1, 2, 3, 4, 4], [4, 4, 5, 5, 6], [2, 2, 3, 6, 6]];
  assert.deepEqual(liar.view(s, 0).dice[1], [0, 0, 0, 0, 0]);
  assert.ok(liar.view(s, null).dice.flat().every((d) => d === 0));
  assert.equal(liar.act(s, 0, { t: 'bid', count: 5, face: 4 }, Math.random), null);
  assert.ok(liar.act(s, 1, { t: 'bid', count: 5, face: 3 }, Math.random));
  assert.equal(liar.act(s, 1, { t: 'liar' }, Math.random), null);
  assert.equal(s.reveal!.actual, 5);
  assert.deepEqual(s.counts, [5, 4, 5]);
});

test('원카드: 공격은 같거나 더 센 카드로만 막는다', () => {
  const heart2 = 14, heartA = 13, spade2 = 1, heart9 = 21;
  const v = { top: heart2, suit: 1, attack: 2 };
  assert.ok(playable(heartA, v) && playable(spade2, v) && playable(52, v));
  assert.ok(!playable(heart9, v));
  assert.ok(!playable(spade2, { top: heartA, suit: 1, attack: 3 }));
  const s = onecard.create(3, Math.random);
  assert.equal(onecard.view(s, null).hand.length, 0);
  assert.ok(!('hands' in onecard.view(s, 0)) && !('draw' in onecard.view(s, 0)));
});

test('뱀과 사다리: 100을 넘으면 되돌아온다', () => {
  const s = snakes.create(2, Math.random);
  s.pos[0] = 97;
  snakes.act(s, 0, { t: 'roll' }, () => 0.7); // 5
  assert.deepEqual(s.last!.path, [98, 99, 100, 99, 98]);
  assert.equal(s.pos[0], 79);
});

test('엉뚱한 요청을 보내도 멈추지 않고, 거절하면 상태가 그대로다', () => {
  const junk: unknown[] = [undefined, null, -1, 0, 1, 2, 3, 1.5, NaN, 1e9, '0', '', 'x', '__proto__', [], [0], [9, 9], [null], {}, true, false];
  for (const g of CATALOG) {
    const e = ENGINES[g.id], rng = seeded(7), s = e.create(g.min, rng);
    for (let step = 0; step < (DEEP.includes(g.id) ? 8 : 90) && !e.result(s); step++) {
      const as = e.actors(s), seat = as[Math.floor(rng() * as.length)], good = e.bot(structuredClone(e.view(s, seat)), seat, rng) as Record<string, unknown>;
      for (let k = 0; k < 25; k++) {
        const bad = structuredClone(good), keys = Object.keys(bad), key = keys[Math.floor(rng() * keys.length)], j = junk[Math.floor(rng() * junk.length)];
        if (rng() < 0.2) delete bad[key]; else if (rng() < 0.15) bad.t = ['next', 'pass', 'end', 'done', 'roll', 'play', 'buy', 'constructor'][Math.floor(rng() * 8)]; else bad[key] = j;
        const copy = structuredClone(s); let err: string | null;
        try { err = e.act(copy, seat, bad, rng); } catch (x) { throw new Error(`${g.name}: ${JSON.stringify(bad)} → ${(x as Error).stack}`); }
        if (DEEP.includes(g.id) && !err) { e.view(copy, seat); e.result(copy); e.actors(copy); } else if (err) assert.deepEqual(copy, s, `${g.name}: 거절했는데 상태가 바뀜 ${JSON.stringify(bad)}`);
        else { e.view(copy, seat); e.result(copy); for (const i of e.actors(copy)) e.bot(structuredClone(e.view(copy, i)), i, rng); JSON.stringify(copy, (_, v) => { assert.ok(!Number.isNaN(v), `${g.name}: 숫자가 아닌 값 ${JSON.stringify(bad)}`); return v; }); }
      }
      e.act(s, seat, good, rng);
    }
  }
});

test('땡! 과일종: 벌칙으로 낼 카드가 없으면 헛종을 칠 수 없다', () => {
  const e = ENGINES.bell, s = e.create(2, Math.random); s.down[0] = []; s.up = [[0], []];
  assert.match(e.act(s, 0, { t: 'bell', tick: s.tick }, Math.random)!, /칠 수 없어요/); assert.equal(s.tick, 0);
});

test('인기순과 가나다순은 모든 게임을 한 번씩 담는다', () => {
  assert.deepEqual([...POPULAR].sort(), CATALOG.map((g) => g.id).sort());
  const names = sortGames(CATALOG, 'name').map((g) => g.name); assert.equal(names[0], '가면 궁정'); assert.equal(names.length, CATALOG.length);
});

test('고스톱: 광, 고도리, 단, 피 점수를 센다', async () => {
  const { tally, sortOf, PLANT } = await import('../shared/games/gostop.ts'); assert.equal(PLANT.length, 12);
  const all = Array.from({ length: 48 }, (_, c) => c), gwang = all.filter((c) => sortOf(c) === 'gwang'), t = tally(all);
  assert.equal(gwang.length, 5); assert.equal(tally(gwang).total, 15); assert.equal(tally(gwang.filter((c) => c < 44).slice(0, 3)).total, 3); assert.equal(tally([...gwang.slice(0, 2), gwang[4]]).total, 2);
  for (const k of ['고도리', '홍단', '청단', '초단']) assert.ok(t.lines.some(([a]) => a.includes(k)), k); assert.equal(tally([]).total, 0);
});
test('숫자 한 줄: 줄 길이와 별 점수', async () => {
  const { streams, CELLS } = await import('../shared/games/line.ts'), up = Array.from({ length: CELLS }, (_, i) => i + 1);
  assert.equal(streams(up).score, 300); assert.equal(streams([...up].reverse()).score, 0); const b = Array(CELLS).fill(null); b[0] = 5; b[1] = 5; b[2] = 9; assert.equal(streams(b).score, 3); b[3] = 0; assert.equal(streams(b).score, 5);
});
test('만칼라: 창고에서 끝나면 한 번 더, 빈 구멍에서 끝나면 잡는다', async () => {
  const { sow } = await import('../shared/games/mancala.ts'), b = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], r = sow(b, 0, 2); assert.ok(r.again); assert.equal(b[6], 1);
  const c = [1, 0, 3, 0, 0, 0, 0, 2, 2, 2, 2, 5, 2, 0], q = sow(c, 0, 0); assert.ok(q.took); assert.equal(c[6], 6); assert.equal(c[11], 0);
  const d = [1, 0, 0, 0, 0, 8, 0, 1, 1, 1, 1, 1, 1, 0]; sow(d, 0, 5); assert.equal(d[13], 0, '상대 창고는 건너뛴다');
});
test('해적왕: 인어와 해적왕, 도망', async () => {
  const P = await import('../shared/games/pirate.ts'), w = (...c: number[]) => P.winner(c.map((card, seat) => ({ seat, card }))) as unknown;
  const seat = (x: unknown) => (typeof x === 'number' ? x : (x as { seat: number }).seat);
  assert.equal(seat(w(P.KING, P.CREW)), 0); assert.equal(seat(w(P.CREW, P.KING, P.SIREN)), 2); assert.equal(seat(w(P.SIREN, P.CREW)), 1); assert.equal(seat(w(P.FLEE, P.FLEE + 1)), 0); assert.equal(seat(w(P.FLEE, 0, 13, 27)), 2);
});
test('다섯 탐험대와 사양할게요 점수', async () => {
  const { worth } = await import('../shared/games/trek.ts'), { pain } = await import('../shared/games/nope.ts'); assert.equal(worth([]), 0); assert.equal(pain([24, 25, 26]), 24); assert.equal(pain([24, 26]), 50);
  const { numOf } = await import('../shared/games/trek.ts'), suit = Array.from({ length: 12 }, (_, c) => c), inv = suit.filter((c) => !numOf(c)), num = suit.filter((c) => numOf(c)); assert.equal(inv.length, 3); assert.equal(worth(num), 54 - 20 + 20); assert.equal(worth([inv[0], num[8]]), (10 - 20) * 2);
});

test('책장 그림, 표지, 설명 사진이 모든 게임에 있다', async () => {
  const { existsSync } = await import('node:fs'), at = (p: string) => existsSync(new URL(`../client/${p}`, import.meta.url));
  for (const { id } of CATALOG) for (const p of [`assets/box/${id}.webp`, `assets/covers/${id}.webp`, `assets/covers/${id}_logo.webp`, `guide/${id}.webp`]) assert.ok(at(p), p);
});
test('칩 걸기: 올인한 만큼만 겨루고, 따라오지 않은 칩은 돌려준다', async () => {
  const { newBets, openHand, pay, share, move } = await import('../shared/games/bets.ts'), b = newBets(3); b.stack = [10, 50, 100]; openHand(b, 2); pay(b, 0, 10); pay(b, 1, 50); pay(b, 2, 80);
  assert.deepEqual(share(b, (w) => [w[0]]), [30, 80, 0]); assert.deepEqual(b.stack, [30, 80, 50]);
  const c = newBets(2); openHand(c, 2); assert.equal(move(c, 0, { t: 'raise', to: 10 }), null); assert.match(move(c, 1, { t: 'raise', to: 15 })!, /20개에서 100개/); assert.equal(move(c, 1, { t: 'raise', to: 20 }), null);
});
test('홀덤, 섯다, 인디언 포커, 블랙잭: 칩은 사라지거나 생기지 않는다', () => {
  for (const id of ['holdem', 'seotda', 'indian']) for (const n of [2, 5]) { const e = ENGINES[id], s = e.create(n, Math.random); for (let k = 0; k < 250 && !e.result(s); k++) { const p = e.actors(s)[0]; assert.equal(e.act(s, p, e.bot(e.view(s, p), p, Math.random), Math.random), null); assert.equal(s.b.stack.reduce((a: number, x: number) => a + x, 0) + (s.phase === 'end' ? 0 : s.b.put.reduce((a: number, x: number) => a + x, 0)), 100 * n, id); } }
  const e = ENGINES.indian, s = e.create(3, Math.random); assert.equal(e.view(s, 1).card[1], null); assert.ok(e.view(s, 1).card[0] >= 0); assert.ok(e.view(s, null).card.every((c: number | null) => c === null));
  const j = ENGINES.blackjack, t = j.create(2, Math.random); j.act(t, 0, { t: 'bet', n: 10 }, Math.random); j.act(t, 1, { t: 'bet', n: 10 }, Math.random); if (t.phase === 'play') assert.equal(j.view(t, 0).dealer[1], -1);
});
test('홀덤 족보와 섯다 족보', async () => {
  const { bestHand, cmp, handName, rank7 } = await import('../shared/games/holdem.ts'), name = (c: number[]) => handName(bestHand(c).rank);
  for (let k = 0; k < 3000; k++) { const d = Array.from({ length: k % 2 ? 52 : 16 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, 7); assert.equal(rank7(d).join(), bestHand(d).rank.join(), d.join()); }
  assert.equal(name([0, 9, 10, 11, 12, 20, 30]), '로열 플러시'); assert.equal(name([0, 14, 2, 3, 4, 20, 35]), '5 스트레이트'); assert.equal(name([0, 13, 26, 12, 25, 5, 6]), 'A·K 풀하우스'); assert.equal(cmp(bestHand([0, 13, 1, 2, 7]).rank, bestHand([26, 39, 14, 15, 20]).rank), 0);
  const { seotdaHand, settle } = await import('../shared/games/seotda.ts'); assert.equal(seotdaHand(4, 14).name, '38광땡'); assert.equal(seotdaHand(5, 14).name, '1끗'); assert.equal(seotdaHand(1, 2).name, '알리');
  const judge = seotdaHand(6, 12), catcher = seotdaHand(4, 12), g18 = seotdaHand(0, 14), nine = seotdaHand(7, 16), t9 = seotdaHand(16, 17), t10 = seotdaHand(18, 19);
  const win = (a: number[] | null) => a!.indexOf(Math.max(...a!)); assert.equal(win(settle([g18, judge])), 1); assert.equal(win(settle([t9, catcher])), 1); assert.equal(win(settle([t10, catcher])), 0); assert.equal(settle([nine, seotdaHand(1, 2)]), null); assert.equal(win(settle([nine, t9])), 1);
});
test('훌라: 묶음과 7, 등록 전에는 붙일 수 없다', async () => {
  const { isMeld, melds } = await import('../shared/games/hula.ts'); assert.ok(isMeld([6])); assert.ok(isMeld([6, 7])); assert.ok(!isMeld([0, 13])); assert.ok(isMeld([0, 13, 26])); assert.ok(!isMeld([11, 12, 0])); assert.deepEqual(melds([1, 2, 3, 19]), [[1, 2, 3], [19]]);
  const e = ENGINES.hula, s = e.create(2, Math.random); s.turn = 0; s.phase = 'play'; s.hands[0] = [4, 9]; s.melds = [{ cards: [1, 2, 3], seat: 1 }]; assert.match(e.act(s, 0, { t: 'add', card: 4, meld: 0 }, Math.random)!, /등록을 먼저/); s.reg[0] = true; assert.equal(e.act(s, 0, { t: 'add', card: 4, meld: 0 }, Math.random), null);
});
test('도미노: 타일을 이어도 겹치지 않는다', async () => {
  const { layout } = await import('../shared/games/domino.ts'), e = ENGINES.domino;
  for (let g = 0; g < 60; g++) { const s = e.create(2 + (g % 3), Math.random); while (s.phase === 'play') e.act(s, s.turn, e.bot(e.view(s, s.turn), s.turn, Math.random), Math.random); for (let i = 1; i < s.chain.length; i++) assert.equal(s.chain[i - 1].b, s.chain[i].a); const r = layout(s.chain, s.mid).map((q) => (q.turn % 2 ? [q.x, q.y, 0.49, 0.99] : [q.x, q.y, 0.99, 0.49])); r.forEach((a, i) => r.slice(0, i).forEach((b) => assert.ok(Math.abs(a[0] - b[0]) >= a[2] + b[2] || Math.abs(a[1] - b[1]) >= a[3] + b[3]))); }
});
