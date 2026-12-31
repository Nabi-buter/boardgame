/** 체스, 장기, 바둑 AI가 생각하는 곳. 화면과 따로 돌아서 오래 생각해도 끊기지 않는다 */
import type { GameEngine, Think } from '../shared/engine.ts';
import { baduk, useNet } from '../shared/games/baduk.ts';
import { chess } from '../shared/games/chess.ts';
import { GoNet } from '../shared/games/gonet.ts';
import { janggi } from '../shared/games/janggi.ts';

const GAMES: Record<string, GameEngine> = { chess, janggi, baduk };
export type Ask = { net: ArrayBuffer } | { id: number; game: string; view: unknown; seat: number; how: Think };
onmessage = (e: MessageEvent<Ask>) => {
  const q = e.data;
  if ('net' in q) { useNet(new GoNet(q.net)); return; }
  let move: unknown = null;
  try { move = GAMES[q.game].bot(q.view, q.seat, Math.random, q.how); } catch (err) { console.error(err); }
  postMessage({ id: q.id, move });
};
