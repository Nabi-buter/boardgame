/** 타일과 주사위 게임: 숫자 잇기, 비밀 금고, 진주와 문어, 황금 광산 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import type { MineView } from '../../../shared/games/mine.ts';
import { inHand } from '../../../shared/games/pearl.ts';
import type { PearlView } from '../../../shared/games/pearl.ts';
import { JOKER, arrange, setValue, tileColor, tileNum } from '../../../shared/games/runs.ts';
import type { RunsView } from '../../../shared/games/runs.ts';
import type { Lock, VaultView } from '../../../shared/games/vault.ts';
import { sfx } from '../../sound.ts';
import { byNumber, sel } from '../../state.ts';
import { goldBar } from '../models.ts';
import { dieQuat, makeDie } from '../pieces.ts';
import { GOLD, V, gloss, mesh, paint, rbox, surface } from '../util.ts';
import { throwDie } from './dice.ts';
import { BAD, GOOD, INK, LIE, LIT, TableView, cardTex, icon, label, plaque, sheet } from './table.ts';
import type { Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
const cloth = (r: number, color: string) => [mesh(new THREE.CylinderGeometry(r, r, 0.04, 90), surface('velvet', { color, repeat: 3, rough: 0.95 }), 0, 0.02, 0), mesh(new THREE.TorusGeometry(r, 0.035, 10, 100).rotateX(Math.PI / 2), GOLD(), 0, 0.04, 0)];
/** 앞면(+z)에 그림이 있는 두툼한 조각 */
function block(w: number, h: number, d: number, body: THREE.Material, map: THREE.Texture | null) { const g = new THREE.Group(); g.add(mesh(rbox(w, h, d, Math.min(d / 3, 0.05), 2), body)); if (map) { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.25, transparent: true }), f = mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.94), m, 0, 0, d / 2 + 0.003); f.castShadow = false; g.add(f); g.userData.face = m; } g.userData.size = [w, h]; return g; }

