/** 블랙잭, 홀덤, 인디언 포커, 섯다, 훌라, 도미노 */
import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { potOf } from '../../../shared/games/bets.ts';
import type { Bets } from '../../../shared/games/bets.ts';
import { cardOf, count, natural } from '../../../shared/games/blackjack.ts';
import type { JackView } from '../../../shared/games/blackjack.ts';
import { TILES, layout as snake, spots } from '../../../shared/games/domino.ts';
import type { DominoView } from '../../../shared/games/domino.ts';
import { HANDS as HOLD, bestHand, handName } from '../../../shared/games/holdem.ts';
import type { HoldemView } from '../../../shared/games/holdem.ts';
import { fits, isMeld } from '../../../shared/games/hula.ts';
import type { HulaView } from '../../../shared/games/hula.ts';
import { numOf } from '../../../shared/games/indian.ts';
import type { IndianView } from '../../../shared/games/indian.ts';
import { mon, seotdaHand } from '../../../shared/games/seotda.ts';
import type { SeotdaView } from '../../../shared/games/seotda.ts';
import { sel } from '../../state.ts';
import { PIPS } from '../covers.ts';
import { makeCard } from '../pieces.ts';
import { V, canvasTexture, gloss, mesh, paint, rbox, surface } from '../util.ts';
import { hwatu, panel } from './famous.ts';
import { beside, board, cloth } from './korea.ts';
import { INK, LIE, LIT, TableView, cardTex, drawn, flat, label, sheet } from './table.ts';
import type { P3, Piece } from './table.ts';

type Snap = GameSnapshot; type Send = (a: unknown) => void;
/** 보통 트럼프 한 장. -1이면 뒷면 */
const trump = (c: number) => { const g = makeCard(c, true); g.userData.size = [0.92, 1.29]; g.userData.face = (g.children[0] as THREE.Mesh).material; return g; };

// ── 칩 ───────────────────────────────────────
const CHIP: [number, string, string][] = [[100, '#20222e', '#f4d27a'], [25, '#1f8a46', '#fffaf0'], [5, '#d0281e', '#fffaf0'], [1, '#2a62d8', '#fffaf0']], CH = 0.062, CR = 0.19;
const chipGeo = new Map<number, THREE.BufferGeometry>(), chipMat = new Map<string, THREE.Material[]>();
/** 옆면 줄무늬까지 있는 카지노 칩 한 줄. 몇 개든 물체 하나로 그린다 */
function column(kind: number, n: number): THREE.Mesh {
  const [v, a, b] = CHIP[kind]; let geo = chipGeo.get(n);
  if (!geo) { const pts: [number, number][] = [[0, 0]]; for (let k = 0; k < n; k++) pts.push([CR - 0.012, k * CH], [CR, k * CH + 0.01], [CR, (k + 1) * CH - 0.01], [CR - 0.012, (k + 1) * CH]); geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40); geo.userData.keep = true; chipGeo.set(n, geo); }
  let m = chipMat.get(a);
  if (!m) {
    const side = canvasTexture(480, 16, (c, W, H) => { c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = b; for (let k = 0; k < 6; k++) c.fillRect(k * 80 + 24, 0, 32, H); });
    const top = canvasTexture(160, 160, (c, W) => { c.fillStyle = a; c.fillRect(0, 0, W, W); c.fillStyle = b; for (let k = 0; k < 6; k++) { c.save(); c.translate(80, 80); c.rotate((k * Math.PI) / 3); c.fillRect(52, -15, 30, 30); c.restore(); } c.beginPath(); c.arc(80, 80, 50, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(80, 80, 45, 0, 7); c.fill(); label(c, `${v}`, 80, 84, v > 9 ? 42 : 54, b); });
    side.userData.keep = top.userData.keep = true; m = [new THREE.MeshStandardMaterial({ map: side, roughness: 0.42 }), new THREE.MeshStandardMaterial({ map: top, roughness: 0.42 })]; chipMat.set(a, m);
  }
  const g = mesh(geo, m[0]), t = mesh(new THREE.CircleGeometry(CR - 0.011, 40).rotateX(LIE), m[1], 0, n * CH + 0.001, 0); g.add(t); return g;
}
/** n개어치 칩을 큰 것부터 나눠 몇 줄로 쌓는다 */
export function chips(n: number): THREE.Group {
  const g = new THREE.Group(), cols: [number, number][] = []; let r = n; CHIP.forEach(([v], k) => { let q = Math.floor(r / v); r -= q * v; while (q > 0) { cols.push([k, Math.min(q, 8)]); q -= 8; } });
  cols.forEach(([k, q], i) => { const c = column(k, q), two = cols.length > 3, row = two ? i % 2 : 0, x = two ? Math.floor(i / 2) - (Math.ceil(cols.length / 2) - 1) / 2 + (row ? 0.25 : 0) : i - (cols.length - 1) / 2; c.position.set(x * CR * 2.1, 0, two ? (row ? 0.18 : -0.18) : 0); c.rotation.y = i * 1.3; g.add(c); }); return g;
}
const felt = (color: string, rim: string) => [...cloth(4.85, color), mesh(new THREE.TorusGeometry(3.3, 0.012, 6, 120).rotateX(Math.PI / 2), paint(rim, 0.6), 0, 0.045, 0)];

