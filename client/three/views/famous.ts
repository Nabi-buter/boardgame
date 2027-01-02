/** 사양할게요, 숫자 한 줄, 해적왕, 만칼라, 별 건너기, 다섯 탐험대, 김밥 고양이 만두, 바다 위의 결투, 다섯 줄 카드, 고스톱 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { choice, monthOf, sortOf, tally } from '../../../shared/games/gostop.ts';
import type { GoView } from '../../../shared/games/gostop.ts';
import { CELLS, STAR, streams } from '../../../shared/games/line.ts';
import type { Cell, LineView } from '../../../shared/games/line.ts';
import { sow, store } from '../../../shared/games/mancala.ts';
import type { MancalaState } from '../../../shared/games/mancala.ts';
import { pain } from '../../../shared/games/nope.ts';
import type { NopeView } from '../../../shared/games/nope.ts';
import { SUIT_NAME, canPlay, kindOf, suitOf as pirateSuit, valOf } from '../../../shared/games/pirate.ts';
import type { PirateView } from '../../../shared/games/pirate.ts';
import { N, SHIPS, cellsOf, okFleet } from '../../../shared/games/sea.ts';
import type { SeaView, Ship } from '../../../shared/games/sea.ts';
import { GRID, spotsFor, teamOf } from '../../../shared/games/seq.ts';
import type { SeqView } from '../../../shared/games/seq.ts';
import { MOVES, WORDS, WORD_ICON, isMove } from '../../../shared/games/slap.ts';
import type { SlapView } from '../../../shared/games/slap.ts';
import { ARM, SPOTS, reach } from '../../../shared/games/star.ts';
import type { StarState } from '../../../shared/games/star.ts';
import { LANDS, fitsRow, landOf, numOf, worth } from '../../../shared/games/trek.ts';
import type { TrekView } from '../../../shared/games/trek.ts';
import { sfx } from '../../sound.ts';
import { sel } from '../../state.ts';
import { texture, twin } from '../assets.ts';
import { ring, sculpt, spot } from '../models.ts';
import { makeCard } from '../pieces.ts';
import { GOLD, TEAMS, V, canvasTexture, gloss, mesh, paint, rbox, surface } from '../util.ts';
import type { Ctx } from '../util.ts';
import { beside, board, cloth, holds } from './korea.ts';
import { BAD, GOOD, INK, LIE, LIT, TableView, backTex, cardTex, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';
import { findUp } from './view.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const glass = new Map<string, THREE.MeshPhysicalMaterial>();
/** 유리구슬처럼 맑게 비치는 재질 */
const clear = (c: string) => { let m = glass.get(c); if (!m) glass.set(c, (m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, emissive: c, emissiveIntensity: 0.14, envMapIntensity: 1.3 }))); return m; };
export const disc = (c: string, r = 0.3, h = 0.09) => mesh(new THREE.LatheGeometry([[0, 0], [r * 0.86, 0], [r, h * 0.3], [r, h * 0.7], [r * 0.86, h], [r * 0.6, h * 0.86], [0, h * 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 40), clear(c));
export const panel = (c: Ctx, W: number, H: number, color: string) => { c.fillStyle = color; c.fillRect(0, 0, 7, H); void W; };

// ── 사양할게요 ──────────────────────────────────
const tone = (n: number) => `hsl(${128 - ((n - 3) / 32) * 128} 68% ${44 - (n > 12 && n < 24 ? 4 : 0)}%)`, deep = (n: number) => `hsl(${128 - ((n - 3) / 32) * 128} 80% 24%)`;
const nopeFace = (n: number) => cardTex(`nope${n}`, 0.92, 1.29, (c, W, H) => {
  sheet(c, W, H, tone(n), deep(n)); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(W / 2, H / 2, 66, 0, 7); c.fill(); label(c, `${n}`, W / 2, H / 2 + 4, 92, deep(n));
  for (const [x, y] of [[38, 40], [W - 38, H - 38]]) { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill(); label(c, `${n}`, x, y + 2, 32, deep(n)); }
});
/** 이어진 숫자끼리 묶는다 */
const runsOf = (h: number[]) => h.reduce<number[][]>((a, n) => { const l = a[a.length - 1]; if (l && l[l.length - 1] === n - 1) l.push(n); else a.push([n]); return a; }, []);
export class NopeTable extends TableView<NopeView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.5, lookY: 0 }; this.mySpot = V(-4.5, 0, 3.6); this.group.add(...cloth(4.9, '#0f5a66')); }
  layout(v: NopeView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('nope', '#1f9a9a', '#0a3a46', 'x_hand'), n = v.cards.length;
    if (v.deck) out.push({ id: 'deck', look: `${Math.ceil(v.deck / 4)}`, still: true, make: () => { const g = flat(null, back); for (let q = 1; q < Math.ceil(v.deck / 4); q++) { const c = flat(null, back); c.position.z = -q * 0.03; g.add(c); } return g; }, pos: [-1.55, 0.06 + Math.ceil(v.deck / 4) * 0.03, -0.3], rot: [LIE, 0, 0] }, board('dn', `${v.deck}`, 0.9, 0.3, [-1.55, 0.05, 0.58], '#fffaf0', (c, W, H) => label(c, `${v.deck}장 남음`, W / 2, H / 2 + 2, 34)));
    if (!v.over) out.push({ id: `c${v.card}`, look: 'f', make: () => flat(nopeFace(v.card), back), pos: [0, 0.07, -0.3], rot: [LIE, 0, 0], scale: 1.45, from: [-1.55, 0.5, -0.3], lit: this.my && LIT, tap: this.my ? () => this.act({ t: 'take' }) : undefined });
    for (let k = 0; k < v.pot; k++) { const a = k * 2.4, r = 0.14 + (k % 6) * 0.07, lv = Math.floor(k / 6); out.push({ id: `p${k}`, look: 'c', make: () => disc('#d8281c', 0.2, 0.07), pos: [1.55 + Math.cos(a) * r, 0.05 + lv * 0.075 + (k % 6) * 0.012, -0.3 + Math.sin(a) * r], from: this.near(v.last?.took === null ? v.last.seat : 0, 3.4, 0, 0.5) }); }
    if (v.pot) out.push(board('pn', `${v.pot}`, 0.9, 0.3, [1.55, 0.05, 0.58], '#ffe9a0', (c, W, H) => label(c, `칩 ${v.pot}개`, W / 2, H / 2 + 2, 38)));
    v.cards.forEach((h, i) => {
      const mine = i === me, groups = runsOf(h), sc = mine ? 0.8 : n > 5 ? 0.54 : 0.62, a = mine ? [0, 0, 2.55] as P3 : this.near(i, 3.55), step = sc * 0.36, gap = sc * 0.98;
      let w = 0; const xs = groups.map((g) => { const x = w; w += (g.length - 1) * step + gap; return x; }), room = mine ? 6.4 : n > 5 ? 2.15 : 2.6, k = Math.min(1, room / Math.max(w, 0.01)); let z = 0;
      groups.forEach((g, q) => g.forEach((c, j) => out.push({ id: `c${c}`, look: 'f', make: () => flat(nopeFace(c), back), pos: [a[0] + (xs[q] + j * step - (w - gap) / 2) * k, 0.05 + z++ * 0.012, a[2]], rot: [LIE, 0, 0], scale: sc })));
      const p = pain(h), chips = v.chips[i];
      out.push(board(`n${i}`, `${p},${chips}`, mine ? 2.5 : 1.95, mine ? 0.42 : 0.38, [a[0], 0.05, a[2] + (mine ? 0.88 : n > 5 ? 0.6 : 0.68)], '#fffaf0', (c, W, H) => { panel(c, W, H, this.color(i)); label(c, chips === null ? `벌점 ${p} · 칩 ?` : `벌점 ${p} · 칩 ${chips}개`, W / 2 + 4, H / 2 + 1, mine ? 23 : 27, INK, { max: W - 22 }); }));
    });
    return out;
  }
}

