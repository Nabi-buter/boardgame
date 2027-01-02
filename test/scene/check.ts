/**
 * 게임을 AI끼리 돌리면서 3D 장면을 검사한다. `npx vite`를 켜고 /test/scene/?ids=onecard,west 를 열면 결과가 나온다.
 * - 겹침: 서로 다른 면이 같은 평면에 놓여 화면이 떨리는 곳
 * - 자리: 움직임이 끝났는데 있어야 할 자리에 없는 물건
 */
import * as THREE from 'three';
import { CATALOG } from '../../shared/catalog.ts';
import { ENGINES } from '../../shared/games/index.ts';
import { sel } from '../../client/state.ts';
import { ensureGame, preload, preloadRest } from '../../client/three/assets.ts';
import { VIEWS } from '../../client/three/views/index.ts';
import { stepTweens } from '../../client/three/util.ts';

type Tri = { p: THREE.Vector3[]; n: THREE.Vector3; d: number; mesh: number; box: THREE.Box3 };
const NEAR = 0.0015, name = (o: THREE.Object3D, root: THREE.Object3D) => { let s = ''; for (let q: THREE.Object3D | null = o; q && q !== root; q = q.parent) { if (q.userData.piece) return String(q.userData.piece).replace(/\d+/g, '#') + (s && '/' + s); s = q.parent!.children.indexOf(q) + (s && '.' + s); } return '판:' + s.replace(/\d+/g, '#'); };

function overlaps(a: Tri, b: Tri) {
  const u = a.p[1].clone().sub(a.p[0]).normalize(), v = a.n.clone().cross(u), flat = (t: Tri) => t.p.map((q) => [q.dot(u), q.dot(v)]), A = flat(a), B = flat(b);
  for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < 3; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 3], L = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / L, ny = (x0 - x1) / L, s = (t: number[]) => t[0] * nx + t[1] * ny, p = P.map(s), q = Q.map(s);
    if (Math.max(...p) < Math.min(...q) + 0.02 || Math.max(...q) < Math.min(...p) + 0.02) return false;
  }
  return true;
}
function fights(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const tris: Tri[][] = [], names: string[] = [], roots: THREE.Object3D[] = [], top = (o: THREE.Object3D) => { while (o.parent && o.parent !== root) o = o.parent; return o; };
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !(m.material as THREE.Material).depthWrite || (m.material as THREE.Material).opacity === 0) return;
    const pos = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : pos.count, k = tris.length, list: Tri[] = [], M = (m as unknown as THREE.InstancedMesh);
    for (let inst = 0; inst < (M.isInstancedMesh ? M.count : 1); inst++) {
      const w = m.matrixWorld.clone(); if (M.isInstancedMesh) { const q = new THREE.Matrix4(); M.getMatrixAt(inst, q); w.multiply(q); }
      for (let i = 0; i < n; i += 3) {
        const p = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, ix ? ix.getX(i + j) : i + j).applyMatrix4(w)), c = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])), area = c.length() / 2;
        if (area < 0.012) continue; c.normalize(); if (c.y < -0.9) continue; // 바닥을 보는 면은 보이지 않는다
         list.push({ p, n: c, d: c.dot(p[0]), mesh: k, box: new THREE.Box3().setFromPoints(p) });
      }
    }
    tris.push(list); names.push(name(o, root)); roots.push(top(o));
  });
  const bad = new Map<string, number>(), box = tris.map((l) => l.reduce((b, t) => b.union(t.box), new THREE.Box3()).expandByScalar(0.002));
  for (let a = 0; a < tris.length; a++) for (let b = a + 1; b < tris.length; b++) {
    if (!box[a].intersectsBox(box[b])) continue;
    pair: for (const s of tris[a]) for (const t of tris[b]) if (Math.abs(s.d - t.d) < 0.05 && s.n.dot(t.n) > 0.99995 && Math.abs(s.n.dot(t.p[0]) - s.d) < NEAR && Math.abs(s.n.dot(t.p[1]) - s.d) < NEAR && Math.abs(s.n.dot(t.p[2]) - s.d) < NEAR && overlaps(s, t)) { const k = [names[a], names[b]].sort().join(' × ') + (roots[a] === roots[b] ? ' (한 물건 안)' : ''); bad.set(k, (bad.get(k) ?? 0) + 1); break pair; }
  }
  return bad;
}

