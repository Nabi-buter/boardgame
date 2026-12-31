/** 카드가 중심인 게임: 황야의 결투, 황소 줄 세우기, 회전 초밥, 보석 상인 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { ROW, rowFor, heads } from '../../../shared/games/herd.ts';
import type { HerdView } from '../../../shared/games/herd.ts';
import { CARDS, HEROES, ROLE_NAME, actsAs, answer, canTarget, cardKind, away, suitOf, ROB, BLOW, isGear, holds, manyShots, needsTarget, STORE } from '../../../shared/games/west.ts';
import type { WestView } from '../../../shared/games/west.ts';
import { NOBLES, JEWELS, WILD, canBuy } from '../../../shared/games/gems.ts';
import type { GemsView } from '../../../shared/games/gems.ts';
import { WASABI, DISHES, TEMPURA, NIGIRI, GYOZA, PUDDING, CHOP, worth, dishName, SASHIMI, MAKI, rolls, dishOf } from '../../../shared/games/snack.ts';
import type { SnackView } from '../../../shared/games/snack.ts';
import { sel } from '../../state.ts';
import { sculpt } from '../models.ts';
import { GOLD, V, gloss, mesh, paint, surface } from '../util.ts';
import type { Ctx } from '../util.ts';
import { BAD, BODY, GOOD, INK, LIE, LIT, TableView, backTex, cardTex, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const cloth = (r: number, color: string) => [mesh(new THREE.CylinderGeometry(r, r, 0.04, 90), surface('velvet', { color, repeat: 3, rough: 0.95 }), 0, 0.02, 0), mesh(new THREE.TorusGeometry(r, 0.035, 10, 100).rotateX(Math.PI / 2).scale(1, 0.12, 1), GOLD(), 0, 0.041, 0)];

// ── 황야의 결투 ─────────────────────────────────
const WEST_TONE = ['#e2694a', '#5a8ae8', '#9a8a78', '#f0b03a', '#8ab06a', '#d08a4a', '#c85a3a', '#8a94a8', '#b87a4a', '#c89a6a', '#9a8a78', '#8a929e', '#e8503a', '#d8a040', '#c87a8a', '#d89a5a', '#a8b8c8', '#9a8a78', '#9a8a78', '#9a8a78', '#6a9a7a', '#6aa88a'];
const westFace = (id: number, k = cardKind(id)) => cardTex(`west:${k}:${suitOf(id)}`, 0.92, 1.29, (c, W, H) => {
  sheet(c, W, H, '#fbeccb', WEST_TONE[k], '#fff6dc');
  icon(c, CARDS[k].icon, W / 2, 128, 146); label(c, CARDS[k].name, W / 2, 34, 31, INK, { max: W - 30 });
  c.fillStyle = 'rgba(255,253,246,.93)'; c.beginPath(); c.roundRect(17, H - 74, W - 34, 56, 9); c.fill(); label(c, CARDS[k].short, W / 2, H - 45, 27, isGear(k) ? '#1c4a8a' : INK, { max: W - 46 });
  const su = suitOf(id); c.fillStyle = 'rgba(255,253,246,.93)'; c.beginPath(); c.roundRect(15, H - 112, 52, 34, 8); c.fill(); label(c, su, 41, H - 94, 24, '♥♦'.includes(su[0]) ? '#d0241c' : INK, { font: BODY, max: 46 });
});
const ROLE_TONE = { sheriff: ['#ffe9a8', '#d8981c'], deputy: ['#cfe4f4', '#3a6a9a'], outlaw: ['#f4b8a0', '#a02a1c'], renegade: ['#d4d8c8', '#5a6248'] };
export const ROLE_ICON = (r: string) => `p_${r}`;
const roleFace = (r: string) => cardTex(`role:${r}`, 0.8, 1.05, (c, W, H) => { const [a, b] = ROLE_TONE[r as 'sheriff']; sheet(c, W, H, a, b); icon(c, ROLE_ICON(r), W / 2, 106, 172); label(c, ROLE_NAME[r as 'sheriff'], W / 2, H - 34, 40, '#fff', { stroke: INK }); });
const heroFace = (h: number) => cardTex(`hero:${h}`, 0.8, 1.05, (c, W, H) => { sheet(c, W, H, '#f6ddb0', '#a8683a', '#fff0cc'); icon(c, HEROES[h].icon, W / 2, 106, 172); label(c, HEROES[h].name, W / 2, H - 32, 30, '#fff', { stroke: INK, max: 178 }); });
export class WestTable extends TableView<WestView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.6, tilt: 0.66, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.4); this.group.add(...cloth(2.9, '#8a5a34')); }
  layout(v: WestView): Piece[] {
    const me = this.snap.mySeat, out: Piece[] = [], back = backTex('west', '#a8502c', '#4a1c10', 'badge'), picked = sel.value?.card as number | undefined, kind = picked === undefined ? -1 : actsAs(me === null ? -1 : v.heroes[me], cardKind(picked), 0) ? 0 : cardKind(picked);
    const heal = sel.value?.heal as number[] | undefined, aim = this.my && v.phase === 'main' && kind >= 0 && needsTarget(kind), info = sel.value?.info as { seat: number; k: string } | undefined, loot = this.my && v.phase === 'draw' && v.heroes[me!] === 13;
    const look = (seat: number, k: string) => () => { sel.value = info?.seat === seat && info.k === k ? null : { info: { seat, k } }; };
    if (v.deck && !v.shop.length) out.push({ id: 'deck', look: 'd', make: () => flat(null, back), pos: [-0.62, 0.1, -0.15], rot: [LIE, 0, 0] });
    v.shop.forEach((card, i, all) => { const w = Math.min(4, all.length), can = this.my && (v.phase === 'react' || v.phase === 'draw'); out.push({ id: `h${card}`, look: 'h', make: () => flat(westFace(card), back), pos: [((i % 4) - (w - 1) / 2) * 0.9, 0.12, all.length > 4 ? -0.62 + Math.floor(i / 4) * 1.2 : 0], rot: [LIE, 0, 0], scale: 0.9, from: [0, 0.8, 0], lit: can && LIT, tap: can ? () => this.act({ t: 'pick', card }) : undefined }); });
    if (v.top !== null && !v.shop.length) { const dig = this.my && v.phase === 'draw' && v.heroes[me!] === 16; out.push({ id: 'top', look: `${v.top}`, make: () => flat(westFace(v.top!), back), pos: [0.62, 0.09, -0.15], rot: [LIE, 0, 0.06], lit: dig && LIT, tap: dig ? () => this.act({ t: 'draw', from: 0 }) : undefined }); }
    // 낸 카드는 낸 사람 앞에 이름표와 함께 놓는다. 결투나 빗나감!도 누가 냈는지 그대로 보인다
    this.snap.seats.forEach((_, i) => { const l = v.plays.filter((q) => q.seat === i).slice(-4); if (!l.length || v.shop.length) return;
      const p = this.near(i, i === me ? 1.42 : v.hp.length > 6 ? 2.2 : 2.15), last = l[l.length - 1], step = 0.34, low = i !== me && v.hp.length > 6 && p[2] > 0.9, x0 = (low ? (p.splice(0, 3, Math.sign(p[0]) * 1.5, p[1], 0.92), p[0]) : p[0]) - ((l.length - 1) * step) / 2;
      l.forEach((q, k) => out.push({ id: `play${v.turn}-${i}-${q.card}-${q.why ?? ''}`, look: 'p', make: () => flat(westFace(q.card), back), pos: [x0 + k * step, 0.1 + k * 0.012 + i * 0.002, p[2]], rot: [LIE, 0, 0], scale: 0.62, from: q.why ? [-0.62, 0.7, -0.15] : this.near(i, i === me ? 4.2 : 3.9, 0, 0.7), lit: q.why ? (q.ok ? GOOD : BAD) : k === l.length - 1 && LIT }));
      const name = (s: number) => (s === me ? '나' : this.snap.seats[s].name), text = last.why ? `${last.why} ${suitOf(last.card)} ${last.why === '두 번째 카드' ? '+1장' : last.ok ? '성공' : '실패'}` : last.to !== null ? `${name(i)} → ${name(last.to)}` : name(i);
      out.push({ id: `by${i}`, look: `${text}`, still: true, pos: [p[0], 0.17, p[2] + (i === this.snap.mySeat ? 0.34 : 0.5)], rot: [LIE, 0, 0], make: plaque('', 1.35, 0.27, (c, W, H) => { c.fillStyle = this.color(i); c.fillRect(0, 0, W, H); label(c, text, W / 2, H / 2 + 1, 23, '#fff', { stroke: 'rgba(10,16,40,.75)', max: W - 12 }); }) }); });
    this.snap.seats.forEach((_, i) => {
      const mine = i === me, a = this.angle(i), beside = v.hp.length > 6 && Math.cos(a) > 0.5, x = mine ? -0.95 : beside ? -Math.sign(Math.sin(a)) * 3.45 : -Math.sin(a) * 4.0, z = mine ? 2.4 : beside ? (v.hp.length > 7 ? 1.32 : 1.1) : Math.cos(a) * 3.95 - 0.35, dead = v.hp[i] <= 0, r = v.roles[i], hunted = v.pending?.queue.includes(i);
      const can = (aim && canTarget(v, me!, kind, i)) || (loot && i !== me && !dead && v.counts[i] > 0);
      const tap = !can ? undefined : loot ? () => this.act({ t: 'draw', from: i }) : (kind === ROB || kind === BLOW) && v.gear[i].length ? () => { sel.value = { card: picked, target: i }; } : () => this.act({ t: 'play', card: picked, target: i }), lit = can ? LIT : hunted ? BAD : false, k = mine ? 0.95 : 0.84, gx = mine ? -1.85 : x - 0.37, gear = v.gear[i].map(cardKind);
      out.push({ id: `role${i}`, look: r ?? '?', make: () => flat(r ? roleFace(r) : null, back, 0.8, 1.05), pos: [gx, 0.06, z], rot: [LIE, 0, 0], scale: k, dim: dead, lit: info?.seat === i && info.k === 'role' ? '#8ad0ff' : lit, tap: tap ?? look(i, 'role') });
      out.push({ id: `hero${i}`, look: 'h', make: () => flat(heroFace(v.heroes[i]), back, 0.8, 1.05), pos: [gx + 0.86 * k, 0.065, z], rot: [LIE, 0, 0], scale: k, dim: dead, lit: info?.seat === i && info.k === 'hero' ? '#8ad0ff' : lit, tap: tap ?? look(i, 'hero') });
      const far = me !== null && !mine && !dead && v.hp[me] > 0 ? away(v, me, i) : 0, plate = `${v.hp[i]}/${v.max[i]}/${v.counts[i]}/${gear}/${far}`;
      out.push({ id: `info${i}`, look: plate, still: true, pos: mine ? [0.95, 0.05, 2.4] : [x, 0.09, z + 0.8], rot: [LIE, 0, 0], scale: mine ? 1.25 : 1, tap: tap ?? look(i, 'gear'), make: plaque(plate, 1.9, 0.66, (c, W, H) => {
        c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); const y = 21;
        for (let q = 0; q < v.max[i]; q++) { c.globalAlpha = q < v.hp[i] ? 1 : 0.18; icon(c, 'bullet', 15 + q * 17, y, 30, false); } c.globalAlpha = 1;
        label(c, `패 ${v.counts[i]}`, 191, y + 1, 23, INK, { align: 'right' }); if (far) label(c, `거리 ${far}`, 191, 52, 21, '#a02a1c', { align: 'right' }); const own = gear.some((g) => CARDS[g].range !== undefined) || dead ? gear.map((g) => CARDS[g].icon) : ['gun', ...gear.map((g) => CARDS[g].icon)], step = Math.min(31, 100 / Math.max(1, own.length - 1)); own.forEach((g, q) => icon(c, g, 19 + q * step, 51, 32, false));
      }) });
    });
    const n = v.hand.length;
    v.hand.forEach((card, i) => {
      const k = cardKind(card), ok = this.my && (v.phase === 'discard' || (v.phase === 'react' ? v.pending!.kind !== STORE && actsAs(v.heroes[me!], k, answer(v).kind) : v.phase === 'main' && (k !== 1 || actsAs(v.heroes[me!], 1, 0)) && !(actsAs(v.heroes[me!], k, 0) && v.fired && !manyShots(v, me!)) && !(k === 3 && (v.hp[me!] >= v.max[me!] || v.hp.filter((h) => h > 0).length <= 2)) && !(isGear(k) && holds(v, me!, k))));
      out.push({ id: `h${card}`, look: 'h', make: () => flat(westFace(card), back), ...this.fan(i, n, card === picked || !!heal?.includes(card), 5.4), from: [-0.62, 0.6, -0.15], dim: this.my && !ok && !heal, lit: (card === picked || !!heal?.includes(card)) && LIT, tap: heal ? () => { sel.value = { heal: heal.includes(card) ? heal.filter((x) => x !== card) : [...heal.slice(-1), card] }; } : !ok ? undefined : () => { if (v.phase === 'discard') this.act({ t: 'discard', card }); else if (v.phase === 'react') this.act({ t: 'shield' }); else sel.value = picked === card ? null : { card }; } });
    });
    return out;
  }
}

// ── 황소 줄 세우기 ──────────────────────────────────
const HEAD_TONE: Record<number, string> = { 1: '#8fd0f0', 2: '#8fdc8a', 3: '#ffd25a', 5: '#ff8a6a', 7: '#c78af0' };
const herdFace = (n: number) => cardTex(`herd:${n}`, 0.86, 1.15, (c, W, H) => {
  const w = heads(n); sheet(c, W, H, '#ffffff', HEAD_TONE[w]); icon(c, 'bull', W / 2, 160, 132); label(c, `${n}`, W / 2, 62, 78, INK, { stroke: '#fff' });
  for (let k = 0; k < w; k++) { const x = W / 2 + (k - (w - 1) / 2) * Math.min(30, 172 / w), y = H - 28; icon(c, 'bull', x, y, 34, false); }
});
export class HerdTable extends TableView<HerdView> {
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.3, tilt: 0.6, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.4); this.group.add(...cloth(3.75, '#3f9a3c'));
    const slot = paint('#2f7a30', 0.95); for (let r = 0; r < 4; r++) for (let k = 0; k <= ROW; k++) this.group.add(mesh(new THREE.BoxGeometry(0.9, 0.01, 1.16), k === ROW ? paint('#a83a2a', 0.95) : slot, ...this.cell(r, k, 0.045)));
  }
  /** 낸 카드 자리. 줄과 내 손패를 비켜 놓는다 */
  private aside(i: number): P3 { const p = this.near(i, 4.3, 0, 0.09), s = Math.sign(p[0]); return Math.abs(p[0]) < 1 ? p : p[2] > 1.2 ? [s * 3.85, 0.09, 1.7] : p[2] < -1.2 ? [s * Math.max(3.45, Math.abs(p[0])), 0.09, Math.min(-2.6, p[2])] : p; }
  private cell(r: number, k: number, y = 0.06): P3 { return [(k - 2.5) * 0.98, y, -2.35 + r * 1.27]; }
  layout(v: HerdView): Piece[] {
    const out: Piece[] = [], back = backTex('herd', '#c8482c', '#5a140c', 'bull', 0.86, 1.15), me = this.snap.mySeat, picked = sel.value?.card as number | undefined, choose = this.my && v.choosing !== null, late = new Map(v.last.map((x, i) => [x.card, { seat: x.seat, i }]));
    v.rows.forEach((row, r) => row.forEach((n, k) => { const l = late.get(n); out.push({ id: `c${n}`, look: 'f', make: () => flat(herdFace(n), back, 0.86, 1.15), pos: this.cell(r, k), rot: [LIE, 0, 0], from: l ? this.near(l.seat, 4.1, 0, 0.5) : undefined, delay: l ? l.i * 230 : 0, lit: (choose || (picked !== undefined && rowFor(v.rows, picked) === r && k === row.length - 1)) && LIT, tap: choose ? () => this.act({ t: 'row', row: r }) : undefined }); }));
    this.snap.seats.forEach((_, i) => { if (v.shown[i] !== null && !v.rows.some((r) => r.includes(v.shown[i]!))) out.push({ id: `c${v.shown[i]}`, look: 'f', make: () => flat(herdFace(v.shown[i]!), back, 0.86, 1.15), pos: i === me ? [1.95, 0.075, 2.72] : this.aside(i), rot: [LIE, 0, 0], lit: v.choosing === i && BAD }); else if (v.picked[i] && i !== me && v.shown[i] === null) out.push({ id: `b${i}`, look: 'b', make: () => flat(null, back, 0.86, 1.15), pos: this.aside(i), rot: [LIE, 0, 0] }); });
    if (v.mine !== null && v.shown[me!] === null) out.push({ id: `c${v.mine}`, look: 'f', make: () => flat(herdFace(v.mine!), back, 0.86, 1.15), pos: [1.95, 0.075, 2.72], rot: [LIE, 0, 0] });
    v.hand.forEach((n, i) => out.push({ id: `c${n}`, look: 'f', make: () => flat(herdFace(n), back, 0.86, 1.15), ...this.fan(i, v.hand.length, n === picked, 7, 0.86), lit: n === picked && LIT, dim: !this.my || choose, tap: this.my && !choose ? () => { sel.value = n === picked ? null : { card: n }; } : undefined }));
    return out;
  }
}

