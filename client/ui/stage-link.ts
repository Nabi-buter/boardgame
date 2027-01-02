import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Insets, Stage } from '../three/stage.ts';

/** 메뉴가 먼저 뜨고 3D 장면은 조금 뒤에 붙는다 */
let stage: Stage | null = null;
let hand: [number, number, number, number] | null = null;
export const bindStage = (s: Stage) => { stage = s; push(); if (hand) s.setHandRect(...hand); };
export const theStage = () => stage;
export const handRect = (...r: [number, number, number, number]) => { hand = r; stage?.setHandRect(...r); };

const parts = new Map<object, Partial<Insets>>();
const push = () => {
  const sum: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  for (const p of parts.values()) for (const k of Object.keys(p) as (keyof Insets)[]) sum[k] = Math.max(sum[k], p[k]!);
  stage?.setInsets(sum);
};
/** 이 요소가 가리는 만큼 3D 장면을 비켜 준다. 넓은 화면과 좁은 화면에서 붙는 쪽이 다를 수 있다 */
export function useInset<T extends HTMLElement>(wide: keyof Insets | null, narrow: keyof Insets | null = wide, phone: keyof Insets | null = narrow) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current!, key = {};
    const measure = () => {
      const side = isNarrow() ? phone : isStacked() ? narrow : wide; if (!side) { parts.delete(key); return push(); }
      const r = el.getBoundingClientRect();
      const v = side === 'top' ? r.bottom : side === 'left' ? r.right : side === 'bottom' ? innerHeight - r.top : innerWidth - r.left;
      parts.set(key, { [side]: Math.max(0, v) }); push();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el); addEventListener('resize', measure); measure();
    return () => { ro.disconnect(); removeEventListener('resize', measure); parts.delete(key); push(); };
  }, []);
  return ref;
}
/** 창이 놓일 자리를 늘 같은 만큼 비워 둔다. 창 크기가 바뀌어도 판이 흔들리지 않는다 */
export function useRoom(phone: Partial<Insets>, tablet: Partial<Insets>, wide: Partial<Insets>) {
  useLayoutEffect(() => {
    const key = {}, fit = () => { parts.set(key, !isStacked() || innerHeight < innerWidth ? wide : isNarrow() ? phone : tablet); push(); };
    addEventListener('resize', fit); fit();
    return () => { removeEventListener('resize', fit); parts.delete(key); push(); };
  }, []);
}
/** 패널이 아래로 내려가는 화면. CSS의 (max-width: 719px), (orientation: portrait) 와 같은 기준 */
const isStacked = () => innerWidth < 720 || innerHeight >= innerWidth;
export const isNarrow = () => innerWidth < 720;