const out = document.getElementById('out')!, lines: string[] = [], q = new URLSearchParams(location.search), ids = q.get('ids')?.split(',') ?? CATALOG.map((g) => g.id), log = (s: string) => { lines.push(s); out.textContent = lines.join('\n'); };
await preload([], () => {}); await preloadRest(); for (const g of CATALOG) await ensureGame(g.id);
const R = Math.random;
for (const id of ids) {
  const g = CATALOG.find((x) => x.id === id)!, e = ENGINES[id], seen = new Map<string, string>(); let states = 0;
  const note = (k: string, at: string) => { if (!seen.has(k)) seen.set(k, at); };
  for (let n = g.min; n <= g.max; n++) for (const me of [0, null]) {
    const s = e.create(n, R), at = () => `${n}명 ${me === null ? '관전' : '참가'} ${step}번째`; let step = 0;
    const snap = () => structuredClone({ id, session: 1, seats: Array.from({ length: n }, (_, i) => ({ id: 's' + i, name: 'AI ' + i, color: i, bot: true })), mySeat: me, actors: e.actors(s), view: e.view(s, me), result: e.result(s) });
    sel.value = null;
    try {
      const v = new VIEWS[id](snap() as any, () => {}) as any; v.update(snap(), true);
      const every = Math.max(1, +(q.get('every') ?? 5));
      const check = () => {
        for (let k = 0; k < 4; k++) stepTweens(performance.now() + 1e7);
        states++;
        for (const [k, c] of fights(v.group)) note(`겹침 ${k}`, `${at()} ${c}쌍`);
        if (v.live) {
          for (const l of v.live.values()) { const p = l.spec, d = l.o.position.distanceTo(new THREE.Vector3(...p.pos)), z = Math.abs(l.o.scale.x - (p.scale ?? 1)), w = p.quat ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...((p.rot ?? [0, 0, 0]) as [number, number, number]), 'YXZ')); if (d > 0.003 || z > 0.003 || (!p.still && l.o.quaternion.angleTo(w) > 0.01)) note(`자리 ${p.id.replace(/\d+/g, '#')}`, `${at()} 거리 ${d.toFixed(3)} 크기 ${z.toFixed(3)}`); }
          for (const o of v.group.children) if (o.userData.piece && v.live.get(o.userData.piece)?.o !== o) note(`남은 물건 ${String(o.userData.piece).replace(/\d+/g, '#')}`, at());
        }
      };
      check();
      while (!e.result(s) && step < 400) {
        const as = e.actors(s), seat = (e.botSeat ? e.botSeat(s, as, R) : as[0]) ?? as[0];
        e.act(s, seat, e.bot(structuredClone(e.view(s, seat)), seat, R), R); step++;
        v.update(snap(), false);
        if (step % every === 0 || e.result(s)) { check(); const t = v.live && [...v.live.values()].filter((l: any) => l.spec.tap); if (t?.length) { t[Math.floor(R() * t.length)].spec.tap(); check(); sel.value = null; } await new Promise((r) => setTimeout(r)); }
        else stepTweens(performance.now() + R() * 500);
      }
      v.dispose?.();
    } catch (x) { note(`오류 ${(x as Error).message}`, at() + ' ' + (x as Error).stack?.split('\n')[1]); }
  }
  log(`${id}: 장면 ${states}개${seen.size ? '' : ' 이상 없음'}`); for (const [k, a] of seen) log(`   ${k}  (${a})`);
}
document.title = '끝';
