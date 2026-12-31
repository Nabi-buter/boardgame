/** 모든 보드게임이 따르는 규격. 서버(Hub)만 State를 들고 있고, 각 플레이어에게는 view()로 가려진 정보만 보낸다. */
export type Rng = () => number;

export interface Result {
  /** 이긴 좌석. 비어 있으면 무승부 */
  winners: number[];
  /** 결과 화면에 좌석별로 보여줄 짧은 글 */
  notes?: string[];
}

/** AI 실력(0 쉬움, 1 보통, 2 어려움)과, 오래 생각해도 화면이 멈추지 않는지 */
export interface Think { level: number; free: boolean }

export interface GameEngine<S = any, A = any, V = any> {
  create(players: number, rng: Rng): S;
  /** 지금 행동할 수 있는 좌석 */
  actors(s: S): number[];
  /** 상태를 바꾼다. 규칙에 어긋나면 이유를 돌려주고 상태는 그대로 둔다. */
  act(s: S, seat: number, action: A, rng: Rng): string | null;
  /** seat이 null이면 관전자 */
  view(s: S, seat: number | null): V;
  /** AI도 사람과 똑같이 자기 view만 보고 둔다. how는 slow인 게임에만 쓴다 */
  bot(v: V, seat: number, rng: Rng, how?: Think): A;
  /** AI가 오래 생각하는 게임. 실력을 고를 수 있고, 되도록 화면과 따로 돌린다 */
  slow?: boolean;
  /** 여럿이 동시에 움직일 수 있을 때, 다음에 움직일 AI를 고른다. 없으면 맨 앞 AI */
  botSeat?(s: S, autos: number[], rng: Rng): number | undefined;
  result(s: S): Result | null;
  /** 직전 연출이 끝날 때까지 AI가 기다리는 시간(ms) */
  botDelay?(v: V): number;
}

export const die = (rng: Rng) => 1 + Math.floor(rng() * 6);
export const pick = <T>(a: readonly T[], rng: Rng): T => a[Math.floor(rng() * a.length)];
export function shuffle<T>(a: T[], rng: Rng): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const isInt = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
