// Colours for every sun height (in degrees above the horizon), for both beaches, and helpers to mix them.
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// sun altitude, sky top, sky middle, sky at the horizon, light falling on the beach
const KEYS = [
  [-18, '#060b20', '#0c1636', '#182a50', '#5f70a8'],
  [-9, '#101c48', '#2f3370', '#6a4a7c', '#6c76a6'],
  [-4, '#27366f', '#8a5788', '#ee7d58', '#97809c'],
  [0, '#41619f', '#d88b82', '#ffa94e', '#e6ae92'],
  [5, '#4f8fd0', '#b1c6d4', '#ffd899', '#ffe2c4'],
  [15, '#3f97e0', '#86c5ee', '#d8eef4', '#fff7ea'],
  [50, '#2b84d6', '#70bbf0', '#cdeaf7', '#ffffff'],
].map(k => [k[0], ...k.slice(1).map(hex)]);
export function light(alt) {
  let i = 1; while (i < KEYS.length - 1 && alt > KEYS[i][0]) i++;
  const a = KEYS[i - 1], b = KEYS[i], k = clamp((alt - a[0]) / (b[0] - a[0]));
  const [top, mid, low, amb] = [1, 2, 3, 4].map(j => mix(a[j], b[j], k));
  return { top, mid, low, amb, night: clamp((-alt - 1) / 9), dusk: clamp(1 - Math.abs(alt + 1) / 9) };
}
export const BASE = {
  mamsha: { deep: hex('#0b4f8f'), sea: hex('#1c8fc0'), shallow: hex('#5fd0cf'), powder: hex('#f7ead0'), semi: hex('#dfc596'), wet: hex('#b0915f'), speckD: 'rgba(140,105,55,.20)', speckL: 'rgba(255,255,255,.55)' },
  zonte: { deep: hex('#0a3f70'), sea: hex('#1f7a9c'), shallow: hex('#58b3a8'), powder: hex('#7d726a'), semi: hex('#5d544f'), wet: hex('#3a3536'), speckD: 'rgba(15,12,14,.35)', speckL: 'rgba(225,215,205,.22)' },
};
export function blendBase(k) { // k: 0 Mamsha, 1 El Zonte
  const o = {}; for (const n of ['deep', 'sea', 'shallow', 'powder', 'semi', 'wet']) o[n] = mix(BASE.mamsha[n], BASE.zonte[n], k); o.path = mix(o.powder, o.semi, .3); return o;
}
