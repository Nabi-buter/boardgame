/** 상자 표지 그림. 모두 이 프로젝트를 위해 직접 그린 원본이다. */
import { CATALOG, LEVELS, rangeText } from '../../shared/catalog.ts';
import type { GameInfo } from '../../shared/catalog.ts';
import { BODY, DISPLAY, INK, canvasTexture, fitText, wrapText } from './util.ts';
import type { Ctx } from './util.ts';

const W = 512, H = 700;
const RED = '#e4483b', BLUE = '#2456c4', YEL = '#f6bd2b', WHITE = '#fffdf6', GREEN = '#1f8a5b';

const disc = (c: Ctx, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const poly = (c: Ctx, fill: string, ...p: number[]) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const at = (c: Ctx, x: number, y: number, rot: number, fn: () => void) => { c.save(); c.translate(x, y); c.rotate(rot); fn(); c.restore(); };
const shade = (c: Ctx, x: number, y: number, rx: number, ry: number) => { c.fillStyle = 'rgba(10,18,40,.28)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };

export const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
function dieFace(c: Ctx, x: number, y: number, s: number, rot: number, v: number, fill = WHITE, pip = INK) {
  at(c, x, y, rot, () => {
    rr(c, -s / 2 + s * 0.07, -s / 2 + s * 0.09, s, s, s * 0.18, 'rgba(10,18,40,.3)');
    rr(c, -s / 2, -s / 2, s, s, s * 0.18, fill);
    for (const [px, py] of PIPS[v]) disc(c, px * s * 0.27, py * s * 0.27, s * 0.1, v === 1 ? RED : pip);
  });
}
function cardShape(c: Ctx, x: number, y: number, w: number, rot: number, label: string, suit: string, fill = WHITE) {
  const h = w * 1.4, red = suit === '♥' || suit === '♦';
  at(c, x, y, rot, () => {
    rr(c, -w / 2 + 7, -h / 2 + 9, w, h, w * 0.1, 'rgba(10,18,40,.3)');
    rr(c, -w / 2, -h / 2, w, h, w * 0.1, fill);
    c.fillStyle = red ? RED : INK; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${w * 0.3}px ${DISPLAY}`; c.fillText(label, -w * 0.32, -h * 0.36);
    c.font = `${w * 0.62}px ${BODY}`; c.fillText(suit, 0, h * 0.06);
  });
}
const face = (c: Ctx, x: number, y: number, r: number, skin: string, look: number, smile: number) => {
  disc(c, x, y, r, skin);
  for (const k of [-1, 1]) { disc(c, x + k * r * 0.36, y - r * 0.1, r * 0.2, WHITE); disc(c, x + k * r * 0.36 + look * r * 0.08, y - r * 0.08, r * 0.1, INK); }
  c.strokeStyle = INK; c.lineWidth = r * 0.08; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - r * 0.3, y + r * 0.42); c.quadraticCurveTo(x, y + r * (0.42 + smile), x + r * 0.3, y + r * 0.42); c.stroke();
};
const pawn = (c: Ctx, x: number, y: number, s: number, col: string) => {
  shade(c, x + s * 0.1, y, s * 0.62, s * 0.16);
  c.fillStyle = col; c.beginPath();
  c.moveTo(x - s * 0.5, y); c.quadraticCurveTo(x - s * 0.12, y - s * 0.4, x - s * 0.18, y - s * 1.0);
  c.lineTo(x + s * 0.18, y - s * 1.0); c.quadraticCurveTo(x + s * 0.12, y - s * 0.4, x + s * 0.5, y); c.fill();
  disc(c, x, y - s * 1.2, s * 0.34, col); disc(c, x - s * 0.1, y - s * 1.3, s * 0.09, 'rgba(255,255,255,.6)');
};

interface Cover { bg: string; ink: string; spine: string; low?: boolean; art(c: Ctx): void }
export const COVERS: Record<string, Cover> = {
  yacht: { bg: BLUE, ink: WHITE, spine: BLUE, art(c) {
    disc(c, 378, 300, 86, YEL);
    poly(c, WHITE, 250, 232, 250, 500, 92, 500); poly(c, RED, 270, 270, 270, 500, 402, 500);
    c.fillStyle = INK; c.fillRect(255, 216, 9, 300);
    poly(c, INK, 74, 516, 432, 516, 380, 580, 126, 580);
    c.fillStyle = '#4f8bf0'; c.beginPath(); c.moveTo(0, 566); for (let x = 0; x <= W; x += 64) c.quadraticCurveTo(x + 32, x % 128 ? 604 : 540, x + 64, 566); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    dieFace(c, 120, 604, 92, -0.2, 5); dieFace(c, 236, 622, 92, 0.15, 5); dieFace(c, 356, 602, 92, -0.08, 5);
  } },
  liar: { bg: '#5a1f7a', ink: YEL, spine: '#5a1f7a', art(c) {
    poly(c, '#7a35a0', 256, 700, 0, 210, 512, 210);
    face(c, 256, 340, 112, '#f4a56a', 2, 0.32);
    poly(c, INK, 120, 262, 392, 262, 360, 236, 340, 150 + 40, 172, 190, 152, 236);
    c.fillStyle = RED; c.fillRect(160, 222, 192, 22);
    poly(c, RED, 118, 640, 394, 640, 354, 440, 158, 440); poly(c, '#b8322a', 118, 640, 180, 640, 196, 440, 158, 440);
    rr(c, 104, 626, 304, 30, 12, '#b8322a');
    dieFace(c, 84, 606, 74, -0.3, 1); dieFace(c, 432, 612, 74, 0.25, 4);
  } },
  onecard: { bg: RED, ink: WHITE, spine: RED, low: true, art(c) {
    disc(c, 256, 280, 210, '#c93529');
    cardShape(c, 126, 320, 158, -0.5, '2', '♣'); cardShape(c, 200, 268, 166, -0.22, 'K', '♦'); cardShape(c, 306, 262, 166, 0.12, 'A', '♠'); cardShape(c, 392, 318, 158, 0.42, '7', '♥', YEL);
  } },
  snakes: { bg: GREEN, ink: YEL, spine: GREEN, art(c) {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) { c.fillStyle = '#2a9e6a'; c.fillRect(i * 103, 190 + j * 103, 103, 103); }
    at(c, 330, 640, 0.32, () => { c.fillStyle = YEL; c.fillRect(-46, -450, 18, 450); c.fillRect(46, -450, 18, 450); for (let k = 0; k < 9; k++) c.fillRect(-46, -430 + k * 50, 100, 14); });
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, col] of [[74, INK], [58, '#ef6fa0']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(130, 280); c.bezierCurveTo(420, 330, 20, 440, 200, 520); c.bezierCurveTo(300, 570, 330, 640, 180, 640); c.stroke(); }
    disc(c, 124, 276, 56, '#ef6fa0'); disc(c, 106, 256, 17, WHITE); disc(c, 146, 256, 17, WHITE); disc(c, 104, 260, 8, INK); disc(c, 144, 260, 8, INK);
    c.strokeStyle = RED; c.lineWidth = 9; c.beginPath(); c.moveTo(92, 300); c.lineTo(48, 326); c.stroke();
  } },
  omok: { bg: '#e2a94f', ink: INK, spine: '#d2953a', low: true, art(c) {
    c.strokeStyle = INK; c.lineWidth = 4;
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(i * 86 - 2, 0); c.lineTo(i * 86 - 2, 520); c.moveTo(0, i * 86 + 2); c.lineTo(W, i * 86 + 2); c.stroke(); }
    const st = (i: number, j: number, b: boolean) => { const x = i * 86 - 2, y = j * 86 + 2; disc(c, x + 5, y + 8, 39, 'rgba(10,18,40,.3)'); disc(c, x, y, 39, b ? INK : WHITE); disc(c, x - 13, y - 14, 9, b ? '#4b5a80' : '#fff'); };
    for (let k = 1; k <= 5; k++) st(k, 6 - k, true);
    st(1, 2, false); st(2, 2, false); st(3, 4, false); st(5, 3, false);
    disc(c, 0, 0, 0, RED);
  } },
  connect4: { bg: YEL, ink: INK, spine: YEL, art(c) {
    rr(c, 44, 236, 424, 408, 30, BLUE); rr(c, 44, 620, 424, 40, 14, '#173a86');
    const g = ['....', '..R.', '.RY.', 'RYYR'];
    g.forEach((row, j) => [...row].forEach((v, i) => { const x = 104 + i * 101, y = 292 + j * 92; disc(c, x, y, 39, v === 'R' ? RED : v === 'Y' ? YEL : '#ffe08a'); if (v !== '.') { c.strokeStyle = 'rgba(10,18,40,.25)'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 26, 0, 7); c.stroke(); } }));
    disc(c, 408, 214, 41, RED); 
  } },
  reversi: { bg: '#0f5b43', ink: WHITE, spine: '#0f5b43', low: true, art(c) {
    c.fillStyle = INK; c.beginPath(); c.arc(256, 270, 190, Math.PI * 0.75, Math.PI * 1.75); c.fill();
    c.fillStyle = WHITE; c.beginPath(); c.arc(256, 270, 190, Math.PI * 1.75, Math.PI * 0.75); c.fill();
    disc(c, 190, 204, 46, WHITE); disc(c, 322, 336, 46, INK);
    for (const [x, y, b] of [[70, 90, 1], [442, 450, 0], [80, 470, 0], [450, 84, 1]] as const) disc(c, x, y, 34, b ? INK : WHITE);
  } },
  yut: { bg: '#f3ead6', ink: RED, spine: RED, art(c) {
    for (const [x, r, f] of [[120, -0.5, 1], [214, -0.12, 0], [310, 0.2, 1], [402, 0.5, 1]] as const) at(c, x, 430, r, () => { rr(c, -32, -170, 64, 340, 32, '#8a5a2b'); rr(c, -24, -162, 48, 324, 24, f ? '#f0cf96' : '#a8703a'); if (f) { c.strokeStyle = '#8a5a2b'; c.lineWidth = 7; for (const y of [-90, 0, 90]) { c.beginPath(); c.moveTo(-13, y - 13); c.lineTo(13, y + 13); c.moveTo(13, y - 13); c.lineTo(-13, y + 13); c.stroke(); } } });
  } },
  mafia: { bg: '#161d33', ink: RED, spine: '#161d33', art(c) {
    disc(c, 370, 270, 74, '#ffe9a8');
    for (let i = 0; i < 6; i++) { const h = [190, 260, 150, 230, 180, 250][i]; c.fillStyle = '#26304f'; c.fillRect(i * 88, 700 - h, 80, h); for (let k = 0; k < 4; k++) { c.fillStyle = (i + k) % 3 ? '#26304f' : YEL; c.fillRect(i * 88 + 18, 720 - h + k * 44, 16, 20); } }
    poly(c, '#05070f', 120, 700, 180, 480, 332, 480, 392, 700); disc(c, 256, 420, 76, '#05070f');
    poly(c, '#05070f', 136, 392, 376, 392, 330, 374, 318, 304, 194, 304, 182, 374); c.fillStyle = RED; c.fillRect(186, 358, 140, 16);
  } },
  oldmaid: { bg: '#f08bb4', ink: INK, spine: '#e56f9f', low: true, art(c) {
    cardShape(c, 130, 300, 170, -0.35, 'Q', '♥'); cardShape(c, 382, 300, 170, 0.35, 'Q', '♦');
    rr(c, 164, 120, 192, 270, 20, YEL); face(c, 260, 270, 64, WHITE, -1, 0.35); poly(c, RED, 190, 226, 220, 150, 256, 206, 300, 146, 330, 226); disc(c, 220, 150, 13, INK); disc(c, 300, 146, 13, INK);
  } },
  indian: { bg: '#f27a24', ink: WHITE, spine: '#f27a24', art(c) {
    face(c, 256, 500, 150, '#ffd9a8', 0, -0.12); cardShape(c, 256, 310, 130, 0.06, '?', '♠'); 
  } },
  chess: { bg: '#e9e4d8', ink: INK, spine: INK, art(c) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { c.fillStyle = INK; c.fillRect(i * 86, 540 + j * 86, 86, 86); }
    c.fillStyle = RED; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `400px ${BODY}`; c.fillText('♞\uFE0E', 256, 590);
  } },
  ludo: { bg: '#fffdf6', ink: BLUE, spine: BLUE, art(c) {
    for (const [x, y, k] of [[56, 220, RED], [264, 220, GREEN], [56, 428, BLUE], [264, 428, YEL]] as const) { rr(c, x, y, 192, 192, 20, k); disc(c, x + 96, y + 96, 64, WHITE); pawn(c, x + 96, y + 136, 62, k); }
  } },
  mancala: { bg: '#7a4522', ink: YEL, spine: '#7a4522', low: true, art(c) {
    rr(c, 40, 130, 432, 300, 60, '#b0713c');
    const cs = [RED, YEL, '#6fc3f0', WHITE, '#7ed09a'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 110 + i * 98, y = 210 + j * 140; disc(c, x, y, 42, '#7a4522'); for (let k = 0; k < 4; k++) disc(c, x + Math.cos(k * 1.7 + i) * 18, y + Math.sin(k * 1.7 + j) * 18, 13, cs[(i + j + k) % 5]); }
  } },
  domino: { bg: '#38b0c4', ink: INK, spine: '#2a9aae', art(c) {
    for (const [x, y, r, a, b] of [[150, 340, -0.5, 6, 3], [290, 430, 0.15, 3, 5], [396, 330, 0.6, 5, 1], [160, 580, 1.3, 2, 4]] as const) at(c, x, y, r, () => { rr(c, -47, -92, 104, 200, 16, 'rgba(10,18,40,.3)'); rr(c, -52, -100, 104, 200, 16, INK); c.fillStyle = WHITE; c.fillRect(-40, -3, 80, 5); for (const [v, oy] of [[a, -50], [b, 50]] as const) for (const [px, py] of PIPS[v]) disc(c, px * 27, oy + py * 27, 9, WHITE); });
  } },
  blackjack: { bg: '#12402f', ink: WHITE, spine: '#12402f', art(c) {
    disc(c, 256, 450, 200, '#1a5a42'); cardShape(c, 200, 410, 190, -0.18, 'A', '♠'); cardShape(c, 320, 440, 190, 0.16, 'J', '♥');
    for (let i = 0; i < 3; i++) { disc(c, 110 + i * 26, 620 - i * 12, 40, i % 2 ? WHITE : RED); disc(c, 110 + i * 26, 620 - i * 12, 24, i % 2 ? RED : WHITE); }
  } },
  wordchain: { bg: '#ffd64f', ink: RED, spine: RED, low: true, art(c) {
    const ws = ['기차', '차표', '표범']; ws.forEach((w, i) => { const x = 60 + i * 80, y = 90 + i * 130; rr(c, x, y, 240, 110, 34, [BLUE, RED, GREEN][i]); poly(c, [BLUE, RED, GREEN][i], x + 40, y + 100, x + 90, y + 100, x + 44, y + 138); c.fillStyle = WHITE; c.font = `72px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, x + 120, y + 58); });
  } },
};

