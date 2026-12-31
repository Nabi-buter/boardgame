import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Hub } from '../shared/hub.ts';
import type { ClientMsg, RoomView, ServerMsg } from '../shared/protocol.ts';

function player(hub: Hub, name: string) {
  const token = `${name}-token-0123456789`;
  const p = {
    room: null as RoomView | null, errors: [] as string[], rooms: [] as any[], id: '',
    conn: hub.connect(() => {}),
    connect() {
      p.conn = hub.connect((m: ServerMsg) => {
        if (m.t === 'room') p.room = structuredClone(m.room);
        if (m.t === 'error') p.errors.push(m.text);
        if (m.t === 'left') p.room = null;
        if (m.t === 'rooms') p.rooms = m.rooms;
        if (m.t === 'welcome') p.id = m.id;
      });
      p.say({ t: 'hello', token, name });
    },
    say(m: ClientMsg) { hub.handle(p.conn, m); },
  };
  p.connect();
  return p;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('방 만들기 → 참가 → 추천 → 시작 → 관전 → 다음 판 참가', async () => {
  const hub = new Hub(Math.random, 0.01);
  const a = player(hub, '방장'), b = player(hub, '친구'), c = player(hub, '지각');
  a.say({ t: 'create', title: '', isPublic: true });
  const code = a.room!.code;
  a.say({ t: 'phase', phase: 'select' });
  assert.match(a.errors.pop()!, /2명부터/);
  b.say({ t: 'join', code: code.toLowerCase() });
  assert.equal(b.room!.members.length, 2);
  b.say({ t: 'addBot' });
  assert.match(b.errors.pop()!, /방장만/);
  a.say({ t: 'phase', phase: 'select' });
  b.say({ t: 'suggest', game: 'omok' });
  assert.deepEqual(a.room!.suggestions, { omok: [b.id] });

  c.say({ t: 'list' });
  assert.equal(c.rooms[0].phase, 'select');
  c.say({ t: 'join', code });
  assert.equal(c.room!.members.find((m) => m.id === c.id)!.spectator, true);

  a.say({ t: 'start', game: 'omok', players: [a.id, b.id, c.id] });
  assert.equal(a.room!.game!.seats.length, 2);
  assert.equal(c.room!.game!.mySeat, null);
  c.say({ t: 'act', action: { cell: 3 } });
  assert.match(c.errors.pop()!, /구경/);
  const [now, other] = a.room!.game!.actors[0] === a.room!.game!.mySeat ? [a, b] : [b, a];
  other.say({ t: 'act', action: { cell: 3 } });
  assert.match(other.errors.pop()!, /차례/);
  now.say({ t: 'act', action: { cell: 3 } });
  assert.equal(other.room!.game!.view.last, 3);

  a.say({ t: 'phase', phase: 'select' });
  assert.equal(c.room!.members.find((m) => m.id === c.id)!.spectator, false);
});

test('비공개 방은 목록에 없고, 끊겼다 돌아오면 자리가 남아 있다', async () => {
  const hub = new Hub(Math.random, 0.01);
  const a = player(hub, '방장'), b = player(hub, '친구');
  a.say({ t: 'create', title: '비밀', isPublic: false });
  b.say({ t: 'list' });
  assert.equal(b.rooms.length, 0);
  b.say({ t: 'join', code: a.room!.code });
  hub.disconnect(b.conn);
  assert.equal(a.room!.members[1].online, false);
  b.connect();
  assert.equal(b.room!.members[1].online, true);
  hub.disconnect(a.conn);
  await wait(1700);
  assert.equal(b.room!.hostId, b.id, '방장이 넘어온다');
  b.say({ t: 'leave' });
  assert.equal(hub.rooms.size, 0);
});

test('AI를 채워 8명, 게임 중에 나간 사람 자리는 AI가 끝까지 둔다', async () => {
  const hub = new Hub(Math.random, 0.0005);
  const a = player(hub, '방장'), b = player(hub, '친구');
  a.say({ t: 'create', title: '', isPublic: true });
  b.say({ t: 'join', code: a.room!.code });
  for (let i = 0; i < 7; i++) a.say({ t: 'addBot' });
  assert.equal(a.room!.members.length, 8);
  assert.equal(a.errors.length, 1);
  assert.equal(new Set(a.room!.members.map((m) => m.color)).size, 8);
  a.say({ t: 'phase', phase: 'select' });
  a.say({ t: 'start', game: 'liar', players: a.room!.members.map((m) => m.id) });
  a.say({ t: 'leave' });
  // 남은 사람은 AI 두뇌를 빌려 대신 둔다
  const { liar } = await import('../shared/games/liar.ts');
  for (let i = 0; i < 4000 && !b.room!.game!.result; i++) {
    const g = b.room!.game!;
    if (g.mySeat !== null && g.actors.includes(g.mySeat)) b.say({ t: 'act', action: liar.bot(g.view, g.mySeat, Math.random) });
    await wait(2);
  }
  assert.ok(b.room!.game!.result);
});

test('방장이 새로고침해도 방과 게임이 이어진다', () => {
  const hub = new Hub(Math.random, 0.01), a = player(hub, '방장'), b = player(hub, '친구');
  a.say({ t: 'create', title: '', isPublic: false });
  const code = a.room!.code;
  b.say({ t: 'join', code });
  a.say({ t: 'phase', phase: 'select' });
  a.say({ t: 'start', game: 'omok', players: [a.id, b.id] });
  const saved = JSON.parse(JSON.stringify(hub.save(code)));
  hub.close();
  const next = new Hub(Math.random, 0.01), a2 = player(next, '빈손');
  a2.conn = next.connect((m) => { if (m.t === 'room') a2.room = m.room; if (m.t === 'welcome') a2.id = m.id; });
  next.restore(saved, a2.conn);
  assert.equal(a2.id, a.id);
  assert.equal(a2.room!.game!.id, 'omok');
  assert.equal(a2.room!.members.find((m) => m.id === b.id)!.online, false);
  const b2 = player(next, '친구');
  assert.equal(b2.id, b.id);
  const now = a2.room!.game!.actors[0] === a2.room!.game!.mySeat ? a2 : b2;
  now.say({ t: 'act', action: { cell: 7 } });
  assert.equal(b2.room!.game!.view.last, 7);
  next.close();
});

test('고르는 중에 들어온 친구는 대기실로 돌아가면 함께 앉는다', () => {
  const hub = new Hub(Math.random, 0.01), a = player(hub, '방장'), b = player(hub, '친구');
  a.say({ t: 'create', title: '', isPublic: false });
  a.say({ t: 'addBot' });
  a.say({ t: 'phase', phase: 'select' });
  b.say({ t: 'join', code: a.room!.code });
  assert.equal(b.room!.members.find((m) => m.id === b.id)!.spectator, true);
  a.say({ t: 'phase', phase: 'lobby' });
  assert.equal(a.room!.phase, 'lobby');
  assert.equal(b.room!.members.find((m) => m.id === b.id)!.spectator, false);
  hub.close();
});

test('동시에 고르는 게임에서 자리를 비운 사람이 AI를 막지 않는다', async () => {
  const hub = new Hub(Math.random, 0.02), a = player(hub, '방장'), b = player(hub, '친구');
  a.say({ t: 'create', title: '', isPublic: false });
  b.say({ t: 'join', code: a.room!.code });
  a.say({ t: 'addBot' }); a.say({ t: 'addBot' });
  a.say({ t: 'phase', phase: 'select' });
  a.say({ t: 'start', game: 'ruins', players: a.room!.members.map((m) => m.id) });
  hub.disconnect(b.conn);
  await wait(150);
  const g = a.room!.game!, left = g.actors.map((i) => g.seats[i]);
  assert.ok(!left.some((s) => s.bot));
  hub.close();
});

test('게임 코드에서 오류가 나도 방은 살아 있고 두기 전으로 되돌아간다', async () => {
  const { ENGINES } = await import('../shared/games/index.ts');
  const hub = new Hub(Math.random, 0.001), a = player(hub, '방장'), b = player(hub, '친구'), log = console.error; console.error = () => {};
  a.say({ t: 'create', title: '', isPublic: false }); b.say({ t: 'join', code: a.room!.code }); a.say({ t: 'phase', phase: 'select' });
  a.say({ t: 'start', game: 'omok', players: a.room!.members.map((m) => m.id) });
  const room = [...hub.rooms.values()][0], real = ENGINES.omok, seat = room.game!.engine.actors(room.game!.state)[0], who = a.room!.game!.mySeat === seat ? a : b, before = JSON.stringify(room.game!.state);
  room.game!.engine = { ...real, act: (s: any) => { s.b = null; s.board = null; throw new Error('시험'); } };
  who.say({ t: 'act', action: { t: 'put', at: 0 } });
  assert.equal(JSON.stringify(room.game!.state), before); assert.equal(who.errors.length, 1); assert.equal(a.room!.phase, 'play');
  // AI가 이어받았는데도 계속 오류가 나면 판만 접고 게임 고르기로 돌아간다
  (who === a ? b : a).say({ t: 'chat', text: '안녕' }); hub.disconnect(who.conn); await wait(400);
  assert.equal(room.phase, 'select'); assert.equal(room.game, null); console.error = log; hub.close();
});

test('적어 둔 판을 새 버전이 읽지 못해도 방은 되살아난다', () => {
  const h = new Hub(), a = player(h, '방장'); a.say({ t: 'create', title: '', isPublic: false }); a.say({ t: 'addBot' }); a.say({ t: 'phase', phase: 'select' });
  a.say({ t: 'start', game: 'west', players: a.room!.members.map((m) => m.id) }); a.say({ t: 'start', game: 'gems', players: a.room!.members.map((m) => m.id) });
  const s = JSON.parse(JSON.stringify(h.save(a.room!.code))); h.close(); s.game.state = { odd: 1 };
  const h2 = new Hub(); let got: RoomView | null = null; h2.restore(s, h2.connect((m) => { if (m.t === 'room') got = m.room; }));
  assert.equal(got!.phase, 'select'); assert.equal(got!.game, null); h2.close();
});

test('AI가 따로 생각하는 동안에도 방이 움직이고, 생각이 실패하면 기본 수를 둔다', async () => {
  const hub = new Hub(Math.random, 0.01), asked: number[] = [];
  let answer: () => unknown = () => ({ t: 'move', from: -1, to: 999 });
  hub.brain = async (_id, _v, _s, how) => { asked.push(how.level); await wait(60); return answer(); };
  const a = player(hub, '방장');
  a.say({ t: 'create', title: '', isPublic: false }); a.say({ t: 'addBot' }); a.say({ t: 'phase', phase: 'select' });
  a.say({ t: 'start', game: 'chess', players: a.room!.members.map((m) => m.id), level: 2 } as ClientMsg);
  assert.equal(a.room!.game!.level, 2);
  const { ENGINES } = await import('../shared/games/index.ts');
  for (const bad of [() => ({ t: 'move', from: -1, to: 999 }), () => null, () => { throw new Error('고장'); }]) {
    answer = bad;
    for (let i = 0; i < 100 && !a.room!.game!.actors.includes(a.room!.game!.mySeat!); i++) await wait(30);
    const g = a.room!.game!; assert.ok(g.actors.includes(g.mySeat!), '내 차례가 돌아와야 한다');
    const before = asked.length;
    a.say({ t: 'act', action: ENGINES.chess.bot(g.view as never, g.mySeat!, Math.random, { level: 0, free: false }) });
    a.say({ t: 'chat', text: '안녕' } as ClientMsg); a.say({ t: 'chat', text: '생각 중?' } as ClientMsg);
    for (let i = 0; i < 100 && !a.room!.game!.actors.includes(g.mySeat!); i++) await wait(30);
    assert.ok(a.room!.game!.actors.includes(g.mySeat!)); assert.equal(asked.length - before, 1, '한 수에 한 번만 생각한다');
  }
  assert.ok(asked.every((x) => x === 2));
  hub.disconnect?.(a.conn);
});
