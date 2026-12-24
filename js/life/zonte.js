// Only seen at Playa El Zonte. Drawn around 0,0 on the waterline, facing right.
import { P, ripple, splash } from './creatures.js';
export function whale(c, t, e) { // a humpback: it blows, leaps, then waves its tail
  const q = e.age, clip = () => { c.beginPath(); c.rect(-160, -190, 320, 192); c.clip(); };
  if (q < .28) {
    const k = q / .28, up = Math.sin(k * Math.PI); c.save(); clip(); P(c, '#33475a', () => c.ellipse(0, 12 - 8 * up, 58, 17, 0, 0, 7)); P(c, '#2b3c4d', () => { c.moveTo(-24, -4 * up); c.lineTo(-34, -15 * up); c.lineTo(-40, 2); }); c.restore();
    c.fillStyle = `rgba(255,255,255,${.75 * up})`; for (let i = 0; i < 12; i++) { const a = (i / 11 - .5) * .7, h = 50 * up * (.5 + .5 * Math.sin(i * 2.3) ** 2); c.beginPath(); c.arc(30 + Math.sin(a) * h, -6 - h, 3.5, 0, 7); c.fill(); } ripple(c, 62);
  } else if (q < .66) {
    const k = (q - .28) / .38, y = Math.sin(Math.min(1, k * 1.15) * Math.PI); c.save(); clip(); c.translate(-10 + k * 30, 66 - 104 * y); c.rotate(-1.15 + k * 1.1);
    P(c, '#33475a', () => { c.moveTo(74, 0); c.quadraticCurveTo(52, -25, 4, -22); c.quadraticCurveTo(-46, -16, -78, 0); c.quadraticCurveTo(-40, 14, 0, 20); c.quadraticCurveTo(48, 20, 74, 0); });
    P(c, '#e9eef1', () => { c.moveTo(72, 3); c.quadraticCurveTo(46, 21, 0, 20); c.quadraticCurveTo(20, 8, 72, 3); }); c.strokeStyle = 'rgba(80,100,118,.6)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(62 - i * 4, 6 + i * 3); c.quadraticCurveTo(34, 11 + i * 2.6, 6, 15 + i * 1.4); c.stroke(); }
    P(c, '#dfe6ea', () => { c.moveTo(22, 8); c.quadraticCurveTo(10, 36, -14, 46); c.quadraticCurveTo(-6, 24, 6, 9); }); P(c, '#101a22', () => c.arc(50, -3, 1.8, 0, 7)); c.restore();
    if (k < .25 || k > .72) splash(c, k < .25 ? k / .25 : (k - .72) / .28, 17, 74); ripple(c, 60);
  } else {
    const k = (q - .66) / .34, up = Math.sin(k * Math.PI), w = Math.sin(t * .003) * .12; c.save(); clip(); c.translate(0, 46 - 50 * up); c.rotate(w); P(c, '#2b3c4d', () => { c.moveTo(-6, 26); c.quadraticCurveTo(-5, -8, -9, -20); c.quadraticCurveTo(-32, -44, -52, -38); c.quadraticCurveTo(-24, -60, 0, -34); c.quadraticCurveTo(24, -60, 52, -38); c.quadraticCurveTo(32, -44, 9, -20); c.quadraticCurveTo(5, -8, 6, 26); }); c.restore(); ripple(c, 26);
  }
}
export function pelicans(c, t, e) { // brown pelicans in a line, skimming the swell
  for (let i = 0; i < 6; i++) {
    const beat = Math.sin(t * .0011 + e.r * 6 - i * .35) > .35, f = beat ? Math.sin(t * .011 - i * .7) * 8 : 3; c.save(); c.translate(-i * 52, -26 + Math.sin(t * .0013 - i * .6) * 4);
    c.fillStyle = 'rgba(10,30,50,.16)'; c.beginPath(); c.ellipse(0, 26 - Math.sin(t * .0013 - i * .6) * 4, 13, 2, 0, 0, 7); c.fill();
    P(c, '#7a6350', () => c.ellipse(0, 0, 10, 4.2, 0, 0, 7)); P(c, '#f3ead2', () => c.ellipse(9, -3, 4.2, 3.2, 0, 0, 7)); P(c, '#d79a4a', () => { c.moveTo(12, -4); c.lineTo(26, 0); c.quadraticCurveTo(18, 4, 11, 0); });
    for (const [col, k, x] of [['#4a3a2f', .75, 5], ['#6b5544', 1, 0]]) { const y = -9 - f * 1.4 * k; P(c, col, () => { c.moveTo(x + 7, -2); c.quadraticCurveTo(x + 6, y * .9, x - 10, y); c.quadraticCurveTo(x - 5, y * .35, x - 5, 0); }); } c.restore();
  }
}
export function lancha(c, t, e) { // a small open fishing boat with an outboard
  c.translate(0, Math.sin(t * .002 + e.r * 5) * 1.5); c.rotate(-.06 + Math.sin(t * .0017) * .02); P(c, ['#2f7fb8', '#d9553f', '#2a9a74'][e.r * 3 | 0], () => { c.moveTo(-34, -9); c.lineTo(24, -11); c.quadraticCurveTo(38, -15, 46, -19); c.quadraticCurveTo(38, 2, 22, 4); c.lineTo(-30, 4); }); P(c, '#fff', () => { c.moveTo(-34, -9); c.lineTo(24, -11); c.quadraticCurveTo(38, -15, 46, -19); c.lineTo(45, -15); c.quadraticCurveTo(34, -9, 24, -7); c.lineTo(-33, -5); });
  P(c, '#30363d', () => c.rect(-42, -16, 7, 13)); P(c, '#8d5a3b', () => c.arc(-20, -26, 4, 0, 7)); P(c, '#efe6cf', () => c.ellipse(-20, -28, 7, 2.4, 0, 0, 7)); P(c, '#e8dcc2', () => c.ellipse(-20, -15, 5, 8, 0, 0, 7)); P(c, '#8d5a3b', () => c.arc(10, -25, 3.6, 0, 7)); P(c, '#c8402f', () => c.ellipse(10, -16, 4.6, 7, 0, 0, 7)); ripple(c, 44, 4);
}
