/**
 * 방과 게임 진행을 모두 맡는 곳. 통신 방식을 모르기 때문에
 * 실제 서버(WebSocket)와 브라우저 안 체험판이 같은 코드를 쓴다.
 */
import { fits, gameInfo } from './catalog.ts';
import type { GameEngine, Rng } from './engine.ts';
import { shuffle } from './engine.ts';
import type { Think } from './engine.ts';
import { ENGINES } from './games/index.ts';
import { MAX_PLAYERS } from './protocol.ts';
import type { ClientMsg, Member, RoomListing, RoomView, ServerMsg } from './protocol.ts';

const BOT_NAMES = ['보리', '두부', '감자', '모카', '콩떡', '단추', '호두', '만두', '참깨', '율무', '까치', '밤톨'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_SPECTATORS = 12;
/** 연결이 끊긴 사람의 자리를 비워 두는 시간 */
const GRACE = 150_000;
/** 끊긴 사람 차례에 AI가 대신 두기까지 */
const AWAY_TURN = 12_000;
/** AI가 이만큼 잇따라 두지 못하면 그 판은 접는다 */
const GIVE_UP = 6;

interface User { id: string; token: string; name: string; conn: Conn | null; room: Room | null; drop?: Timer }
interface Room {
  code: string; title: string; isPublic: boolean; phase: RoomView['phase']; hostId: string;
  members: Member[]; suggestions: Record<string, string[]>;
  game: { id: string; session: number; engine: GameEngine; state: any; seats: { id: string; name: string; color: number; bot: boolean }[]; level?: number; fails?: number; /** 둔 수. 생각해 둔 수가 아직 맞는지 본다 */ step?: number; thought?: { step: number; seat: number; move: Promise<unknown> } } | null;
  timer?: Timer;
  /** 차례를 다시 살핀 횟수. 늦게 끝난 생각을 버릴 때 쓴다 */
  turn?: number;
}
type Timer = ReturnType<typeof setTimeout>;
export interface Conn { send(m: ServerMsg): void; user: User | null }

/** 판의 상태를 모든 자리에서 읽을 수 있는지, 다음에 둘 사람이 있는지 살핀다 */
function check(g: NonNullable<Room['game']>) {
  if (!g.engine.result(g.state) && !g.engine.actors(g.state).length) throw new Error('다음에 둘 사람이 없음');
  for (let i = -1; i < g.seats.length; i++) g.engine.view(g.state, i < 0 ? null : i);
}

const clean = (s: unknown, max: number) =>
  (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max);

export class Hub {
  private users = new Map<string, User>();
  readonly rooms = new Map<string, Room>();
  private seq = 1;
  /** 방이 바뀔 때마다 불린다. 방장 브라우저가 상태를 적어 둘 때 쓴다 */
  onChange?: () => void;
  build?: string;
  /** 오래 생각하는 AI를 화면과 따로 돌리는 곳. 못 하면 null을 준다 */
  brain?: (game: string, view: unknown, seat: number, how: Think) => Promise<unknown>;
  constructor(private rng: Rng = Math.random, private speed = 1) {}

  connect(send: (m: ServerMsg) => void): Conn { return { send, user: null }; }

  /** 새로고침해도 이어 갈 수 있게 방 하나를 통째로 적는다 */
  save(code: string) {
    const r = this.rooms.get(code);
    if (!r) return null;
    const { timer: _, game: g, ...room } = r;
    return { seq: this.seq, room, game: g && { id: g.id, session: g.session, state: g.state, seats: g.seats, level: g.level }, users: [...this.users.values()].filter((u) => u.room === r).map(({ id, token, name }) => ({ id, token, name })) };
  }
  restore(s: NonNullable<ReturnType<Hub['save']>>, host: Conn) {
    const room: Room = { ...s.room, game: s.game && { ...s.game, engine: ENGINES[s.game.id] } };
    // 그사이 게임이 새 버전으로 바뀌어 적어 둔 판을 읽을 수 없으면 판만 접고 방은 살린다
    try { if (room.game) check(room.game); } catch { room.game = null; room.phase = 'select'; for (const m of room.members) m.spectator = false; }
    this.seq = s.seq;
    this.rooms.set(room.code, room);
    for (const u of s.users) {
      const user: User = { ...u, conn: null, room };
      this.users.set(u.token, user);
      const m = this.member(user)!;
      m.online = false;
      user.drop = this.later(() => { this.leave(user); this.users.delete(u.token); }, GRACE);
    }
    this.hello(host, s.users.find((u) => u.id === room.hostId)!.token, '');
  }
  close() { for (const r of this.rooms.values()) clearTimeout(r.timer); for (const u of this.users.values()) clearTimeout(u.drop); this.rooms.clear(); this.users.clear(); this.onChange = undefined; }

  disconnect(conn: Conn) {
    const u = conn.user;
    if (!u || u.conn !== conn) return;
    u.conn = null;
    const m = this.member(u);
    if (m) { m.online = false; this.sync(u.room!); }
    u.drop = this.later(() => { this.leave(u); this.users.delete(u.token); }, GRACE);
  }

  handle(conn: Conn, msg: ClientMsg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'hello') return this.hello(conn, msg.token, msg.name);
    const u = conn.user;
    if (!u) return;
    const err = this.dispatch(u, msg);
    if (err) conn.send({ t: 'error', text: err });
  }

  private hello(conn: Conn, token: unknown, name: unknown) {
    if (typeof token !== 'string' || token.length < 16 || token.length > 64 || conn.user) return;
    let u = this.users.get(token);
    if (!u) {
      u = { id: 'u' + this.seq++, token, name: '', conn: null, room: null };
      this.users.set(token, u);
    }
    clearTimeout(u.drop);
    if (u.conn) u.conn.user = null;
    u.conn = conn;
    conn.user = u;
    if (!u.room) u.name = clean(name, 10) || '손님';
    conn.send({ t: 'welcome', id: u.id, inRoom: !!u.room });
    const m = this.member(u);
    if (m) { m.online = true; this.sync(u.room!); }
  }

  private dispatch(u: User, msg: ClientMsg): string | void {
    if (msg.t === 'list') { u.conn?.send({ t: 'rooms', rooms: this.listing() }); return; }
    if (msg.t === 'rename') {
      if (u.room) return '방 안에서는 이름을 바꿀 수 없어요.';
      u.name = clean(msg.name, 10) || '손님';
      return;
    }
    if (msg.t === 'create') {
      if (u.room) this.leave(u);
      return this.create(u, clean(msg.title, 20), !!msg.isPublic);
    }
    if (msg.t === 'join') return this.join(u, clean(msg.code, 8).toUpperCase());

    const room = u.room;
    if (!room) return '방에 들어가 있지 않아요.';
    const host = room.hostId === u.id;
    switch (msg.t) {
      case 'leave': this.leave(u); u.conn?.send({ t: 'left' }); return;
      case 'chat': {
        const text = clean(msg.text, 120), m = this.member(u);
        if (text && m) this.chat(room, m.name, m.color, text);
        return;
      }
      case 'suggest': {
        if (room.phase !== 'select') return;
        if (host) return '방장은 바로 고를 수 있어요.';
        if (this.member(u)?.spectator) return '구경 중에는 추천할 수 없어요. 다음 판부터 함께해요.';
        const g = typeof msg.game === 'string' ? gameInfo(msg.game) : undefined;
        if (!g) return '없는 게임이에요.';
        const list = room.suggestions[g.id] ?? [], had = list.includes(u.id);
        // 한 사람당 추천은 하나. 다시 누르면 취소
        for (const k of Object.keys(room.suggestions)) {
          room.suggestions[k] = room.suggestions[k].filter((x) => x !== u.id);
          if (!room.suggestions[k].length) delete room.suggestions[k];
        }
        if (!had) room.suggestions[g.id] = [...(room.suggestions[g.id] ?? []), u.id];
        return this.sync(room);
      }
      case 'act': return this.act(room, u, msg.action);
    }
    if (!host) return '방장만 할 수 있어요.';
    switch (msg.t) {
      case 'setPublic': room.isPublic = !!msg.isPublic; return this.sync(room);
      case 'addBot': {
        if (room.phase === 'play') return '게임 중에는 AI를 추가할 수 없어요.';
        if (this.players(room).length >= MAX_PLAYERS) return `최대 ${MAX_PLAYERS}명까지예요.`;
        const used = new Set(room.members.map((m) => m.name));
        const name = shuffle(BOT_NAMES.map((n) => `AI ${n}`).filter((n) => !used.has(n)), this.rng)[0];
        room.members.push({ id: 'b' + this.seq++, name, bot: true, online: true, spectator: false, color: this.freeColor(room) });
        return this.sync(room);
      }
      case 'kick': {
        if (room.phase === 'play') return '게임이 끝난 뒤에 내보낼 수 있어요.';
        const m = room.members.find((x) => x.id === msg.id);
        if (!m || m.id === u.id) return;
        const target = [...this.users.values()].find((x) => x.id === m.id);
        if (target) { this.leave(target); target.conn?.send({ t: 'left', reason: '방장이 내보냈어요.' }); }
        else { this.remove(room, m.id); this.sync(room); }
        return;
      }
      case 'phase': {
        if (msg.phase !== 'lobby' && msg.phase !== 'select') return;
        if (msg.phase === 'select' && room.phase === 'lobby' && this.players(room).length < 2) return '2명부터 시작할 수 있어요. 친구를 부르거나 AI를 추가해 주세요.';
        // 고르는 중에 들어와 구경하던 사람도 대기실로 돌아가면 함께 앉는다
        if (room.game || msg.phase === 'lobby') this.endGame(room);
        room.phase = msg.phase;
        return this.sync(room);
      }
      case 'start': return this.start(room, msg.game, msg.players, msg.level);
    }
  }

  // ── 방 ─────────────────────────────────────
  listing(): RoomListing[] {
    return [...this.rooms.values()].filter((r) => r.isPublic).slice(-50).reverse().map((r) => ({
      code: r.code, title: r.title, phase: r.phase, players: this.players(r).length,
      host: r.members.find((m) => m.id === r.hostId)?.name ?? '', game: r.game ? gameInfo(r.game.id)!.name : null,
    }));
  }
  private create(u: User, title: string, isPublic: boolean) {
    let code: string;
    do code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(this.rng() * CODE_CHARS.length)]).join(''); while (this.rooms.has(code));
    const room: Room = { code, title: title || `${u.name}의 방`, isPublic, phase: 'lobby', hostId: u.id, members: [], suggestions: {}, game: null };
    this.rooms.set(code, room);
    this.enter(room, u);
  }
  private join(u: User, code: string): string | void {
    const room = this.rooms.get(code);
    if (!room) return '그 코드의 방을 찾을 수 없어요.';
    if (u.room === room) return this.sync(room);
    if (room.phase === 'lobby' && this.players(room).length >= MAX_PLAYERS) return '방이 가득 찼어요.';
    if (room.members.filter((m) => m.spectator).length >= MAX_SPECTATORS) return '구경하는 사람까지 가득 찼어요.';
    if (u.room) this.leave(u);
    this.enter(room, u);
  }
  private enter(room: Room, u: User) {
    // 같은 이름이면 뒤에 숫자를 붙인다
    let name = u.name;
    for (let k = 2; room.members.some((m) => m.name === name); k++) name = `${u.name}${k}`;
    room.members.push({ id: u.id, name, bot: false, online: true, spectator: room.phase !== 'lobby', color: this.freeColor(room) });
    u.room = room;
    this.sync(room);
    this.chat(room, '', 0, `${name}님이 들어왔어요.`, true);
  }
  private leave(u: User) {
    const room = u.room;
    if (!room) return;
    u.room = null;
    const m = room.members.find((x) => x.id === u.id);
    this.remove(room, u.id);
    if (!room.members.some((x) => !x.bot)) {
      clearTimeout(room.timer);
      this.rooms.delete(room.code);
      return;
    }
    if (room.hostId === u.id) {
      const humans = room.members.filter((x) => !x.bot);
      const next = humans.find((x) => x.online && !x.spectator) ?? humans.find((x) => x.online) ?? humans[0];
      room.hostId = next.id;
      this.chat(room, '', 0, `${next.name}님이 새 방장이에요.`, true);
    }
    if (m) this.chat(room, '', 0, `${m.name}님이 나갔어요.`, true);
    this.sync(room);
  }
  private remove(room: Room, id: string) {
    room.members = room.members.filter((m) => m.id !== id);
    for (const k of Object.keys(room.suggestions)) {
      room.suggestions[k] = room.suggestions[k].filter((x) => x !== id);
      if (!room.suggestions[k].length) delete room.suggestions[k];
    }
    // 게임 중에 나간 자리는 AI가 이어받는다
    const seat = room.game?.seats.find((s) => s.id === id);
    if (seat) { seat.bot = true; seat.id = 'b' + this.seq++; }
  }
  private players = (r: Room) => r.members.filter((m) => !m.spectator);
  private member = (u: User) => u.room?.members.find((m) => m.id === u.id);
  private freeColor(r: Room) {
    const used = new Set(r.members.map((m) => m.color));
    for (let c = 0; c < MAX_PLAYERS; c++) if (!used.has(c)) return c;
    return r.members.length % MAX_PLAYERS;
  }

  // ── 게임 ────────────────────────────────────
  private start(room: Room, gameId: string, ids: string[], level?: number): string | void {
    if (room.phase === 'lobby') return '먼저 게임 고르기로 넘어가 주세요.';
    if (room.phase === 'play' && room.game && !room.game.engine.result(room.game.state)) return '아직 게임이 진행 중이에요.';
    const info = typeof gameId === 'string' ? gameInfo(gameId) : undefined;
    if (!info || !Object.hasOwn(ENGINES, gameId)) return '없는 게임이에요.';
    if (!Array.isArray(ids)) return '잘못된 요청이에요.';
    const again = room.phase === 'play';
    if (again) this.endGame(room);
    const seated = this.players(room).filter((m) => ids.includes(m.id));
    if (!fits(info, seated.length)) {
      room.phase = 'select';
      this.sync(room);
      return `${info.name}에 맞는 인원이 아니에요. (${info.min}~${info.max}명)`;
    }
    const order = shuffle([...seated], this.rng);
    const engine = ENGINES[gameId];
    room.game = {
      id: gameId, session: this.seq++, engine, state: engine.create(order.length, this.rng),
      seats: order.map(({ id, name, color, bot }) => ({ id, name, color, bot })), level: level === 0 || level === 2 ? level : 1,
    };
    room.phase = 'play';
    room.suggestions = {};
    this.sync(room);
  }
  private endGame(room: Room) {
    clearTimeout(room.timer);
    room.game = null;
    // 구경하던 사람이 다음 판부터 참가. 자리가 없으면 AI가 비켜 준다
    for (const m of room.members.filter((x) => x.spectator)) {
      if (this.players(room).length >= MAX_PLAYERS) {
        const bot = room.members.find((x) => x.bot);
        if (!bot) break;
        this.remove(room, bot.id);
      }
      m.spectator = false;
    }
    // 색이 겹치면 정리
    const seen = new Set<number>();
    for (const m of this.players(room)) {
      if (seen.has(m.color)) m.color = [0, 1, 2, 3, 4, 5, 6, 7].find((c) => !this.players(room).some((x) => x.color === c)) ?? m.color;
      seen.add(m.color);
    }
  }
  private act(room: Room, u: User, action: unknown): string | void {
    const g = room.game;
    if (!g) return;
    const seat = g.seats.findIndex((s) => s.id === u.id);
    if (seat < 0) return '구경 중에는 둘 수 없어요.';
    if (!g.engine.actors(g.state).includes(seat)) return '아직 내 차례가 아니에요.';
    if (!action || typeof action !== 'object') return '잘못된 요청이에요.';
    const err = this.move(g, seat, () => action);
    if (err) return err;
    this.sync(room);
  }
  /** 한 수를 둔다. 게임 코드에서 오류가 나면 두기 전으로 되돌려 방과 판이 망가지지 않게 한다 */
  private move(g: NonNullable<Room['game']>, seat: number, pick: () => unknown): string | null {
    const before = structuredClone(g.state);
    try {
      const err = g.engine.act(g.state, seat, pick(), this.rng);
      if (err) return err;
      check(g);
      g.step = (g.step ?? 0) + 1;
      return null;
    } catch (e) {
      console.error(`게임 처리 오류 (${g.id})`, e);
      g.state = before;
      return '지금은 그렇게 할 수 없어요. 다시 골라 주세요.';
    }
  }
  /** 더 이어 갈 수 없는 판을 접고 게임 고르기로 돌아간다. 방은 그대로 남는다 */
  private abandon(room: Room) {
    const name = gameInfo(room.game!.id)?.name ?? '게임';
    this.endGame(room);
    room.phase = 'select';
    this.chat(room, '', 0, `${name}에 문제가 생겨 판을 접었어요. 다시 골라 주세요.`, true);
    this.sync(room);
  }
  /** 다음 차례가 AI(또는 자리를 비운 사람)라면 잠시 뒤 대신 둔다 */
  private schedule(room: Room) {
    clearTimeout(room.timer);
    const turn = room.turn = (room.turn ?? 0) + 1;
    const g = room.game;
    if (!g) return;
    const isAuto = (seat: number) => g.seats[seat].bot || !room.members.find((m) => m.id === g.seats[seat].id)?.online;
    // 동시에 고르는 게임에서는 자리를 비운 사람보다 AI가 먼저 둔다
    const all = g.engine.actors(g.state).filter(isAuto), bots = all.filter((i) => g.seats[i].bot), autos = bots.length ? bots : all, seat = g.engine.botSeat && autos.length ? g.engine.botSeat(g.state, autos, this.rng) : autos[0];
    if (seat === undefined) return;
    const view = g.engine.view(g.state, seat);
    const wait = Math.max(g.engine.botDelay?.(view) ?? 1000, g.seats[seat].bot ? 0 : AWAY_TURN);
    const step = g.step, how = { level: g.level ?? 1, free: false };
    // 오래 생각하는 게임은 기다리는 동안 미리 생각해 둔다. 채팅처럼 판과 상관없는 일로는 다시 생각하지 않는다
    if (g.engine.slow && this.brain && (g.thought?.step !== (step ?? 0) || g.thought.seat !== seat)) g.thought = { step: step ?? 0, seat, move: this.brain(g.id, view, seat, { ...how, free: true }).catch(() => null) };
    room.timer = this.later(async () => {
      let ready: unknown = null;
      if (g.engine.slow && g.thought && g.thought.step === (step ?? 0) && g.thought.seat === seat) { ready = await g.thought.move; if (room.game !== g || g.step !== step || room.turn !== turn) return; }
      if (room.game !== g) return;
      // 따로 생각한 수가 어긋나면 그 자리에서 기본 AI가 대신 둔다
      let err = ready ? this.move(g, seat, () => ready) : 'none';
      if (err) err = this.move(g, seat, () => g.engine.bot(g.engine.view(g.state, seat), seat, this.rng, how));
      if (!err) { g.fails = 0; return this.sync(room); }
      // 한 번 어긋났다고 판이 멈추지 않게 잠시 뒤 다시 고른다
      console.error(`AI가 둘 수 없는 수를 골랐습니다 (${g.id}): ${err}`);
      g.fails = (g.fails ?? 0) + 1;
      if (g.fails >= GIVE_UP) return this.abandon(room);
      this.schedule(room);
    }, wait);
  }

  // ── 보내기 ───────────────────────────────────
  private sync(room: Room) {
    this.schedule(room);
    this.onChange?.();
    const g = room.game;
    for (const u of this.users.values()) {
      if (u.room !== room || !u.conn) continue;
      const i = g ? g.seats.findIndex((s) => s.id === u.id) : -1;
      const mySeat = i < 0 ? null : i;
      u.conn.send({
        t: 'room',
        room: {
          code: room.code, title: room.title, isPublic: room.isPublic, phase: room.phase, hostId: room.hostId,
          members: room.members, suggestions: room.suggestions, build: this.build,
          game: g && {
            id: g.id, session: g.session, seats: g.seats, mySeat, actors: g.engine.actors(g.state),
            view: g.engine.view(g.state, mySeat), result: g.engine.result(g.state), level: g.level,
          },
        },
      });
    }
  }
  private chat(room: Room, from: string, color: number, text: string, system = false) {
    const line = { id: this.seq++, from, color, text, system };
    for (const u of this.users.values()) if (u.room === room) u.conn?.send({ t: 'chat', line });
  }
  private later(fn: () => void, ms: number): Timer {
    const t = setTimeout(fn, ms * this.speed);
    (t as { unref?: () => void }).unref?.();
    return t;
  }
}
