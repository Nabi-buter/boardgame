/** 카드가 중심인 게임: 달빛 해적선, 양 떼 몰이, 분식 한 상, 물약 공방 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { ROW, rowFor, wool } from '../../../shared/games/herd.ts';
import type { HerdView } from '../../../shared/games/herd.ts';
import { CARDS, HEROES, ROLE_NAME, actsAs, answer, canTarget, cardKind, holds, isGear, manySwords, needsTarget } from '../../../shared/games/mutiny.ts';
import type { MutinyView } from '../../../shared/games/mutiny.ts';
import { GUESTS, POTIONS, WILD, canBuy } from '../../../shared/games/potion.ts';
import type { PotionView } from '../../../shared/games/potion.ts';
import { CHEESE, DISHES, FRY, GIMBAP, MANDU, SIKHYE, SUNDAE, TTEOK, chili, dishOf } from '../../../shared/games/snack.ts';
import type { SnackView } from '../../../shared/games/snack.ts';
import { sel } from '../../state.ts';
import { GOLD, V, mesh, paint, surface } from '../util.ts';
import { BAD, BODY, INK, LIE, LIT, TableView, backTex, cardTex, flat, icon, label, plaque, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const cloth = (r: number, color: string) => [mesh(new THREE.CylinderGeometry(r, r, 0.04, 90), surface('velvet', { color, repeat: 3, rough: 0.95 }), 0, 0.02, 0), mesh(new THREE.TorusGeometry(r, 0.035, 10, 100).rotateX(Math.PI / 2), GOLD(), 0, 0.04, 0)];

// ── 달빛 해적선 ─────────────────────────────────
export const PIRATE_ICON = ['sword', 'shield', 'cannon', 'coconut', 'hook', 'chest', 'wave', 'spyglass', 'barrel', 'sail', 'twin', 'chain', 'powder', 'duel', 'feast', 'arrows', 'broom'];
const PIRATE_TONE = ['#f2795a', '#5a8ae8', '#8a94a8', '#7ac88a', '#b890e0', '#f0bc4a', '#4ab8e0', '#e09a5a', '#c08a5a', '#a8c0e8', '#e06a6a', '#9aa4b4', '#e85a3a', '#e0a040', '#f0a0b8', '#ff8a4a', '#d8b86a'];
const pirateFace = (k: number) => cardTex(`mutiny:${k}`, 0.92, 1.29, (c, W, H) => {
  sheet(c, W, H, '#fff6dc', PIRATE_TONE[k]);
  icon(c, PIRATE_ICON[k], W / 2, 124, 140); label(c, CARDS[k].name, W / 2, 34, 30);
  c.fillStyle = 'rgba(255,253,246,.93)'; c.beginPath(); c.roundRect(17, H - 86, W - 34, 69, 9); c.fill();
  c.fillStyle = INK; c.font = `600 15px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const s = ['이웃 공격', '공격 막기', '누구든 공격', '체력 +1', '카드 뺏기', '카드 2장', '모두 공격', '칼이 멀리', '가끔 피하기', '나를 멀리', '칼 무제한', '묶어 두기', '언젠가 쾅!', '칼 겨루기', '모두 +1', '모두 칼 내기', '카드 버리기'][k]; label(c, s, W / 2, H - 52, 25);
});
const roleFace = (r: string | null) => cardTex(`role:${r}`, 0.8, 1.05, (c, W, H) => {
  sheet(c, W, H, r === 'captain' ? '#ffe9a8' : r === 'rebel' ? '#ff9a80' : r === 'ghost' ? '#c8d8f0' : '#a8e0c8', r === 'captain' ? '#e0a02a' : r === 'rebel' ? '#b02a1c' : r === 'ghost' ? '#5a6a9a' : '#1f8a6a');
  icon(c, r!, W / 2, 112, 158); label(c, ROLE_NAME[r as 'captain'], W / 2, H - 38, 40, '#fff', { stroke: INK });
});
const heroFace = (h: number) => cardTex(`hero:${h}`, 0.8, 1.05, (c, W, H) => { sheet(c, W, H, '#e8f6ff', '#6aa8d8', '#ffe9a8'); icon(c, HEROES[h].icon, W / 2, 112, 172); label(c, HEROES[h].name, W / 2, H - 34, 30, '#fff', { stroke: INK, max: 176 }); });
export class MutinyTable extends TableView<MutinyView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.6, tilt: 0.66, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.4); this.group.add(...cloth(2.0, '#1c3a78')); }
  layout(v: MutinyView): Piece[] {
    const me = this.snap.mySeat, out: Piece[] = [], back = backTex('mutiny', '#24408a', '#0c1a44', 'rebel'), picked = sel.value?.card as number | undefined, kind = picked === undefined ? -1 : actsAs(me === null ? -1 : v.heroes[me], cardKind(picked), 0) ? 0 : cardKind(picked);
    const aim = this.my && v.phase === 'main' && kind >= 0 && needsTarget(kind);
    if (v.deck) out.push({ id: 'deck', look: 'd', make: () => flat(null, back), pos: [-0.62, 0.1, -0.15], rot: [LIE, 0, 0] });
    if (v.top !== null) out.push({ id: `top${v.tick}`, look: `${v.top}`, make: () => flat(pirateFace(v.top!), back), pos: [0.62, 0.09, -0.15], rot: [LIE, 0, 0.06], from: this.near(v.pending?.from ?? v.turn, 3.4, 0, 0.7) });
    this.snap.seats.forEach((_, i) => {
      const mine = i === me, a = this.angle(i), x = mine ? -0.95 : -Math.sin(a) * 4.0, z = mine ? 2.6 : Math.cos(a) * 3.95 - 0.35, dead = v.hp[i] <= 0, r = v.roles[i], hunted = v.pending?.queue.includes(i);
      const can = aim && canTarget(v, me!, kind, i);
      const tap = can ? () => this.act({ t: 'play', card: picked, target: i }) : undefined, lit = can ? LIT : hunted ? BAD : false, k = mine ? 0.95 : 0.84, gx = mine ? -1.85 : x - 0.37, gear = v.gear[i].map(cardKind);
      out.push({ id: `role${i}`, look: r ?? '?', make: () => flat(r ? roleFace(r) : null, back, 0.8, 1.05), pos: [gx, 0.06, z], rot: [LIE, 0, 0], scale: k, dim: dead, lit, tap });
      out.push({ id: `hero${i}`, look: 'h', make: () => flat(heroFace(v.heroes[i]), back, 0.8, 1.05), pos: [gx + 0.86 * k, 0.065, z], rot: [LIE, 0, 0], scale: k, dim: dead, lit, tap });
      const look = `${v.hp[i]}/${v.max[i]}/${v.counts[i]}/${gear}`;
      out.push({ id: `info${i}`, look, still: true, pos: mine ? [0.95, 0.05, 2.6] : [x, 0.09, z + 0.8], rot: [LIE, 0, 0], scale: mine ? 1.25 : 1, make: plaque(look, 1.72, 0.66, (c, W, H) => {
        c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); const y = gear.length ? 24 : H / 2;
        for (let q = 0; q < v.max[i]; q++) { c.globalAlpha = q < v.hp[i] ? 1 : 0.18; icon(c, 'heart', 17 + q * 19, y, 25, false); } c.globalAlpha = 1;
        label(c, `패 ${v.counts[i]}`, 164, y + 1, 21); gear.forEach((g, q) => icon(c, PIRATE_ICON[g], 20 + q * 31, 57, 32, false));
      }) });
    });
    const n = v.hand.length;
    v.hand.forEach((card, i) => {
      const k = cardKind(card), ok = this.my && (v.phase === 'discard' || (v.phase === 'react' ? actsAs(v.heroes[me!], k, answer(v).kind) : v.phase === 'main' && (k !== 1 || actsAs(v.heroes[me!], 1, 0)) && !(actsAs(v.heroes[me!], k, 0) && v.sworded && !manySwords(v, me!)) && !(k === 3 && v.hp[me!] >= v.max[me!]) && !(isGear(k) && holds(v, me!, k))));
      out.push({ id: `h${card}`, look: 'h', make: () => flat(pirateFace(k), back), ...this.fan(i, n, card === picked, 5.4), from: [-0.62, 0.6, -0.15], dim: this.my && !ok, lit: card === picked && LIT, tap: !ok ? undefined : () => { if (v.phase === 'discard') this.act({ t: 'discard', card }); else if (v.phase === 'react') this.act({ t: 'shield' }); else sel.value = picked === card ? null : { card }; } });
    });
    return out;
  }
}

// ── 양 떼 몰이 ──────────────────────────────────
const WOOL_TONE = ['', '#8fd0f0', '#8fdc8a', '#ffd25a', '#ff8a6a'];
const herdFace = (n: number) => cardTex(`herd:${n}`, 0.86, 1.15, (c, W, H) => {
  const w = wool(n); sheet(c, W, H, '#ffffff', WOOL_TONE[w]); icon(c, 'sheep', W / 2, 170, 128); label(c, `${n}`, W / 2, 62, 78, INK, { stroke: '#fff' });
  for (let k = 0; k < w; k++) { const x = W / 2 + (k - (w - 1) / 2) * 30, y = H - 28; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.stroke(); }
});
export class HerdTable extends TableView<HerdView> {
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.3, tilt: 0.6, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.4); this.group.add(...cloth(3.75, '#3f9a3c'));
    const slot = paint('#2f7a30', 0.95); for (let r = 0; r < 4; r++) for (let k = 0; k <= ROW; k++) this.group.add(mesh(new THREE.BoxGeometry(0.9, 0.01, 1.16), k === ROW ? paint('#a83a2a', 0.95) : slot, ...this.cell(r, k, 0.045)));
  }
  private cell(r: number, k: number, y = 0.06): P3 { return [(k - 2.5) * 0.98, y, -2.35 + r * 1.27]; }
  layout(v: HerdView): Piece[] {
    const out: Piece[] = [], back = backTex('herd', '#4ab04a', '#1a6a34', 'sheep', 0.86, 1.15), me = this.snap.mySeat, picked = sel.value?.card as number | undefined, choose = this.my && v.choosing !== null, late = new Map(v.last.map((x, i) => [x.card, { seat: x.seat, i }]));
    v.rows.forEach((row, r) => row.forEach((n, k) => { const l = late.get(n); out.push({ id: `c${n}`, look: 'f', make: () => flat(herdFace(n), back, 0.86, 1.15), pos: this.cell(r, k), rot: [LIE, 0, 0], from: l ? this.near(l.seat, 4.1, 0, 0.5) : undefined, delay: l ? l.i * 230 : 0, lit: (choose || (picked !== undefined && rowFor(v.rows, picked) === r && k === row.length - 1)) && LIT, tap: choose ? () => this.act({ t: 'row', row: r }) : undefined }); }));
    this.snap.seats.forEach((_, i) => { if (v.shown[i] !== null && !v.rows.some((r) => r.includes(v.shown[i]!))) out.push({ id: `c${v.shown[i]}`, look: 'f', make: () => flat(herdFace(v.shown[i]!), back, 0.86, 1.15), pos: this.near(i, i === me ? 3.1 : 4.3, i === me ? 3.4 : 0, 0.07), rot: [LIE, 0, 0], lit: v.choosing === i && BAD }); else if (v.picked[i] && i !== me && v.shown[i] === null) out.push({ id: `b${i}`, look: 'b', make: () => flat(null, back, 0.86, 1.15), pos: this.near(i, 4.3, 0, 0.06), rot: [LIE, 0, 0] }); });
    if (v.mine !== null && v.shown[me!] === null) out.push({ id: `c${v.mine}`, look: 'f', make: () => flat(herdFace(v.mine!), back, 0.86, 1.15), pos: this.near(me!, 3.1, 3.4, 0.07), rot: [LIE, 0, 0] });
    v.hand.forEach((n, i) => out.push({ id: `c${n}`, look: 'f', make: () => flat(herdFace(n), back, 0.86, 1.15), ...this.fan(i, v.hand.length, n === picked, 7, 0.86), lit: n === picked && LIT, dim: !this.my || choose, tap: this.my && !choose ? () => { sel.value = n === picked ? null : { card: n }; } : undefined }));
    return out;
  }
}

// ── 분식 한 상 ──────────────────────────────────
export const DISH_ICON = ['tteok', 'fry', 'sundae', 'mandu', 'gimbap', 'cheese', 'sikhye'];
const DISH_TONE: Record<number, [string, string]> = { [TTEOK]: ['#ffd0b8', '#e8482a'], [FRY]: ['#fff0c0', '#f0a83a'], [SUNDAE]: ['#f0d8c8', '#9a5a48'], [MANDU]: ['#fff8e8', '#e0c090'], [GIMBAP]: ['#d8f0d0', '#4a9a5a'], [CHEESE]: ['#fff8c0', '#f5c21c'], [SIKHYE]: ['#ffe8f0', '#e88aa8'] };
const dishFace = (card: number) => { const k = dishOf(card), h = chili(card); return cardTex(`dish:${k}:${h}`, 0.92, 1.29, (c, W, H) => {
  sheet(c, W, H, ...DISH_TONE[k]); icon(c, DISH_ICON[k], W / 2, 138, 160); label(c, DISHES[k].name, W / 2, 36, 34);
  label(c, ['많으면 7·3점', '2개에 5점', '3개에 11점', '1·3·6·10·15', '하나에 3점', '김밥 ×3', '끝에 ±점'][k], W / 2, H - 33, 25, INK, { stroke: '#fffaf0' });
  for (let i = 0; i < h; i++) { c.save(); c.translate(W / 2 + (i - (h - 1) / 2) * 30, H - 66); c.rotate(0.5); c.fillStyle = '#d8180c'; c.beginPath(); c.ellipse(0, 2, 7, 15, 0, 0, 7); c.fill(); c.fillStyle = '#2f8a3a'; c.fillRect(-4, -18, 8, 7); c.restore(); }
}); };
export class SnackTable extends TableView<SnackView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.5, tilt: 0.62, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.4); this.group.add(...cloth(4.4, '#d8402c')); }
  layout(v: SnackView): Piece[] {
    const out: Piece[] = [], back = backTex('snack', '#ff7a5a', '#b8241a', 'tteok'), me = this.snap.mySeat, picked = sel.value?.card as number | undefined;
    v.plates.forEach((p, i) => {
      // 같은 음식끼리 모아 겹쳐 놓는다. 김밥은 치즈가 먼저여야 하므로 순서를 지킨다
      const kinds = [...new Set(p.map((c) => (dishOf(c) === CHEESE ? GIMBAP : dishOf(c))))].sort(), w = i === me ? 0.92 : 0.74, sc = i === me ? 0.8 : 0.62; let x = -((kinds.length - 1) * w) / 2;
      for (const k of kinds) { p.filter((c) => (dishOf(c) === CHEESE ? GIMBAP : dishOf(c)) === k).forEach((c, j) => out.push({ id: `c${c}`, look: 'f', make: () => flat(dishFace(c), back), pos: this.near(i, (i === me ? 2.1 : 3.3) + j * 0.2 * sc, x, 0.06 + j * 0.012), rot: [LIE, this.face(i), 0], scale: sc, from: this.near(i, 4.3, 0, 0.6) })); x += w; }
      if (v.picked[i] && i !== me) out.push({ id: `b${i}`, look: 'b', make: () => flat(null, back), pos: this.near(i, 4.25, 0, 0.09), rot: [LIE, this.face(i), 0], scale: 0.6 });
    });
    v.hand.filter((c) => c !== v.mine).forEach((c, i, all) => out.push({ id: `c${c}`, look: 'f', make: () => flat(dishFace(c), back), ...this.fan(i, all.length, c === picked), from: this.near((me! + this.snap.seats.length - 1) % this.snap.seats.length, 4, 0, 0.8), lit: c === picked && LIT, dim: !this.my, tap: this.my ? () => { sel.value = c === picked ? null : { card: c }; } : undefined }));
    if (v.mine !== null) out.push({ id: `c${v.mine}`, look: 'f', make: () => flat(dishFace(v.mine!), back), pos: [3.7, 0.07, 3.3], rot: [LIE, 0, 0] });
    return out;
  }
}

// ── 물약 공방 ───────────────────────────────────
export const HERB_ICON = ['mushroom', 'dew', 'herb', 'flower', 'moondust', 'star'];
export const HERB_TONE = ['#e8463a', '#3a86f0', '#43b84a', '#f06aa8', '#f0b01c', '#ffe08a'];
const potionFace = (id: number) => cardTex(`potion:${id}`, 0.96, 1.22, (c, W, H) => {
  const p = POTIONS[id]; sheet(c, W, H, '#fffaf0', HERB_TONE[p.color]); icon(c, `potion${p.color}`, W * 0.6, 112, 150);
  if (p.points) label(c, `${p.points}`, 36, 40, 50, '#fff', { stroke: INK }); icon(c, HERB_ICON[p.color], W - 32, 34, 40, false);
  p.cost.flatMap((n, i) => (n ? [[n, i]] : [])).forEach(([n, i], k, all) => { const y = H - 32 - (all.length - 1 - k) * 43; c.fillStyle = 'rgba(255,253,246,.95)'; c.beginPath(); c.roundRect(12, y - 20, 74, 40, 20); c.fill(); icon(c, HERB_ICON[i], 33, y, 34, false); label(c, `${n}`, 65, y + 1, 32); });
});
const potionBack = (t: number) => backTex(`potion${t}`, ['#5ac89a', '#e8b03a', '#a86ae0'][t], ['#1a6a5a', '#a8601a', '#4a1f8a'][t], `potion${[2, 4, 0][t]}`, 0.96, 1.22);
const guestFace = (g: number) => cardTex(`guest:${g}`, 0.74, 0.74, (c, W, H) => { sheet(c, W, H, '#fff0c0', '#e8a83a'); label(c, '+3', W / 2, 44, 48, '#fff', { stroke: INK }); const l = GUESTS[g].flatMap((n, i) => (n ? [[n, i]] : [])); l.forEach(([n, i], k) => { const x = W / 2 + (k - (l.length - 1) / 2) * 58; icon(c, `potion${i}`, x, 108, 62, false); label(c, `${n}`, x, 164, 34); }); });
const tokenGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.085, 36), topGeo = new THREE.CircleGeometry(0.28, 32).rotateX(-Math.PI / 2);
function token(i: number, n: number) { const g = new THREE.Group(), tex = cardTex(`tok${i}`, 0.6, 0.6, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); icon(c, HERB_ICON[i], W / 2, H / 2, 150); }); for (let k = 0; k < n; k++) g.add(mesh(tokenGeo, paint(HERB_TONE[i], 0.35), 0, 0.045 + k * 0.09, 0)); g.add(mesh(topGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), 0, n * 0.09 + 0.003, 0)); g.userData = { size: [0.36, 0, 'ring'] }; return g; }
export class PotionTable extends TableView<PotionView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.5, lookY: -0.1 }; this.mySpot = V(-3.6, 0, 3.9); this.group.add(...cloth(4.15, '#4a2a7a')); }
  layout(v: PotionView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { c?: number[]; id?: number } | null, my = this.my, chosen = s?.c ?? [];
    v.shop.forEach((row, r) => {
      const z = -2.95 + (2 - r) * 1.3; if (v.decks[r]) out.push({ id: `deck${r}`, look: 'd', make: () => flat(null, potionBack(r), 0.96, 1.22), pos: [-2.62, 0.1, z], rot: [LIE, 0, 0] });
      row.forEach((id, k) => { if (id !== null) out.push({ id: `p${id}`, look: 'f', make: () => flat(potionFace(id), potionBack(r), 0.96, 1.22), pos: [-1.45 + k * 1.05, 0.06, z], rot: [LIE, 0, 0], from: [-2.62, 0.4, z], lit: s?.id === id ? LIT : my && canBuy(v, me!, id) && !chosen.length ? '#4be08a' : false, tap: my ? () => { sel.value = s?.id === id ? null : { id }; } : undefined }); });
    });
    v.guests.forEach((g, i) => out.push({ id: `g${g}`, look: 'g', make: () => flat(guestFace(g), backTex('guest', '#f0c04a', '#a8641a', 'star', 0.74, 0.74), 0.74, 0.74), pos: [3.05, 0.06, -3.15 + i * 0.82], rot: [LIE, 0, 0] }));
    v.bank.forEach((n, i) => { if (n) out.push({ id: `t${i}`, look: `${n}`, still: true, make: () => token(i, n), pos: [(i - 2.5) * 0.9, 0.04, 0.98], lit: chosen.includes(i) && LIT, tap: my && i !== WILD ? () => { const c = chosen.filter((x) => x !== WILD), same = c.filter((x) => x === i).length; sel.value = { c: same === 1 && c.length === 1 ? [i, i] : same ? c.filter((x) => x !== i) : c.length >= 3 || (c.length === 2 && c[0] === c[1]) ? [i] : [...c, i] }; } : undefined }); });
    // 찜해 둔 물약: 내 것은 크게, 남의 것은 작게
    v.kept.forEach((list, i) => list.forEach((id, k) => { const mine = i === me, a = this.angle(i), can = mine && my && canBuy(v, me!, id); out.push({ id: `p${id}`, look: 'f', make: () => flat(potionFace(id), potionBack(POTIONS[id].tier), 0.96, 1.22), pos: mine ? [3.12, 0.06 + k * 0.01, 1.95 + k * 0.92] : [-Math.sin(a) * 4.12 + (k - 1) * 0.42, 0.075 + k * 0.01, Math.cos(a) * 4.15 + Math.abs(Math.sin(a)) * 0.95 + (Math.abs(Math.sin(a)) > 0.5 ? 0.92 : -0.1) - (Math.abs(Math.sin(a)) > 0.5 ? 0 : 0.75)], rot: [LIE, 0, 0], scale: mine ? 0.72 : 0.36, lit: s?.id === id ? LIT : can && '#4be08a', tap: mine && my ? () => { sel.value = s?.id === id ? null : { id }; } : undefined }); }));
    this.snap.seats.forEach((_, i) => {
      const mine = i === me || (me === null && i === 0), a = this.angle(i), key = `${v.made[i]}|${v.tokens[i]}`, [w, h] = mine ? [5.2, 1.5] : [1.9, 1.5];
      out.push({ id: `seat${i}`, look: key, still: true, scale: mine ? 1 : 0.8, pos: mine ? [0, 0.05, 2.55] : [-Math.sin(a) * 4.12, 0.05, Math.cos(a) * 4.15 + Math.abs(Math.sin(a)) * 0.95], rot: [LIE, 0, 0], make: plaque(`po${mine}${key}`, w, h, (c, W, H) => {
        const cols = mine ? 6 : 3, cw = W / cols, u = mine ? 1 : 1.55; c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H);
        for (let k = 0; k < 6; k++) { const x = (k % cols + 0.5) * cw, y = mine ? H / 2 : (Math.floor(k / cols) + 0.5) * (H / 2), hu = mine ? H / 2 : H / 4; c.fillStyle = HERB_TONE[k] + '55'; c.fillRect(x - cw / 2 + 1, y - hu + 1, cw - 2, hu * 2 - 2); if (mine) { icon(c, HERB_ICON[k], x - 7, y - 13, 19 * u, false); label(c, `${v.tokens[i][k]}`, x + 8, y - 12, 14, INK); if (k < 5) { icon(c, `potion${k}`, x - 7, y + 14, 21, false); label(c, `${v.made[i][k]}`, x + 8, y + 15, 14, '#8a1f6a'); } } else { icon(c, HERB_ICON[k], x - 15, y - 16, 28, false); label(c, `${v.tokens[i][k]}`, x + 14, y - 15, 25); if (k < 5) { icon(c, `potion${k}`, x - 15, y + 19, 30, false); label(c, `${v.made[i][k]}`, x + 14, y + 20, 25, '#8a1f6a'); } } }
      }) });
    });
    return out;
  }
}