// ── 숫자 한 줄 ──────────────────────────────────
const LANE = ['#1c9ad8', '#e8701c', '#2aa84a', '#c8287a', '#8a4ad8', '#c89a10'];
const laneOf = (b: Cell[]) => { const o = Array(CELLS).fill(-1) as number[]; streams(b).runs.filter(([a, e]) => e - a > 1).forEach(([a, e], k) => { for (let i = a; i < e; i++) o[i] = k % LANE.length; }); return o; };
const tile = (n: number) => { const s = surface('oak', { color: '#fff2d8', repeat: 0.3, rough: 0.5 }), t = cardTex(`tile${n}`, 1, 1, (c, W, H) => { c.fillStyle = '#fff6e2'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e0b878'; c.lineWidth = 8; c.strokeRect(14, 14, W - 28, H - 28); if (n === STAR) { c.fillStyle = '#f0a81c'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 30 : 68; c.lineTo(W / 2 + Math.cos(a) * r, H / 2 + 6 + Math.sin(a) * r); } c.fill(); } else { label(c, `${n}`, W / 2, H / 2 + 6, 112, INK); } }), m = mesh(rbox(0.9, 0.22, 0.9, 0.08), [s, s, new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), s, s, s]); m.userData.size = [0.5, 0.5, 'ring']; return m; };
export class LineTable extends TableView<LineView> {
  private get gap() { return this.snap.seats.length > 6 ? 0.79 : 0.86; }
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.0, tilt: 0.42, lookY: 0 }; this.zone = [4.5, -4.3, 3.9]; this.mySpot = V(-4.3, 0, 4.5); this.group.add(mesh(rbox(9.3, 0.1, 3.2, 0.05), surface('walnut', { repeat: 1, rough: 0.5 }), 0, 0.04, 2.15)); }
  private others() { return this.snap.seats.map((_, i) => i).filter((i) => i !== (this.snap.mySeat ?? 0)); }
  private cell(i: number): [number, number] { return [((i % 10) - 4.5) * this.gap, 1.45 + Math.floor(i / 10) * 1.3]; }
  layout(v: LineView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat ?? 0, b = v.boards[me], lane = laneOf(b), can = this.my, O = this.others(), at = sel.value?.at as number | undefined;
    b.forEach((x, i) => {
      const [px, pz] = this.cell(i), on = can && at === i;
      out.push({ id: `m${i}`, look: `${x},${lane[i]},${can},${on}`, still: true, pos: [px, 0.1, pz], rot: [LIE, 0, 0], scale: this.gap / 0.86, tap: can && x === null ? () => { if (at === i) this.act({ t: 'put', at: i }); else sel.value = { at: i }; } : undefined, make: plaque('', 0.8, 1.12, (c, W, H) => {
        c.fillStyle = x === null ? (on ? '#ffe27a' : can ? '#fffaf0' : '#e4dccb') : '#fffaf0'; c.fillRect(0, 0, W, H); c.fillStyle = lane[i] >= 0 ? LANE[lane[i]] : '#a08c6c'; c.fillRect(0, 0, W, 34); label(c, `${i + 1}`, W / 2, 19, 26, '#fff'); c.fillRect(0, H - 12, W, 12);
        if (x === null) { c.strokeStyle = on ? '#e0701c' : '#cdbfa4'; c.lineWidth = 6; c.setLineDash([16, 12]); c.strokeRect(22, 56, W - 44, H - 92); if (on) label(c, v.now === STAR ? '★' : `${v.now}`, W / 2, H / 2 + 14, 96, '#e0701c'); }
        else label(c, x === STAR ? '★' : `${x}`, W / 2, H / 2 + 14, x > 9 ? 112 : 124, x === STAR ? '#e09a10' : INK); }) });
    });
    const per = O.length > 4 ? 3 : 2, rows = Math.ceil(O.length / per), w = per === 3 ? 2.95 : 3.9;
    O.forEach((i, k) => { const r = Math.floor(k / per), cnt = r === rows - 1 ? O.length - r * per : per, q = streams(v.boards[i]), ln = laneOf(v.boards[i]), h = w * 0.3; out.push(board(`o${i}`, `${v.boards[i]},${v.at[i]}`, w, h, [((k % per) - (cnt - 1) / 2) * (w + 0.12), 0.05, -3.75 + r * (h + 0.1)], '#fffaf0', (c, W, H) => {
      c.fillStyle = this.color(i); c.fillRect(0, 0, W, 15); label(c, this.snap.seats[i].name, 6, 8.5, 11, '#fff', { align: 'left', max: 110 }); label(c, v.over ? `${q.score}점` : v.at[i] === null ? '고르는 중' : `${q.score}점`, W - 6, 8.5, 11, '#fff', { align: 'right' });
      v.boards[i].forEach((x, j) => { const X = 4 + (j % 10) * 19.3, Y = 18 + Math.floor(j / 10) * ((H - 20) / 2), hh = (H - 24) / 2; c.fillStyle = ln[j] >= 0 ? LANE[ln[j]] : x === null ? '#efe6d4' : '#8a8474'; c.beginPath(); c.roundRect(X, Y, 18, hh, 3); c.fill(); if (x !== null) label(c, x === STAR ? '★' : `${x}`, X + 9, Y + hh / 2 + 1, 13, '#fff'); }); })); });
    const z0 = rows ? -3.75 + (rows - 1) * (w * 0.3 + 0.1) + w * 0.15 : -3, mid = Math.min(-0.25, (z0 + 0.55) / 2);
    if (!v.over) out.push({ id: `t${v.round}`, look: 't', make: () => tile(v.now), pos: [0, 0.18, mid], scale: 1.25, from: [-2.6, 1.2, mid], lit: can && LIT });
    out.push(board('round', `${v.round}`, 1.5, 0.42, [1.95, 0.05, mid], '#2c2278', (c, W, H) => label(c, `${v.round} / ${CELLS}번째`, W / 2, H / 2 + 2, 28, '#fff')));
    out.push(board('seen', v.seen.join(), 2.5, 0.62, [-2.35, 0.05, mid], '#fffaf0', (c, W, H) => { label(c, '나온 숫자', W / 2, 10, 11, '#6a5a8a'); const S = v.seen.slice(0, -1).slice(-16); S.forEach((x, k) => label(c, x === STAR ? '★' : `${x}`, 14 + (k % 8) * 24.5, 24 + Math.floor(k / 8) * 16, 14, INK)); void H; }));
    return out;
  }
}

// ── 해적왕 ─────────────────────────────────────
const PSUIT: [string, string, string][] = [['#bfeec0', '#1f8a3c', 'parrot'], ['#ffe9a0', '#c88a10', 'x_chest'], ['#dcc8f4', '#7a3ab0', 'x_map'], ['#5a6074', '#0c0e16', 'x_flag']];
const PSPEC = { flee: ['#e4f2fa', '#7aa0b8', 'x_white', '도망'], crew: ['#ffc8a0', '#b8341c', 'p_pirate', '해적'], twin: ['#c8ecf0', '#1c6a7a', 'p_pcap', '두 얼굴 선장'], siren: ['#c0f4ec', '#1c8aa0', 'p_siren', '인어'], king: ['#ffd88a', '#6a0c1c', 'p_pking', '해적왕'], num: ['', '', '', ''] } as const;
const pirateFace = (c: number) => { const k = kindOf(c), id = k === 'num' ? `n${c}` : k; return cardTex(`pir${id}`, 0.92, 1.29, (g, W, H) => {
  if (k === 'num') { const s = pirateSuit(c), v = valOf(c), dark = s === 3, [a, b, ic] = PSUIT[s]; sheet(g, W, H, a, b); icon(g, ic, W / 2, 158, 142); g.fillStyle = dark ? '#f4ecd8' : '#fffaf0'; g.beginPath(); g.arc(44, 46, 33, 0, 7); g.fill(); label(g, `${v}`, 44, 48, v > 9 ? 40 : 48, dark ? '#0c0e16' : b); g.fillStyle = 'rgba(255,250,240,.94)'; g.beginPath(); g.roundRect(16, H - 52, W - 32, 37, 9); g.fill(); label(g, SUIT_NAME[s], W / 2, H - 32, 25, INK, { max: W - 46 }); if (v === 14) label(g, dark ? '+20' : '+10', W - 42, 44, 30, dark ? '#ffd23a' : b); }
  else { const [a, b, ic, nm] = PSPEC[k]; sheet(g, W, H, a, b, '#f0c04a'); g.save(); g.beginPath(); g.roundRect(9, 9, W - 18, H - 18, 12); g.clip(); icon(g, ic, W / 2, k === 'flee' ? 128 : 138, k === 'flee' ? 160 : 194); g.restore(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(16, H - 56, W - 32, 41, 9); g.fill(); label(g, nm, W / 2, H - 34, 29, b, { max: W - 44 }); }
}); };
export class PirateTable extends TableView<PirateView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.2, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.5); this.group.add(...cloth(4.7, '#143a5a')); }
  layout(v: PirateView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = v.score.length, back = backTex('pirate', '#1c4a7a', '#08182c', 'x_flag'), play = this.my && v.phase === 'play', at = sel.value?.card as number | undefined, show = v.trick.length ? { plays: v.trick, winner: -1 } : v.last;
    v.score.forEach((sc, i) => {
      const mine = i === me, a = beside(this.near(i, 3.75, 0, 0.06)), b: P3 = mine ? [0, 0.06, 2.72] : [a[0], 0.06, a[2] + 0.62]; if (!mine) holds(out, a, i, v.counts[i], back, 8, 0.56); const bid = v.bids[i], hit = v.phase !== 'bid' && bid === v.won[i];
      out.push(board(`n${i}`, `${sc},${bid},${v.won[i]},${v.ready[i]},${v.phase}`, 1.72, 0.44, b, v.phase === 'play' && v.turn === i ? '#ffe48a' : '#fffaf0', (c, W, H) => { panel(c, W, H, this.color(i)); label(c, v.phase === 'bid' ? (bid !== null ? `${bid}번 승!` : v.ready[i] ? '정했어요' : '고르는 중') : `${v.won[i]} / ${bid}승`, 70, H / 2 + 1, 27, v.phase === 'bid' ? INK : hit ? '#1c8a3c' : v.won[i] > bid! ? '#c81c1c' : INK, { max: 108 }); label(c, `${sc}점`, 162, H / 2 + 1, 24, '#4a3a2c', { max: 64 }); }));
    });
    const R = n > 6 ? 1.95 : 1.6, sc = n > 6 ? 0.66 : n > 4 ? 0.78 : 0.94;
    show?.plays.forEach((p, k) => { const w = show.winner === p.seat, q = this.near(p.seat, R, 0, 0.07 + k * 0.014); out.push({ id: `c${p.card}`, look: 'f', make: () => flat(pirateFace(p.card), back), pos: [q[0], q[1], q[2] - 0.25], rot: [LIE, 0, 0], scale: w ? sc * 1.14 : sc, lit: w && '#ffb01c', dim: show.winner >= 0 && !w, from: this.near(p.seat, 3.8, 0, 0.7) }); if (p.card === 66) out.push(board('twin', `${p.flee}`, 0.8, 0.28, [q[0], 0.2, q[2] + 0.35], '#fffaf0', (c, W, H) => label(c, p.flee ? '도망으로' : '해적으로', W / 2, H / 2 + 2, 38))); });
    v.hand.forEach((c, i) => { const ok = play && canPlay(v.hand, v.trick, c); out.push({ id: `c${c}`, look: 'f', make: () => flat(pirateFace(c), back), ...this.fan(i, v.hand.length, at === c, 7.4, 0.98), from: [0, 0.6, 0], lit: at === c && LIT, dim: play && !ok, tap: ok ? () => { sel.value = at === c ? null : { card: c }; } : undefined }); });
    return out;
  }
}