function tag(c: Ctx, g: GameInfo, y: number, fill: string, ink: string) {
  c.font = `700 25px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const t = `${rangeText(g)}  ·  ${g.minutes}`, w = c.measureText(t).width + 40;
  rr(c, W / 2 - w / 2, y - 22, w, 44, 22, fill);
  c.fillStyle = ink; c.fillText(t, W / 2, y + 1);
}
const info = (id: string) => CATALOG.find((g) => g.id === id)!;

export function drawCover(c: Ctx, id: string) {
  const g = info(id), k = COVERS[id];
  c.fillStyle = k.bg; c.fillRect(0, 0, W, H);
  c.save(); k.art(c); c.restore();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const size = fitText(c, g.name, 440, 150);
  if (k.low) { c.fillStyle = k.bg; c.fillRect(0, 522, W, 178); }
  c.fillStyle = k.ink;
  c.fillText(g.name, W / 2, k.low ? 560 + size * 0.36 : 76 + size * 0.44);
  tag(c, g, k.low ? 662 : 176, k.ink, k.bg);
  // 종이 상자 모서리 하이라이트
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6);
  if (!g.ready) at(c, W / 2, H / 2 + 10, -0.12, () => {
    c.fillStyle = 'rgba(255,253,246,.96)'; c.fillRect(-W, -46, W * 2, 92);
    c.fillStyle = INK; c.font = `54px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('준비 중', 0, 3);
  });
}
const cache = new Map<string, ReturnType<typeof canvasTexture>>();
const memo = (key: string, make: () => ReturnType<typeof canvasTexture>) => cache.get(key) ?? (cache.set(key, make()), cache.get(key)!);