// ── 숫자 잇기 ──────────────────────────────────
export const RUN_HEX = ['#d8281c', '#1c55c8', '#1a1e2c', '#e8820c', '#8a3ad0'];
const TW = 0.56, TH = 0.76;
const runTile = (t: number) => () => block(TW, TH, 0.15, gloss('#fff8e6', 0.25), cardTex(`run${t >= JOKER ? 'J' : `${tileColor(t)}-${tileNum(t)}`}`, TW, TH, (c, W, H) => { const col = RUN_HEX[tileColor(t)]; if (t >= JOKER) { icon(c, 'star', W / 2, H / 2 - 18, 165); label(c, '조커', W / 2, H - 42, 46, col); return; } label(c, `${tileNum(t)}`, W / 2, 104, 140, col); c.fillStyle = col; c.beginPath(); c.arc(W / 2, H - 48, 20, 0, 7); c.fill(); }));
export interface RunsDraft { sets: number[][]; up: number[] }
export const runsDraft = (v: RunsView): RunsDraft => (sel.value?.sets ? (sel.value as RunsDraft) : { sets: v.table, up: [] });
/** 들고 있는 타일을 to번째 묶음(-1은 새 묶음)으로 옮긴다 */
export function runsMove(v: RunsView, to: number) {
  const d = runsDraft(v), sets = d.sets.map((s) => s.filter((t) => !d.up.includes(t))); if (to >= 0) sets[to] = arrange([...sets[to], ...d.up]); else sets.push(arrange(d.up));
  sel.value = { sets: sets.filter((s) => s.length), up: [] };
}
export class RunsTable extends TableView<RunsView> {
  constructor(s: Snap, send: Send) {
    super(s, send); this.frame = { half: 5.2, tilt: 0.46, lookY: 0 }; this.mySpot = V(-4.55, 0, 2.3); this.group.add(...cloth(5.0, '#1a7a86'));
    for (const [z, y] of [[3.45, 0.02], [4.35, 0.02]]) { const r = mesh(rbox(8.9, 0.16, 0.5, 0.05), surface('walnut', { rough: 0.4, repeat: 2 }), 0, y + 0.08, z + 0.1); this.group.add(r); }
  }
  layout(v: RunsView): Piece[] {
    const out: Piece[] = [], d = runsDraft(v), my = this.my, onTable = new Set(d.sets.flat()), hand = v.hand.filter((t) => !onTable.has(t));
    const key = (t: number) => (t >= JOKER ? 999 : byNumber.value ? tileNum(t) * 10 + tileColor(t) : tileColor(t) * 20 + tileNum(t)); hand.sort((a, b) => key(a) - key(b));
    // 테이블: 줄바꿈하며 채우고, 많아지면 조금 줄인다
    const lay = (k: number) => { const rows: { s: number[]; i: number; w: number }[][] = [[]], max = 9.0; let x = 0; d.sets.forEach((s, i) => { const w = (s.length * (TW + 0.03) + 0.34) * k; if (x + w > max && x) { rows.push([]); x = 0; } rows[rows.length - 1].push({ s, i, w }); x += w; }); return rows; };
    let k = 1; while (k > 0.6 && lay(k).length * 0.94 * k > 6.6) k -= 0.05;
    const rows = lay(k), z0 = -0.95 - ((rows.length - 1) * 0.94 * k) / 2;
    rows.forEach((row, r) => { let x = -row.reduce((a, q) => a + q.w, 0) / 2; for (const { s, i, w } of row) { const ok = setValue(s) > 0; s.forEach((t, j) => { const up = d.up.includes(t), mine = v.hand.includes(t); out.push({ id: `t${t}`, look: 't', make: runTile(t), pos: [x + (0.17 + TW / 2 + j * (TW + 0.03)) * k, up ? 0.45 : 0.12, z0 + r * 0.94 * k], rot: [LIE, 0, 0], scale: k, from: mine ? undefined : this.near((v.turn + v.counts.length - 1) % v.counts.length, 4.6, 0, 0.6), lit: up ? LIT : !ok ? BAD : mine && GOOD, tap: my ? () => this.tapTile(t, i) : undefined }); }); x += w; } });
    const per = Math.max(14, Math.ceil(hand.length / 2)), gap = Math.min(TW + 0.05, 8.6 / per), two = hand.length > 14 ? Math.ceil(hand.length / 2) : hand.length;
    hand.forEach((t, i) => { const back = i >= two, n = back ? hand.length - two : two, j = back ? i - two : i, up = d.up.includes(t); out.push({ id: `t${t}`, look: 't', make: runTile(t), pos: [(j - (n - 1) / 2) * gap, 0.55 + (up ? 0.3 : 0), back ? 3.45 : 4.35], rot: [-0.62, 0, 0], from: [4.4, 0.4, 1.8], lit: up && LIT, dim: !my, tap: my ? () => this.tapTile(t, -1) : undefined }); });
    if (v.pool) out.push({ id: 'pool', look: `${v.pool}`, still: true, pos: [4.35, 0.07, 1.75], rot: [LIE, 0, 0], make: plaque(`pool${v.pool}`, 1.1, 0.5, (c, W, H) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); label(c, `남은 타일 ${v.pool}`, W / 2, H / 2 + 1, 30); }) });
    return out;
  }
  private tapTile(t: number, set: number) { const v = this.v, d = runsDraft(v); if (d.up.length && set >= 0 && !d.up.includes(t)) runsMove(v, set); else sel.value = { sets: d.sets, up: d.up.includes(t) ? d.up.filter((x) => x !== t) : [...d.up, t] }; }
}

