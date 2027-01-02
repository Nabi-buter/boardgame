import { computed, signal } from '@preact/signals';
import type { ShelfSort } from '../shared/catalog.ts';
import type { ChatLine, RoomListing, RoomView } from '../shared/protocol.ts';

declare const __BUILD__: string;
export const BUILD = __BUILD__;
export const connected = signal(false);
/** 방장과 버전이 다르거나 화면을 그리지 못할 때 보여 줄 안내 */
export const trouble = signal('');
/** 코드로 방을 찾는 중 */
export const finding = signal('');
export const myId = signal('');
export const room = signal<RoomView | null>(null);
export const rooms = signal<RoomListing[] | null>(null);
export const chat = signal<ChatLine[]>([]);
export const toast = signal<{ text: string; id: number } | null>(null);

export const isHost = computed(() => !!room.value && room.value.hostId === myId.value);
export const me = computed(() => room.value?.members.find((m) => m.id === myId.value) ?? null);
export const game = computed(() => room.value?.game ?? null);
export const myTurn = computed(() => !!game.value && game.value.mySeat !== null && game.value.actors.includes(game.value.mySeat));

/** 책장에서 꺼내 보는 상자 */
export const openBox = signal<string | null>(null);
/** 책장에 표시할 인원 */
export const shelfCount = signal(2);
/** 책장이 여러 장일 때 보고 있는 장 */
export const shelfPage = signal(0);
export const SHELF = 25;
/** 책장에 꽂는 순서. 사람마다 따로 고른다 */
export const shelfSort = signal<ShelfSort>('popular');

// 게임별로 3D와 버튼이 함께 쓰는 값
export const yachtKeep = signal<boolean[]>([false, false, false, false, false]);
export const omokGhost = signal<number | null>(null);
export const sevenCard = signal<number | null>(null);
/** 새 게임들이 함께 쓰는 '고르는 중' 상태. 차례가 바뀌면 비워진다 */
export const sel = signal<any>(null);
/** 숫자 잇기 받침대 두 줄에 내가 놓은 순서 [윗줄, 아랫줄]. 없으면 색깔별 */
export const rack = signal<[number[], number[]] | null>(null);
/** 주사위 굴림 등 연출이 끝날 때까지 true */
export const busy = signal(false);
/** 결과 창을 띄울 때가 됐는지 */
export const resultReady = signal(false);

let n = 0;
export function say(text: string) {
  const id = ++n;
  toast.value = { text, id };
  setTimeout(() => { if (toast.value?.id === id) toast.value = null; }, 3200);
}
/** 방장이 고른 AI 실력: 0 쉬움, 1 보통, 2 어려움 */
export const aiLevel = signal(1);
