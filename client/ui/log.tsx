/** 기록: 누가 무엇을 했는지 한눈에 보이게 이름을 그 사람 색으로 칠하고, 같은 사람이 이어서 한 일은 묶는다 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { GameSnapshot } from '../../shared/protocol.ts';
import { seatColor } from '../three/util.ts';

const dark = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10 < 165; };
export const Who = ({ g, i }: { g: GameSnapshot; i: number }) => { const c = seatColor(g, i); return <b class="who" style={{ background: c, color: dark(c) ? '#fff' : '#14203c' }}>{g.seats[i]?.name ?? ''}{i === g.mySeat && <small> 나</small>}</b>; };
/** {0}은 이름표로, +3점이나 -1 같은 변화는 굵게 */
function rich(g: GameSnapshot, t: string): ComponentChildren[] {
  return t.split(/(\{\d\}(?:→|님|의|에게|은|는|이|가)?|[+\-−]\d[\d,]*(?:점|장|개|만)?)/).map((x) => {
    const m = /^\{(\d)\}(.*)$/.exec(x);
    if (m) return <><Who g={g} i={+m[1]} />{m[2]}</>;
    return /^[+]/.test(x) ? <em class="up">{x}</em> : /^[-−]\d/.test(x) ? <em class="down">{x}</em> : x;
  });
}
export function LogList({ g, log }: { g: GameSnapshot; log: string[] }) {
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [log.length, log[log.length - 1]]);
  if (!log.length) return <ol class="logs"><li>아직 기록이 없어요.</li></ol>;
  // 맨 앞에 이름이 오는 줄만 그 사람이 한 일이다
  const lead = log.map((l) => { const m = /^\{(\d)\} (?!\+)/.exec(l); return m ? +m[1] : -1; });
  return <ol class="logs">{log.map((l, i) => {
    const p = lead[i], same = p >= 0 && lead[i - 1] === p;
    return <li key={i} ref={i === log.length - 1 ? end : undefined} class={p < 0 ? 'news' : same ? 'same' : 'first'} style={p >= 0 ? { '--c': seatColor(g, p) } as any : undefined}>
      {p >= 0 && !same && <Who g={g} i={p} />}<span>{rich(g, p >= 0 ? l.slice(4) : l)}</span></li>;
  })}</ol>;
}
