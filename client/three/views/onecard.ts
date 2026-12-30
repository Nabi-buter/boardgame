import * as THREE from 'three';
import type { GameSnapshot } from '../../../shared/protocol.ts';
import { playable, rankOf } from '../../../shared/games/onecard.ts';
import type { OneCardView as State } from '../../../shared/games/onecard.ts';
import { sfx } from '../../sound.ts';
import { sevenCard } from '../../state.ts';
import { CARD, cardName, cardNote, makeCard } from '../pieces.ts';
import { GOLD, V, inspectable, mesh, moveTo, paint, surface } from '../util.ts';
import { GameView, findUp } from './view.ts';

const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const BACK = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
const PILE = V(0.75, 0, -0.3), DECK = V(-0.75, 0, -0.3);

export class OneCardTable extends GameView {
  private hand = new Map<number, THREE.Group>();
  private backs: THREE.Group[] = [];
  private pile: THREE.Object3D[] = [];
  private deck: THREE.Group;
  private moveId = -1;
  constructor(s: GameSnapshot, send: (a: unknown) => void) {
    super(s, send);
    this.frame = { half: 5.5, tilt: 0.74, lookY: 0.2 };
    this.mySpot = V(-4.3, 0, 3.6);
    this.group.add(mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.04, 80), surface('velvet', { color: '#1a7a50', repeat: 2.5, rough: 0.95 }), 0, 0.02, -0.3), mesh(new THREE.TorusGeometry(2.4, 0.035, 10, 96).rotateX(Math.PI / 2), GOLD(), 0, 0.04, -0.3));
    this.deck = new THREE.Group();
    const top = makeCard(-1); top.quaternion.copy(BACK);
    this.deck.add(mesh(new THREE.BoxGeometry(CARD.w - 0.04, 1, CARD.h - 0.04), paint('#e9e4d8', 0.9), 0, -0.505, 0), top);
    this.deck.userData.deck = true;
    this.group.add(this.deck);
    s.seats.forEach((_, i) => { const g = new THREE.Group(); g.position.copy(this.at(i, 3.95)); g.rotation.y = -this.angle(i); this.backs.push(g); this.group.add(g); });
  }
  private fan(i: number, n: number, up: boolean) {
    const gap = Math.min(0.78, 6.4 / Math.max(n, 1)), x = (i - (n - 1) / 2) * gap;
    return { pos: V(x, 0.72 + (up ? 0.28 : 0) - Math.abs(x) * 0.03, 4.1 + i * 0.012), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.72, 0, -x * 0.03)) };
  }
  update(s: GameSnapshot, first: boolean) {
    const v = s.view as State;
    this.snap = s;
    const moved = v.moveId !== this.moveId && !first;
    this.moveId = v.moveId;
    // 버린 더미
    if (first || (moved && v.last?.kind === 'play')) {
      const y = 0.05 + this.pile.length * 0.012, seat = v.last?.seat ?? 0;
      let c = first ? undefined : this.hand.get(v.top);
      if (c) this.hand.delete(v.top);
      else { c = makeCard(v.top); this.group.add(c); if (!first) { c.position.copy(this.at(seat, 3.9, 0.6)); c.quaternion.copy(BACK); } }
      c.userData = { isCard: true, info: { title: cardName(v.top), text: cardNote(v.top) } };
      const q = FLAT.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (Math.random() - 0.5) * 0.5));
      moveTo(c, PILE.clone().setY(y), first ? 1 : 420, { quat: q, arc: 0.9, scale: 1 });
      if (!first) sfx.card();
      this.pile.push(c);
      if (this.pile.length > 8) { this.pile.shift()!.removeFromParent(); this.pile.forEach((p, i) => { if (p !== c) p.position.y = 0.05 + i * 0.012; }); }
    }
    if (moved && v.last?.kind === 'draw' && v.last.seat !== s.mySeat) {
      for (let k = 0; k < Math.min(v.last.count ?? 0, 10); k++) {
        const c = makeCard(-1); c.position.copy(DECK).y = 0.6; c.quaternion.copy(BACK); this.group.add(c);
        moveTo(c, this.at(v.last.seat, 3.9, 0.5), 380, { arc: 0.7, delay: k * 80, done: () => c.removeFromParent() });
      }
      sfx.card();
    }
    // 뽑을 더미
    const h = Math.max(0.03, v.deck * 0.013);
    this.deck.position.copy(DECK).setY(0.05 + h);
    this.deck.children[0].scale.y = h; this.deck.children[0].position.y = -h / 2 - 0.005;
    this.deck.visible = v.deck > 0;
    // 내 손패
    for (const [c, g] of this.hand) if (!v.hand.includes(c)) { this.hand.delete(c); moveTo(g, V(0, 0.2, 0), 350, { scale: 0.01, done: () => g.removeFromParent() }); }
    let fresh = 0;
    v.hand.forEach((card, i) => {
      let g = this.hand.get(card);
      const isNew = !g;
      if (!g) { g = makeCard(card); g.position.copy(DECK).y = 0.6; g.quaternion.copy(BACK); this.hand.set(card, g); this.group.add(g); inspectable(g, cardName(card), cardNote(card)); g.userData.card = card; }
      const ok = this.mine && playable(card, v), f = this.fan(i, v.hand.length, ok);
      moveTo(g, f.pos, 380, { quat: f.quat, arc: isNew ? 0.6 : 0, delay: isNew ? fresh++ * 70 : 0 });
      ((g.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(!this.mine || ok ? '#ffffff' : '#a9adbb');
    });
    if (fresh && !first) sfx.card();
    // 다른 사람 손패(뒷면)
    this.backs.forEach((g, i) => {
      const n = i === s.mySeat ? 0 : v.counts[i];
      while (g.children.length > n) g.children[g.children.length - 1].removeFromParent();
      while (g.children.length < n) g.add(inspectable(makeCard(-1), '비밀 카드', `${s.seats[i].name}님의 손패예요. 살짝 봐도 뒷면뿐이에요.`));
      g.children.forEach((c, k) => { const t = k - (n - 1) / 2; c.position.set(t * Math.min(0.26, 2.2 / n), 0.3 - Math.abs(t) * 0.012 + k * 0.012, 0); c.rotation.set(-1.1, 0, -t * 0.05); c.scale.setScalar(0.8); });
    });
    if (!this.mine) sevenCard.value = null;
  }
  override tap(hit: THREE.Intersection) {
    if (!this.mine) return false;
    if (findUp(hit.object, 'deck')) { this.send({ t: 'draw' }); return true; }
    const card = findUp<number>(hit.object, 'card'), v = this.snap.view as State;
    if (card === undefined || !v.hand.includes(card) || !playable(card, v)) return false;
    if (rankOf(card) === 7) sevenCard.value = card;
    else this.send({ t: 'play', card });
    return true;
  }
}
