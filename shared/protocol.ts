import type { Result } from './engine.ts';

export const MAX_PLAYERS = 8;
export type Phase = 'lobby' | 'select' | 'play';

export interface Member {
  id: string;
  name: string;
  bot: boolean;
  online: boolean;
  /** 진행 중에 들어와 이번 판은 구경만 하는 사람 */
  spectator: boolean;
  /** 말 색깔 번호 0~7 */
  color: number;
}
export interface RoomView {
  code: string;
  title: string;
  isPublic: boolean;
  phase: Phase;
  hostId: string;
  members: Member[];
  /** 게임 추천: gameId → 추천한 사람들 */
  suggestions: Record<string, string[]>;
  game: GameSnapshot | null;
  /** 방을 돌리는 쪽의 프로그램 버전. 손님과 다르면 새로고침을 권한다 */
  build?: string;
}
export interface GameSnapshot {
  id: string;
  /** 판마다 달라지는 번호 */
  session: number;
  /** 좌석 순서대로의 멤버 */
  seats: { id: string; name: string; color: number; bot: boolean }[];
  mySeat: number | null;
  actors: number[];
  view: any;
  result: Result | null;
  /** AI 실력. 고를 수 있는 게임에만 뜻이 있다 */
  level?: number;
}
export interface RoomListing { code: string; title: string; host: string; players: number; phase: Phase; game: string | null }
export interface ChatLine { id: number; from: string; color: number; text: string; system?: boolean }

export type ClientMsg =
  | { t: 'hello'; token: string; name: string }
  | { t: 'rename'; name: string }
  | { t: 'list' }
  | { t: 'create'; title: string; isPublic: boolean }
  | { t: 'join'; code: string }
  | { t: 'leave' }
  | { t: 'setPublic'; isPublic: boolean }
  | { t: 'addBot' }
  | { t: 'kick'; id: string }
  | { t: 'phase'; phase: 'lobby' | 'select' }
  | { t: 'suggest'; game: string }
  | { t: 'start'; game: string; players: string[]; /** AI 실력: 0 쉬움, 1 보통, 2 어려움 */ level?: number }
  | { t: 'act'; action: unknown }
  | { t: 'chat'; text: string };

export type ServerMsg =
  | { t: 'welcome'; id: string; inRoom: boolean }
  | { t: 'rooms'; rooms: RoomListing[] }
  | { t: 'room'; room: RoomView }
  | { t: 'left'; reason?: string }
  | { t: 'chat'; line: ChatLine }
  | { t: 'error'; text: string };