export const coverTexture = (id: string) => memo('c' + id, () => canvasTexture(W, H, (c) => drawCover(c, id)));
export const spineTexture = (id: string) => memo('s' + id, () => canvasTexture(160, H, (c, w) => {
  const g = info(id), k = COVERS[id], ink = k.spine === k.bg ? k.ink : WHITE;
  c.fillStyle = k.spine; c.fillRect(0, 0, w, H);
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.save(); c.translate(w / 2, H / 2 - 30); c.rotate(Math.PI / 2); fitText(c, g.name, 500, 104); c.fillText(g.name, 0, 6); c.restore();
  c.font = `700 30px ${BODY}`; c.fillText(rangeText(g), w / 2, H - 50);
}));
export const edgeTexture = (id: string) => memo('e' + id, () => canvasTexture(W, 160, (c, _w, h) => {
  const g = info(id), k = COVERS[id];
  c.fillStyle = k.spine; c.fillRect(0, 0, W, h);
  c.fillStyle = k.spine === k.bg ? k.ink : WHITE; c.textAlign = 'center'; c.textBaseline = 'middle';
  fitText(c, g.name, 420, 88); c.fillText(g.name, W / 2, h / 2 + 4);
}));
export const backTexture = (id: string) => memo('b' + id, () => canvasTexture(W, H, (c) => {
  const g = info(id), k = COVERS[id];
  c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
  c.fillStyle = k.spine; c.fillRect(0, 0, W, 128);
  c.fillStyle = k.spine === k.bg ? k.ink : WHITE; c.textAlign = 'left'; c.textBaseline = 'middle';
  fitText(c, g.name, 430, 78); c.fillText(g.name, 36, 68);
  c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.font = `700 25px ${BODY}`;
  let y = wrapText(c, g.blurb, 36, 178, 440, 35) + 12;
  c.font = `500 22px ${BODY}`;
  for (const h of g.how) { if (y > 590) break; disc(c, 42, y - 8, 5, RED); c.fillStyle = INK; y = wrapText(c, h, 60, y, 416, 30) + 8; }
  c.font = `700 23px ${BODY}`; c.fillText(`${rangeText(g)}   ${g.minutes}   ${LEVELS[g.level]}`, 36, 664);
}));