abstract class BetTable<S extends { b: Bets; tick: number; over: boolean; phase: string }> extends TableView<S> {
  constructor(s: Snap, send: Send, color: string, rim: string) { super(s, send); this.frame = { half: 5.1, tilt: 0.6, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.5); this.group.add(...felt(color, rim)); }
  protected spot(i: number): { at: P3; mine: boolean } { const mine = i === this.snap.mySeat; return { mine, at: mine ? [0, 0.06, 3.1] : beside(this.near(i, 3.8, 0, 0.06)) }; }
  /** 건 칩이 놓이는 곳. 양옆 자리는 가운데 카드를 비켜 앞으로 당긴다 */
  private chipSpot(i: number): P3 { const q = this.near(i, i === this.snap.mySeat ? 1.9 : this.snap.seats.length > 6 ? 2.45 : this.snap.seats.length > 4 ? 1.95 : 2.3, 0, 0.05); return Math.abs(q[2]) < 0.9 ? [Math.sign(q[0]) * 2.05, q[1], 0.72] : this.snap.seats.length === 6 && q[2] < -0.5 && Math.abs(q[0]) > 1 ? [Math.sign(q[0]) * 1.2, q[1], -1.5] : q; }
  /** 자리마다 남은 칩과 방금 한 말, 이번에 건 칩, 가운데 판돈 */
  protected seats(out: Piece[], v: S, won: number[] | undefined, names: (i: number) => string | null, potAt: P3) {
    const n = this.snap.seats.length, b = v.b, end = v.phase === 'end';
    b.stack.forEach((x, i) => {
      const { at, mine } = this.spot(i), out_ = !x && !b.put[i], gain = end ? (won?.[i] ?? 0) : 0, hand = names(i), word = out_ ? '탈락' : end && gain ? `+${gain}개` : hand ?? b.said[i] ?? '', p: P3 = mine ? [0, 0.06, 2.62] : [at[0], 0.06, at[2] + 0.66];
      out.push(board(`n${i}`, `${x},${word},${b.turn === i},${b.fold[i]},${gain},${hand}`, mine ? 2.9 : 1.9, mine ? 0.42 : 0.5, p, gain ? '#ffd76a' : b.turn === i ? '#ffe48a' : b.fold[i] ? '#cfc8ba' : '#fffaf0', (c, W, H) => { panel(c, W, H, this.color(i)); const t = gain && hand ? `${hand} ${word}` : word; label(c, `칩 ${x}`, t ? (mine ? 46 : 50) : W / 2, H / 2 + 1, mine ? 17 : 24, INK, { max: 74 }); if (t) label(c, t, mine ? 136 : 142, H / 2 + 1, mine ? 17 : 24, gain ? '#a8480c' : b.fold[i] ? '#6a5f50' : '#c8281c', { max: mine ? 114 : 96 }); }));
      if (!end && b.bet[i] > 0) { const q = this.chipSpot(i); out.push({ id: `b${i}`, look: `${b.bet[i]}`, make: () => chips(b.bet[i]), pos: q, from: this.near(i, 3.4, 0, 0.5) }, board(`bn${i}`, `${b.bet[i]}`, 0.5, 0.24, [q[0], 0.06, q[2] + 0.36], '#fffaf0', (c, W, H) => label(c, `${b.bet[i]}`, W / 2, H / 2 + 3, 74))); }
      if (gain) { const q = this.chipSpot(i); out.push({ id: `w${i}`, look: `${gain}`, make: () => chips(gain), pos: q, from: potAt }); }
    });
    const pot = potOf(b), mid = pot - (end ? 0 : b.bet.reduce((a, x) => a + x, 0));
    if (!end) { if (mid > 0) out.push({ id: 'pot', look: `${mid}`, make: () => chips(mid), pos: potAt, from: [potAt[0], 0.6, potAt[2]] }); out.push(board('potn', `${pot}`, 1.3, 0.34, [potAt[0], 0.055, potAt[2] + 0.46], '#ffe9a0', (c, W, H) => label(c, `판돈 ${pot}개`, W / 2, H / 2 + 2, 30))); }
  }
}

