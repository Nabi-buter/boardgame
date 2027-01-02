/** 왕과 농노, 마지막 한 장, 폭탄 77, 바퀴벌레 떠넘기기, 저택의 비밀, 금광의 배신자 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { BUGS, itIs } from '../../../shared/games/bugs.ts';
import type { BugsView } from '../../../shared/games/bugs.ts';
import { DOORS, GH, GW, HALL, PLAN, ROOMS, SUSPECTS, cardOf, cell, isPathCell, passage, reach, roomAt, xy } from '../../../shared/games/clue.ts';
import type { ClueView } from '../../../shared/games/clue.ts';
import { FOUR, WILD, canPlay, hueOf, valOf } from '../../../shared/games/colors.ts';
import type { ColorsView } from '../../../shared/games/colors.ts';
import { BREAK, FIX, GX, MAP, PATHS, ROCK, TOOL_ICON, cardName, fixes, frontier, isPath, pathError, turned } from '../../../shared/games/dig.ts';
import type { DigView } from '../../../shared/games/dig.ts';
import { DOUBLE, LIMIT, LIVES, TURN, boom, cardText } from '../../../shared/games/lobo.ts';
import type { LoboView } from '../../../shared/games/lobo.ts';
import { JESTER, RANKS, placeName } from '../../../shared/games/ranks.ts';
import type { RanksView } from '../../../shared/games/ranks.ts';
import { sfx } from '../../sound.ts';
import { sel } from '../../state.ts';
import { image, texture } from '../assets.ts';
import { dieQuat, makeDie, makePawn } from '../pieces.ts';
import { gloss, GOLD, V, mesh, paint, rbox, surface } from '../util.ts';
import type { Ctx } from '../util.ts';
import { throwDie } from './dice.ts';
import { BAD, GOOD, INK, LIE, LIT, TableView, backTex, cardTex, drawn, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
export const cloth = (r: number, color: string) => [mesh(new THREE.CylinderGeometry(r, r, 0.04, 90), surface('velvet', { color, repeat: 3, rough: 0.95 }), 0, 0.02, 0), mesh(new THREE.TorusGeometry(r, 0.035, 10, 100).rotateX(Math.PI / 2).scale(1, 0.12, 1), GOLD(), 0, 0.041, 0)];
/** 같은 카드가 여러 장일 때도 겹치지 않는 이름 */
export const beside = (a: P3): P3 => (a[2] > 1.4 ? [Math.sign(a[0]) * Math.max(3.05, Math.abs(a[0])), a[1], 1.4] : a);
export const keyed = (h: number[]) => { const n = new Map<number, number>(); return h.map((c) => { const k = n.get(c) ?? 0; n.set(c, k + 1); return `h${c}-${k}`; }); };
/** 다른 사람이 들고 있는 뒷면 카드들 */
export const holds = (out: Piece[], at: P3, i: number, n: number, back: THREE.Texture, max = 9, scale = 0.62) => { const m = Math.min(n, max), gap = Math.min(0.3, 1.7 / Math.max(m, 1)); for (let k = 0; k < m; k++) out.push({ id: `o${i}-${k}`, look: 'b', make: () => flat(null, back), pos: [at[0] + (k - (m - 1) / 2) * gap, 0.05 + k * 0.012, at[2]], rot: [LIE, 0, 0], scale }); };
export const board = (id: string, look: string, w: number, h: number, pos: P3, bg: string, draw: (c: Ctx, W: number, H: number) => void): Piece => ({ id, look, still: true, pos, rot: [LIE, 0, 0], make: plaque('', w, h, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); draw(c, W, H); }) });

