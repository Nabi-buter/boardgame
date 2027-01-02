/** 상자 인쇄면. 표지 그림은 art/ 폴더의 장면을 렌더링한 것이고, 여기서 인원·시간 표시와 책등, 뒷면을 앉힌다. */
import { CATALOG, LEVELS, rangeText } from '../../shared/catalog.ts';
import { image } from './assets.ts';
import { BODY, DISPLAY, INK, canvasTexture, fitText, wrapText } from './util.ts';
import type { Ctx } from './util.ts';

const W = 640, H = 875;
export const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
/** 책등과 옆면 바탕색 [위, 아래] */
const SPINE: Record<string, [string, string]> = {
  yacht: ['#1a4a8c', '#0a2450'], liar: ['#4a1560', '#1e0a30'], onecard: ['#c81e18', '#7a0a0c'], snakes: ['#1f8f58', '#0f4a2e'], omok: ['#b5742c', '#5a3010'], connect4: ['#f0a01a', '#c66a08'], reversi: ['#127a50', '#06341f'],
  tour: ['#1f6ab8', '#0c2f60'], runs: ['#17a0a8', '#0a5a68'], west: ['#b04a1c', '#4a1a0a'], isle: ['#2a9ac8', '#b8702a'], gems: ['#12604a', '#06281e'], rail: ['#2f9a6a', '#7a3018'], herd: ['#d8481c', '#7a180a'], vault: ['#2a3a60', '#0c1224'], pearl: ['#8a1828', '#2a060c'], snack: ['#c82a1c', '#6a100a'], mine: ['#2a1a5a', '#0e0824'], fence: ['#a8602a', '#4a2410'],
  bell: ['#1fae88', '#0a5a48'], letter: ['#9a1c4a', '#3a0a1e'], paper: ['#2a5ac8', '#10245a'], mosaic: ['#2a78c0', '#a85a2a'], shapes: ['#6a48d0', '#241454'], spot: ['#f0941c', '#b8421a'], ice: ['#4ab4e8', '#0f5a9a'], quest: ['#24386a', '#0c1430'],
  castle: ['#4a9a3a', '#1c4a20'], kaiju: ['#d8401c', '#4a0c1c'], coup: ['#5a1c4a', '#1c0818'], ruins: ['#8a6a1c', '#1c2414'], realm: ['#2a6ac8', '#10306a'], climb: ['#2a80d0', '#0f3a70'],
  ranks: ['#7a2a9a', '#2a0a3a'], colors: ['#e0281c', '#1c2a6a'], lobo: ['#e8601c', '#6a1408'], bugs: ['#7aa02c', '#2a3a10'], clue: ['#2a3a78', '#0c1230'], dig: ['#a8642c', '#3a1c0c'],
  chess: ['#2a3448', '#0c1018'], janggi: ['#1c6a44', '#0a2c1c'], baduk: ['#a87432', '#4a2c0c'], yut: ['#c8281c', '#1c3a8a'], flick: ['#e87a1c', '#8a300c'], blackjack: ['#1f8a54', '#07301c'], holdem: ['#2c4ab0', '#0a1236'], indian: ['#c83a80', '#4a0c3c'], seotda: ['#1c6a8a', '#0a2234'], hula: ['#f58a1c', '#b8480c'], domino: ['#2c8a94', '#0c3440'], nope: ['#1f8a8a', '#0f4a5c'], line: ['#4a3ac8', '#1c1460'], pirate: ['#2a2038', '#b8341c'], mancala: ['#2f8a46', '#134a24'], star: ['#c8387a', '#5a0c3c'], trek: ['#2a8ab0', '#0c3a5a'], slap: ['#f58a1c', '#b8340c'], sea: ['#1f5f98', '#0a2c4c'], seq: ['#1f56c0', '#0c2566'], gostop: ['#c8241c', '#5a080a'],
  thief: ['#8a1c30', '#2c0814'],
};
const info = (id: string) => CATALOG.find((g) => g.id === id)!;
const back = (c: Ctx, id: string, w: number, h: number) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, SPINE[id][0]); g.addColorStop(1, SPINE[id][1]); c.fillStyle = g; c.fillRect(0, 0, w, h); };
/** 가로 w에 맞춰 로고를 (x, y) 가운데에 놓는다 */
function logo(c: Ctx, id: string, x: number, y: number, w: number, maxH: number) { const i = image(`covers/${id}_logo`), k = Math.min(w / i.width, maxH / i.height); c.drawImage(i, x - (i.width * k) / 2, y - (i.height * k) / 2, i.width * k, i.height * k); }

