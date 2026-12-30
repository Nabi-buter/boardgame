import type { GameEngine } from '../engine.ts';
import { fence } from './fence.ts';
import { connect4, omok, reversi } from './grid.ts';
import { herd } from './herd.ts';
import { isle } from './isle.ts';
import { liar } from './liar.ts';
import { mine } from './mine.ts';
import { mutiny } from './mutiny.ts';
import { onecard } from './onecard.ts';
import { pearl } from './pearl.ts';
import { potion } from './potion.ts';
import { rail } from './rail.ts';
import { runs } from './runs.ts';
import { snack } from './snack.ts';
import { snakes } from './snakes.ts';
import { tour } from './tour.ts';
import { vault } from './vault.ts';
import { yacht } from './yacht.ts';
import { bell } from './bell.ts';
import { letter } from './letter.ts';
import { paper } from './paper.ts';
import { mosaic } from './mosaic.ts';
import { shapes } from './shapes.ts';
import { spot } from './spot.ts';
import { ice } from './ice.ts';
import { quest } from './quest.ts';

/** 새 게임을 추가하려면: 엔진을 만들어 여기에 넣고, catalog.ts에 설명을 적는다 */
export const ENGINES: Record<string, GameEngine> = { tour, runs, mutiny, isle, potion, rail, herd, vault, pearl, snack, mine, fence, bell, letter, paper, mosaic, shapes, spot, ice, quest, yacht, liar, onecard, snakes, omok, connect4, reversi };