// ── 회전 초밥 ──────────────────────────────────
export const DISH_ICON = ['maki', 'tempura', 'sashimi', 'gyoza', 'nigiri', 'wasabi', 'pudding', 'chopsticks'];
const iconOf = (c: number) => (dishOf(c) === NIGIRI ? ['', 'nigiri1', 'nigiri', 'nigiri3'][worth(c)] : DISH_ICON[dishOf(c)]);
const DISH_TONE: Record<number, [string, string]> = { [MAKI]: ['#f8d8d0', '#c83a30'], [TEMPURA]: ['#e8dcf4', '#8a6ac0'], [SASHIMI]: ['#d8f0c8', '#5aa840'], [GYOZA]: ['#d4e4f8', '#4a7ac0'], [NIGIRI]: ['#fff0b8', '#e8a82a'], [WASABI]: ['#fff0b8', '#7ab02a'], [PUDDING]: ['#ffe0ec', '#e87aa0'], [CHOP]: ['#cfeef0', '#2a8a94'] };
const dishFace = (card: number) => { const k = dishOf(card), h = rolls(card), w = worth(card); return cardTex(`dish:${k}:${h}:${w}`, 0.92, 1.29, (c, W, H) => {
  sheet(c, W, H, ...DISH_TONE[k]); icon(c, iconOf(card), W / 2, 138, 172); label(c, w ? dishName(card) : DISHES[k].name, W / 2, 36, 34, undefined, { max: W - 30 });
  label(c, ['많으면 6·3점', '2개에 5점', '3개에 10점', '1·3·6·10·15', `${w}점`, '초밥 ×3', '끝에 ±6점', '두 장 고르기'][k], W / 2, H - 33, 25, INK, { stroke: '#fffaf0' });
  for (let i = 0; i < h; i++) { const x = W / 2 + (i - (h - 1) / 2) * 32, y = H - 68; for (const [r, q] of [[14, '#16241c'], [11, '#fffdf4'], [5, '#f0603a']] as const) { c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
}); };
export class SnackTable extends TableView<SnackView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.5, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.4); this.group.add(...cloth(4.4, '#a82a24')); }
  layout(v: SnackView): Piece[] {
    const out: Piece[] = [], back = backTex('snack', '#d8382c', '#6a100c', 'nigiri'), me = this.snap.mySeat, picked = sel.value?.card as number | undefined, two = sel.value?.second as number | undefined;
    v.plates.forEach((p, i) => {
      // 같은 음식끼리 모아 겹쳐 놓는다. 초밥은 고추냉이가 먼저여야 하므로 순서를 지킨다
      const kinds = [...new Set(p.map((c) => (dishOf(c) === WASABI ? NIGIRI : dishOf(c))))].sort(), w = Math.min(i === me ? 0.92 : 0.74, (i === me ? 5.6 : v.plates.length > 3 ? 3.3 : 4.2) / Math.max(1, kinds.length - 1)), sc = i === me ? 0.8 : 0.62; let x = -((kinds.length - 1) * w) / 2;
      for (const k of kinds) { p.filter((c) => (dishOf(c) === WASABI ? NIGIRI : dishOf(c)) === k).forEach((c, j) => out.push({ id: `c${c}`, look: 'f', make: () => flat(dishFace(c), back), pos: this.near(i, (i === me ? 2.1 : 3.3) + j * 0.2 * sc, x, 0.06 + j * 0.012), rot: [LIE, this.face(i), 0], scale: sc, from: this.near(i, 4.3, 0, 0.6) })); x += w; }
      if (v.picked[i] && i !== me) out.push({ id: `b${i}`, look: 'b', make: () => flat(null, back), pos: this.near(i, 4.25, 0, 0.09), rot: [LIE, this.face(i), 0], scale: 0.6 });
    });
    v.hand.filter((c) => c !== v.mine && c !== v.mine2).forEach((c, i, all) => out.push({ id: `c${c}`, look: 'f', make: () => flat(dishFace(c), back), ...this.fan(i, all.length, c === picked || c === two), from: this.near((me! + this.snap.seats.length - 1) % this.snap.seats.length, 4, 0, 0.8), lit: (c === picked || c === two) && LIT, dim: !this.my, tap: this.my ? () => { sel.value = c === two ? { card: picked } : c === picked ? null : sel.value?.both && picked !== undefined ? { card: picked, second: c, both: true } : { card: c, both: sel.value?.both }; } : undefined }));
    if (v.mine2 !== null) out.push({ id: `c${v.mine2}`, look: 'f', make: () => flat(dishFace(v.mine2!), back), pos: [3.95, 0.09, 3.45], rot: [LIE, 0, 0] });
    if (v.mine !== null) out.push({ id: `c${v.mine}`, look: 'f', make: () => flat(dishFace(v.mine!), back), pos: [3.7, 0.07, 3.3], rot: [LIE, 0, 0] });
    return out;
  }
}