// ── 왕과 농노 ──────────────────────────────────
export const RANK_ICON = ['', 'p_king', 'd_bishop', 'p_baron', 'p_countess', 'd_nun', 'p_knight', 'd_seam', 'd_mason', 'd_cook', 'd_shep', 'd_miner', 'd_serf', 'd_jester'];
const RANK_TONE: [string, string][] = [['', ''], ['#ffe9a0', '#c8861c'], ['#ffd8d0', '#a82a2c'], ['#f0d4e0', '#8a2a54'], ['#cff0e4', '#1c7a62'], ['#dce0f0', '#3a4470'], ['#dcecfa', '#3a6aa8'], ['#d0f0ee', '#2a8a8a'], ['#ece2d2', '#8a705a'], ['#ffe4d4', '#d0582c'], ['#e4f0c8', '#6a8a2c'], ['#fff0bc', '#b87a1c'], ['#e6dcc6', '#8a7448'], ['#e8d8ff', '#6a2ac0']];
export const rankFace = (r: number) => cardTex(`rank${r}`, 0.92, 1.29, (c, W, H) => {
  sheet(c, W, H, ...RANK_TONE[r]); c.save(); c.beginPath(); c.roundRect(9, 9, W - 18, H - 18, 12); c.clip(); icon(c, RANK_ICON[r], W / 2, 146, 196); c.restore();
  const t = r === JESTER ? '★' : `${r}`; c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(38, 40, 27, 0, 7); c.fill(); label(c, t, 38, 42, r > 9 ? 32 : 38, RANK_TONE[r][1]);
  c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(16, H - 56, W - 32, 40, 9); c.fill(); label(c, RANKS[r], W / 2, H - 35, 28, INK, { max: W - 46 });
});
/** 카드를 눌렀을 때 함께 고를 카드 */
export function ranksPick(v: RanksView, i: number, was: number[], max: number): number[] {
  const h = v.hand, r = h[i];
  if (was.includes(i)) return was.filter((x) => x !== i);
  if (v.phase === 'tax') return [...was, i].slice(-max);
  if (r === JESTER) return [...was, i];
  const all = h.flatMap((c, k) => (c === r ? [k] : [])), wild = h.flatMap((c, k) => (c === JESTER ? [k] : []));
  if (was.some((k) => h[k] === r)) return [...was, i];
  if (!v.pile) return [...all, ...was.filter((k) => h[k] === JESTER)];
  return [...all, ...wild].slice(0, Math.max(v.pile.n, 1));
}
export class RanksTable extends TableView<RanksView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.5); this.group.add(...cloth(4.7, '#5a2a6a')); }
  layout(v: RanksView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = v.order.length, back = backTex('ranks', '#7a2a9a', '#2a0a3a', 'crown'), is = (sel.value?.is as number[] | undefined) ?? [], act = this.my && (v.phase === 'play' || v.phase === 'tax'), max = v.tax.find((t) => t.from === me)?.n ?? 0;
    v.order.forEach((p, k) => {
      const mine = p === me, a = beside(this.near(p, 3.75, 0, 0.06)), done = v.out.indexOf(p), b: P3 = mine ? [0, 0.06, 2.6] : [a[0], 0.06, a[2] + 0.62]; if (!mine) holds(out, a, p, v.counts[p], back, 9, 0.58);
      out.push(board(`n${p}`, `${k},${v.counts[p]},${done},${v.passed[p]},${v.score[p]}`, 1.55, 0.4, b, done >= 0 ? '#ffe08a' : v.passed[p] ? '#d8d0c4' : '#fffaf0', (c, W, H) => { c.fillStyle = this.color(p); c.fillRect(0, 0, 7, H); label(c, placeName(k, n), 54, H / 2 + 1, 25, '#6a1c5a', { max: 78 }); label(c, done >= 0 ? `${done + 1}등!` : v.passed[p] ? '패스' : `${v.counts[p]}장`, 143, H / 2 + 1, 24, INK, { max: 96 }); }));
    });
    if (v.pile && v.played) { const c = v.played.cards, g = Math.min(0.8, 4.2 / c.length); c.forEach((r, i) => out.push({ id: `p${v.pile!.rank}-${v.pile!.n}-${i}`, look: `${r}`, make: () => flat(rankFace(r), back), pos: [(i - (c.length - 1) / 2) * g, 0.07 + i * 0.012, -0.35], rot: [LIE, 0, 0], scale: 1.06, from: this.near(v.played!.seat, 3.9, 0, 0.7), delay: i * 50 })); }
    const ids = keyed(v.hand); v.hand.forEach((r, i) => { const on = is.includes(i), low = act && v.phase === 'play' && v.pile && r !== JESTER && r >= v.pile.rank; out.push({ id: ids[i], look: 'f', make: () => flat(rankFace(r), back), ...this.fan(i, v.hand.length, on, 7.4, 0.95), from: [0, 0.6, 0], lit: on && LIT, dim: !act || !!low, tap: act && !low ? () => { const l = ranksPick(v, i, is, max); sel.value = l.length ? { is: l } : null; } : undefined }); });
    return out;
  }
}