// ── 홀덤 ─────────────────────────────────────
export class HoldemTable extends BetTable<HoldemView> {
  constructor(s: Snap, send: Send) { super(s, send, '#1c3f8f', '#8fb0f0'); }
  layout(v: HoldemView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, end = v.phase === 'end', w = v.win, my = me === null ? null : v.hole[me], live = my?.length && !v.b.fold[me!] && v.board.length >= 3 ? bestHand([...my, ...v.board]) : null, hot = end ? w?.best ?? [] : live?.cards ?? [];
    v.board.forEach((c, k) => out.push({ id: `c${c}`, look: 'f', make: () => trump(c), pos: [(k - 2) * 0.76, 0.07, -0.42], rot: [LIE, 0, 0], scale: 0.78, from: [0, 0.6, -1.6], delay: k < 3 ? k * 130 : 0, lit: hot.includes(c) && (end ? '#ffb01c' : '#8af0a8'), dim: end && !!hot.length && !hot.includes(c) }));
    for (let k = v.board.length; k < 5; k++) out.push(board(`e${k}`, 'e', 0.7, 0.98, [(k - 2) * 0.76, 0.048, -0.42], '#18367c', (c, W, H) => { c.strokeStyle = '#7f9ee0'; c.lineWidth = 5; c.beginPath(); c.roundRect(8, 8, W - 16, H - 16, 14); c.stroke(); label(c, k < 3 ? '플롭' : k === 3 ? '턴' : '리버', W / 2, H / 2, 46, '#7f9ee0'); }));
    this.seats(out, v, w?.won, (i) => w?.names[i] ?? null, [0, 0.05, 0.62]);
    v.hole.forEach((h, i) => {
      const { at, mine } = this.spot(i), cards = h ?? [-1, -2], gone = v.b.fold[i];
      cards.forEach((c, k) => { if (mine && !end) out.push({ id: `c${c}`, look: 'f', make: () => trump(c), ...this.fan(k, 2, false, 3, 1.02), from: [0, 0.6, 0], dim: gone, lit: !gone && hot.includes(c) && '#8af0a8' }); else if (!(gone && c < 0)) { const a: P3 = mine ? [(k - 0.5) * 0.84, 0.08, 3.5] : [at[0] + (k - 0.5) * 0.62, 0.07 + k * 0.01, at[2]]; out.push({ id: c < 0 ? `o${i}-${k}` : `c${c}`, look: c < 0 ? 'b' : 'f', make: () => trump(c < 0 ? -1 : c), pos: a, rot: [LIE, 0, 0], scale: mine ? 0.84 : 0.64, from: [0, 0.6, 0], dim: gone || (end && !!w && !w.seats.includes(i) && !w.won[i]), lit: end && hot.includes(c) && '#ffb01c' }); } });
      if (i === v.dealer) { const q = this.near(i, mine ? 2.25 : 2.75, mine ? 1.15 : n6(this.snap) ? 0.62 : 0.8, 0.05); out.push({ id: 'dealer', look: 'd', make: button, pos: q }); }
    });
    if (live && !end) out.push(board('now', handName(live.rank), 2.4, 0.34, [0, 0.055, 2.18], '#dff5e2', (c, W, H) => label(c, `지금 ${handName(live.rank)}`, W / 2, H / 2 + 1, 17, '#14562a', { max: W - 10 })));
    void HOLD; return out;
  }
}
const n6 = (s: Snap) => s.seats.length > 6;
function button() { const g = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 40), gloss('#fbf7ea', 0.3), 0, 0.03, 0), t = mesh(new THREE.CircleGeometry(0.15, 32).rotateX(LIE), new THREE.MeshStandardMaterial({ map: drawn('dealer', 96, 96, (c, W) => { c.fillStyle = '#fbf7ea'; c.fillRect(0, 0, W, W); c.strokeStyle = '#1c1c28'; c.lineWidth = 5; c.beginPath(); c.arc(48, 48, 41, 0, 7); c.stroke(); label(c, 'D', 48, 52, 58, '#1c1c28'); }) }), 0, 0.032, 0); g.add(t); return g; }