// ── 비밀 금고 ──────────────────────────────────
const lockFace = (n: number, c0: number) => cardTex(`lock${c0}${n}`, 0.62, 0.86, (c, W, H) => { const ink = c0 ? '#16244e' : '#ffffff'; if (n < 0) { c.globalAlpha = 0.5; icon(c, 'lock', W / 2, H / 2, 120, false); return; } label(c, `${n}`, W / 2, H / 2, 150, ink, { max: 176 }); if (n === 6 || n === 9) { c.fillStyle = ink; c.fillRect(W / 2 - 34, H / 2 + 74, 68, 10); } });
export class VaultTable extends TableView<VaultView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.9, tilt: 0.72, lookY: 0.1 }; this.mySpot = V(-4.5, 0, 3.3); this.group.add(...cloth(4.5, '#24345e')); }
  layout(v: VaultView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, s = sel.value as { target: number; index: number } | null, seats = v.hands.length;
    v.hands.forEach((h, i) => {
      const mine = i === me, a = this.angle(i), all = i === v.turn && v.drawn ? [...h, v.drawn] : h, wide = seats > 3 && !mine ? 3.6 : seats > 2 && !mine ? 4.2 : 6.5, k = mine ? 1 : seats > 3 ? 0.78 : 0.86, gap = Math.min(0.7 * k, wide / all.length), cx = mine ? 0 : -Math.sin(a) * (seats === 3 ? 2.75 : 2.7), cz = mine ? 3.3 : Math.cos(a) * 2.6 - 0.5;
      all.forEach((x: Lock, j) => { const isNew = j === h.length, open = x.open, can = this.my && !mine && !open && !isNew, on = s?.target === i && s.index === j, l = v.last; out.push({ id: `${i}-${isNew ? 'new' : j}-${h.length}`, look: `${x.n}${x.c}${open}`, still: true, make: () => block(0.62, 0.86, 0.24, gloss(x.c ? '#f6f0e0' : '#1c2c5e', 0.22), lockFace(x.n, x.c)), pos: [cx + (j - (all.length - 1) / 2) * gap + (isNew ? 0.16 : 0), open ? 0.17 : 0.48 * k + (isNew ? 0.16 : 0.03), cz + (open ? 0.1 : 0)], rot: [open ? LIE : -0.22, 0, 0], scale: k, lit: on ? LIT : l && !isNew && l.target === i && l.index === j && !this.my ? (l.ok ? GOOD : BAD) : false, tap: can ? () => { sel.value = on ? null : { target: i, index: j }; } : undefined }); });
      out.push({ id: `name${i}`, look: `${h.filter((x) => !x.open).length}`, still: true, pos: [cx, 0.06, cz + 0.72], rot: [LIE, 0, 0], make: plaque(`vn${this.snap.seats[i].name}${this.color(i)}${h.filter((x) => !x.open).length}`, 1.9, 0.3, (c, W, H) => { c.fillStyle = this.color(i); c.fillRect(0, 0, W, H); label(c, `${this.snap.seats[i].name} · 비밀 ${h.filter((x) => !x.open).length}`, W / 2, H / 2 + 1, 19, '#fff', { max: W - 12, stroke: 'rgba(10,16,40,.6)' }); }) });
    });
    return out;
  }
}