// ── 마지막 한 장 ────────────────────────────────
export const HUE = ['#e0281c', '#f5b50a', '#1f9a3c', '#1c5ad8'];
function sign(c: Ctx, v: number, x: number, y: number, s: number, color: string) {
  c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = color; c.lineWidth = s * 0.15; c.lineCap = c.lineJoin = 'round';
  if (v < 10) label(c, `${v}`, 0, s * 0.04, s, color);
  else if (v === 10) { c.beginPath(); c.arc(0, 0, s * 0.38, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-s * 0.25, -s * 0.25); c.lineTo(s * 0.25, s * 0.25); c.stroke(); }
  else if (v === 11) for (const k of [0, 1]) { c.save(); c.rotate(k * Math.PI + 0.5); c.beginPath(); c.moveTo(-s * 0.3, -s * 0.13); c.lineTo(s * 0.2, -s * 0.13); c.stroke(); c.beginPath(); c.moveTo(s * 0.42, -s * 0.13); c.lineTo(s * 0.16, -s * 0.34); c.lineTo(s * 0.16, s * 0.08); c.fill(); c.restore(); }
  else if (v === 12) for (const [a, b] of [[-0.14, 0.12], [0.14, -0.12]]) { c.save(); c.translate(a * s, b * s); c.rotate(0.18); c.fillStyle = color; c.strokeStyle = '#fff'; c.lineWidth = s * 0.06; c.beginPath(); c.roundRect(-s * 0.2, -s * 0.29, s * 0.4, s * 0.58, s * 0.07); c.fill(); c.stroke(); c.restore(); }
  c.restore();
}
export const hueFace = (card: number) => cardTex(`hue${card}`, 0.92, 1.29, (c, W, H) => {
  const h = hueOf(card), v = valOf(card), wild = h < 0, k = wild ? '#1c1c28' : HUE[h]; c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H); c.fillStyle = k; c.beginPath(); c.roundRect(11, 11, W - 22, H - 22, 14); c.fill();
  c.save(); c.translate(W / 2, H / 2); c.beginPath(); c.arc(0, 0, 80, 0, 7); c.restore();
  if (wild) { c.save(); c.clip(); HUE.forEach((q, i) => { c.fillStyle = q; c.fillRect(i % 2 ? W / 2 : 0, i > 1 ? H / 2 : 0, W / 2, H / 2); }); c.restore(); c.save(); c.translate(W / 2, H / 2); c.beginPath(); c.arc(0, 0, 80, 0, 7); c.restore(); c.lineWidth = 6; c.strokeStyle = '#fffdf8'; c.stroke(); }
  else { c.fillStyle = '#fffdf8'; c.fill(); }
  if (card === FOUR) label(c, '+4', W / 2, H / 2 + 4, 96, '#fff', { stroke: '#1c1c28' }); else if (!wild) sign(c, v, W / 2, H / 2, 128, k); else label(c, '색', W / 2, H / 2 + 4, 96, '#fff', { stroke: '#1c1c28' });
  for (const s of [-1, 1]) { c.save(); c.translate(W / 2 + s * (W / 2 - 36), H / 2 + s * (H / 2 - 40)); if (s > 0) c.rotate(Math.PI); if (wild || v === 12) label(c, card === FOUR ? '+4' : v === 12 ? '+2' : '★', 0, 2, 34, '#fff'); else sign(c, v, 0, 0, 40, '#fff'); c.restore(); }
});
export class ColorsTable extends TableView<ColorsView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.64, lookY: 0.15 }; this.mySpot = V(-4.6, 0, 3.6); this.group.add(...cloth(4.5, '#2a3458')); }
  layout(v: ColorsView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('colors', '#2a2a3c', '#0c0c18', 'star'), can = (c: number) => this.my && this.snap.actors[0] === me && canPlay(v.top, v.hue, v.hand, c) && (v.drew === null || v.drew === c), pick = sel.value?.card as number | undefined;
    out.push({ id: 'dir', look: `${v.hue}${v.dir}`, still: true, pos: [0, 0.045, -0.35], rot: [LIE, 0, 0], make: () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: HUE[v.hue], side: THREE.DoubleSide }), r = 1.95; for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; g.add(new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r + 0.07, 40, 1, a + 0.25, 1.05), m)); const t = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.22, 0), new THREE.Vector2(0.22, 0), new THREE.Vector2(0, 0.34)])), m), e = v.dir > 0 ? a + 0.25 : a + 1.3; t.position.set(Math.cos(e) * r, Math.sin(e) * r, 0); t.rotation.z = v.dir > 0 ? e + Math.PI : e; g.add(t); } return g; } });
    for (let k = 0; k < Math.min(5, Math.ceil(v.deck / 16)); k++) out.push({ id: `d${k}`, look: 'd', make: () => flat(null, back), pos: [-0.72, 0.06 + k * 0.03, -0.35], rot: [LIE, 0, 0], tap: this.my && v.drew === null && this.snap.actors[0] === me ? () => this.act({ t: 'draw' }) : undefined });
    [...v.under, v.top].forEach((c, k, l) => { const id = v.piled - l.length + k; out.push({ id: `t${id}`, look: `${c}`, make: () => flat(hueFace(c), back), pos: [0.62, 0.06 + k * 0.014, -0.35], rot: [LIE, 0, Math.sin(id * 2.4) * 0.22], from: k === l.length - 1 ? this.near(v.by, 3.9, 0, 0.7) : undefined }); });
    v.counts.forEach((n, i) => { if (i === me) return; const a = beside(this.near(i, 3.7, 0, 0.06)); holds(out, a, i, n, back); out.push(board(`n${i}`, `${n}${v.risk === i}`, v.risk === i ? 1.4 : 0.7, 0.36, [a[0], 0.06, a[2] + 0.62], v.risk === i ? '#ffcf2e' : '#fffaf0', (c, W, H) => label(c, v.risk === i ? '한 장 남음!' : `${n}장`, W / 2, H / 2 + 1, v.risk === i ? 30 : 62, INK, { max: W - 10 }))); });
    const ids = keyed(v.hand); v.hand.forEach((c, i) => { const ok = can(c), on = pick === c && ids.indexOf(`h${c}-0`) === i; out.push({ id: ids[i], look: 'f', make: () => flat(hueFace(c), back), ...this.fan(i, v.hand.length, on, 7.2, 0.95), from: [-0.72, 0.5, -0.35], lit: on && LIT, dim: !ok, tap: ok ? () => { if (c >= WILD) sel.value = on ? null : { card: c }; else this.act({ t: 'play', card: c }); } : undefined }); });
    return out;
  }
}