// ── 인디언 포커 ─────────────────────────────────
const IND = ['#1c62b8', '#1c7ab8', '#148a9a', '#1c8a5a', '#5a8a1c', '#b8901c', '#d8701c', '#d8481c', '#c8281c', '#a01468'];
const indFace = (n: number) => cardTex(`ind${n}`, 0.92, 1.29, (c, W, H) => { const k = IND[n - 1]; sheet(c, W, H, '#fffdf6', '#f6ead2'); c.strokeStyle = k; c.lineWidth = 6; c.beginPath(); c.roundRect(20, 20, W - 40, H - 40, 12); c.stroke(); label(c, `${n}`, W / 2, H / 2 + 5, n > 9 ? 118 : 146, k); for (const [x, y] of [[42, 46], [W - 42, H - 42]]) { c.fillStyle = k; c.beginPath(); c.arc(x, y, 21, 0, 7); c.fill(); label(c, `${n}`, x, y + 2, 26, '#fffaf0'); } });
const indBack = () => cardTex('indback', 0.92, 1.29, (c, W, H) => { sheet(c, W, H, '#b8307a', '#5a1048'); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.roundRect(20, 20, W - 40, H - 40, 8); c.stroke(); label(c, '?', W / 2, H / 2 + 5, 150, 'rgba(255,255,255,.9)'); });
/** 이마에 댄 것처럼 세워 두는 카드와 받침 */
const standing = (face: THREE.Texture | null) => () => { const g = new THREE.Group(), c = flat(face, indBack()); c.position.y = 0.72; c.rotation.x = -0.28; g.add(c, mesh(rbox(0.7, 0.12, 0.34, 0.04), surface('walnut'), 0, 0.06, 0.16)); g.userData = { size: [0.01, 0.01], face: c.userData.face }; return g; };
export class IndianTable extends BetTable<IndianView> {
  constructor(s: Snap, send: Send) { super(s, send, '#6a1c56', '#e89ad0'); }
  layout(v: IndianView): Piece[] {
    const out: Piece[] = [], end = v.phase === 'end', w = v.win;
    this.seats(out, v, w?.won, (i) => (w?.fine[i] ? `벌칙 -${w.fine[i]}` : null), [0, 0.05, 0.1]);
    v.card.forEach((c, i) => { if (c === -1) return; const { at, mine } = this.spot(i), face = c === null ? null : indFace(numOf(c)), lose = v.b.fold[i] || (end && !!w && !w.seats.includes(i));
      if (mine) out.push({ id: `m${v.hand}`, look: c === null ? 'b' : 'f', make: () => flat(face, indBack()), ...this.fan(0, 1), from: [0, 0.6, 0], dim: lose, lit: end && !lose && '#ffb01c' });
      else out.push({ id: `s${i}-${v.hand}`, look: c === null ? 'b' : 'f', make: standing(face), pos: [at[0], 0.05, at[2] - 0.05], rot: [0, 0, 0], scale: this.snap.seats.length > 4 ? 0.9 : 1, from: [0, 0.6, 0], dim: lose }); });
    if (v.left) out.push({ id: 'deck', look: `${Math.ceil(v.left / 6)}`, still: true, make: () => { const g = flat(indBack(), indBack()), k = Math.ceil(v.left / 6); g.add(mesh(rbox(0.9, 1.27, k * 0.05, 0.015), paint('#f4e8d0', 0.7), 0, 0, -k * 0.025 - 0.006)); return g; }, pos: [0, 0.06 + Math.ceil(v.left / 6) * 0.05, -1.15], rot: [LIE, 0, 0], scale: 0.7 }, board('left', `${v.left}`, 1.1, 0.28, [0, 0.055, -0.52], '#fffaf0', (c, W, H) => label(c, `남은 카드 ${v.left}장`, W / 2, H / 2 + 1, 25)));
    return out;
  }
}

// ── 섯다 ─────────────────────────────────────
/** 섯다 카드 번호 → 화투 그림 번호 */
const leaf = (c: number) => { const m = (mon(c) - 1) * 4; return m + (c % 2); };
export class SeotdaTable extends BetTable<SeotdaView> {
  constructor(s: Snap, send: Send) { super(s, send, '#8a1a20', '#f0c070'); }
  layout(v: SeotdaView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, end = v.phase === 'end', w = v.win, my = me === null ? null : v.cards[me];
    this.seats(out, v, w?.won, (i) => w?.names[i] ?? null, [0, 0.05, 0.15]);
    v.cards.forEach((h, i) => { const { at, mine } = this.spot(i), gone = v.b.fold[i], cards = h ?? Array.from({ length: v.round }, (_, k) => -1 - k), lose = gone || (end && !!w && !w.seats.includes(i) && !w.won[i]);
      cards.forEach((c, k) => { if (mine && !end) out.push({ id: `c${c}`, look: 'f', make: () => hwatu(leaf(c)), ...this.fan(k, cards.length, false, 3, 0.94), from: [0, 0.6, 0], dim: gone }); else if (!(gone && c < 0)) out.push({ id: c < 0 ? `o${i}-${k}` : `c${c}`, look: c < 0 ? 'b' : 'f', make: () => hwatu(c < 0 ? -1 : leaf(c)), pos: mine ? [(k - (cards.length - 1) / 2) * 0.82, 0.12, 3.5] : [at[0] + (k - (cards.length - 1) / 2) * 0.6, 0.1, at[2]], rot: [LIE, 0, 0], scale: mine ? 0.86 : 0.66, from: [0, 0.6, 0], dim: lose, lit: end && !lose && !!w?.names[i] && '#ffb01c' }); }); });
    if (!end) out.push({ id: 'deck', look: 'd', make: () => { const g = hwatu(-1); g.add(mesh(rbox(0.83, 1.28, 0.26, 0.012), paint('#a81814', 0.45), 0, 0, -0.17)); return g; }, pos: [0, 0.34, -1.05], rot: [LIE, 0, 0], scale: 0.72 });
    if (my?.length === 2 && !end && !v.b.fold[me!]) out.push(board('now', `${my}`, 1.8, 0.34, [0, 0.055, 2.18], '#fff0c8', (c, W, H) => label(c, `내 패 ${seotdaHand(my[0], my[1]).name}`, W / 2, H / 2 + 1, 22, '#7a1408', { max: W - 10 })));
    if (v.again && !end) out.push(board('again', `${v.again}`, 2.3, 0.34, [0, 0.055, -0.28], '#ffe48a', (c, W, H) => label(c, '구사! 카드만 다시 나눴어요', W / 2, H / 2 + 1, 15, INK, { max: W - 10 })));
    return out;
  }
}