// ── 만칼라 ─────────────────────────────────────
const MG = 1.12, GEMS = ['#e0203c', '#1f6ae8', '#16a84a', '#f0ac14', '#9a34d8', '#14b4c4'];
/** rel 0~5 아래 줄, 6 오른쪽 창고, 7~12 위 줄, 13 왼쪽 창고 */
const pitAt = (r: number): [number, number] => (r === 6 ? [4.05, 0] : r === 13 ? [-4.05, 0] : r < 6 ? [(r - 2.5) * MG, 0.66] : [(9.5 - r) * MG, -0.66]);
export class MancalaTable extends TableView<MancalaState> {
  private pits: number[][] = []; private seen = -1; private trip = new Map<number, { path: P3[]; delay: number }>();
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.2, tilt: 0.42, lookY: 0 }; this.zone = [5, -2, 2]; this.mySpot = V(-3.2, 0, 3.0);
    const sh = new THREE.Shape(), w = 4.85, h = 1.62, r = 0.75; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
    const wood = surface('oak', { color: '#d89a5a', repeat: 0.22, rough: 0.4 }), inside = surface('oak', { color: '#a8682f', repeat: 0.6, rough: 0.55, double: true });
    for (let k = 0; k < 14; k++) { const [x, z] = pitAt(k), big = k % 7 === 6, hole = new THREE.Path(); hole.absellipse(x, -z, big ? 0.48 : 0.49, big ? 1.2 : 0.49, 0, Math.PI * 2, true); sh.holes.push(hole); const bowl = mesh(new THREE.SphereGeometry(0.5, 32, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(big ? 0.98 : 1, 0.74, big ? 2.42 : 1), inside, x, 0.47, z); this.group.add(bowl); }
    const slab = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 24 }).rotateX(-Math.PI / 2), wood, 0, 0.05, 0); this.group.add(slab, mesh(rbox(9.3, 0.05, 2.9, 0.02), surface('oak', { color: '#8a5426', repeat: 0.3 }), 0, 0.03, 0));
  }
  private rel(i: number) { return this.base === 1 ? (i + 7) % 14 : i; }
  private bed(i: number, k: number): P3 { const r = this.rel(i), [x, z] = pitAt(r), big = r % 7 === 6; if (big) { const a = k % 3, row = Math.floor((k % 21) / 3), lv = Math.floor(k / 21); return [x + (a - 1) * 0.24 + (lv % 2) * 0.1, 0.25 + lv * 0.17 + (a === 1 ? 0 : 0.05), z + (row - 3) * 0.28 + (a % 2) * 0.1]; } const lv = Math.floor(k / 7), q = k % 7, a = q * 1.047 + lv * 0.5, rr = q === 6 ? 0 : 0.23; return [x + Math.cos(a) * rr, 0.23 + lv * 0.17 + (q === 6 ? -0.02 : 0.05), z + Math.sin(a) * rr]; }
  protected override onState(v: MancalaState, first: boolean) {
    this.trip.clear(); const l = v.last, same = () => this.pits.length === 14 && this.pits.every((p, i) => p.length === v.b[i]);
    if (!first && l && v.count === this.seen + 1) {
      const hand = this.pits[l.from].splice(0), from = this.bed(l.from, 0);
      hand.forEach((id, k) => { const way = l.path.slice(0, k + 1); this.pits[way[way.length - 1]].push(id); this.trip.set(id, { path: [[from[0], 1.1, from[2]], ...way.map((p): P3 => { const q = this.bed(p, 0); return [q[0], 0.8, q[2]]; })], delay: 0 }); });
      const end = 300 + Math.min(2200, 190 * (hand.length + 2)), me = store(l.seat); if (l.took) for (const p of l.took) { const g = this.pits[p].splice(0); for (const id of g) { const was = this.trip.get(id); if (!was) this.trip.set(id, { path: [], delay: end }); this.pits[me].push(id); } }
      if (v.over) for (let p = 0; p < 14; p++) if (p % 7 !== 6) for (const id of this.pits[p].splice(0)) { if (!this.trip.has(id)) this.trip.set(id, { path: [], delay: end }); this.pits[p < 6 ? 6 : 13].push(id); }
    }
    if (!same()) { let id = 0; this.pits = v.b.map((n) => Array.from({ length: n }, () => id++)); this.trip.clear(); }
    this.seen = v.count;
  }
  layout(v: MancalaState): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, can = this.my, at = sel.value?.pit as number | undefined, hm = me === 1 ? 7 : 0;
    this.pits.forEach((p, i) => p.forEach((id, k) => { const t = this.trip.get(id), to = this.bed(i, k), lift = can && at === i ? 0.22 : 0; out.push({ id: `s${id}`, look: 's', make: () => mesh(new THREE.SphereGeometry(0.135, 20, 14).scale(1.12, 0.78, 0.95).rotateY(id * 1.7), clear(GEMS[id % 6])), pos: [to[0], to[1] + lift, to[2]], ...(t && { delay: t.delay, ...(t.path.length && { path: [...t.path, to] }) }) }); }));
    v.b.forEach((n, i) => { const r = this.rel(i), big = r % 7 === 6, [x, z] = pitAt(r), last = v.last?.path[v.last.path.length - 1] === i; out.push(board(`n${i}`, `${n},${last}`, big ? 0.86 : 0.56, big ? 0.5 : 0.34, big ? [x, 0.06, r === 6 ? 2.12 : -2.12] : [x, 0.06, z > 0 ? 2.02 : -2.02], big ? '#ffe48a' : last ? '#ffd0a8' : '#fffaf0', (c, W, H) => label(c, `${n}`, W / 2, H / 2 + 4, big ? 88 : 92))); });
    for (const p of [0, 1]) { const r = this.rel(store(p)); out.push(board(`w${p}`, '', 1.5, 0.36, [r === 6 ? 3.95 : -3.95, 0.06, r === 6 ? 2.62 : -2.62], this.color(p), (c, W, H) => label(c, p === me ? '내 창고' : `${this.snap.seats[p].name} 창고`, W / 2, H / 2 + 2, 30, '#fff', { max: W - 16 }))); }
    if (can) { for (let k = 0; k < 6; k++) { const i = hm + k, [x, z] = pitAt(this.rel(i)); if (v.b[i]) out.push({ id: `r${i}`, look: `${at === i}`, still: true, make: () => ring(0.5, at === i ? '#ff7a1c' : LIT), pos: [x, 0.5, z] }); }
      if (at !== undefined && v.b[at]) { const q = sow([...v.b], me!, at), e = q.path[q.path.length - 1], [x, z] = pitAt(this.rel(e)); out.push({ id: 'end', look: `${q.again},${!!q.took}`, still: true, make: () => ring(e === store(me!) ? 0.47 : 0.42, q.again || q.took ? GOOD : '#ffffff'), pos: [x, 0.54, z] }); } }
    return out;
  }
  protected override tapAt(x: number, z: number) {
    if (!this.my) return false; const me = this.snap.mySeat!, i = [0, 1, 2, 3, 4, 5].map((k) => k + (me ? 7 : 0)).find((k) => { const [a, b] = pitAt(this.rel(k)); return Math.hypot(a - x, b - z) < 0.56; }); if (i === undefined || !this.v.b[i]) return false;
    sfx.step(); if (sel.value?.pit === i) this.act({ t: 'sow', pit: i }); else sel.value = { pit: i }; return true;
  }
  override usable(hit: THREE.Intersection) { return this.my && Math.abs(hit.point.z - 0.66) < 0.5 && Math.abs(hit.point.x) < 3.3; }
}

