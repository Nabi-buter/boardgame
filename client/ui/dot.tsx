import { PLAYER_COLORS } from '../three/util.ts';
export const Dot = ({ c }: { c: number | string }) => <i class="dot" style={{ background: typeof c === 'string' ? c : PLAYER_COLORS[c] }} />;