// ── 블랙잭 ───────────────────────────────────
export class BlackjackTable extends TableView<JackView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.0, tilt: 0.42, lookY: 0 }; this.mySpot = V(-4.5, 0, 3.6); this.group.add(...felt('#14683f', '#9ae0b4')); }
  layout(v: JackView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = this.snap.seats.length, end = v.phase === 'end', dn = v.dealer.filter((c) => c >= 0), dc = count(dn).n;
    v.dealer.forEach((c, k) => out.push({ id: c < 0 ? 'hole' : `c${c}`, look: 'f', make: () => trump(c < 0 ? -1 : cardOf(c)), pos: [(k - (v.dealer.length - 1) / 2) * 0.66, 0.07 + k * 0.012, -0.5], rot: [LIE, 0, 0], scale: 0.86, from: [0, 0.6, -1.6], delay: end && k > 1 ? (k - 1) * 450 : 0 }));
    out.push(board('dn', `${v.dealer}${v.phase}`, 1.7, 0.4, [0, 0.055, 0.36], '#1c1c28', (c, W, H) => label(c, !v.dealer.length ? '딜러' : `딜러 ${end && natural(v.dealer) ? '블랙잭' : dc > 21 ? `${dc} 버스트` : v.phase === 'play' ? `${dc} + ?` : dc}`, W / 2, H / 2 + 1, 27, '#ffe9a0', { max: W - 12 })));
    v.boxes.forEach((bs, i) => {
      const mine = i === me, at: P3 = mine ? [0, 0.06, 2.55] : beside(this.near(i, 3.55, 0, 0.06)), sc = mine ? 0.92 : n > 5 ? 0.58 : 0.64, turn = v.turn === i;
      bs.forEach((b, q) => { const cx = at[0] + (bs.length > 1 ? (q ? 1 : -1) * sc * 1.05 : 0), gap = Math.min(0.5, (bs.length > 1 ? 1.1 : 1.6) / b.cards.length) * sc, now = turn && v.at === q, c0 = count(b.cards), bust = c0.n > 21;
        b.cards.forEach((c, k) => out.push({ id: `c${c}`, look: 'f', make: () => trump(cardOf(c)), pos: [cx + (k - (b.cards.length - 1) / 2) * gap, 0.07 + k * 0.012, at[2]], rot: [LIE, 0, 0], scale: sc, from: [0, 0.6, -1.6], dim: bust, lit: now && k === b.cards.length - 1 && LIT }));
        out.push(board(`v${i}-${q}`, `${c0.n}${c0.soft}${now}`, mine ? 0.62 : 0.52, mine ? 0.3 : 0.27, [cx, 0.2, at[2] - sc * 0.78], now ? '#ffe48a' : '#fffaf0', (c, W, H) => label(c, natural(b.cards) && !b.split ? 'BJ' : `${c0.soft && c0.n < 21 ? `${c0.n - 10}/` : ''}${c0.n}`, W / 2, H / 2 + 3, 62, bust ? '#c81c1c' : INK, { max: W - 16 })));
      });
      const bet = bs.length ? bs.reduce((a, b) => a + b.bet, 0) : v.bets[i] ?? 0, g = v.gain[i], word = v.out.includes(i) && !v.stack[i] && !bs.length ? '탈락' : end ? (g > 0 ? `+${g}` : g < 0 ? `${g}` : bs.length ? '비김' : '') : v.phase === 'bet' ? (v.bets[i] === null ? '고르는 중' : '걸었어요') : v.said[i] ?? '', p: P3 = [at[0], 0.06, at[2] + sc * 0.65 + 0.24];
      out.push(board(`n${i}`, `${v.stack[i]},${word},${turn},${g}`, mine ? 2.5 : 1.85, 0.44, p, end && g > 0 ? '#ffd76a' : turn ? '#ffe48a' : '#fffaf0', (c, W, H) => { panel(c, W, H, this.color(i)); label(c, `칩 ${v.stack[i]}`, word ? 52 : W / 2, H / 2 + 1, mine ? 18 : 23, INK, { max: 76 }); if (word) label(c, word, 142, H / 2 + 1, mine ? 18 : 23, end && g > 0 ? '#a8480c' : '#c8281c', { max: 98 }); }));
      if (bet > 0 && !(end && g < 0)) { const q = this.near(i, mine ? 1.35 : n > 5 ? 2.2 : 2.1, mine ? 0 : 0, 0.05), amt = end ? bet + g : bet; out.push({ id: `b${i}`, look: `${amt}`, make: () => chips(amt), pos: q, from: this.near(i, 3.4, 0, 0.5) }, board(`bn${i}`, `${amt}`, 0.5, 0.24, [q[0] + (mine ? 0.72 : 0), 0.06, q[2] + (mine ? 0 : 0.36)], '#fffaf0', (c, W, H) => label(c, `${amt}`, W / 2, H / 2 + 3, 74))); }
    });
    if (v.phase === 'bet') out.push(board('rule', 'r', 3.2, 0.62, [0, 0.05, -0.5], '#14683f', (c, W) => { label(c, '블랙잭은 1.5배', W / 2, 13, 15, '#ffe9a0'); label(c, '딜러는 17이 될 때까지 받아요', W / 2, 30, 11, '#d8f4e2'); }));
    return out;
  }
}