// ── 별 건너기 ───────────────────────────────────
const SG = 0.525;
export class StarTable extends TableView<StarState> {
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 4.7, tilt: 0.36, lookY: 0 }; this.mySpot = V(-2.3, 0, 3.7);
    const sh = new THREE.Shape(), R = 9.3 * 0.866 * SG; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6 + Math.PI / 2, r = k % 2 ? R / Math.sqrt(3) : R; if (k) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    this.group.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.06, bevelSegments: 4 }).rotateX(-Math.PI / 2), surface('oak', { color: '#f0cc98', repeat: 0.16, rough: 0.42 }), 0, 0.06, 0));
    const arms = (this.snap.view as StarState).arms; ARM.forEach((A, a) => { const own = arms.indexOf(a), t = A.map((i) => this.spotAt(i)), c = t.reduce((m, p) => [m[0] + p[0] / 10, m[1] + p[1] / 10], [0, 0]), d = Math.hypot(c[0], c[1]), g = new THREE.Shape(), rr = 2.06 * SG * 1.1; const tipA = Math.atan2(c[1], c[0]); for (let k = 0; k < 3; k++) { const q = tipA + (k * Math.PI * 2) / 3, x = (c[0] / d) * (d - 0.0) + Math.cos(q) * rr, z = (c[1] / d) * d + Math.sin(q) * rr; if (k) g.lineTo(x, -z); else g.moveTo(x, -z); } const m = new THREE.Mesh(new THREE.ShapeGeometry(g).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: own >= 0 ? this.color(own) : '#b08a5a', transparent: true, opacity: own >= 0 ? 0.42 : 0.2, roughness: 0.6 })); m.position.y = 0.285; m.receiveShadow = true; this.group.add(m); });
    const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTexture(64, 64, (c) => { const q = c.createRadialGradient(36, 40, 4, 32, 32, 32); q.addColorStop(0, '#a8713c'); q.addColorStop(0.7, '#6a3f1a'); q.addColorStop(1, '#3a200c'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), roughness: 0.7 }), SPOTS.length), M = new THREE.Matrix4(); SPOTS.forEach((_, i) => { const [x, z] = this.spotAt(i); holes.setMatrixAt(i, M.makeTranslation(x, 0.292, z)); }); holes.receiveShadow = true; this.group.add(holes);
  }
  private turnOf() { return ((this.snap.view as StarState).arms[this.base] * Math.PI) / 3; }
  override angle(seat: number) { const a = (this.snap.view as StarState).arms; return ((a[seat] - a[this.base] + 6) % 6) * (Math.PI / 3); }
  private spotAt(i: number): [number, number] { const [x, y, z] = SPOTS[i], px = ((x - y) / 2) * SG, pz = -z * 0.866 * SG, a = -this.turnOf(), c = Math.cos(a), s = Math.sin(a); return [px * c - pz * s, px * s + pz * c]; }
  private men: number[] = []; private seen = -1;
  protected override onState(v: StarState, first: boolean) { const l = v.last; if (!first && l && v.count === this.seen + 1) { this.men[l.path[l.path.length - 1]] = this.men[l.path[0]]; this.men[l.path[0]] = -1; } else { let k = 0; this.men = v.b.map((p) => (p >= 0 ? k++ : -1)); } this.seen = v.count; }
  layout(v: StarState): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, can = this.my, at = sel.value?.at as number | undefined, go = can && at !== undefined ? reach(v.b, at) : null, to = v.last?.path[v.last.path.length - 1];
    v.b.forEach((p, i) => { if (p < 0) return; const [x, z] = this.spotAt(i), id = this.men[i]; out.push({ id: `m${id}`, look: 'm', make: () => { const m = mesh(new THREE.SphereGeometry(0.205, 28, 20), clear(this.color(p))); m.userData.size = [0.22, 0.22, 'ring']; return m; }, pos: [x, at === i && can ? 0.66 : 0.43, z], ...(i === to && v.last!.path.length > 1 && { path: v.last!.path.slice(1).map((q): P3 => [this.spotAt(q)[0], 0.43, this.spotAt(q)[1]]) }), tap: can && p === me ? () => { sel.value = at === i ? null : { at: i }; } : undefined }); });
    if (v.last) for (const [k, i] of [v.last.path[0], to!].entries()) out.push({ id: `l${k}`, look: 'l', still: true, make: () => ring(0.2, '#ff8a3a'), pos: [this.spotAt(i)[0], 0.3, this.spotAt(i)[1]] });
    if (go) for (const i of go.keys()) { const [x, z] = this.spotAt(i); out.push({ id: `g${i}`, look: 'g', still: true, make: () => { const g = spot(0.14, '#22c060'), h = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); g.add(h); return g; }, pos: [x, 0.31, z], tap: () => this.act({ t: 'move', from: at, to: i }) }); }
    return out;
  }
}

