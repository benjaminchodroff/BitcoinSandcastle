// Masts and leaping whales reach above the horizon, where the evening light on the water does not.
// This draws the part above the line with the same light as the part below, so nothing glows at dusk.
import { W, H, HZ } from './layout.js';
import { css } from './palette.js';
let a, b;
export function acrossHorizon(c, S, draw) {
  c.save(); c.beginPath(); c.rect(0, HZ, W, H); c.clip(); draw(c); c.restore();
  const m = c.getTransform(), w = c.canvas.width, h = Math.round(HZ * m.d); if (!a) { a = document.createElement('canvas'); b = document.createElement('canvas'); }
  for (const k of [a, b]) if (k.width !== w || k.height !== h) { k.width = w; k.height = h; }
  const x = a.getContext('2d'), y = b.getContext('2d'); for (const k of [x, y]) { k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, w, h); }
  x.save(); x.setTransform(m); draw(x); x.restore(); y.drawImage(a, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = css(S.L.amb); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(b, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(a, 0, 0); c.restore();
}