// ── 훌라 ─────────────────────────────────────
export class HulaTable extends TableView<HulaView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.56, lookY: 0.1 }; this.mySpot = V(-4.6, 0, 3.5); this.group.add(...felt('#1f7a6a', '#a0e8d8')); }
  layout(v: HulaView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, n = this.snap.seats.length, end = v.phase === 'end', play = this.my && v.phase === 'play', draw = this.my && v.phase === 'draw', at = (sel.value?.cards ?? []) as number[], top = v.drop[v.drop.length - 1], one = play && at.length === 1 && v.reg[me!] ? at[0] : undefined;
    // 등록한 묶음: 왼쪽 위부터 줄지어 놓는다
    const W = 5.3, size = (sc: number) => { const rows: { w: number; list: number[] }[] = [{ w: 0, list: [] }]; v.melds.forEach((m, i) => { const w = (0.92 + (m.cards.length - 1) * 0.36) * sc + 0.2; if (rows[rows.length - 1].w + w > W && rows[rows.length - 1].list.length) rows.push({ w: 0, list: [] }); const r = rows[rows.length - 1]; r.w += w; r.list.push(i); }); return rows; };
    let sc = 0.64, rows = size(sc); while (rows.length * (1.29 * sc + 0.16) > 3.0 && sc > 0.36) { sc -= 0.04; rows = size(sc); }
    const rh = 1.29 * sc + 0.16, z0 = -0.72 - ((rows.length - 1) * rh) / 2; let z = 0;
    rows.forEach((r, q) => { let x = -r.w / 2; for (const i of r.list) { const m = v.melds[i], w = (0.92 + (m.cards.length - 1) * 0.36) * sc, ok = (one !== undefined && fits(m, one)) || (draw && v.reg[me!] && top !== undefined && fits(m, top)); m.cards.forEach((c, k) => out.push({ id: `c${c}`, look: 'f', make: () => trump(c), pos: [x + (0.46 + k * 0.36) * sc + 0.1, 0.06 + (z++ % 40) * 0.008, z0 + q * rh], rot: [LIE, 0, 0], scale: sc, from: [0, 0.6, 1.4], lit: ok && k === m.cards.length - 1 && '#8af0a8', tap: ok ? () => this.act(one !== undefined ? { t: 'add', card: one, meld: i } : { t: 'thanks', cards: [], meld: i }) : undefined })); x += w + 0.2; } });
    if (v.deck) { const k = Math.ceil(v.deck / 5); out.push({ id: 'deck', look: `${k}`, still: true, make: () => { const g = trump(-1); g.add(mesh(rbox(0.9, 1.27, k * 0.045, 0.015), paint('#f4f0e4', 0.7), 0, 0, -k * 0.0225 - 0.006)); return g; }, pos: [-0.62, 0.06 + k * 0.045, 1.52], rot: [LIE, 0, 0], scale: 0.78, lit: draw && LIT, tap: draw ? () => this.act({ t: 'draw' }) : undefined }); }
    v.drop.slice(-3).forEach((c, k, a) => { const last = k === a.length - 1, ok = last && draw && isMeld([...at, c]) && at.length > 0; out.push({ id: `c${c}`, look: 'f', make: () => trump(c), pos: [0.62 + (k - a.length + 1) * 0.05, 0.06 + k * 0.014, 1.52], rot: [LIE, ((c * 7) % 5 - 2) * 0.04, 0], scale: 0.78, from: this.near(v.dropper, 3.5, 0, 0.6), lit: last && (ok ? '#8af0a8' : draw && '#ffd98a'), tap: ok ? () => this.act({ t: 'thanks', cards: at }) : undefined }); });
    v.counts.forEach((cnt, i) => {
      const mine = i === me, a = beside(this.near(i, 3.8, 0, 0.06)), g = v.end?.gain[i] ?? 0, word = v.end ? (v.end.winners.includes(i) ? '승리!' : `+${g}`) : v.said[i] ?? (v.reg[i] ? '등록함' : `${cnt}장`);
      if (!mine) { const show = v.shown?.[i], m = show ?? Array.from({ length: cnt }, (_, k) => -1 - k), gap = Math.min(0.28, (n > 4 ? 1.35 : 1.7) / Math.max(1, m.length)); m.forEach((c, k) => out.push({ id: c < 0 ? `o${i}-${k}` : `c${c}`, look: c < 0 ? 'b' : 'f', make: () => trump(c < 0 ? -1 : c), pos: [a[0] + (k - (m.length - 1) / 2) * gap, 0.05 + k * 0.012, a[2]], rot: [LIE, 0, 0], scale: 0.58 })); }
      out.push(board(`n${i}`, `${v.score[i]},${word},${v.turn === i},${cnt}`, mine ? 2.3 : 1.9, mine ? 0.4 : 0.46, mine ? [0, 0.06, 2.42] : [a[0], 0.06, a[2] + 0.62], v.end?.winners.includes(i) ? '#ffd76a' : v.turn === i && !end ? '#ffe48a' : '#fffaf0', (c, W_, H) => { panel(c, W_, H, this.color(i)); label(c, `벌점 ${v.score[i]}`, 54, H / 2 + 1, mine ? 19 : 22, INK, { max: 84 }); label(c, word, 148, H / 2 + 1, mine ? 19 : 22, v.reg[i] ? '#1c7a3c' : '#c8281c', { max: 88 }); }));
    });
    v.hand.forEach((c, i) => out.push({ id: `c${c}`, look: 'f', make: () => trump(c), ...this.fan(i, v.hand.length, at.includes(c), 7.2, 0.98), from: [-0.62, 0.7, 1.5], lit: at.includes(c) ? LIT : v.got === c && '#9ad0ff', tap: this.my && !end ? () => { const q = at.includes(c) ? at.filter((x) => x !== c) : [...at, c]; sel.value = q.length ? { cards: q } : null; } : undefined }));
    return out;
  }
}