// ── 다섯 탐험대 ──────────────────────────────────
const LAND: [string, string][] = [['#ffe0a0', '#d8862c'], ['#a8ecf8', '#1c6ab8'], ['#f0f6ff', '#7a9ccc'], ['#c0ec90', '#1f7a3a'], ['#ffb070', '#8a1c14']];
const tri = (c: Ctx, p: number[], f: string) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
/** 땅마다 다른 풍경. 가로 200, 세로 280 기준 */
function scene(c: Ctx, k: number) {
  const dome = (x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, r * 0.62, 0, Math.PI, 0); c.fill(); };
  if (k === 0) { c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(140, 78, 22, 0, 7); c.fill(); tri(c, [0, 226, 72, 112, 145, 226], '#c8782a'); tri(c, [72, 112, 145, 226, 92, 226], '#8a4a18'); tri(c, [100, 230, 152, 154, 206, 230], '#d88a34'); tri(c, [152, 154, 206, 230, 166, 230], '#9a5620'); dome(40, 292, 120, '#f0b85a'); dome(170, 294, 110, '#dc9a3c'); }
  if (k === 1) { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) dome(-12 + i * 46 - j * 18, 196 + j * 34, 30, ['#d8f6ff', '#62bcea', '#2c86cc'][j]); c.fillStyle = '#1c5aa0'; c.fillRect(0, 262, 200, 30); tri(c, [58, 158, 142, 158, 126, 186, 74, 186], '#6a3818'); tri(c, [99, 74, 99, 152, 146, 152], '#fffaf0'); tri(c, [93, 88, 93, 152, 60, 152], '#f0e0c0'); }
  if (k === 2) { for (const [x, y, w] of [[48, 124, 74], [156, 112, 82], [102, 84, 92]]) { tri(c, [x - w, 250, x, y, x + w, 250], '#7a98c6'); tri(c, [x, y, x + w, 250, x + w * 0.2, 250], '#5272a6'); const h = (250 - y) * 0.34; tri(c, [x - w * 0.34, y + h, x, y, x + w * 0.34, y + h, x + w * 0.14, y + h * 0.78, x, y + h * 1.14, x - w * 0.14, y + h * 0.78], '#fff'); } dome(100, 300, 170, '#fff'); }
  if (k === 3) { for (let i = 0; i < 6; i++) dome(-4 + i * 42, 186 + (i % 2) * 22, 46, i % 2 ? '#1f7a3a' : '#2f9a4a'); c.fillStyle = '#b8a878'; for (let j = 0; j < 4; j++) { c.fillStyle = j % 2 ? '#a89868' : '#c8b888'; c.fillRect(54 + j * 11, 200 - j * 24, 92 - j * 22, 24); } c.fillStyle = '#b8a878'; c.fillRect(58, 216, 84, 34); c.fillStyle = '#2a2418'; c.beginPath(); c.roundRect(88, 212, 24, 40, [12, 12, 0, 0]); c.fill(); c.fillStyle = '#175a2c'; c.fillRect(0, 246, 200, 50); }
  if (k === 4) { for (const [x, y, r] of [[100, 84, 22], [122, 66, 27], [86, 56, 23]]) { c.fillStyle = '#6a4444'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } tri(c, [6, 252, 76, 112, 124, 112, 194, 252], '#3a1c1c'); tri(c, [76, 112, 124, 112, 112, 146, 100, 130, 90, 154], '#ffb01c'); tri(c, [95, 142, 110, 138, 120, 200, 104, 252, 90, 252, 102, 194], '#ff5a14'); c.fillStyle = '#2a1212'; c.fillRect(0, 244, 200, 50); }
}
const trekFace = (c: number) => { const l = landOf(c), n = numOf(c); return cardTex(`trek${l}-${n}`, 0.92, 1.29, (g, W, H) => { sheet(g, W, H, ...LAND[l]); g.save(); g.beginPath(); g.roundRect(9, 9, W - 18, H - 18, 12); g.clip(); scene(g, l); g.restore(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(12, 12, n ? 62 : 104, 50, 11); g.fill(); if (n) label(g, `${n}`, 43, 39, 46, LAND[l][1]); else { label(g, '투자', 46, 38, 30, LAND[l][1]); icon(g, 'gold', 92, 36, 38, false); } if (!n) icon(g, 'x_compass', W / 2, 190, 108); }); };
export class TrekTable extends TableView<TrekView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.9, tilt: 0.5, lookY: 0 }; this.zone = [4.3, -3.9, 3.3]; this.mySpot = V(-4.5, 0, 3.4); this.group.add(mesh(rbox(9.0, 0.06, 7.3, 0.03), surface('velvet', { color: '#2a5a5a', repeat: 3, rough: 0.95 }), 0, 0.02, -0.3)); }
  private x(l: number) { return (l - 2) * 1.36 - 0.42; }
  layout(v: TrekView): Piece[] {
    const out: Piece[] = [], me = this.base, back = backTex('trek', '#2a8a9a', '#0c3a4a', 'x_compass'), my = this.my && v.phase !== 'end', at = sel.value?.card as number | undefined, S = 0.86, Z = -0.28;
    for (let l = 0; l < 5; l++) {
      const x = this.x(l), d = v.drops[l], ok = my && at !== undefined && landOf(at) === l, draw = my && v.phase === 'draw' && d.length > 0 && v.fresh !== l;
      out.push(board(`l${l}`, `${ok},${draw}`, 1.02, 1.3, [x, 0.06, Z], LAND[l][1], (c, W, H) => { c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(10, 10, W - 20, H - 20, 12); c.fill(); label(c, LANDS[l], W / 2, H / 2 - 12, 44, '#fff'); label(c, '버리는 곳', W / 2, H / 2 + 32, 24, '#fff'); }));
      if (ok) out.push({ id: `dt${l}`, look: 'd', still: true, make: () => hitbox(1.05, 1.3), pos: [x, 0.34, Z], tap: () => this.act({ t: 'play', card: at, drop: true }) });
      d.slice(-3).forEach((c, k, a) => out.push({ id: `c${c}`, look: 'f', make: () => flat(trekFace(c), back), pos: [x, 0.09 + k * 0.014, Z], rot: [LIE, 0, 0], scale: S, lit: k === a.length - 1 && draw && LIT, tap: k === a.length - 1 && draw ? () => this.act({ t: 'draw', from: l }) : undefined }));
      for (const p of [0, 1]) {
        const mine = p === me, r = v.rows[p][l], room = mine ? 1.62 : 1.5, st = Math.min(0.34, room / Math.max(1, r.length - 1)), z0 = mine ? 1.02 : -1.62 - st * (r.length - 1);
        r.forEach((c, k) => out.push({ id: `c${c}`, look: 'f', make: () => flat(trekFace(c), back), pos: [x, 0.08 + k * 0.014, z0 + k * st], rot: [LIE, 0, 0], scale: S, from: this.near(p, 4, 0, 0.7), lit: v.last?.seat === p && v.last.card === c && '#ffb03a' }));
        if (mine && ok && fitsRow(r, at!)) out.push({ id: `go${l}`, look: `${r.length}`, still: true, pos: [x, 0.1 + r.length * 0.014, z0 + Math.max(0, r.length - 1) * st + (r.length ? 0.14 : 0)], rot: [LIE, 0, 0], make: plaque('', 0.84, 1.14, (c, W, H) => { c.fillStyle = '#c8f4d4'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1c9a4a'; c.lineWidth = 12; c.setLineDash([22, 14]); c.strokeRect(14, 14, W - 28, H - 28); label(c, '여기에', W / 2, H / 2 - 18, 42, '#12703a'); label(c, '놓기', W / 2, H / 2 + 32, 42, '#12703a'); }), tap: () => this.act({ t: 'play', card: at }) });
        const w = worth(r); if (r.length) out.push(board(`w${p}${l}`, `${w}`, 0.78, 0.27, [x, 0.3, mine ? z0 + (r.length - 1) * st + 0.62 : z0 - 0.64], w < 0 ? '#ffd0c4' : '#d4f4d0', (c, W, H) => label(c, `${w > 0 ? '+' : ''}${w}점`, W / 2, H / 2 + 3, 44, w < 0 ? '#b81c14' : '#14702c')));
      }
    }
    const dk = my && v.phase === 'draw', lv = Math.ceil(v.deck / 6); if (v.deck) out.push({ id: 'deck', look: `${lv}`, still: true, make: () => { const g = flat(null, back); for (let q = 1; q < lv; q++) { const c = flat(null, back); c.position.z = -q * 0.03; g.add(c); } return g; }, pos: [3.72, 0.07 + lv * 0.03, Z], rot: [LIE, 0, 0], scale: 0.95, lit: dk && LIT, tap: dk ? () => this.act({ t: 'draw', from: -1 }) : undefined });
    out.push(board('dn', `${v.deck}`, 0.96, 0.32, [3.72, 0.06, Z + 0.86], '#fffaf0', (c, W, H) => label(c, `${v.deck}장 남음`, W / 2, H / 2 + 2, 33)), board('rd', `${v.round}`, 1.1, 0.34, [3.72, 0.06, Z - 0.9], '#0c3a4a', (c, W, H) => label(c, `${v.round}/3 탐험`, W / 2, H / 2 + 2, 33, '#fff')));
    const act = my && v.phase === 'card'; v.hand.forEach((c, i) => out.push({ id: `c${c}`, look: 'f', make: () => flat(trekFace(c), back), ...this.fan(i, v.hand.length, at === c, 7.2, 0.9), from: [3.7, 0.6, Z], lit: at === c && LIT, tap: act ? () => { sel.value = at === c ? null : { card: c }; } : undefined }));
    return out;
  }
}
const hitbox = (w: number, d: number) => new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));

// ── 김밥 고양이 만두 ───────────────────────────────
const STONE: [string, string][] = [['#d8f4c8', '#3a9a4a'], ['#ffe2b8', '#e08a2c'], ['#fff0d0', '#c8963a'], ['#fff6b0', '#e8b41c'], ['#ffdce8', '#e0689a']];
const slapFace = (k: number) => cardTex(`slap${k}`, 0.92, 1.29, (c, W, H) => { if (!isMove(k)) { sheet(c, W, H, ...STONE[k]); icon(c, WORD_ICON[k], W / 2, 130, 168); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(16, H - 58, W - 32, 43, 9); c.fill(); label(c, WORDS[k], W / 2, H - 35, 34); } else { const m = MOVES[k - 5]; sheet(c, W, H, '#b06af0', '#3a1480', '#ffd23a'); icon(c, m.icon, W / 2, 118, 150); c.fillStyle = '#ffd23a'; c.beginPath(); c.roundRect(12, H - 82, W - 24, 68, 9); c.fill(); label(c, m.name, W / 2, H - 63, 27, '#3a1480'); label(c, m.move, W / 2, H - 33, 25, INK, { max: W - 34 }); } });
export class SlapTable extends TableView<SlapView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.0, tilt: 0.55, lookY: 0.1 }; this.mySpot = V(-4.3, 0, 3.6); this.group.add(...cloth(4.5, '#d8641c')); }
  layout(v: SlapView): Piece[] {
    const out: Piece[] = [], back = backTex('slap', '#ff9a3a', '#b8340c', 'x_hand'), me = this.snap.mySeat, n = v.down.length;
    v.top.forEach((c, k) => { const q = v.pile - v.top.length + k, last = k === v.top.length - 1; out.push({ id: `p${q}`, look: 'f', make: () => flat(slapFace(c), back), pos: [Math.sin(q * 2.1) * 0.14, 0.07 + k * 0.016 + Math.min(0.3, v.pile * 0.004), -0.25 + Math.cos(q * 1.7) * 0.1], rot: [LIE, Math.sin(q * 3.3) * 0.22, 0], scale: 1.6, from: this.near(v.by, 3.1, 0, 1.0), tap: last && this.my ? () => this.act({ t: 'slap', move: -1, tick: v.tick }) : undefined }); });
    out.push(board('say', `${v.say},${v.phase}`, 2.6, 0.56, [0, 0.05, -2.05], '#fffaf0', (c, W, H) => { label(c, v.say < 0 ? '첫 말은 김밥!' : `"${WORDS[v.say]}!"`, W / 2, H / 2 + 1, 27, '#c8340c'); }));
    if (v.pile) out.push(board('pn', `${v.pile}`, 1.1, 0.3, [1.75, 0.05, -0.25], '#ffe9a0', (c, W, H) => label(c, `쌓인 카드 ${v.pile}`, W / 2, H / 2 + 2, 28)));
    v.slaps.forEach((s, k) => { const a = this.angle(s), d = 0.55 + k * 0.12; out.push({ id: `h${s}`, look: 'h', make: () => { const t = cardTex(`hand${this.color(s)}`, 0.9, 0.9, (c, W, H) => { c.fillStyle = this.color(s); c.beginPath(); c.arc(W / 2, H / 2, 98, 0, 7); c.fill(); icon(c, 'x_hand', W / 2, H / 2, 168); }), m = new THREE.Mesh(new THREE.CircleGeometry(0.45, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })), g = new THREE.Group(); g.add(m); return g; }, pos: [-Math.sin(a) * d, 0.5 + k * 0.03, -0.25 + Math.cos(a) * d], rot: [LIE, 0, 0], from: this.near(s, 2.6, 0, 1.3) }); });
    v.down.forEach((d, i) => { const mine = i === me, r = mine ? 2.95 : 3.3, turn = this.my && v.phase === 'flip' && v.turn === i && mine, lv = Math.ceil(d / 4), a = this.near(i, r), s = mine ? 1.12 : n > 6 ? 0.72 : 0.85;
      if (d) out.push({ id: `d${i}`, look: `${lv}`, still: true, make: () => { const g = flat(null, back); for (let q = 1; q < lv; q++) { const c = flat(null, back); c.position.z = -q * 0.035; g.add(c); } return g; }, pos: [a[0], 0.06 + lv * 0.035 * s, a[2]], rot: [LIE, this.face(i), 0], scale: s, lit: (turn || (!mine && v.phase === 'flip' && v.turn === i)) && LIT, tap: turn ? () => this.act({ t: 'flip' }) : undefined });
      const side = Math.abs(a[0]) < 0.5 ? 1 : 0; out.push(board(`n${i}`, `${d}`, 0.86, 0.32, side ? [a[0] + 1.0 * s + 0.1, 0.05, a[2]] : [a[0], 0.05, a[2] + 0.96 * s], d ? '#fffaf0' : '#ffe27a', (c, W, H) => { panel(c, W, H, this.color(i)); label(c, d ? `${d}장` : '0장!', W / 2 + 4, H / 2 + 3, 44); })); });
    return out;
  }
}

