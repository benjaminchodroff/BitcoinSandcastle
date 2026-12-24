// Izalco, "the Lighthouse of the Pacific". It smokes often and erupts now and then.
// The timing comes from the clock, so every player sees the same thing at the same moment.
import { HZ } from './layout.js';
import { css, mix, clamp, smooth } from './palette.js';
const X = 606, TOP = HZ - 84, MIN = 6e4, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SLOT = 20 * MIN, LASTS = 3 * MIN;
// smoke 0-1, fire 0-1. About half of the time it smokes; it erupts roughly twice a day.
export function volcano(t) {
  const n = Math.floor(t / SLOT), q = (t % SLOT) / SLOT, on = i => hash(i) < .5 ? 1 : 0, into = t % SLOT;
  const smoke = on(n - 1) + (on(n) - on(n - 1)) * smooth(q * 8), fire = hash(n + 5000) < .028 ? envelope(into / LASTS) : 0;
  return { smoke: Math.max(smoke, fire), fire };
}
const envelope = q => q <= 0 || q >= 1 ? 0 : smooth(q * 9) * smooth((1 - q) * 4);
export const called = (now, from) => envelope((now - from) / 30000); // from the testing panel
export function drawVolcano(c, S, tint) {
  const v = volcano(S.t), fire = Math.max(v.fire, S.volcano ? called(S.now, S.volcano) : 0), smoke = Math.max(v.smoke, fire), a = c.globalAlpha;
  if (smoke > .01) { // plume, leaning with the wind
    const n = 26; for (let i = 0; i < n; i++) {
      const q = ((S.now * (.000032 + .00004 * fire) + i / n) % 1), h = q * (58 + 34 * fire), r = 4 + q * (15 + 13 * fire), x = X + q * q * 78 + Math.sin(i * 2.4 + q * 5) * 4 * q;
      c.globalAlpha = a * smoke * smooth(q * 9) * (1 - q) * (.4 + .3 * fire);
      c.fillStyle = css(mix(mix([238, 236, 236], [92, 80, 84], fire).map((w, j) => w * S.L.amb[j] / 255), [255, 110, 40], fire * (1 - q) ** 4 * .8)); c.beginPath(); c.arc(x, TOP + 3 - h, r, 0, 7); c.fill();
    }
  }
  if (fire > .01) { c.globalAlpha = a * fire; const g = c.createRadialGradient(X, TOP, 2, X, TOP, 110); g.addColorStop(0, 'rgba(255,120,40,.75)'); g.addColorStop(1, 'rgba(255,70,20,0)'); c.fillStyle = g; c.fillRect(X - 110, 0, 220, HZ); }
  c.globalAlpha = a; c.fillStyle = tint([104, 98, 106], .42); c.beginPath(); c.moveTo(X - 178, HZ); c.quadraticCurveTo(X - 62, HZ - 26, X - 13, TOP); c.quadraticCurveTo(X, TOP + 6, X + 13, TOP - 1); c.quadraticCurveTo(X + 66, HZ - 24, X + 190, HZ); c.fill();
  c.fillStyle = tint([70, 64, 74], .35); c.beginPath(); c.moveTo(X + 2, TOP + 4); c.lineTo(X + 13, TOP - 1); c.quadraticCurveTo(X + 66, HZ - 24, X + 190, HZ); c.lineTo(X + 44, HZ); c.quadraticCurveTo(X + 24, HZ - 34, X + 2, TOP + 4); c.fill(); // the side away from the light
  if (fire < .01) return;
  c.save(); c.globalAlpha = a * fire; c.lineCap = 'round';
  for (const [w, col] of [[4.5, 'rgba(255,80,20,.75)'], [1.8, '#ffd873']]) { c.strokeStyle = col; c.lineWidth = w; for (const [d, l] of [[-1, .55], [.25, .8], [1, .42]]) { const k = l * clamp(fire * 1.4); c.beginPath(); c.moveTo(X + d * 7, TOP + 3); c.bezierCurveTo(X + d * 13, TOP + 24 * k, X + d * 22 + 5, TOP + 45 * k, X + d * 38 * k + 4, TOP + 78 * k); c.stroke(); } }
  for (let i = 0; i < 34; i++) { const q = (S.now * .00055 + hash(i)) % 1, vx = (hash(i + 40) - .5) * 86, up = 42 + hash(i + 80) * 34; c.globalAlpha = a * fire * (1 - q * q); c.fillStyle = q < .35 ? '#ffe48a' : '#ff7a2c'; c.beginPath(); c.arc(X + vx * q, TOP + 2 - up * 2.1 * q + up * 2.6 * q * q, 1.9 - q * .7, 0, 7); c.fill(); }
  c.restore();
}