// ── 진주와 문어 ─────────────────────────────────
const shellGeo = new THREE.CylinderGeometry(0.56, 0.6, 0.12, 40), faceGeo = new THREE.CircleGeometry(0.53, 40).rotateX(-Math.PI / 2);
const disc = (k: 'shell' | 'pearl' | 'octopus', color: string) => () => { const g = new THREE.Group(); g.add(mesh(shellGeo, gloss(k === 'octopus' ? '#7a2a9a' : color, 0.3), 0, 0.06, 0), mesh(faceGeo, new THREE.MeshStandardMaterial({ roughness: 0.35, map: cardTex(`disc${k}${color}`, 1, 1, (c, W, H) => { const g2 = c.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 105); g2.addColorStop(0, k === 'shell' ? '#ffffff' : k === 'pearl' ? '#e8f8ff' : '#5a2a8a'); g2.addColorStop(1, k === 'shell' ? color : k === 'pearl' ? '#5ab8e8' : '#1a0a3a'); c.fillStyle = g2; c.fillRect(0, 0, W, H); icon(c, k, W / 2, H / 2, 150); }) }), 0, 0.123, 0)); g.userData.size = [0.62, 0, 'ring']; return g; };
export class PearlTable extends TableView<PearlView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.3, tilt: 0.7, lookY: 0 }; this.mySpot = V(-4.5, 0, 3.4); this.group.add(...cloth(4.6, '#1a62b8')); }
  layout(v: PearlView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, my = this.my;
    v.sizes.forEach((n, i) => {
      const r = i === me ? 2.35 : 3.35, col = this.color(i), can = my && v.phase === 'flip' && i !== me && v.flipped[i] < n;
      for (let k = 0; k < n; k++) { const top = n - 1 - k, open = top < v.flipped[i], x = v.stacks[i][k]; out.push({ id: `${v.round}-${i}-${k}`, look: open ? `${x}` : 'back', make: disc(open ? (x ? 'octopus' : 'pearl') : 'shell', col), pos: open ? this.near(i, r, 1.05 + top * 0.5, 0.05 + top * 0.02) : this.near(i, r, 0, 0.05 + k * 0.13), from: this.near(i, 4.7, 0, 0.5), lit: can && !open && k === n - v.flipped[i] - 1 ? LIT : v.outcome?.octoOf === i && open && x ? BAD : false, tap: can ? () => this.act({ t: 'flip', seat: i }) : undefined }); }
      for (let k = 0; k < v.wins[i]; k++) out.push({ id: `win${i}-${k}`, look: 'w', make: disc('pearl', col), pos: this.near(i, r + 0.1, -1.0 - k * 0.5, 0.05), scale: 0.55 });
    });
    if (v.bid) out.push({ id: 'bid', look: `${v.bid}${v.bidder}`, still: true, pos: [0, 0.06, -0.2], rot: [LIE, 0, 0], make: plaque(`bid${v.bid}${this.color(v.bidder)}`, 2.0, 1.1, (c, W, H) => { sheet(c, W, H, '#fffaf0', this.color(v.bidder), '#fffaf0', 5); icon(c, 'pearl', 62, H / 2, 82); label(c, `× ${v.bid}`, 142, H / 2 + 2, 58, '#fff', { stroke: INK }); }) });
    if (me !== null) { const h = inHand({ ...v }, me), can = my && (v.phase === 'first' || v.phase === 'turn'), items = [...Array(Math.max(0, h.pearls)).fill(false), ...(h.octo ? [true] : [])] as boolean[];
      items.forEach((o, i) => out.push({ id: `h${o ? 'o' : i}`, look: 'h', make: disc(o ? 'octopus' : 'pearl', this.color(me)), pos: [(i - (items.length - 1) / 2) * 1.35, 0.42, 4.3], rot: [0.62, 0, 0], dim: !can, lit: can && '#ffe9a0', tap: can ? () => this.act({ t: 'place', octo: o }) : undefined })); }
    return out;
  }
}