// ── 폭탄 77 ───────────────────────────────────
const loboFace = (n: number) => cardTex(`lobo${n}`, 0.92, 1.29, (c, W, H) => {
  const el = n > 0 && n < 100 && n % 11 === 0, sp = n === DOUBLE || n === TURN || n <= 0, [a, b] = el ? ['#ff9a6a', '#c81c1c'] : n === 76 ? ['#e8a0ff', '#6a1cb0'] : sp ? ['#a8f0b8', '#1c8a4a'] : ['#ffe8a0', '#e0901c']; sheet(c, W, H, a, b);
  if (n === DOUBLE || n === TURN) { c.save(); c.translate(W / 2, 118); if (n === TURN) sign(c, 11, 0, 0, 120, '#fff'); else label(c, '×2', 0, 4, 100, '#fff', { stroke: b }); c.restore(); label(c, cardText(n), W / 2, H - 52, 42, '#fff', { stroke: b }); }
  else { label(c, cardText(n), W / 2, H / 2 - 4, n < 0 || n > 9 ? 108 : 146, '#fff', { stroke: b, max: W - 34 }); label(c, el ? '11의 배수' : n === 0 ? '그대로' : n < 0 ? '빼기' : n === 76 ? '펑 직전!' : '더하기', W / 2, H - 42, 27, '#fff', { stroke: b }); }
});
export class LoboTable extends TableView<LoboView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.2, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.5, 0, 3.5); this.group.add(...cloth(4.6, '#7a2418')); }
  layout(v: LoboView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('lobo', '#d8481c', '#4a0c08', 'dynamite'), hot = v.total >= 60, pick = sel.value?.card as number | undefined, act = this.my && v.phase === 'play';
    out.push(board('sum', `${v.total}`, 2.3, 1.05, [0, 0.06, -1.55], hot ? '#c81c1c' : '#1c2030', (c, W, H) => { c.strokeStyle = '#e8b84a'; c.lineWidth = 4; c.strokeRect(5, 5, W - 10, H - 10); label(c, '지금 합계', W / 2, 17, 15, '#ffe8a0'); label(c, `${v.total}`, W / 2, H / 2 + 11, 58, hot ? '#fff' : '#ffd84a', { max: W - 104 }); label(c, `/ ${LIMIT}`, W - 28, H - 19, 16, '#ffe8a0'); }));
    v.pile.forEach((c, k) => { const id = v.piled - v.pile.length + k; out.push({ id: `t${id}`, look: `${c}`, make: () => flat(loboFace(c), back), pos: [0.62, 0.06 + k * 0.014, 0.1], rot: [LIE, 0, Math.sin(id * 2.4) * 0.2], from: k === v.pile.length - 1 ? this.near(v.by, 3.9, 0, 0.7) : undefined, lit: k === v.pile.length - 1 && !!v.hit && BAD }); });
    for (let k = 0; k < Math.min(4, Math.ceil(v.deck / 14)); k++) out.push({ id: `d${k}`, look: 'd', make: () => flat(null, back), pos: [-0.62, 0.06 + k * 0.03, 0.1], rot: [LIE, 0, 0] });
    if (v.hit) out.push(board(`hit${v.piled}`, 'x', 2.6, 0.46, [0, 0.12, 1.2], '#ffd4cc', (c, W, H) => label(c, v.hit!.big ? `펑! ${LIMIT} 이상이 됐어요` : `${v.hit!.total}${/[245]$/.test(`${v.hit!.total}`) ? '는' : '은'} 11의 배수!`, W / 2, H / 2 + 1, 19, '#a81c1c', { max: W - 12 })));
    v.lives.forEach((l, i) => { const mine = i === me, a = beside(this.near(i, 3.75, 0, 0.06)); if (!mine && l >= 0) holds(out, a, i, v.counts[i], back, 5);
      out.push(board(`n${i}`, `${l}`, 1.3, 0.42, mine ? [0, 0.06, 2.6] : [a[0], 0.06, a[2] + (l < 0 ? 0 : 0.64)], l < 0 ? '#5a5f70' : '#fffaf0', (c, W, H) => { if (l < 0) return label(c, '탈락', W / 2, H / 2 + 2, 38, '#fff'); if (!l) return label(c, '마지막 기회!', W / 2, H / 2 + 2, 30, '#c81c1c'); for (let k = 0; k < LIVES; k++) { c.globalAlpha = k < l ? 1 : 0.18; icon(c, 'heart', W / 2 + (k - 1) * 54, H / 2, 46, false); } c.globalAlpha = 1; })); });
    const ids = keyed(v.hand); v.hand.forEach((c, i) => { const on = pick === c && ids[i] === `h${c}-0`, b = boom(v.total, c); out.push({ id: ids[i], look: 'f', make: () => flat(loboFace(c), back), ...this.fan(i, v.hand.length, on, 6, 1.02), scale: 1.08, from: [-0.62, 0.5, 0.1], lit: on ? (b ? BAD : LIT) : false, dim: !act, tap: act ? () => (on ? this.act({ t: 'play', card: c }) : (sel.value = { card: c })) : undefined }); });
    return out;
  }
}