// ── 바다 위의 결투 ─────────────────────────────────
const SHIP_LEN = [4.6, 3.6, 2.7, 2.72, 1.82];
let oceanT: THREE.Texture | undefined; const ocean = () => (oceanT ??= canvasTexture(1100, 1100, (c, w) => {
  const g = c.createLinearGradient(0, 0, w, w); g.addColorStop(0, '#1f8ac8'); g.addColorStop(1, '#0c4a86'); c.fillStyle = '#0b2c4c'; c.fillRect(0, 0, w, w); c.fillStyle = g; c.fillRect(100, 100, 1000, 1000); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 4;
  for (let k = 0; k < 190; k++) { const x = 110 + ((k * 397) % 940), y = 116 + ((k * 211) % 960); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 11, x + 28, y); c.quadraticCurveTo(x + 42, y + 11, x + 56, y); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let k = 0; k <= 10; k++) { c.beginPath(); c.moveTo(100 + k * 100, 100); c.lineTo(100 + k * 100, 1100); c.moveTo(100, 100 + k * 100); c.lineTo(1100, 100 + k * 100); c.stroke(); }
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '52px "Black Han Sans", "Apple SD Gothic Neo", sans-serif'; for (let k = 0; k < 10; k++) { c.fillText(`${k + 1}`, 150 + k * 100, 54); c.fillText('가나다라마바사아자차'[k], 50, 152 + k * 100); }
}));
export class SeaTable extends TableView<SeaView> {
  private pull: { k: number; dx: number; dz: number } | null = null; private free: P3 | null = null;
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.1, tilt: 0.44, lookY: 0 }; this.zone = [3.4, -4.9, 4.9]; this.mySpot = V(-3.5, 0, 4.3); }
  /** [칸 크기, 가운데 x, 가운데 z] */
  private sea(mine: boolean): [number, number, number] { return this.setup ? (mine ? [0.6, 0.1, 0.1] : [0.01, 0, -30]) : mine ? [0.38, 0.1, 2.9] : [0.5, 0.1, -2.05]; }
  private get setup() { const v = this.v; return this.snap.mySeat !== null && !v.ready[this.snap.mySeat] && v.winner === null; }
  private where(mine: boolean, x: number, y: number): [number, number] { const [g, cx, cz] = this.sea(mine); return [cx + (x - 4.5) * g, cz + (y - 4.5) * g]; }
  private fleet(): Ship[] | null { return (sel.value?.fleet as Ship[] | undefined) ?? this.v.mine ?? this.v.start; }
  layout(v: SeaView): Piece[] {
    const out: Piece[] = [], me = this.base, foe = 1 - me, setup = this.setup, at = sel.value?.at as number | undefined, pick = sel.value?.ship as number | undefined;
    for (const mine of setup ? [true] : [false, true]) {
      const [g, cx, cz] = this.sea(mine), p = mine ? me : foe, key = mine ? 'm' : 'f';
      out.push({ id: `sea${key}`, look: `${g}`, still: true, pos: [cx - g * 0.5, 0, cz - g * 0.5], make: () => { const e = paint('#0b2c4c', 0.5), o = mesh(rbox(g * 11.3, 0.16, g * 11.3, 0.05), e, 0, 0.08, 0), t = mesh(new THREE.PlaneGeometry(g * 11, g * 11).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: ocean(), roughness: 0.3, clearcoat: 0.5 }), 0, 0.168, 0), q = new THREE.Group(); q.add(o, t); return q; } });
      if (!setup) out.push(board(`n${key}`, `${v.sunk[p].length}`, 2.1, 0.34, [mine ? cx - g * 0.5 : -1.85, 0.06, cz + (mine ? 5.5 : -6.3) * g + (mine ? 0.28 : -0.1)], this.color(p), (c, W, H) => label(c, `${mine && this.snap.mySeat !== null ? '내' : this.snap.seats[p].name} 바다 · 남은 배 ${5 - v.sunk[p].length}척`, W / 2, H / 2 + 1, 20, '#fff', { max: W - 12 })));
      const ships = mine && this.snap.mySeat !== null ? this.fleet() ?? [] : v.shown[p], bad = setup && mine && !!sel.value?.fleet && !okFleet(sel.value.fleet);
      ships.forEach((s, k) => {
        if (!s) return; const len = SHIPS[k].n, [x, z] = this.where(mine, s.x + (s.v ? 0 : (len - 1) / 2), s.y + (s.v ? (len - 1) / 2 : 0)), dead = v.sunk[p].includes(k), held = mine && this.pull?.k === k && this.free, hurt = bad && clash(ships as Ship[], k);
        out.push({ id: `${key}${k}`, look: `${g}${dead}${hurt}`, make: () => { const q = new THREE.Group(), m = sculpt(`ship${k}`), e = (g * len * 0.94) / SHIP_LEN[k]; m.scale.multiplyScalar(e); if (dead || hurt) m.traverse((o) => { const u = o as THREE.Mesh; if (u.isMesh) { const w = (u.material as THREE.MeshStandardMaterial).clone(); w.color.lerp(new THREE.Color(hurt ? '#ff2a1a' : '#241c1a'), hurt ? 0.6 : 0.72); u.material = w; } }); q.add(m, Object.assign(hitbox(g * len, g), { name: 'hit' })); return q; }, pos: held ? this.free! : [x, dead ? 0.12 : 0.17, z], rot: [0, s.v ? -Math.PI / 2 : 0, dead ? 0.08 : 0], still: !!held, tap: setup ? () => this.turnShip(k) : undefined });
        if (setup && pick === k && !held) for (const c of cellsOf(k, s)) { const [a, b] = this.where(true, c % N, Math.floor(c / N)); out.push({ id: `k${c}`, look: 'k', still: true, make: () => mesh(new THREE.BoxGeometry(g * 0.94, 0.01, g * 0.94), new THREE.MeshBasicMaterial({ color: hurt ? BAD : LIT, transparent: true, opacity: 0.55 })), pos: [a, 0.178, b] }); }
      });
      if (!setup) v.shots[p].forEach((h, i) => { if (!h) return; const [x, z] = this.where(mine, i % N, Math.floor(i / N)), last = v.last?.at === i && v.last.seat !== p, from = this.near(1 - p, 4.6, 0, 1.2);
        out.push({ id: `s${key}${i}`, look: `${h}`, make: () => (h === 2 ? flame(g) : splash(g)), pos: [x, h === 2 ? 0.36 + (g - 0.39) * 0.5 : 0.18, z], from: [from[0], 2.2, from[2]] }); if (last) out.push({ id: `l${key}`, look: 'l', still: true, make: () => ring(g * 0.48, '#ffe04a'), pos: [x, 0.19, z] }); });
    }
    if (at !== undefined && this.my && !setup) { const [x, z] = this.where(false, at % N, Math.floor(at / N)); out.push({ id: 'aim', look: 'a', still: true, make: () => { const g = new THREE.Group(), r = ring(0.24, '#ff3a1c'); g.add(r); for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.035), new THREE.MeshBasicMaterial({ color: '#ff3a1c' })); b.rotation.y = a; g.add(b); } return g; }, pos: [x, 0.3, z] }); }
    return out;
  }
  private put(k: number, s: Ship) { const f = (this.fleet() ?? []).map((x) => ({ ...x })), len = SHIPS[k].n; f[k] = { v: s.v, x: Math.max(0, Math.min(s.v ? 9 : N - len, s.x)), y: Math.max(0, Math.min(s.v ? N - len : 9, s.y)) }; sel.value = { fleet: f, ship: k }; }
  /** 처음 누르면 고르고, 고른 배를 다시 누르면 돌린다 */
  private turnShip(k: number) { const f = this.fleet()!; if (sel.value?.ship === k) this.put(k, { ...f[k], v: !f[k].v }); else sel.value = { fleet: f, ship: k }; }
  private cellAt(mine: boolean, x: number, z: number) { const [g, cx, cz] = this.sea(mine), a = Math.round((x - cx) / g + 4.5), b = Math.round((z - cz) / g + 4.5); return a >= 0 && a < N && b >= 0 && b < N ? b * N + a : null; }
  protected override tapAt(x: number, z: number) {
    if (!this.my) return false;
    if (this.setup) { const c = this.cellAt(true, x, z), k = sel.value?.ship as number | undefined; if (c === null || k === undefined) return false; sfx.step(); this.put(k, { ...this.fleet()![k], x: c % N, y: Math.floor(c / N) }); return true; }
    const c = this.cellAt(false, x, z); if (c === null || this.v.shots[1 - this.base][c]) return false; sfx.step(); if (sel.value?.at === c) this.act({ t: 'fire', at: c }); else sel.value = { at: c }; return true;
  }
  override usable(hit: THREE.Intersection) { return this.my && (this.setup ? super.usable(hit) : this.cellAt(false, hit.point.x, hit.point.z) !== null); }
  grab(hit: THREE.Intersection) { const id = findUp<string>(hit.object, 'piece'); if (!this.setup || !id || !/^m\d$/.test(id)) return false; const k = +id[1], s = this.fleet()![k], [x, z] = this.where(true, s.x, s.y); this.pull = { k, dx: x - hit.point.x, dz: z - hit.point.z }; return true; }
  drag(p: THREE.Vector3) { const q = this.pull; if (!q) return; const s = this.fleet()![q.k], len = (SHIPS[q.k].n - 1) / 2, g = this.sea(true)[0]; this.free = [Math.max(-3.4, Math.min(3.4, p.x + q.dx + (s.v ? 0 : len * g))), 0.5, Math.max(-3, Math.min(4, p.z + q.dz + (s.v ? len * g : 0)))]; this.redraw(); }
  release(moved: boolean) { const q = this.pull, f = this.free; this.pull = this.free = null; if (!q || !f || !moved) { this.redraw(); return; } const s = this.fleet()![q.k], len = (SHIPS[q.k].n - 1) / 2, [g, cx, cz] = this.sea(true); sfx.stone(); this.put(q.k, { v: s.v, x: Math.round((f[0] - cx) / g + 4.5 - (s.v ? 0 : len)), y: Math.round((f[2] - cz) / g + 4.5 - (s.v ? len : 0)) }); }
}
const clash = (f: Ship[], k: number) => { const mine = new Set(cellsOf(k, f[k])); return f.some((s, i) => i !== k && cellsOf(i, s).some((c) => mine.has(c))); };
const splash = (g: number) => { const q = new THREE.Group(), w = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }); for (const r of [0.16, 0.34]) q.add(new THREE.Mesh(new THREE.TorusGeometry(g * r, g * 0.035, 6, 28).rotateX(Math.PI / 2), w)); q.add(mesh(new THREE.SphereGeometry(g * 0.1, 14, 10), paint('#f4fbff', 0.3), 0, g * 0.06, 0)); return q; };
const flame = (g: number) => { const q = new THREE.Group(); ([['#8a1c0c', 0.3, 0.3], ['#f03a10', 0.25, 0.5], ['#ffb01c', 0.16, 0.66]] as const).forEach(([c, r, h], k) => q.add(mesh(new THREE.LatheGeometry([[0, 0], [r, h * 0.16], [r * 0.9, h * 0.4], [r * 0.3, h * 0.8], [0, h]].map(([x, y]) => new THREE.Vector2(x * g, y * g)), 14), k ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92 }) : paint(c, 0.6), 0, -g * 0.06, k * 0.02 * g))); return q; };

