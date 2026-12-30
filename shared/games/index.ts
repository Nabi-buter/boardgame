import type { GameEngine } from '../engine.ts';
import { connect4, omok, reversi } from './grid.ts';
import { liar } from './liar.ts';
import { onecard } from './onecard.ts';
import { snakes } from './snakes.ts';
import { yacht } from './yacht.ts';

/** 새 게임을 추가하려면: 엔진을 만들어 여기에 넣고, catalog.ts에서 ready를 true로 바꾼다 */
export const ENGINES: Record<string, GameEngine> = { yacht, liar, onecard, snakes, omok, connect4, reversi };