// ── 바퀴벌레 떠넘기기 ───────────────────────────────
const BUG_TONE: [string, string][] = [['#ffd8b0', '#a84a1c'], ['#e4d0f4', '#5a3a8a'], ['#cfeaf0', '#2a6a7a'], ['#dcf0b8', '#4a7a1c'], ['#ffe8a8', '#c87a14'], ['#e8d4e4', '#5a2a50'], ['#e4e0ea', '#5a5468'], ['#d4f4c0', '#3a8a24']];
const bugFace = (k: number, n = 1) => cardTex(`bug${k}:${n}`, 0.92, 1.29, (c, W, H) => { sheet(c, W, H, ...BUG_TONE[k]); icon(c, BUGS[k].icon, W / 2, 124, 172); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(16, H - 60, W - 32, 44, 10); c.fill(); label(c, BUGS[k].name, W / 2, H - 37, 34, INK, { max: W - 44 }); if (n > 1) { c.fillStyle = n >= 3 ? '#d81c1c' : '#1c2030'; c.beginPath(); c.arc(W - 46, 46, 37, 0, 7); c.fill(); label(c, `${n}`, W - 46, 49, 56, '#fff'); } });
export class BugsTable extends TableView<BugsView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.7, 0, 3.5); this.group.add(...cloth(4.8, '#4a6a2a')); }
  layout(v: BugsView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('bugs', '#7a2a8a', '#2a0a34', 'b_roach'), pick = sel.value?.card as number | undefined, act = this.my && v.phase === 'give';
    v.open.forEach((o, i) => {
      const mine = i === me, q0 = this.near(i, 3.75, 0, 0.05), a: P3 = [Math.max(-2.95, Math.min(2.95, q0[0])), q0[1], Math.min(1.25, q0[2])], ks = o.flatMap((n, k) => (n ? [k] : [])), sc = mine ? 0.62 : 0.56, per = mine ? 8 : 4, w = sc * 1.06;
      ks.forEach((k, j) => { const row = Math.floor(j / per), len = Math.min(per, ks.length - row * per), x = ((j % per) - (len - 1) / 2) * w, p: P3 = mine ? [x, 0.055, 2.5] : [a[0] + x, 0.055, a[2] - 0.18 + row * sc * 1.36]; for (let q = 1; q < o[k]; q++) out.push({ id: `u${i}-${k}-${q}`, look: 'u', make: () => flat(null, back), pos: [p[0] - q * 0.018, p[1] + 0.009 - q * 0.003, p[2] - q * 0.03], rot: [LIE, 0, 0], scale: sc }); out.push({ id: `g${i}-${k}`, look: `${o[k]}`, make: () => flat(bugFace(k, o[k]), back), pos: [p[0], p[1] + 0.012, p[2]], rot: [LIE, 0, 0], scale: sc, from: [0, 0.5, -0.3], lit: o[k] >= 3 && BAD }); });
      if (!mine) out.push(board(`n${i}`, `${v.counts[i]}`, 0.95, 0.32, [a[0], 0.055, a[2] - 0.78], '#fffaf0', (c, W, H) => label(c, `손에 ${v.counts[i]}장`, W / 2, H / 2 + 1, 38, INK, { max: W - 12 })));
    });
    if (v.phase !== 'give') {
      const t = this.near(v.to, 1.1, 0, 0.1); out.push({ id: 'card', look: `${v.card}`, make: () => flat(v.card === null ? null : bugFace(v.card), back), pos: [t[0] * 0.75, 0.1, t[2] * 0.75 - 0.5], rot: [LIE, 0, 0], scale: 1.15, from: this.near(v.from, 3.8, 0, 0.7), lit: v.to === me && LIT });
      if (v.phase === 'face') out.push(board('say', `${v.from}${v.claim}${v.to}`, 2.1, 0.62, [0, 0.13, t[2] > 0.3 ? -1.55 : 0.92], '#fffaf0', (c, W, H) => { c.fillStyle = this.color(v.from); c.fillRect(0, 0, 8, H); icon(c, BUGS[v.claim].icon, 38, H / 2, 50, false); label(c, `"이건 ${itIs(v.claim)}"`, 128, H / 2 + 1, 18, INK, { max: 124 }); }));
    } else if (v.reveal) { const r = v.reveal, lie = r.card !== r.claim; out.push({ id: 'card', look: `${r.card}`, make: () => flat(bugFace(r.card), back), pos: [0, 0.1, -0.5], rot: [LIE, 0, 0], scale: 1.15, lit: lie ? BAD : GOOD }, board('say', `r${v.tick}`, 2.3, 0.5, [0, 0.13, 0.75], lie ? '#ffd4cc' : '#d4f0dc', (c, W, H) => label(c, lie ? '거짓말이었어요!' : '참말이었어요!', W / 2, H / 2 + 1, 23, lie ? '#a81c1c' : '#1c6a3a', { max: W - 12 }))); }
    const ids = keyed(v.hand); v.hand.forEach((k, i) => { const on = pick === k && ids[i] === `h${k}-0`; out.push({ id: ids[i], look: 'f', make: () => flat(bugFace(k), back), ...this.fan(i, v.hand.length, on, 7.4, 0.95), from: [0, 0.6, 0], lit: on && LIT, dim: !act, tap: act ? () => { sel.value = on ? null : { card: k }; } : undefined }); });
    return out;
  }
}