// ── 다섯 줄 카드 ──────────────────────────────────
const BG = 0.715, TEAM = TEAMS;
let seqT: THREE.Texture | undefined; const seqBoard = () => (seqT ??= canvasTexture(1600, 1600, (c, w) => {
  const g = w / 10; c.fillStyle = '#0e3a2c'; c.fillRect(0, 0, w, w);
  GRID.forEach((k, i) => { const x = (i % 10) * g, y = Math.floor(i / 10) * g; c.save(); c.beginPath(); c.roundRect(x + 4, y + 4, g - 8, g - 8, 12); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(x, y, g, g); if (k < 0) { c.fillStyle = '#f0b01c'; c.fillRect(x, y, g, g); c.fillStyle = '#fff6d0'; c.beginPath(); for (let q = 0; q < 10; q++) { const a = (q * Math.PI) / 5 - Math.PI / 2, r = q % 2 ? 26 : 58; c.lineTo(x + g / 2 + Math.cos(a) * r, y + g / 2 + 4 + Math.sin(a) * r); } c.fill(); } else { const s = Math.floor(k / 13), r = (k % 13) + 1, red = s === 1 || s === 2; c.fillStyle = red ? '#d0201c' : '#141a2c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '78px "Black Han Sans", "Apple SD Gothic Neo", sans-serif'; c.fillText(['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][r], x + g / 2, y + 50); c.font = '74px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; c.fillText('♠♥♦♣'[s] + '\uFE0E', x + g / 2, y + 116); } c.restore(); });
}));
const seqChip = (c: string, locked: boolean) => { const g = new THREE.Group(), r = 0.285, t = cardTex(`seqchip${c}${locked}`, 0.6, 0.6, (x, W) => { x.fillStyle = c; x.fillRect(0, 0, W, W); x.strokeStyle = '#fffaf0'; x.lineWidth = 20; x.setLineDash([26, 26.5]); x.beginPath(); x.arc(100, 100, 86, 0, 7); x.stroke(); x.setLineDash([]); x.lineWidth = 6; x.beginPath(); x.arc(100, 100, 60, 0, 7); x.stroke(); x.fillStyle = locked ? '#ffd23a' : 'rgba(255,255,255,.28)'; x.beginPath(); for (let q = 0; q < 10; q++) { const a = (q * Math.PI) / 5 - Math.PI / 2, rr = q % 2 ? 19 : 44; x.lineTo(100 + Math.cos(a) * rr, 104 + Math.sin(a) * rr); } x.fill(); }); g.add(mesh(new THREE.CylinderGeometry(r, r, 0.09, 40), [gloss(c, 0.3), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.35, clearcoat: 0.6 }), gloss(c, 0.3)], 0, 0.045, 0)); return g; };
export class SeqTable extends TableView<SeqView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.7, tilt: 0.42, lookY: 0 }; this.zone = [3.9, -4.2, 3.2]; this.mySpot = V(-4.35, 0, 3.5); const w = BG * 10; this.group.add(mesh(rbox(w + 0.36, 0.12, w + 0.36, 0.05), surface('walnut', { repeat: 1, rough: 0.4 }), 0, 0.05, -0.62), mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: seqBoard(), roughness: 0.5 }), 0, 0.113, -0.62)); }
  override color(seat: number) { return TEAM[teamOf(seat, this.snap.seats.length)]; }
  private pt(i: number): [number, number] { return [((i % 10) - 4.5) * BG, (Math.floor(i / 10) - 4.5) * BG - 0.62]; }
  layout(v: SeqView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = this.snap.seats.length, my = this.my, at = sel.value?.card as number | undefined, team = me === null ? -1 : teamOf(me, n), lock = new Set(v.rows.flatMap((r) => r.cells)), can = my && at !== undefined ? spotsFor(v, team, at) : [];
    v.b.forEach((t, i) => { if (t < 0) return; const [x, z] = this.pt(i), cut = can.includes(i); out.push({ id: `c${i}`, look: `${t}${lock.has(i)}`, make: () => seqChip(TEAM[t], lock.has(i)), pos: [x, cut ? 0.28 : 0.115, z], from: v.last ? this.near(v.last.seat, 4.4, 0, 1) : undefined, tap: cut ? () => this.act({ t: 'play', card: at, at: i }) : undefined }); });
    v.rows.forEach((r, k) => { const [a, b] = [this.pt(r.cells[0]), this.pt(r.cells[4])], dx = b[0] - a[0], dz = b[1] - a[1]; out.push({ id: `line${k}`, look: 'l', still: true, make: () => mesh(rbox(Math.hypot(dx, dz) + 0.3, 0.03, 0.1, 0.014), GOLD()), pos: [(a[0] + b[0]) / 2, 0.23, (a[1] + b[1]) / 2], rot: [0, -Math.atan2(dz, dx), 0] }); });
    for (const i of can) if (v.b[i] < 0) { const [x, z] = this.pt(i); out.push({ id: `g${i}`, look: 'g', still: true, make: () => { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.BoxGeometry(BG * 0.95, 0.012, BG * 0.95), new THREE.MeshBasicMaterial({ color: '#2ad870', transparent: true, opacity: 0.4 })), Object.assign(ring(0.27, '#12b050'), {})); return q; }, pos: [x, 0.125, z], tap: () => this.act({ t: 'play', card: at, at: i }) }); }
    if (v.last) { const [x, z] = this.pt(v.last.at); out.push({ id: 'last', look: 'l', still: true, make: () => ring(0.33, '#ffcf2e'), pos: [x, 0.14, z] }); }
    v.hand.forEach((c, i) => { const dup = v.hand.indexOf(c) !== i, dead = my && !spotsFor(v, team, c).length; out.push({ id: `h${c}${dup ? 'b' : ''}`, look: `${c}`, make: () => { const g = makeCard(c, true); g.userData.size = [0.92, 1.29]; g.userData.face = (g.children[0] as THREE.Mesh).material; return g; }, ...this.fan(i, v.hand.length, at === c && sel.value?.i === i, 6.9, 1.0), from: [0, 0.6, 0], dim: dead, lit: at === c && sel.value?.i === i && LIT, tap: my ? () => { sel.value = at === c && sel.value?.i === i ? null : { card: c, i }; } : undefined }); });
    return out;
  }
}