function people(c: Ctx, x: number, y: number) { c.beginPath(); c.arc(x, y - 9, 6.5, 0, 7); c.fill(); c.beginPath(); c.arc(x, y + 11, 11.5, Math.PI, 0); c.fill(); }
function clock(c: Ctx, x: number, y: number) { c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.moveTo(x, y - 7); c.lineTo(x, y); c.lineTo(x + 5, y + 3); c.stroke(); }
/** 실제 상자처럼 아래쪽에 인원, 시간, 난이도를 작은 그림으로 */
function facts(c: Ctx, id: string, y: number, color = '#ffffff') {
  const g = info(id);
  c.fillStyle = c.strokeStyle = color; c.font = `700 25px ${BODY}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  people(c, 48, y); c.fillText(rangeText(g), 68, y + 1);
  const t = c.measureText(g.minutes).width, x = W / 2 - (t + 30) / 2;
  clock(c, x + 12, y); c.fillText(g.minutes, x + 34, y + 1);
  for (let i = 0; i < 5; i++) { c.globalAlpha = i < g.level ? 1 : 0.35; c.save(); c.translate(W - 142 + i * 25, y); c.rotate(0.12); c.beginPath(); c.roundRect(-9, -9, 18, 18, 4); c.fill(); c.restore(); }
  c.globalAlpha = 1;
}
const cache = new Map<string, ReturnType<typeof canvasTexture>>();
/** 다 본 상자의 큰 그림을 메모리에서 지운다 */
export const freeBox = (id: string) => { for (const k of 'cseb') { cache.get(k + id)?.dispose(); cache.delete(k + id); } };
const memo = (key: string, make: () => ReturnType<typeof canvasTexture>) => cache.get(key) ?? (cache.set(key, make()), cache.get(key)!);

export const coverTexture = (id: string) => memo('c' + id, () => canvasTexture(W, H, (c) => {
  c.drawImage(image(`covers/${id}`), 0, 0, W, H);
  facts(c, id, H - 44);
}));
export const spineTexture = (id: string) => memo('s' + id, () => canvasTexture(144, 864, (c, w, h) => {
  back(c, id, w, h);
  c.save(); c.translate(w / 2, 400); c.rotate(Math.PI / 2); logo(c, id, 0, 0, 640, 104); c.restore();
  c.fillStyle = '#ffffff'; people(c, w / 2, h - 86); c.font = `700 27px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(rangeText(info(id)), w / 2, h - 46);
}));
export const edgeTexture = (id: string) => memo('e' + id, () => canvasTexture(W, 144, (c, w, h) => { back(c, id, w, h); logo(c, id, w / 2, h / 2, 420, 96); }));
export const backTexture = (id: string) => memo('b' + id, () => canvasTexture(W, H, (c) => {
  const g = info(id), i = image(`covers/${id}`);
  back(c, id, W, H);
  c.save(); c.globalAlpha = 0.4; c.drawImage(i, 0, i.height * 0.3, i.width, i.height * 0.35, 0, 0, W, W * 0.35 * (i.height / i.width)); c.restore();
  logo(c, id, W / 2, 96, 420, 120);
  c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 26px ${BODY}`;
  let y = wrapText(c, g.blurb, W / 2, 200, 540, 37) + 4;
  const top = y;
  c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(36, top, W - 72, H - top - 92, 18); c.fill();
  c.textAlign = 'left'; c.fillStyle = '#d8281c'; fitText(c, '이렇게 해요', 300, 34); c.fillText('이렇게 해요', 62, top + 50);
  y = top + 92;
  c.font = `500 23px ${BODY}`;
  for (const [k, h] of g.how.entries()) {
    if (y > H - 170) break;
    c.fillStyle = SPINE[id][0]; c.beginPath(); c.arc(74, y - 8, 14, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = `700 18px ${BODY}`; c.fillText(String(k + 1), 74, y - 1.5);
    c.textAlign = 'left'; c.fillStyle = INK; c.font = `500 23px ${BODY}`; y = wrapText(c, h, 100, y, W - 166, 31) + 11;
  }
  facts(c, id, H - 46);
  c.textAlign = 'right'; c.globalAlpha = 0.9; c.font = `600 17px ${BODY}`; c.fillStyle = '#ffffff'; c.fillText(LEVELS[g.level], W - 34, H - 14);
}));