// ── 저택의 비밀 ─────────────────────────────────
const RS = 0.268, BZ = -0.92, cellAt = (x: number, y: number, h = 0.105): P3 => [(x - (GW - 1) / 2) * RS, h, (y - GH / 2) * RS + BZ];
const mansion = () => drawn('mansion', 2016, 2100, (c, W, H) => {
  const u = W / GW; c.fillStyle = '#4a2c1c'; c.fillRect(0, 0, W, H);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (isPathCell(x, y)) { c.fillStyle = (x + y) % 2 ? '#f0dcaa' : '#e8cf96'; c.fillRect(x * u, y * u, u, u); c.strokeStyle = 'rgba(90,50,20,.45)'; c.lineWidth = 2.5; c.strokeRect(x * u, y * u, u, u); }
  const [hx, hy, hw, hh] = HALL; c.fillStyle = '#2a1a30'; c.fillRect(hx * u + 6, hy * u + 6, hw * u - 12, hh * u - 12); c.strokeStyle = '#e8b84a'; c.lineWidth = 7; c.strokeRect(hx * u + 24, hy * u + 24, hw * u - 48, hh * u - 48); icon(c, 'spyglass', (hx + hw / 2) * u, (hy + 2.6) * u, u * 3.4); label(c, '사건 봉투', (hx + hw / 2) * u, (hy + 5.5) * u, u * 0.72, '#ffe8a0');
  PLAN.forEach(([x, y, w, h], r) => { const im = image(`tiles/r${r}`), k = Math.max((w * u) / im.width, (h * u) / im.height), sw = (w * u) / k, sh = (h * u) / k; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x * u, y * u, w * u, h * u); c.strokeStyle = '#3a2014'; c.lineWidth = 14; c.strokeRect(x * u + 7, y * u + 7, w * u - 14, h * u - 14); });
  // 문: 방 안쪽으로 문턱을 낸다
  for (const [r, x, y] of DOORS) { const [rx, ry, rw, rh] = PLAN[r]; c.fillStyle = '#ffd84a'; c.strokeStyle = '#7a4a10'; c.lineWidth = 4; const v = y >= ry && y < ry + rh, X = v ? (x < rx ? rx * u : (rx + rw) * u - 24) : x * u + 9, Y = v ? y * u + 9 : y < ry ? ry * u : (ry + rh) * u - 24; c.beginPath(); c.rect(X, Y, v ? 24 : u - 18, v ? u - 18 : 24); c.fill(); c.stroke(); }
  PLAN.forEach(([x, y, w, h], r) => { const cx = (x + w / 2) * u, t = ROOMS[r], bw = t.length * u * 0.95 + 36, cy = (y + h) * u - u * 0.85; c.fillStyle = 'rgba(20,16,30,.85)'; c.beginPath(); c.roundRect(cx - bw / 2, cy - u * 0.55, bw, u * 1.1, 14); c.fill(); label(c, t, cx, cy + 1, u * 0.88, '#fff4d8'); const to = passage(r); if (to >= 0) { const X = x === 0 ? 1.45 * u : (GW - 1.45) * u, Y = (y + 0.95) * u; c.fillStyle = '#e8b84a'; c.beginPath(); c.roundRect(X - u * 1.25, Y - u * 0.55, u * 2.5, u * 1.1, 14); c.fill(); label(c, `통로 ${ROOMS[to]}`, X, Y + 1, u * 0.66, '#2a1810', { max: u * 2.3 }); } });
});
/** 인물 그림이 선 말. 아무도 맡지 않은 인물은 회색 받침 */
const suspect = (k: number, col: string) => () => { const g = new THREE.Group(), im = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({ map: texture(`icons/${SUSPECTS[k].icon}`), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); im.position.set(0, 0.25, 0.02); im.rotation.x = -0.75; g.add(mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.05, 28), gloss(col), 0, 0.025, 0.02), im); g.userData.size = [0.2, 0, 'ring']; return g; };
const clueFace = (k: number) => cardTex(`clue${k}`, 0.92, 1.29, (c, W, H) => { const [a, b] = k < 6 ? ['#ffe4cc', '#a8442c'] : k < 12 ? ['#d8e4f0', '#3a4a6a'] : ['#e4f0d4', '#4a6a34']; sheet(c, W, H, a, b); if (k < 12) icon(c, cardOf(k).icon, W / 2, 124, 178); else { c.save(); c.beginPath(); c.roundRect(22, 42, W - 44, W - 44, 10); c.clip(); c.drawImage(image(`tiles/r${k - 12}`), 22, 42, W - 44, W - 44); c.restore(); } c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(16, H - 60, W - 32, 44, 10); c.fill(); label(c, cardOf(k).name, W / 2, H - 37, 33, INK, { max: W - 44 }); label(c, k < 6 ? '사람' : k < 12 ? '흉기' : '장소', W / 2, 26, 20, '#5a4030'); });
export class ClueTable extends TableView<ClueView> {
  private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.2, tilt: 0.52, lookY: 0.05 }; this.mySpot = V(-4.7, 0, 3.7);
    const w = GW * RS, h = GH * RS; this.group.add(mesh(rbox(w + 0.22, 0.1, h + 0.22, 0.05), surface('walnut', { color: '#c89a70' }), 0, 0.05, BZ - RS / 2 + 0), mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mansion(), roughness: 0.7 }), 0, 0.104, BZ - RS / 2 + 0));
  }
  protected override onState(v: ClueView, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; }
  layout(v: ClueView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('clue', '#3a4a8a', '#0c1230', 'spyglass'), can = this.my && v.phase === 'move' ? reach(v, me!) : [], show = this.my && v.phase === 'show', n6 = v.counts.length;
    const spotOf = (k: number, at = v.at[k]): P3 => { if (at >= 9) return cellAt(...xy(at)); const [x, y, w, h] = PLAN[at], l = v.at.flatMap((q, i) => (q === at ? [i] : [])), i = Math.max(0, l.indexOf(k)), row = Math.floor(i / 3), len = Math.min(3, l.length - row * 3); return cellAt(x + (w - 1) / 2 + ((i % 3) - (len - 1) / 2) * 1.75, y + (h - 1) / 2 + 0.35 - row * 1.3); };
    v.at.forEach((at, k) => { const path = v.trail?.who === k ? v.trail.cells.slice(0, -1).map((c) => cellAt(...xy(c))) : undefined; out.push({ id: `p${k}`, look: 'p', make: suspect(k, k < n6 ? this.color(k) : '#8a8a94'), pos: spotOf(k, at), path,  lit: k === v.turn && LIT, dim: k < n6 && v.out[k] }); });
    if (can.length) {
      const cells = can.filter((c) => c > 8), rooms = can.filter((c) => c < 9);
      out.push({ id: 'reach', look: can.join(), still: true, pos: [0, 0, 0], make: () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: LIT, transparent: true, opacity: 0.62, depthWrite: false }), q = new THREE.InstancedMesh(new THREE.PlaneGeometry(RS * 0.86, RS * 0.86).rotateX(-Math.PI / 2), m, Math.max(1, cells.length)), t = new THREE.Matrix4(); q.count = cells.length; cells.forEach((c, i) => q.setMatrixAt(i, t.makeTranslation(...cellAt(...xy(c), 0.112)))); g.add(q); for (const r of rooms) { const [x, y, w, h] = PLAN[r], f = new THREE.Mesh(new THREE.PlaneGeometry(w * RS * 0.97, h * RS * 0.97).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: LIT, transparent: true, opacity: 0.34, depthWrite: false })); f.position.set(...cellAt(x + (w - 1) / 2, y + (h - 1) / 2, 0.112)); g.add(f); } return g; } });
    }
    v.counts.forEach((n, i) => { if (i === me) return; const a = this.near(i, 4.75, 0, 0.06), x = Math.max(-4.1, Math.min(4.1, Math.abs(a[0]) < 3.6 ? (a[0] < -0.4 ? -4.1 : a[0] > 0.4 ? 4.1 : 0) : a[0])), z = x === 0 ? (a[2] > 0 ? 3.5 : -4.78) : Math.max(-1.95, Math.min(1.7, a[2])); out.push(board(`n${i}`, `${n}${v.out[i]}`, 1.3, 0.4, [x, 0.06, z + (x && n6 > 5 ? (z > 0 ? -0.55 : 0.35) : 0)], v.out[i] ? '#b8b0a8' : '#fffaf0', (c, W, H) => { c.fillStyle = this.color(i); c.fillRect(0, 0, 10, H); label(c, v.out[i] ? '지목 실패' : `카드 ${n}장`, W / 2 + 4, H / 2 + 2, 32, INK, { max: W - 26 }); })); });
    if (v.dice) v.dice.forEach((d, k) => out.push({ id: `d${k}-${v.rollId}`, look: 'd', still: true, pos: [3.72 + k * 0.58, 0.27, v.counts.length === 5 ? 0.75 : 0.95], scale: 0.46, quat: dieQuat(d), make: () => { const m = makeDie(0.46); if (this.fresh) { if (!k) sfx.dice(); throwDie(m, d, V(3.72 + k * 0.58, 0.27, v.counts.length === 5 ? 0.75 : 0.95), V(1.5, 1.5, 4.4), k * 60); } return m; } }));
    this.fresh = false;
    const q = v.guess ?? null, cards = v.answer && v.winner !== null ? v.answer : v.phase === 'show' || v.phase === 'end' ? v.ask?.cards : q?.cards;
    if (cards) cards.forEach((c, k) => { const mine = v.seen.some((s) => s.card === c && s.to === me && v.ask?.by === me); out.push({ id: `q${c}`, look: 'q', make: () => flat(clueFace(c), back), pos: [(k - 1) * 0.72, 0.13, 2.72], rot: [LIE, 0, 0], scale: 0.7, from: [0, 1, -0.85], lit: v.winner !== null ? GOOD : mine && v.phase === 'end' ? BAD : undefined }); });
    v.hand.forEach((c, i) => { const ok = show && v.ask!.cards.includes(c); out.push({ id: `h${c}`, look: 'h', make: () => flat(clueFace(c), back), ...this.fan(i, v.hand.length, ok, 6.4, 1.0), from: [0, 0.6, 0], lit: ok && LIT, dim: show && !ok, tap: ok ? () => this.act({ t: 'show', card: c }) : undefined }); });
    return out;
  }
  protected override tapAt(px: number, pz: number) {
    if (!this.my || this.v.phase !== 'move') return false;
    const x = Math.round(px / RS + (GW - 1) / 2), y = Math.round((pz - BZ) / RS + GH / 2), can = reach(this.v, this.snap.mySeat!), r = roomAt(x, y);
    let to = r >= 0 ? r : cell(x, y); if (!can.includes(to)) { const l = can.filter((c) => c > 8).map((c) => { const [a, b] = xy(c); return [Math.hypot(a - x, b - y), c]; }).sort((a, b) => a[0] - b[0])[0]; if (r >= 0 || !l || l[0] > 1.5) return false; to = l[1]; }
    this.act({ t: 'move', to }); return true;
  }
  override usable(hit: THREE.Intersection) { return super.usable(hit) || (this.my && this.v.phase === 'move'); }
}

