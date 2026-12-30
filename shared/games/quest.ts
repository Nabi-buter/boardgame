/** 숲속 원정대: 토끼 편에 숨어든 늑대를 찾는 추리 게임 */
import type { GameEngine } from '../engine.ts';
import { shuffle } from '../engine.ts';

export type Side = 'owl' | 'rabbit' | 'wolf' | 'boss';
export const SIDE_NAME: Record<Side, string> = { owl: '예언자 앵무', rabbit: '토끼 대원', wolf: '늑대', boss: '두목 늑대' };
export const SIDE_ICON: Record<Side, string> = { owl: 'parrot', rabbit: 'rabbit', wolf: 'wolf', boss: 'boss' };
export const SIDE_GOAL: Record<Side, string> = { owl: '늑대가 누구인지 알아요. 들키지 않게 도우세요', rabbit: '원정을 세 번 성공시키세요', wolf: '원정을 세 번 망치세요. 같은 편이 보여요', boss: '원정을 망치거나, 마지막에 예언자를 찾아내세요' };
export const bad = (r: Side | null) => r === 'wolf' || r === 'boss';
const WOLVES: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3 };
export const TEAM: Record<number, number[]> = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5] };
/** 망치는 데 필요한 방해 수 */
export const needFail = (n: number, q: number) => (n >= 7 && q === 3 ? 2 : 1);
export interface QuestState { roles: Side[]; leader: number; quest: number; tries: number; phase: 'team' | 'vote' | 'go' | 'hunt' | 'done'; team: number[]; votes: (boolean | null)[]; cards: (boolean | null)[]; lastVotes: boolean[] | null; history: { team: number[]; fails: number; ok: boolean; by: number }[]; log: string[]; tick: number; winner: 'good' | 'bad' | null; hunted: number | null }
export interface QuestView extends Omit<QuestState, 'roles' | 'votes' | 'cards'> { roles: (Side | null)[]; voted: boolean[]; played: boolean[]; mine: boolean }
export type QuestAction = { t: 'team'; seats: number[] } | { t: 'vote'; yes: boolean } | { t: 'go'; ok: boolean } | { t: 'hunt'; seat: number };
const say = (s: QuestState, t: string) => { s.log = [...s.log.slice(-7), t]; };
/** 누가 수상한지. 실패한 원정에 간 사람일수록 높다 */
function doubt(v: QuestView, p: number) {
  const n = v.roles.length, d = Array(n).fill(0) as number[];
  for (const h of v.history) { const others = h.team.filter((x) => x !== p); for (const x of others) d[x] += h.ok ? -0.6 : (2.4 * h.fails) / others.length; if (!h.ok) d[h.by] += 0.5; }
  d[p] = -9; return d;
}
export const quest: GameEngine<QuestState, QuestAction, QuestView> = {
  create(n, rng) { const w = WOLVES[n]; return { roles: shuffle<Side>(['owl', 'boss', ...Array(w - 1).fill('wolf'), ...Array(n - w - 1).fill('rabbit')], rng), leader: 0, quest: 0, tries: 0, phase: 'team', team: [], votes: Array(n).fill(null), cards: Array(n).fill(null), lastVotes: null, history: [], log: [], tick: 0, winner: null, hunted: null }; },
  actors(s) { if (s.phase === 'done') return []; if (s.phase === 'team') return [s.leader]; if (s.phase === 'hunt') return [s.roles.indexOf('boss')]; if (s.phase === 'vote') return s.votes.flatMap((v, i) => (v === null ? [i] : [])); return s.team.filter((i) => s.cards[i] === null); },
  act(s, p, a) {
    const n = s.roles.length, end = (w: 'good' | 'bad') => { s.winner = w; s.phase = 'done'; };
    if (s.phase === 'team') {
      if (a.t !== 'team' || !Array.isArray(a.seats) || new Set(a.seats).size !== a.seats.length || a.seats.length !== TEAM[n][s.quest] || !a.seats.every((x) => Number.isInteger(x) && x >= 0 && x < n)) return `대원 ${TEAM[n][s.quest]}명을 골라 주세요.`;
      s.team = [...a.seats].sort((x, y) => x - y); s.votes.fill(null); s.phase = 'vote'; say(s, `{${p}} 대원을 골랐어요: ${s.team.map((x) => `{${x}}`).join(', ')}`);
    } else if (s.phase === 'vote') {
      if (a.t !== 'vote' || typeof a.yes !== 'boolean') return '찬성이나 반대를 골라 주세요.';
      s.votes[p] = a.yes;
      if (s.votes.every((v) => v !== null)) {
        const yes = s.votes.filter(Boolean).length; s.lastVotes = s.votes as boolean[]; s.votes = Array(n).fill(null);
        if (yes * 2 > n) { s.phase = 'go'; s.cards.fill(null); s.tries = 0; say(s, `찬성 ${yes}, 반대 ${n - yes}. 원정을 떠나요!`); }
        else { s.tries++; say(s, `찬성 ${yes}, 반대 ${n - yes}. 부결됐어요. (${s.tries}/5)`); s.leader = (s.leader + 1) % n; s.phase = 'team'; s.team = []; if (s.tries >= 5) { say(s, '다섯 번 연속 부결! 늑대들이 숲을 차지했어요.'); end('bad'); } }
      }
    } else if (s.phase === 'go') {
      if (a.t !== 'go' || typeof a.ok !== 'boolean') return '카드를 골라 주세요.';
      if (!a.ok && !bad(s.roles[p])) return '토끼 편은 방해할 수 없어요.';
      s.cards[p] = a.ok;
      if (s.team.every((i) => s.cards[i] !== null)) {
        const fails = s.team.filter((i) => s.cards[i] === false).length, ok = fails < needFail(n, s.quest); s.history.push({ team: s.team, fails, ok, by: s.leader }); say(s, `${s.quest + 1}번째 원정 ${ok ? '성공!' : '실패!'} (방해 ${fails}장)`);
        s.quest++; s.leader = (s.leader + 1) % n; s.team = []; s.lastVotes = null; s.cards.fill(null); s.phase = 'team';
        if (s.history.filter((h) => h.ok).length === 3) { s.phase = 'hunt'; say(s, '세 번 성공! 두목 늑대가 마지막으로 예언자를 찾아요.'); } else if (s.history.filter((h) => !h.ok).length === 3) end('bad');
      }
    } else {
      if (a.t !== 'hunt' || !Number.isInteger(a.seat) || !s.roles[a.seat] || bad(s.roles[a.seat])) return '예언자로 의심되는 사람을 골라 주세요.';
      s.hunted = a.seat; const hit = s.roles[a.seat] === 'owl'; say(s, `두목 늑대가 {${a.seat}}을(를) 지목했어요. ${hit ? '예언자가 맞았어요!' : '예언자가 아니었어요!'}`); end(hit ? 'bad' : 'good');
    }
    s.tick++;
    return null;
  },
  view({ roles, votes, cards, ...s }, seat) { const me = seat === null ? null : roles[seat], sees = me === 'owl' || bad(me); return { ...s, roles: roles.map((r, i) => (s.winner || i === seat || (s.phase === 'hunt' && bad(r)) ? r : sees && bad(r) ? (bad(me) ? r : 'wolf') : null)), voted: votes.map((v) => v !== null), played: cards.map((v) => v !== null), mine: seat !== null && (s.phase === 'vote' ? votes[seat] !== null : cards[seat] !== null) }; },
  bot(v, p, rng) {
    const me = v.roles[p]!, n = v.roles.length, size = TEAM[n][v.quest], d = doubt(v, p), wolves = v.roles.flatMap((r, i) => (bad(r) ? [i] : []));
    if (v.phase === 'team') {
      const rank = v.roles.map((_, i) => i).filter((i) => i !== p).sort((a, b) => d[a] - d[b] + (rng() - 0.5) * 1.2);
      const pool = me === 'owl' ? [...rank.filter((i) => !wolves.includes(i)), ...rank.filter((i) => wolves.includes(i))] : bad(me) ? rank.filter((i) => !wolves.includes(i)) : rank;
      return { t: 'team', seats: [p, ...pool, ...rank.filter((i) => !pool.includes(i))].slice(0, size) };
    }
    if (v.phase === 'vote') {
      if (v.tries >= 4) return { t: 'vote', yes: !bad(me) };
      const inside = v.team.filter((i) => wolves.includes(i)).length;
      if (bad(me)) return { t: 'vote', yes: inside >= needFail(n, v.quest) ? rng() < 0.9 : rng() < 0.3 };
      if (me === 'owl') return { t: 'vote', yes: inside === 0 || (inside < needFail(n, v.quest) && rng() < 0.5) || (v.quest === 0 && rng() < 0.5) };
      const worst = v.team.reduce((a, i) => a + Math.max(0, d[i]), 0); return { t: 'vote', yes: v.quest === 0 ? rng() < 0.8 : worst < 0.9 + rng() * 0.8 };
    }
    if (v.phase === 'go') { if (!bad(me)) return { t: 'go', ok: true }; const lost = v.history.filter((h) => !h.ok).length, won = v.history.filter((h) => h.ok).length; return { t: 'go', ok: !(lost === 2 || won === 2 || needFail(n, v.quest) > 1 || rng() < (v.quest === 0 ? 0.45 : 0.8)) }; }
    // 늑대가 낀 원정에 가지 않은 사람, 실패한 원정과 거리가 먼 사람이 예언자일 가능성이 높다
    const good = v.roles.flatMap((r, i) => (bad(r) ? [] : [i])), sc = (i: number) => v.history.reduce((a, h) => a + (h.team.includes(i) ? (h.ok ? 0.5 : -0.8) : 0) + (h.by === i ? (h.ok ? 1 : -1) : 0), 0) + rng() * 1.5;
    return { t: 'hunt', seat: good.map((i) => [sc(i), i]).sort((a, b) => b[0] - a[0])[0][1] };
  },
  result(s) { if (!s.winner) return null; return { winners: s.roles.flatMap((r, i) => (bad(r) === (s.winner === 'bad') ? [i] : [])), notes: s.roles.map((r) => SIDE_NAME[r]) }; },
  botDelay: (v) => (v.phase === 'vote' ? (v.voted.some(Boolean) ? 350 : 2600) : v.phase === 'go' ? 900 : v.phase === 'hunt' ? 4000 : 3000),
};
