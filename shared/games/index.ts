import type { GameEngine } from '../engine.ts';
import { fence } from './fence.ts';
import { connect4, omok, reversi } from './grid.ts';
import { herd } from './herd.ts';
import { isle } from './isle.ts';
import { liar } from './liar.ts';
import { mine } from './mine.ts';
import { west } from './west.ts';
import { onecard } from './onecard.ts';
import { pearl } from './pearl.ts';
import { gems } from './gems.ts';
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
import { castle } from './castle.ts';
import { kaiju } from './kaiju.ts';
import { coup } from './coup.ts';
import { ruins } from './ruins.ts';
import { realm } from './realm.ts';
import { climb } from './climb.ts';
import { ranks } from './ranks.ts';
import { colors } from './colors.ts';
import { lobo } from './lobo.ts';
import { bugs } from './bugs.ts';
import { clue } from './clue.ts';
import { dig } from './dig.ts';

import { logged, sayGrid, sayLiar, sayOneCard, saySnakes, sayYacht } from './logged.ts';

/** 새 게임을 추가하려면: 엔진을 만들어 여기에 넣고, catalog.ts에 설명을 적는다 */
export const ENGINES: Record<string, GameEngine> = { tour, runs, west, isle, gems, rail, herd, vault, pearl, snack, mine, fence, bell, letter, paper, mosaic, shapes, spot, ice, quest, castle, kaiju, coup, ruins, realm, climb, ranks, colors, lobo, bugs, clue, dig, 
  yacht: logged(yacht, sayYacht), liar: logged(liar, sayLiar), onecard: logged(onecard, sayOneCard), snakes: logged(snakes, saySnakes), omok: logged(omok, sayGrid('omok')), connect4: logged(connect4, sayGrid('connect4')), reversi: logged(reversi, sayGrid('reversi')) };
