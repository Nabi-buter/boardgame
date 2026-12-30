/** 효과음은 모두 즉석에서 합성한다 */
let ac: AudioContext | null = null;
let muted = false;
try { muted = localStorage.getItem('mute') === '1'; } catch { /* 저장소를 못 쓰는 환경 */ }
export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; try { localStorage.setItem('mute', m ? '1' : '0'); } catch { /* 무시 */ } }
addEventListener('pointerdown', () => { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume(); });

function knock(freq: number, q: number, dur: number, vol: number, delay = 0) {
  if (!ac || muted || document.hidden) return;
  const t = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start(t);
}
function tone(freq: number, dur: number, vol: number, delay = 0) {
  if (!ac || muted || document.hidden) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  stone: () => knock(1900, 5, 0.09, 1.6),
  chip: () => { knock(900, 4, 0.1, 1.3); knock(1300, 6, 0.06, 0.7, 0.09); },
  dice: () => { for (let i = 0; i < 7; i++) knock(1100 + Math.random() * 1200, 5, 0.06, 1.2 - i * 0.13, 0.15 + i * 0.1 + Math.random() * 0.05); },
  card: () => knock(3200, 0.8, 0.1, 0.45),
  step: () => knock(700, 6, 0.06, 1),
  box: () => { knock(300, 2, 0.16, 1.5); knock(900, 2, 0.08, 0.5, 0.05); },
  bell: () => { tone(1980, 0.9, 0.16); tone(2970, 0.6, 0.07); },
  turn: () => { tone(660, 0.18, 0.09); tone(880, 0.25, 0.09, 0.11); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.1, i * 0.12)),
  lose: () => [440, 370, 311].forEach((f, i) => tone(f, 0.4, 0.08, i * 0.16)),
};
