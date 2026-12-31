/** 그림 규칙서: 판 보는 법, 한 차례 예시, 말이 가는 길, 자주 헷갈리는 점 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { GameInfo } from '../../shared/catalog.ts';
import { GUIDE, type Pic } from '../../shared/guide.ts';
import { RULES } from '../../shared/rules.ts';
import { hasIcon, iconUrl } from '../three/assets.ts';
import { Face } from './play.tsx';

const shots = import.meta.glob<string>('../guide/*.webp', { eager: true, query: '?url', import: 'default' });
const SUIT = '♠♥♦♣', TONES = '빨파검주노초흰';
/** 글 속의 {}를 그림으로 바꾼다 */
export function rich(t: string): ComponentChildren {
  return t.split(/\{([^{}]+)\}/).map((x, i) => {
    if (i % 2 === 0) return x;
    if (/^d[1-6]$/.test(x)) return <Face n={+x[1]} />;
    if (hasIcon(x)) return <img class="ic gi" src={iconUrl(x)} alt="" />;
    const s = SUIT.indexOf(x[0]), c = TONES.indexOf(x[0]);
    if (s >= 0) return <span class={`gt ${s === 1 || s === 2 ? 'c0' : 'c6'}`} data-card>{x}</span>;
    return c >= 0 ? <span class={`gt c${c}`}>{x.slice(1)}</span> : x;
  });
}

function Board({ p }: { p: Pic }) {
  const w = Math.max(...p.rows.map((r) => [...r].length)), h = p.rows.length, U = 40, out: ComponentChildren[] = [];
  if (p.line) for (let i = 0; i < Math.max(w, h); i++) { if (i < h) out.push(<path d={`M20 ${i * U + 20}H${w * U - 20}`} class="ln" />); if (i < w) out.push(<path d={`M${i * U + 20} 20V${h * U - 20}`} class="ln" />); }
  p.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const cx = x * U + 20, cy = y * U + 20, k = p.k?.[ch];
    if (!p.line) out.push(<rect x={x * U + 1} y={y * U + 1} width={U - 2} height={U - 2} rx="5" class={(x + y) % 2 ? 'sq a' : 'sq'} />);
    if (k) {
      const n = [...k[0]].length;
      out.push(p.line ? <circle cx={cx} cy={cy} r="18" fill={k[1]} class="pc" /> : <rect x={x * U + 3} y={y * U + 3} width={U - 6} height={U - 6} rx="8" fill={k[1]} class="pc" />);
      if (k[0]) out.push(<text x={cx} y={cy + (n > 2 ? 4.5 : n > 1 ? 5.5 : 8)} fill={k[2] ?? '#fff'} font-size={n > 2 ? 11.5 : n > 1 ? 15 : 22}>{k[0]}</text>);
    } else if (ch === 'B' || ch === 'W') out.push(<circle cx={cx} cy={cy} r="17.5" class={ch === 'B' ? 'bk' : 'wt'} />);
    else if (ch === 'o') out.push(<circle cx={cx} cy={cy} r="8" class="go" />);
    else if (ch === '*') out.push(<circle cx={cx} cy={cy} r="13" class="hit" />);
    else if (ch === 'x') out.push(<path d={`M${cx - 9} ${cy - 9}l18 18m0 -18l-18 18`} class="no" />);
    else if (/\d/.test(ch)) out.push(<circle cx={cx} cy={cy} r="13" class="nm" />, <text x={cx} y={cy + 6} fill="#1c2540" font-size="17">{ch}</text>);
  }));
  return <figure><svg viewBox={`0 0 ${w * U} ${h * U}`} class={p.line ? 'board' : ''} style={{ aspectRatio: `${w}/${h}`, height: `${Math.min(h * 30, 170)}px` }} role="img" aria-label={p.cap}>{out}</svg><figcaption>{p.cap}</figcaption></figure>;
}

// 사진은 둘레를 잘라 두었다. art/guide.py와 같은 값
const at = (x: number, y: number) => ({ left: `${(x - 10) / 0.8}%`, top: `${(y - 6) / 0.9}%` });
const Line = ({ x }: { x: string }) => { const k = x.indexOf(': '); return <li>{k > 0 && k < 16 ? <><b>{x.slice(0, k)}</b> {rich(x.slice(k + 2))}</> : rich(x)}</li>; };

export function Manual({ g }: { g: GameInfo }) {
  const m = GUIDE[g.id], [tab, setTab] = useState(0);
  return (
    <div class="manual">
      <div class="seg tabs" role="group" aria-label="설명 고르기">{['처음 배우기', '자세한 규칙', '궁금할 때'].map((t, i) => <button aria-pressed={tab === i} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <>
        <section><h2>이기는 방법</h2><p>{g.goal}</p></section>
        <section><h2>판 보는 법</h2>
          <div class="shot"><img src={shots[`../guide/${g.id}.webp`]} alt={`${g.name} 판`} />{m.see.map(([x, y], i) => <i style={at(x, y)}>{i + 1}</i>)}</div>
          <ol class="see">{m.see.map((s, i) => <li><i>{i + 1}</i><span>{s[2]}</span></li>)}</ol></section>
        <section><h2>순서대로 보기</h2><ol class="steps">{g.how.map((h) => <li>{rich(h)}</li>)}</ol></section>
        {m.pics && <section><h2>그림으로 보기</h2><div class="pics">{m.pics.map((p) => <Board p={p} />)}</div>
          {m.pics.some((p) => p.rows.some((r) => /[o*x]/.test(r))) && <p class="key"><span><b class="k-go" />갈 수 있는 곳</span>{m.pics.some((p) => p.rows.some((r) => r.includes('*'))) && <span><b class="k-hit" />잡을 수 있는 곳</span>}{m.pics.some((p) => p.rows.some((r) => r.includes('x'))) && <span><b class="k-no">✕</b>안 되는 곳</span>}</p>}</section>}
        <section class="try"><h2>이렇게 해 보세요</h2><ol>{m.play.map((x) => <li>{rich(x)}</li>)}</ol></section>
        {g.tip && <p class="tip"><b>이기는 요령</b> {g.tip}</p>}
      </>}
      {tab === 1 && RULES[g.id].map(([title, lines]) => <section class="rule"><h2>{title}</h2><ul>{lines.map((x) => <Line x={x} />)}</ul></section>)}
      {tab === 2 && <dl class="ask">{m.ask.map(([q, a]) => <div><dt>{rich(q)}</dt><dd>{rich(a)}</dd></div>)}</dl>}
    </div>
  );
}