// ── 황금 광산 ──────────────────────────────────
const mineFace = (m: number) => cardTex(`mine${m}`, 2.45, 2.1, (c, W, H) => { sheet(c, W, H, '#8a5a34', '#3a2414', '#d8a03a', 4); c.save(); c.globalAlpha = 0.18; icon(c, 'pickaxe', W - 38, H - 40, 90, false); c.restore(); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(9, 9, 27, 27, 6); c.fill(); c.fillStyle = INK; const P = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][m]; for (const [x, y] of P) { c.beginPath(); c.arc(22.5 + x * 7.5, 22.5 + y * 7.5, 3, 0, 7); c.fill(); } });
const pale = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10 > 150; };
export class MineTable extends TableView<MineView> {
  private roll = -1; private fresh = false;
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 4.9, tilt: 0.52, lookY: 0 }; this.mySpot = V(-4.7, 0, 3.2); for (let m = 0; m < 6; m++) { const [x, z] = this.site(m), t = mesh(rbox(2.45, 0.12, 2.1, 0.05), paint('#5a3a20', 0.8), x, 0.06, z), f = mesh(new THREE.PlaneGeometry(2.4, 2.05).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mineFace(m + 1), roughness: 0.6 }), x, 0.125, z); this.group.add(t, f); } }
  private site(m: number) { return [((m % 3) - 1) * 2.62, m < 3 ? -2.3 : -0.05]; }
  protected override onState(v: MineView, first: boolean) { this.fresh = !first && v.rollId !== this.roll; this.roll = v.rollId; }
  layout(v: MineView): Piece[] {
    const out: Piece[] = [], n = v.score.length, pay = v.phase === 'pay' || v.over;
    v.gold.forEach((g, m) => { const [x, z] = this.site(m); g.forEach((b, i) => { const w = pay ? v.pay.filter((p) => p.mine === m)[i] : undefined, to = w ? this.near(w.seat, w.seat === this.snap.mySeat ? 3.4 : 4.3, (i - 1) * 0.4 + (m % 3) * 0.5 - 0.5, 0.05) : undefined, base = `b${v.round}-${m}-${i}`, step = Math.min(0.62, 1.7 / g.length), px = x - 0.42 + i * step;
      out.push({ id: base, look: 'b', make: goldBar, pos: to ?? [px, 0.13, z - 0.62], rot: [0, to ? 0.4 : 0, 0], delay: 500 + m * 200 }); if (!to) out.push({ id: base + 'n', look: `${b}`, still: true, pos: [px, 0.375, z - 0.6], rot: [-1.3, 0, 0], make: plaque(`kg${b}`, 0.34, 0.3, (c, W, H) => { c.fillStyle = '#ffe9a0'; c.fillRect(0, 0, W, H); label(c, `${b}`, W / 2, H / 2 + 6, 150); }) }); });
      const h = Math.min(0.31, 1.35 / n); let row = 0; v.placed[m].forEach((k, seat) => { if (!k) return; const col = this.color(seat), clash = v.placed[m].some((q, j) => j !== seat && q === k), size = Math.min(0.27, h * 0.88); for (let j = 0; j < k; j++) out.push({ id: `d${v.round}-${m}-${seat}-${j}`, look: 'd', make: () => makeDie(size, col, pale(col) ? INK : '#ffffff'), pos: [x - 1.03 + j * (size + 0.02), 0.13 + size / 2, z - 0.22 + row * h], quat: dieQuat(m + 1), scale: size, from: [((j - k / 2) * 0.5), 0.6, 2.6], delay: j * 40 }); if (clash) out.push({ id: `x${v.round}-${m}-${seat}`, look: `${k}`, still: true, pos: [x + 1.02, 0.14, z - 0.22 + row * h], rot: [LIE, 0, 0], make: plaque('tie', 0.3, 0.2, (c, W, H) => { c.fillStyle = BAD; c.fillRect(0, 0, W, H); label(c, '비김', W / 2, H / 2 + 3, 86, '#fff'); }) }); row++; }); });
    const col = this.color(v.turn), N = v.roll.length, from = this.near(v.turn, 5, 0, 1.5), fresh = this.fresh; this.fresh = false; if (fresh && N) sfx.dice();
    v.roll.forEach((f, k) => { const x = ((k % 4) - (Math.min(4, N) - 1) / 2) * 0.8, z = 2.25 + Math.floor(k / 4) * 0.82, p = V(x, 0.31, z); out.push({ id: `r${v.rollId}-${k}`, look: 'r', still: true, scale: 0.6, quat: dieQuat(f, k), pos: [x, 0.31, z], make: () => { const d = makeDie(0.6, col, pale(col) ? INK : '#ffffff'); if (fresh) throwDie(d, f, p, V(from[0] + k * 0.2, 1.5, from[2]), k * 35); return d; }, tap: this.my ? () => this.act({ t: 'pick', face: f }) : undefined }); });
    return out;
  }
}