// ── 금광의 배신자 ────────────────────────────────
const CW = 0.8, CH = 1.2;
const digFace = (k: number) => (isPath(k) ? texture(`tiles/g${k}`) : cardTex(`dig${k}`, CW, CH, (c, W, H) => {
  const bad = k < FIX, [a, b] = bad ? ['#ffc8b8', '#a82418'] : k === ROCK ? ['#d8ccc0', '#5a4a40'] : k === MAP ? ['#ffeec0', '#c08a2c'] : ['#d0f0c8', '#2f8a3c']; sheet(c, W, H, a, b);
  if (bad) { icon(c, TOOL_ICON[k - BREAK], W / 2, 124, 156); c.lineCap = 'round'; for (const [w, q] of [[30, '#fff'], [19, '#d81c1c']] as const) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(42, 66); c.lineTo(W - 42, 182); c.moveTo(W - 42, 66); c.lineTo(42, 182); c.stroke(); } }
  else if (k === ROCK) icon(c, 'r_rock', W / 2, 128, 172); else if (k === MAP) { icon(c, 'spyglass', W / 2, 128, 160); }
  else { const f = fixes(k); f.forEach((t, i) => icon(c, TOOL_ICON[t], f.length > 1 ? W / 2 + (i ? 38 : -38) : W / 2, f.length > 1 ? 104 + i * 46 : 126, f.length > 1 ? 108 : 156)); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(W - 42, 44, 27, 0, 7); c.fill(); c.strokeStyle = '#1c9a3c'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(W - 55, 45); c.lineTo(W - 45, 55); c.lineTo(W - 28, 33); c.stroke(); }
  c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(15, H - 58, W - 30, 43, 9); c.fill(); label(c, cardName(k), W / 2, H - 36, 27, INK, { max: W - 42 });
}));
/** 손에 든 길 카드는 판과 헷갈리지 않게 테두리를 두른다 */
const digHeld = (k: number) => (isPath(k) ? cardTex(`held${k}`, CW, CH, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.roundRect(10, 10, W - 20, H - 20, 10); c.clip(); c.drawImage(image(`tiles/g${k}`), 10, 10, W - 20, H - 20); c.restore(); }) : digFace(k));
export type DigSel = { i: number; x?: number; y?: number; flip?: boolean; to?: number } | null;
/** 이 카드를 놓을 수 있는 칸과 방향 */
export function digSpots(v: DigView, c: number) { const f = frontier(v), out: { x: number; y: number; flips: boolean[] }[] = []; for (const q of f.values()) { const flips = [false, true].filter((b) => !pathError(v, b ? turned(PATHS[c].m) : PATHS[c].m, q.x, q.y, f)); if (flips.length) out.push({ x: q.x, y: q.y, flips }); } return out; }
export class DigTable extends TableView<DigView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.48, lookY: 0 }; this.mySpot = V(-4.8, 0, 3.8); this.group.add(...cloth(5.75, '#5a4030')); }
  layout(v: DigView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, back = backTex('dig', '#a8642c', '#3a1c0c', 's_pick', CW, CH), gback = backTex('goal', '#d8a02c', '#6a3a0c', 'gold', CW, CH), s = sel.value as DigSel, act = this.my && v.phase === 'play', card = act && s ? v.hand[s.i] : undefined;
    const open = card !== undefined && isPath(card) && !v.broken[me!].some(Boolean) ? digSpots(v, card) : [], ys = [...v.cells, ...open, { y: -2 }, { y: 2 }].map((c) => c.y), xs = [...v.cells, ...open, { x: 0 }, { x: GX }].map((c) => c.x), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs), F = Math.min(0.9, 5.5 / ((y1 - y0 + 1) * CH), 6 / ((x1 - x0 + 1) * CW)), at = (x: number, y: number, h = 0.055): P3 => [(x - (x0 + x1) / 2) * CW * F * 1.02, h, (y - (y0 + y1) / 2) * CH * F * 1.02 - 0.95];
    v.cells.forEach((c) => { const last = v.last?.at?.[0] === c.x && v.last?.at?.[1] === c.y, gold = c.c === -2, hit = card === ROCK && c.c >= 0, turnBy = c.c === -3 && (c.m === 9 || c.m === 3); out.push({ id: `c${c.x},${c.y}`, look: `${c.c}`, make: () => flat(texture(`tiles/${c.c >= 0 ? `g${c.c}` : c.c === -1 ? 'gs' : gold ? 'gg' : c.m === 6 || c.m === 9 ? 'gx' : 'gy'}`), back, CW, CH), pos: at(c.x, c.y), rot: [LIE, 0, c.r === 2 || turnBy ? Math.PI : 0], scale: F, from: v.last ? this.near(v.last.seat, 4.6, 0, 0.7) : undefined, lit: hit ? (s?.x === c.x && s?.y === c.y ? BAD : LIT) : gold ? GOOD : last && LIT, tap: hit ? () => { sel.value = { ...s!, x: c.x, y: c.y }; } : undefined }); });
    v.goals.forEach((g, i) => { if (g.up) return; const look = card === MAP; out.push({ id: `g${i}`, look: `${g.gold}`, make: () => flat(g.gold === null ? null : texture(g.gold ? 'tiles/gg' : 'tiles/gx'), gback, CW, CH), pos: at(GX, g.y), rot: [LIE, 0, 0], scale: F, lit: look ? (s?.to === i ? BAD : LIT) : v.known.includes(i) && '#8ad0ff', tap: look ? () => { sel.value = { ...s!, to: i }; } : undefined }); });
    if (card !== undefined && isPath(card)) {
      for (const o of open) if (o.x !== s!.x || o.y !== s!.y) out.push({ id: `o${o.x},${o.y}`, look: 'o', still: true, pos: at(o.x, o.y, 0.05), rot: [LIE, 0, 0], scale: F, tap: () => { sel.value = { i: s!.i, x: o.x, y: o.y, flip: o.flips[0] }; }, make: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.PlaneGeometry(CW * 0.88, CH * 0.88), new THREE.MeshBasicMaterial({ color: LIT, transparent: true, opacity: 0.8, depthWrite: false }))); return g; } });
      if (s!.x !== undefined) { const o = open.find((q) => q.x === s!.x && q.y === s!.y); if (o) out.push({ id: 'hold', look: `${card}`, make: () => flat(digFace(card), back, CW, CH), pos: at(o.x, o.y, 0.2), rot: [LIE, 0, s!.flip ? Math.PI : 0], scale: F * 1.05, lit: GOOD, tap: o.flips.length > 1 ? () => { sel.value = { ...s!, flip: !s!.flip }; } : undefined }); }
    }
    v.broken.forEach((b, i) => {
      const mine = i === me, a = this.near(i, 4.75, 0, 0.06), side = Math.abs(a[0]) > 1.2, p: P3 = mine ? [0, 0.06, 2.62] : side ? (a[2] > 2.9 ? [Math.sign(a[0]) * 2.6, 0.06, 2.7] : [Math.sign(a[0]) * 3.98, 0.06, Math.max(-2.95, Math.min(1.8, a[2]))]) : [a[0], 0.06, a[2] > 0 ? 2.62 : -4.5]; const spy = v.spy?.[i];
      out.push(board(`n${i}`, `${b}${v.counts[i]}${spy}${v.gold[i]}`, 1.36, 0.6, p, spy ? '#ffd4cc' : '#fffaf0', (c, W, H) => { c.fillStyle = this.color(i); c.fillRect(0, 0, 8, H); if (v.spy) { icon(c, spy ? 'p_hitman' : 'd_miner', 42, H / 2, 66, false); label(c, spy ? '배신자' : '광부', 134, 27, 28, spy ? '#a81c1c' : '#1c6a3a'); label(c, `금 ${v.gold[i]}`, 134, 62, 25, INK); return; } b.forEach((x, k) => { icon(c, TOOL_ICON[k], 42 + k * 58, 32, 48, false); if (x) { c.strokeStyle = '#d81c1c'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(22 + k * 58, 14); c.lineTo(62 + k * 58, 50); c.moveTo(62 + k * 58, 14); c.lineTo(22 + k * 58, 50); c.stroke(); } }); label(c, `카드 ${v.counts[i]} · 금 ${v.gold[i]}`, W / 2 + 4, H - 14, 18, INK, { max: W - 24 }); }));
    });
    v.hand.forEach((c, i) => { const on = s?.i === i && act, gone = on && isPath(c) && s!.x !== undefined; if (gone) return; const f = this.fan(i, v.hand.length, on, 6, 0.92); out.push({ id: `h${i}`, look: `${c}`, make: () => flat(digHeld(c), back, CW, CH), ...f, scale: 1.1, from: [0, 0.7, 2], lit: on && LIT, dim: !act, tap: act ? () => { sel.value = on ? null : { i }; } : undefined }); });
    return out;
  }
}
