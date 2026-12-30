import { computed, signal } from '@preact/signals';
import type { ChatLine, RoomListing, RoomView } from '../shared/protocol.ts';

export const connected = signal(false);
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
/** 테이블에서 집어 든 물건 */
export const held = signal<{ title: string; text: string } | null>(null);
/** 책장에 표시할 인원 */
export const shelfCount = signal(2);

// 게임별로 3D와 버튼이 함께 쓰는 값
export const yachtKeep = signal<boolean[]>([false, false, false, false, false]);
export const omokGhost = signal<number | null>(null);
export const sevenCard = signal<number | null>(null);
/** 주사위 굴림 등 연출이 끝날 때까지 true */
export const busy = signal(false);

let n = 0;
export function say(text: string) {
  const id = ++n;
  toast.value = { text, id };
  setTimeout(() => { if (toast.value?.id === id) toast.value = null; }, 3200);
}
