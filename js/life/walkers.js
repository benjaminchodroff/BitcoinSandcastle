// The kid, the cat and the dog who come along the Path. Drawn around 0,0 at their feet, facing right.
import { P } from './creatures.js';
const leg = (c, x, y, a, l, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * l, y + Math.cos(a) * l); c.stroke(); };
function kid(c, t, stomp) {
  const s = stomp ? Math.sin(stomp * 14) : Math.sin(t * .009), up = stomp ? Math.max(0, s) * 7 : Math.abs(s) * 1.5, skin = '#a06a45'; c.translate(0, -up);
  leg(c, -1.5, -13, stomp ? .1 - Math.max(0, s) * .9 : -s * .55, 13, 3.6, skin); leg(c, 2, -13, stomp ? .1 + Math.max(0, s) * .9 : s * .55, 13, 3.6, skin);
  P(c, '#1f9fb0', () => c.roundRect(-5.5, -19, 11, 8, 2)); P(c, '#ff7d5c', () => { c.moveTo(-5.5, -17); c.lineTo(-5, -30); c.quadraticCurveTo(0, -32.5, 5, -30); c.lineTo(5.5, -17); }); P(c, '#fff', () => c.rect(-5.4, -25, 10.8, 2.4));
  leg(c, -3.5, -28, stomp ? 2.4 : s * .6, 10.5, 3, skin); leg(c, 3.5, -28, stomp ? -2.4 : -s * .6, 10.5, 3, skin);
  if (!stomp) { c.save(); c.translate(3.5 - Math.sin(s * .6) * 10.5, -28 + Math.cos(s * .6) * 10.5); P(c, '#f0c02e', () => { c.moveTo(-4, 1); c.lineTo(4, 1); c.lineTo(3, 8); c.lineTo(-3, 8); }); c.restore(); } // a little bucket
  P(c, skin, () => c.arc(.5, -36.5, 5.4, 0, 7)); P(c, '#3a2417', () => { c.arc(0, -37.5, 5.8, Math.PI * .92, Math.PI * 1.95); c.quadraticCurveTo(1, -40, -4, -35); }); P(c, '#23160e', () => c.arc(3.2, -36.6, .8, 0, 7)); c.strokeStyle = '#7a3a26'; c.lineWidth = .9; c.beginPath(); c.arc(2.6, -35, 1.9, .3, 1.8); c.stroke();
}
function four(c, t, stomp, o) { // a cat or a dog
  const s = Math.sin(t * .012), dig = stomp ? Math.sin(stomp * 22) : 0, bob = stomp ? Math.abs(dig) * 1.6 : Math.abs(s) * .8; c.translate(0, -bob); const y = -o.leg;
  c.strokeStyle = o.dark; c.lineCap = 'round'; c.lineWidth = o.tail; c.beginPath(); c.moveTo(-o.len, y - 3); const w = Math.sin(t * (o.dog ? .025 : .005)) * (o.dog ? 5 : 3); c.quadraticCurveTo(-o.len - 7, y - 6, -o.len - (o.dog ? 6 : 8) + w * .5, y - (o.dog ? 13 : 17) + w * .3); c.stroke();
  leg(c, -o.len + 3, y, s * .5, o.leg, o.thick, o.dark); leg(c, o.len - 3, y, stomp ? -.7 - dig * .5 : -s * .5, o.leg, o.thick, o.dark);
  c.save(); if (stomp) c.rotate(.12); P(c, o.col, () => c.ellipse(0, y - 2, o.len + 2, o.deep, 0, 0, 7)); if (o.patch) P(c, o.patch, () => c.ellipse(-3, y - 4, 5, 3.6, .3, 0, 7));
  c.translate(o.len + 2, y - o.deep - (stomp ? 1 : 3)); P(c, o.col, () => c.ellipse(-3, 4, 4.6, 4.4, -.6, 0, 7)); P(c, o.col, () => c.arc(1, 0, o.head, 0, 7));
  if (o.dog) { P(c, o.col, () => c.roundRect(2, -.6, 8, 4.4, 2)); P(c, '#1c1512', () => c.arc(9.6, .2, 1.4, 0, 7)); P(c, o.dark, () => c.ellipse(-2.6, .6, 2.3, 5, .25, 0, 7)); P(c, '#1c1512', () => c.arc(3, -1.6, .9, 0, 7)); }
  else { for (const k of [-3, 2]) P(c, o.col, () => { c.moveTo(k - 1.6, -2.6); c.lineTo(k, -8.4); c.lineTo(k + 2.6, -2.6); }); P(c, '#b9f06a', () => c.arc(2.4, -.6, 1.05, 0, 7)); P(c, '#1c1512', () => c.arc(o.head + .6, 1, .8, 0, 7)); }
  c.restore(); leg(c, -o.len + 5, y + 1, -s * .5, o.leg - 1, o.thick, o.col); leg(c, o.len - 5, y + 1, stomp ? -.7 + dig * .5 : s * .5, o.leg - 1, o.thick, o.col);
}
const DRAW = {
  kid, cat: (c, t, s) => four(c, t, s, { len: 9, leg: 8, deep: 4.6, thick: 2.4, tail: 2.4, head: 4.4, col: '#e39a4e', dark: '#c17a33' }),
  dog: (c, t, s) => four(c, t, s, { dog: 1, len: 12, leg: 10.5, deep: 6, thick: 3.2, tail: 3, head: 5.2, col: '#c9a070', dark: '#8d6338', patch: '#f3e6d0' }),
};
let sheet;
// The same, in the light of the moment. For the close view, where the beach is lit before they are drawn.
export function drawLit(c, kind, v, x, y, k, t, light) {
  sheet ||= document.createElement('canvas'); const w = Math.ceil(80 * k), h = Math.ceil(64 * k); if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
  const s = sheet.getContext('2d'); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, w, h); drawWalker(s, kind, v, w / 2, h - 6 * k, k, t); s.globalCompositeOperation = 'source-atop'; s.fillStyle = light; s.globalAlpha = 1; s.fillRect(0, 0, w, h); c.drawImage(sheet, x - w / 2, y - h + 6 * k);
}
// v: from visitor(). x, y: their feet. k: size.
export function drawWalker(c, kind, v, x, y, k, t) {
  c.save(); c.translate(x, y); c.scale(k * v.dir, k); c.fillStyle = 'rgba(30,20,10,.2)'; c.beginPath(); c.ellipse(0, .5, kind === 'kid' ? 9 : 14, 2.4, 0, 0, 7); c.fill(); DRAW[kind](c, t, v.stomp);
  c.restore(); if (v.stomp) for (let i = 0; i < 10; i++) { const u = (v.stomp * 2.2 + i * .37) % 1, a = i * 2.4; c.fillStyle = `rgba(214,184,130,${.9 * (1 - u)})`; c.beginPath(); c.arc(x + Math.cos(a) * (6 + 22 * u) * k, y - (Math.sin(u * 3.14) * (7 + i % 4 * 3) + 1) * k, 1.5 * k, 0, 7); c.fill(); } // sand flies
}