// ── 고스톱 ─────────────────────────────────────
const HW = 0.84, HH = 1.29, hwa = new Map<number, THREE.Texture>();
export const hwatuMap = (c: number) => { let t = hwa.get(c); if (!t) { t = twin(texture('tex/hwatu')); t.repeat.set(1 / 12, 1 / 5); const [x, y] = c < 0 ? [0, 4] : [monthOf(c), c % 4]; t.offset.set(x / 12, 1 - (y + 1) / 5); hwa.set(c, t); } return t; };
/** 화투는 트럼프보다 두껍고 모서리가 각지다 */
export const hwatu = (c: number) => { const g = flat(hwatuMap(c), hwatuMap(-1), HW, HH), e = mesh(rbox(HW * 0.995, HH * 0.995, 0.03, 0.012), paint('#a81814', 0.45), 0, 0, -0.019); (g.children[1] as THREE.Mesh).position.z = -0.038; g.add(e); return g; };
const SORTS = ['gwang', 'yeol', 'tti', 'pi'] as const;
export class GostopTable extends TableView<GoView> {
  private slots: number[] = Array(12).fill(-1); private deal = 0; private seen = -1; private fresh = false; private held = new Map<number, P3>();
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.0, tilt: 0.5, lookY: 0.1 }; this.zone = [4.6, -4.4, 3.5]; this.mySpot = V(-4.7, 0, 3.3); this.group.add(mesh(rbox(9.6, 0.08, 8.0, 0.04), surface('velvet', { color: '#1f6a3c', repeat: 4, rough: 1 }), 0, 0.02, -0.5), mesh(rbox(9.9, 0.06, 8.3, 0.03), surface('velvet', { color: '#a81c1c', repeat: 4, rough: 1 }), 0, 0.01, -0.5)); }
  private slotPos(month: number, k: number): P3 { const s = Math.max(0, this.slots.indexOf(month)), col = s >> 1, row = s % 2, x = [-1.02, 1.02, -2.08, 2.08, -3.14, 3.14][col]; return [x + k * 0.17, 0.08 + k * 0.045, (row ? 0.52 : -0.84) + k * 0.05]; }
  protected override onState(v: GoView, first: boolean) {
    this.fresh = !first && v.tick !== this.seen; this.seen = v.tick; if (v.deal !== this.deal) { this.slots.fill(-1); this.deal = v.deal; }
    const M = new Set([...v.floor, ...(v.last ? [...v.last.put, ...(v.last.flip === null ? [] : [v.last.flip])] : [])].map(monthOf)), live = new Set(v.floor.map(monthOf));
    this.held.clear(); const put = (m: number) => { if (!this.slots.includes(m)) { const i = this.slots.indexOf(-1); if (i >= 0) this.slots[i] = m; } };
    for (const m of live) put(m); for (const m of M) put(m);
    // 방금 낸 카드와 뒤집은 카드는 바닥에 잠깐 놓였다가 먹은 자리로 간다
    for (const c of [...(v.last?.put ?? []), ...(v.last?.flip != null ? [v.last.flip] : [])]) this.held.set(c, this.slotPos(monthOf(c), 1 + (c === v.last!.flip ? 1 : 0)));
    this.slots = this.slots.map((m) => (m >= 0 && !live.has(m) ? -1 : m));
  }
  /** 먹은 카드를 종류별로 늘어놓는 자리 */
  private pile(p: number, got: number[]): { pos: P3; scale: number }[] {
    const me = this.snap.mySeat ?? 0, n = this.snap.seats.length, mine = p === me, order = SORTS.map((k) => got.filter((c) => sortOf(c) === k)), res = new Map<number, { pos: P3; scale: number }>();
    const wide = mine ? 7.9 : n === 2 ? 7.4 : 4.3, scale = mine ? 0.66 : n === 2 ? 0.58 : 0.46, cx = mine || n === 2 ? 0 : (p - me + 3) % 3 === 1 ? -2.35 : 2.35, z = mine ? 2.28 : n === 2 ? -3.3 : -3.35, w = HW * scale, groups = order.filter((g) => g.length), cnt = got.length - groups.length, room = wide - groups.length * (w + 0.12), st = Math.min(w * 0.62, room / Math.max(1, cnt));
    let x = -(groups.reduce((a, g) => a + w + 0.12 + (g.length - 1) * st, 0) - w - 0.12) / 2, k = 0; for (const g of groups) { for (const c of g) { res.set(c, { pos: [cx + x, 0.08 + (k++ % 30) * 0.02, z], scale }); x += st; } x += w + 0.12 - st; }
    return got.map((c) => res.get(c)!);
  }
  layout(v: GoView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = this.snap.seats.length, my = this.my, at = sel.value?.card as number | undefined, playing = my && v.phase === 'play', pick = my && v.phase === 'pick' ? v.floor.filter((c) => monthOf(c) === monthOf(v.flip!) && c !== v.flip) : [], ch = playing && at !== undefined ? choice(v.floor, at) : null, show = v.phase === 'end' || v.over, last = v.last, fresh = this.fresh; this.fresh = false;
    const by = new Map<number, number>(); [...v.floor].sort((a, b) => Number(a === v.flip) - Number(b === v.flip)).forEach((c) => { const m = monthOf(c), k = by.get(m) ?? 0; by.set(m, k + 1); const hit = playing && at !== undefined && m === monthOf(at), ask = pick.includes(c) || !!ch?.includes(c); out.push({ id: `c${c}`, look: 'f', make: () => hwatu(c), pos: this.slotPos(m, k), rot: [LIE, ((c * 7) % 5 - 2) * 0.02, 0], scale: 0.88, from: [0, 0.8, -0.16], delay: fresh && c === last?.flip ? 500 : 0, lit: ask ? LIT : hit ? '#8af0a8' : c === v.flip && '#ffb03a', tap: ask ? () => this.act(ch ? { t: 'play', card: at, take: c } : { t: 'pick', take: c }) : hit ? () => this.act({ t: 'play', card: at }) : undefined }); });
    if (v.deck) { const lv = Math.ceil(v.deck / 3); out.push({ id: 'deck', look: `${lv}`, still: true, make: () => { const g = flat(hwatuMap(-1), hwatuMap(-1), HW, HH); g.add(mesh(rbox(HW * 0.99, HH * 0.99, lv * 0.05, 0.012), paint('#a81814', 0.45), 0, 0, -lv * 0.025 - 0.006)); return g; }, pos: [0, 0.07 + lv * 0.05, -0.16], rot: [LIE, 0, 0], scale: 0.88, lit: playing && v.skip[me!] > 0 && LIT, tap: playing && v.skip[me!] > 0 ? () => this.act({ t: 'turn' }) : undefined }); }
    v.got.forEach((g, p) => { const L = this.pile(p, g), t = tally(g), mine = p === me; g.forEach((c, k) => { const h = this.held.get(c), took = last?.took.includes(c), stay = (q: P3, m: number): P3[] => Array.from({ length: m }, () => [q[0], q[1] + 0.05, q[2]] as P3); out.push({ id: `c${c}`, look: 'f', make: () => hwatu(c), pos: L[k].pos, rot: [LIE, 0, 0], scale: L[k].scale, lit: took && '#ffcf2e', ...(fresh && took && (h ? { from: [0, 0.9, -0.16] as P3, path: [...stay(h, c === last!.flip ? 3 : 5), L[k].pos], delay: c === last!.flip ? 420 : 0 } : { delay: 900 })) }); });
      const a: P3 = mine || (me === null && p === 0) ? [0, 0.06, 3.0] : n === 2 ? [0, 0.06, -2.66] : [(p - this.base + 3) % 3 === 1 ? -2.35 : 2.35, 0.06, -2.78];
      out.push(board(`n${p}`, `${t.total},${v.counts[p]},${v.gos[p]},${v.score[p]},${v.turn === p}`, 2.9, 0.44, a, v.turn === p && !show ? '#ffe48a' : '#fffaf0', (c, W, H) => { panel(c, W, H, this.color(p)); label(c, `${t.total}점`, 30, H / 2 + 1, 21, '#c81c14', { max: 44 }); label(c, `${v.gos[p] ? `${v.gos[p]}고 · ` : ''}피 ${t.pi}${mine ? '' : ` · 손 ${v.counts[p]}`} · 누적 ${v.score[p]}`, 126, H / 2 + 1, 17, INK, { max: 142 }); })); });
    if (last?.note) out.push(board('note', `${v.tick}`, 3.2, 0.42, [0, 0.5, 1.45], '#c81c14', (c, W, H) => label(c, last.note, W / 2, H / 2 + 1, 15, '#fff', { max: W - 12 })));
    v.hand.forEach((c, i) => out.push({ id: `c${c}`, look: 'f', make: () => hwatu(c), ...this.fan(i, v.hand.length, at === c, 7.2, 0.9), from: [0, 0.7, -0.2], lit: at === c ? LIT : playing && v.floor.some((x) => monthOf(x) === monthOf(c)) && '#8af0a8', tap: playing ? () => { if (at === c && !choice(v.floor, c)) this.act({ t: 'play', card: c }); else sel.value = at === c ? null : { card: c }; } : undefined }));
    return out;
  }
}