// ── 보석 상인 ───────────────────────────────────
export const GEM_ICON = ['gem0', 'gem1', 'gem2', 'gem3', 'gem4', 'gold'];
export const GEM_TONE = ['#aebfd6', '#2a5fd8', '#129a4c', '#cf1f38', '#3c3a4c', '#eab02a'];
const TIER_ICON = ['gmine', 'galleon', 'jeweler'];
/** 산 카드 수를 나타내는 작은 카드 그림 */
const mini = (c: Ctx, k: number, x: number, y: number, h: number) => { c.fillStyle = GEM_TONE[k]; c.strokeStyle = INK; c.lineWidth = h / 14; c.beginPath(); c.roundRect(x - h * 0.36, y - h / 2, h * 0.72, h, h * 0.14); c.fill(); c.stroke(); };
const gemsFace = (id: number) => cardTex(`gems:${id}`, 0.96, 1.22, (c, W, H) => {
  const p = JEWELS[id]; sheet(c, W, H, ['#e8dcc4', '#cfe4f0', '#f4dce4'][p.tier], GEM_TONE[p.color]); icon(c, TIER_ICON[p.tier], W * 0.6, 152, 172);
  c.fillStyle = 'rgba(255,253,246,.82)'; c.fillRect(9, 9, W - 18, 62); if (p.points) label(c, `${p.points}`, 38, 42, 54, '#fff', { stroke: INK }); icon(c, GEM_ICON[p.color], W - 42, 41, 60, false);
  p.cost.flatMap((n, i) => (n ? [[n, i]] : [])).forEach(([n, i], k, all) => { const y = H - 32 - (all.length - 1 - k) * 42; c.fillStyle = GEM_TONE[i]; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(33, y, 20, 0, 7); c.fill(); c.stroke(); label(c, `${n}`, 33, y + 2, 32, '#fff', { stroke: 'rgba(10,16,40,.75)' }); });
});
const gemsBack = (t: number) => backTex(`gems${t}`, ['#4aa86a', '#e0a02a', '#3a6ac8'][t], ['#144a2c', '#7a4410', '#142a6a'][t], GEM_ICON[[2, 5, 1][t]], 0.96, 1.22);
export const NOBLE_ICON = ['p_king', 'p_queen', 'p_baron', 'p_countess', 'p_prince', 'p_princess', 'p_merchant', 'p_knight', 'p_priest', 'p_merlin'];
const nobleFace = (g: number) => cardTex(`noble:${g}`, 0.8, 0.8, (c, W, H) => { sheet(c, W, H, '#f4e0b0', '#a8682a'); icon(c, NOBLE_ICON[g], W * 0.62, H * 0.52, 158); label(c, '3', 34, 40, 52, '#fff', { stroke: INK }); NOBLES[g].flatMap((n, i) => (n ? [[n, i]] : [])).forEach(([n, i], k, l) => { const y = H - 34 - (l.length - 1 - k) * 42; mini(c, i, 34, y, 40); label(c, `${n}`, 34, y + 2, 28, '#fff', { stroke: 'rgba(10,16,40,.75)' }); }); });
const tokenGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.085, 40), edgeGeo = new THREE.CylinderGeometry(0.345, 0.345, 0.045, 12, 1, true), rimGeo = new THREE.TorusGeometry(0.29, 0.018, 8, 40).rotateX(Math.PI / 2);
/** 가운데에 보석이 박힌 칩 더미 */
function token(i: number, n: number) { const g = new THREE.Group(), edge = paint('#fffaf0', 0.4); for (let k = 0; k < n; k++) g.add(mesh(tokenGeo, gloss(GEM_TONE[i], 0.3), 0, 0.045 + k * 0.09, 0), mesh(edgeGeo, edge, 0, 0.045 + k * 0.09, 0)); g.add(mesh(rimGeo, GOLD(), 0, n * 0.09, 0)); const jewel = sculpt(GEM_ICON[i], undefined, i === WILD ? 0.15 : 0.21); jewel.position.y = n * 0.09 + (i === WILD ? 0 : 0.03); g.add(jewel); g.userData = { size: [0.36, 0, 'ring'] }; return g; }
export class GemsTable extends TableView<GemsView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.5, lookY: -0.1 }; this.mySpot = V(-3.6, 0, 3.9); this.group.add(...cloth(4.15, '#1c4a3c')); }
  layout(v: GemsView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { c?: number[]; id?: number; deck?: number } | null, deckOn = s?.deck, my = this.my, chosen = s?.c ?? [];
    v.shop.forEach((row, r) => {
      const z = -2.95 + (2 - r) * 1.3; if (v.decks[r]) out.push({ id: `deck${r}`, look: 'd', make: () => flat(null, gemsBack(r), 0.96, 1.22), pos: [-2.62, 0.1, z], rot: [LIE, 0, 0], lit: deckOn === r && LIT, tap: my && !v.back ? () => { sel.value = deckOn === r ? null : { deck: r }; } : undefined });
      row.forEach((id, k) => { if (id !== null) out.push({ id: `p${id}`, look: 'f', make: () => flat(gemsFace(id), gemsBack(r), 0.96, 1.22), pos: [-1.45 + k * 1.05, 0.06, z], rot: [LIE, 0, 0], from: [-2.62, 0.4, z], lit: s?.id === id ? LIT : my && canBuy(v, me!, id) && !chosen.length ? '#4be08a' : false, tap: my ? () => { sel.value = s?.id === id ? null : { id }; } : undefined }); });
    });
    v.nobles.forEach((g, i) => out.push({ id: `g${g}`, look: 'g', make: () => flat(nobleFace(g), backTex('noble', '#c89a3a', '#6a3a10', 'crown', 0.8, 0.8), 0.8, 0.8), pos: [3.05, 0.06, -3.15 + i * 0.86], rot: [LIE, 0, 0] }));
    v.bank.forEach((n, i) => { if (n) out.push({ id: `t${i}`, look: `${n}`, still: true, make: () => token(i, n), pos: [(i - 2.5) * 0.9, 0.04, 0.98], lit: chosen.includes(i) && LIT, tap: my && !v.back && i !== WILD ? () => { const c = chosen.filter((x) => x !== WILD), same = c.filter((x) => x === i).length; sel.value = { c: same === 1 && c.length === 1 ? [i, i] : same ? c.filter((x) => x !== i) : c.length >= 3 || (c.length === 2 && c[0] === c[1]) ? [i] : [...c, i] }; } : undefined }); });
    // 맡아 둔 카드: 내 것은 크게, 남의 것은 작게
    v.kept.forEach((list, i) => list.forEach((id, k) => { const mine = i === me, a = this.angle(i), can = mine && my && canBuy(v, me!, id); out.push({ id: id < 0 ? `q${i}-${k}` : `p${id}`, look: `f${id < 0 ? id : ''}`, make: () => flat(id < 0 ? null : gemsFace(id), gemsBack(id < 0 ? -1 - id : JEWELS[id].tier), 0.96, 1.22), pos: mine ? [3.12, 0.06 + k * 0.01, 1.95 + k * 0.92] : Math.abs(Math.sin(a)) > 0.5 ? [-Math.sign(Math.sin(a)) * 4.3 + (k - 1) * 0.42, 0.075 + k * 0.01, 2.02] : [-Math.sin(a) * 4.3 + 1.02 + k * 0.4, 0.075 + k * 0.01, Math.cos(a) * 4.2], rot: [LIE, 0, 0], scale: mine ? 0.72 : 0.36, lit: s?.id === id ? LIT : can && '#4be08a', tap: mine && my ? () => { sel.value = s?.id === id ? null : { id }; } : undefined }); }));
    this.snap.seats.forEach((_, i) => {
      const mine = i === me || (me === null && i === 0), a = this.angle(i), key = `${v.made[i]}|${v.tokens[i]}`, [w, h] = mine ? [5.2, 1.5] : [1.9, 1.5];
      const side = Math.abs(Math.sin(a)) > 0.5; out.push({ id: `pts${i}`, look: `${v.points[i]}`, still: true, pos: mine ? [-3.3, 0.05, 2.2] : side ? [-Math.sign(Math.sin(a)) * 4.3, 0.05, 0.22] : [-1.32, 0.05, -4.2], rot: [LIE, 0, 0], make: plaque('', mine ? 1.2 : 1.05, mine ? 0.72 : 0.46, (c, W, H) => { c.fillStyle = this.color(i); c.fillRect(0, 0, W, H); label(c, `${v.points[i]}점`, W / 2, H / 2 + 3, mine ? 74 : 62, '#fff', { stroke: 'rgba(10,16,40,.7)', max: W - 16 }); }) });
      out.push({ id: `seat${i}`, look: key, still: true, scale: mine ? 1 : 0.8, pos: mine ? [0, 0.05, 2.55] : Math.abs(Math.sin(a)) > 0.5 ? [-Math.sign(Math.sin(a)) * 4.3, 0.05, 1.1] : [0, 0.05, -4.2], rot: [LIE, 0, 0], make: plaque(`po${mine}${key}`, w, h, (c, W, H) => {
        const cols = mine ? 6 : 3, cw = W / cols, u = mine ? 1 : 1.55; c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H);
        for (let k = 0; k < 6; k++) { const x = (k % cols + 0.5) * cw, y = mine ? H / 2 : (Math.floor(k / cols) + 0.5) * (H / 2), hu = mine ? H / 2 : H / 4; c.fillStyle = GEM_TONE[k] + '55'; c.fillRect(x - cw / 2 + 1, y - hu + 1, cw - 2, hu * 2 - 2); if (mine) { icon(c, GEM_ICON[k], x - 7, y - 13, 19 * u, false); label(c, `${v.tokens[i][k]}`, x + 8, y - 12, 14, INK); if (k < 5) { mini(c, k, x - 7, y + 14, 19); label(c, `${v.made[i][k]}`, x + 8, y + 15, 14, INK); } } else { icon(c, GEM_ICON[k], x - 15, y - 16, 28, false); label(c, `${v.tokens[i][k]}`, x + 14, y - 15, 25); if (k < 5) { mini(c, k, x - 15, y + 19, 28); label(c, `${v.made[i][k]}`, x + 14, y + 20, 25, INK); } } }
      }) });
    });
    return out;
  }
}