// ── 도미노 ───────────────────────────────────
const TW = 0.62, TH = 1.24, TD = 0.17, PIPC = ['', '#1c62d8', '#1c8a3c', '#c8281c', '#7a2ab8', '#d8701c', '#14203c'];
const tileGeo = rbox(TW, TH, TD, 0.06, 4); tileGeo.userData.keep = true;
/** 세운 타일. 앞면은 +z, 첫 번째 눈이 위쪽. -1이면 뒷면만 보인다 */
function bone(t: number): THREE.Group {
  const g = new THREE.Group(), face = new THREE.MeshStandardMaterial({ roughness: 0.25, map: t < 0 ? drawn('boneback', 124, 248, (c, W, H) => { c.fillStyle = '#23303c'; c.fillRect(0, 0, W, H); c.strokeStyle = '#5a7488'; c.lineWidth = 4; c.beginPath(); c.roundRect(14, 14, W - 28, H - 28, 12); c.stroke(); for (let k = 0; k < 3; k++) { c.save(); c.translate(W / 2, 62 + k * 62); c.rotate(Math.PI / 4); c.fillStyle = '#5a7488'; c.fillRect(-13, -13, 26, 26); c.restore(); } }) : drawn(`bone${t}`, 186, 372, (c, W, H) => {
    c.fillStyle = '#fffaee'; c.fillRect(0, 0, W, H); c.fillStyle = '#3a3a46'; c.fillRect(22, H / 2 - 3, W - 44, 6); c.fillStyle = '#c89a3a'; c.beginPath(); c.arc(W / 2, H / 2, 11, 0, 7); c.fill();
    TILES[t].forEach((v, q) => { for (const [x, y] of v ? PIPS[v] : []) { const px = W / 2 + x * 48, py = H * (q ? 0.75 : 0.25) + y * 48, r = 18, sh = c.createRadialGradient(px - 5, py - 6, 2, px, py, r); sh.addColorStop(0, '#05060a'); sh.addColorStop(0.35, PIPC[v]); sh.addColorStop(1, PIPC[v]); c.fillStyle = sh; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.stroke(); } });
  }) });
  g.add(mesh(tileGeo, [gloss(t < 0 ? '#23303c' : '#fff6e4', 0.25)][0]), mesh(new THREE.PlaneGeometry(TW - 0.07, TH - 0.07), face, 0, 0, TD / 2 + 0.002)); g.userData = { size: [TW, TH], face }; return g;
}
export class DominoTable extends TableView<DominoView> {
  constructor(s: Snap, send: Send) { super(s, send); this.frame = { half: 5.1, tilt: 0.56, lookY: 0.05 }; this.mySpot = V(-4.6, 0, 3.5); this.group.add(...cloth(4.85, '#1c5a68')); }
  layout(v: DominoView): Piece[] {
    const out: Piece[] = [], me = this.snap.mySeat, end = v.phase === 'end', play = this.my && !end, at = sel.value?.tile as number | undefined, L = snake(v.chain, v.mid, v.chain.length > 20 ? 8 : 7);
    const xs = L.map((p) => p.x), ys = L.map((p) => p.y), mx = (Math.min(0, ...xs) + Math.max(0, ...xs)) / 2, my = (Math.min(0, ...ys) + Math.max(0, ...ys)) / 2, hw = Math.max(1, ...xs.map((x) => Math.abs(x - mx))) + 1.1, hh = Math.max(0.5, ...ys.map((y) => Math.abs(y - my))) + 1.1, n = v.counts.length, sc = Math.min(0.95, (n === 4 ? 2.75 : 3.4) / hw / 0.62, (n === 3 ? 1.35 : 1.7) / hh / 0.62), u = 0.62 * sc, put = (x: number, y: number): P3 => [(x - mx) * u, 0.05 + (TD * sc) / 2, 0.1 + (y - my) * u];
    v.chain.forEach((c, i) => { const p = L[i], turned = TILES[c.t][0] !== c.a; out.push({ id: `t${c.t}`, look: 'f', make: () => bone(c.t), pos: put(p.x, p.y), rot: [LIE, Math.PI / 2 - (p.turn * Math.PI) / 2 + (turned ? Math.PI : 0), 0], scale: sc * 0.97, from: this.near(c.seat, 3.5, 0, 0.6) }); });
    // 고른 타일을 붙일 수 있는 끝
    if (play && at !== undefined) { const sp = spots(v.chain, at); for (const e of sp) { const go = () => this.act({ t: 'play', tile: at, end: e }); if (!v.chain.length) { out.push(this.end_('sp', [0, 0.06, 0.1], '여기에 놓기', go)); break; } const i = e === 'l' ? 0 : v.chain.length - 1, p = L[i], w = [[1, 0], [0, 1], [-1, 0], [0, -1]][(p.turn + (e === 'l' ? 2 : 0)) % 4], dbl = v.chain[i].a === v.chain[i].b && v.chain.length > 1, near = v.chain.length > 1 ? L[e === 'l' ? 1 : i - 1] : null, d = dbl && near ? [Math.sign(Math.round(p.x - near.x)), Math.abs(p.x - near.x) > 0.5 ? 0 : Math.sign(p.y - near.y)] : v.chain.length === 1 && v.chain[0].a === v.chain[0].b ? [e === 'l' ? -1 : 1, 0] : w; const q = put(p.x + d[0] * 1.55, p.y + d[1] * 1.55); out.push(this.end_(`sp${e}`, [q[0], 0.24, q[2]], '놓기', go)); } }
    if (v.pool) { const shown = Math.min(v.pool, 14); for (let k = 0; k < shown; k++) out.push({ id: `p${k}`, look: 'b', make: () => bone(-1), pos: [(k - (shown - 1) / 2) * 0.32, 0.08, 1.95], rot: [LIE, 0, 0], scale: 0.48, lit: play && !v.hand.some((t) => spots(v.chain, t).length) && LIT, tap: play && !v.hand.some((t) => spots(v.chain, t).length) ? () => this.act({ t: 'draw' }) : undefined }); }
    out.push(board('pool', `${v.pool}`, 1.2, 0.28, [-3.1, 0.055, 1.98], '#fffaf0', (c, W, H) => label(c, `남은 타일 ${v.pool}`, W / 2, H / 2 + 1, 25)));
    v.counts.forEach((cnt, i) => {
      const mine = i === me, a = beside(this.near(i, 3.75, 0, 0.06)), won = v.win?.seat === i, word = v.win ? (won ? `+${v.win.points}점` : `남은 눈 ${v.win.left[i]}`) : v.said[i] ?? `${cnt}장`;
      if (!mine) { const show = v.shown?.[i], m = show ?? Array.from({ length: cnt }, (_, k) => -1 - k), gap = Math.min(0.4, 1.9 / Math.max(1, m.length)); m.forEach((t, k) => out.push({ id: t < 0 ? `o${i}-${k}` : `t${t}`, look: t < 0 ? 'b' : 'f', make: () => bone(t < 0 ? -1 : t), pos: [a[0] + (k - (m.length - 1) / 2) * gap, 0.1 + k * 0.004, a[2]], rot: [LIE, 0, 0], scale: gap < 0.4 ? gap * 1.5 : 0.6 })); }
      out.push(board(`n${i}`, `${v.score[i]},${word},${v.turn === i},${won}`, 1.9, 0.44, mine ? [0, 0.06, 2.62] : [a[0], 0.06, a[2] + 0.64], won ? '#ffd76a' : v.turn === i && !end ? '#ffe48a' : '#fffaf0', (c, W, H) => { panel(c, W, H, this.color(i)); label(c, `${v.score[i]}점`, 50, H / 2 + 1, 24, INK, { max: 74 }); label(c, word, 142, H / 2 + 1, 22, won ? '#a8480c' : '#c8281c', { max: 98 }); }));
    });
    v.hand.forEach((t, i) => { const ok = play && spots(v.chain, t).length > 0; out.push({ id: `t${t}`, look: 'f', make: () => bone(t), ...this.fan(i, v.hand.length, at === t, 6.8, 0.78), from: [0, 0.6, 1.9], dim: play && !ok, lit: at === t ? LIT : ok && '#8af0a8', tap: ok ? () => { const sp = spots(v.chain, t); if (at === t && sp.length === 1) this.act({ t: 'play', tile: t, end: sp[0] }); else sel.value = at === t ? null : { tile: t }; } : undefined }); });
    return out;
  }
  private end_(id: string, pos: P3, text: string, tap: () => void): Piece { return { ...board(id, text, 0.84, 0.4, pos, '#ffcf2e', (c, W, H) => label(c, text, W / 2, H / 2 + 2, text.length > 4 ? 34 : 44)), tap }; }
}
