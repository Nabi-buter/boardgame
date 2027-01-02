/** 게임마다 쓰는 3D 화면. 첫 화면이 뜬 뒤에 따로 받는다 */
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { BugsTable, ClueTable, ColorsTable, DigTable, LoboTable, RanksTable } from './korea.ts';
import { FenceTable, IsleTable, RailTable, TourTable } from './boards.ts';
import { HerdTable, WestTable, GemsTable, SnackTable } from './cards.ts';
import { LiarDiceView, YachtView } from './dice.ts';
import { Connect4View, OmokView, ReversiView } from './grid.ts';
import { OneCardTable } from './onecard.ts';
import { SnakesView } from './snakes.ts';
import { MineTable, PearlTable, RunsTable, VaultTable } from './tiles.ts';
import { BellTable, IceTable, LetterTable, MosaicTable, PaperTable, QuestTable, ShapesTable, SpotTable } from './party.ts';
import { CastleTable, ClimbTable, CoupTable, KaijuTable, RealmTable, RuinsTable } from './more.ts';
import { BadukView, ChessView, FlickView, JanggiView, ThiefTable, YutTable } from './classic.ts';
import { GostopTable, LineTable, MancalaTable, NopeTable, PirateTable, SeaTable, SeqTable, SlapTable, StarTable, TrekTable } from './famous.ts';
import { BlackjackTable, DominoTable, HoldemTable, HulaTable, IndianTable, SeotdaTable } from './casino.ts';
import type { GameView } from './view.ts';

export type Views = Record<string, new (s: GameSnapshot, send: (a: unknown) => void) => GameView>;
export const VIEWS: Views = {
  yacht: YachtView, liar: LiarDiceView, onecard: OneCardTable, snakes: SnakesView, omok: OmokView, connect4: Connect4View, reversi: ReversiView,
  tour: TourTable, runs: RunsTable, west: WestTable, isle: IsleTable, gems: GemsTable, rail: RailTable, herd: HerdTable, vault: VaultTable, pearl: PearlTable, snack: SnackTable, mine: MineTable, fence: FenceTable,
  bell: BellTable, letter: LetterTable, paper: PaperTable, mosaic: MosaicTable, shapes: ShapesTable, spot: SpotTable, ice: IceTable, quest: QuestTable,
  castle: CastleTable, kaiju: KaijuTable, coup: CoupTable, ruins: RuinsTable, realm: RealmTable, climb: ClimbTable,
  ranks: RanksTable, colors: ColorsTable, lobo: LoboTable, bugs: BugsTable, clue: ClueTable, dig: DigTable,
  chess: ChessView, janggi: JanggiView, baduk: BadukView, yut: YutTable, flick: FlickView, thief: ThiefTable,
  nope: NopeTable, line: LineTable, pirate: PirateTable, mancala: MancalaTable, star: StarTable, trek: TrekTable, slap: SlapTable, sea: SeaTable, seq: SeqTable, gostop: GostopTable,
  blackjack: BlackjackTable, holdem: HoldemTable, indian: IndianTable, seotda: SeotdaTable, hula: HulaTable, domino: DominoTable,
};
