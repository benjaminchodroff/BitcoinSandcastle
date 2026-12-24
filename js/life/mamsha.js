// Only seen at Mamsha. Drawn around 0,0 on the waterline, facing right.
import { P, ripple } from './creatures.js';
export function dhow(c, t, e) { // the wooden sailing boat of the Gulf
  c.rotate(Math.sin(t * .0011 + e.r * 6) * .035);
  P(c, '#f6ead2', () => { c.moveTo(-26, -20); c.quadraticCurveTo(14, -38, 34, -78); c.quadraticCurveTo(44, -40, 26, -13); c.closePath(); });
  c.strokeStyle = 'rgba(150,110,60,.4)'; c.lineWidth = 1; for (const k of [.35, .65]) { c.beginPath(); c.moveTo(-26 + 60 * k, -20 - 58 * k * k); c.lineTo(-26 + 52 * k, -20 + 7 * k); c.stroke(); }
  c.strokeStyle = '#6b4424'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(2, -8); c.lineTo(6, -52); c.moveTo(-30, -18); c.quadraticCurveTo(12, -36, 36, -82); c.stroke();
  P(c, '#7a4b26', () => { c.moveTo(-42, -21); c.lineTo(-30, -20); c.quadraticCurveTo(-20, -9, 20, -9); c.quadraticCurveTo(40, -11, 54, -20); c.quadraticCurveTo(44, 0, 26, 4); c.lineTo(-26, 4); c.quadraticCurveTo(-38, 0, -42, -21); });
  P(c, '#e8d3a4', () => { c.moveTo(-36, -8); c.quadraticCurveTo(-8, -2, 42, -9); c.lineTo(41, -6); c.quadraticCurveTo(-8, 1, -35, -5); }); ripple(c, 42, 4);
}
export function dugong(c, t, e) { // a mother and calf coming up to breathe
  for (const [dx, k, off] of [[0, 1, 0], [-40, .55, 1.1]]) {
    const up = Math.max(0, Math.sin(t * .0011 + off + e.r * 6)); c.save(); c.translate(dx, 10 * (1 - up) * k); c.scale(k, k); c.beginPath(); c.rect(-60, -40, 120, 42 - 10 * (1 - up)); c.clip();
    P(c, '#8f8378', () => { c.moveTo(34, 5); c.quadraticCurveTo(37, -8, 25, -12); c.quadraticCurveTo(0, -22, -26, -4); c.lineTo(-34, 8); c.lineTo(30, 10); });
    P(c, '#a89c8f', () => c.ellipse(31, -3, 6, 6.5, .3, 0, 7)); P(c, '#3a322d', () => c.arc(24, -7, 1.3, 0, 7)); P(c, '#3a322d', () => c.arc(33, -7.5, 1, 0, 7)); c.restore();
    if (up > .1) { c.save(); c.translate(dx, 0); ripple(c, 40 * k, 2); c.restore(); }
  }
  const f = Math.max(0, Math.sin(t * .0011 + 2.6 + e.r * 6)); if (f > .2) P(c, '#7d7268', () => { c.moveTo(-46, 4); c.lineTo(-58, -14 * f); c.quadraticCurveTo(-46, -10 * f, -38, -16 * f); c.closePath(); }); // tail
}
export function flamingos(c, t, e) { // a long loose line
  for (let i = 0; i < 8; i++) {
    const f = Math.sin(t * .008 + i * .8) * 9; c.save(); c.translate(-i * 25, Math.abs(i - 2) * 5 + Math.sin(t * .001 + i) * 2);
    c.strokeStyle = e.dim ? '#80647c' : '#f07f93'; c.lineCap = 'round'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(14, 2, 21, -1); c.moveTo(-6, 0); c.lineTo(-22, 1); c.stroke();
    P(c, '#f6a5b1', () => c.ellipse(0, 0, 7.5, 3, 0, 0, 7)); P(c, '#33272c', () => c.arc(23, -.5, 1.4, 0, 7));
    for (const [col, k, x] of [['#dc6a80', .8, 4], ['#f28a9c', 1, 0]]) { const y = -4 - f * 1.5 * k; P(c, col, () => { c.moveTo(x + 5, -1); c.quadraticCurveTo(x + 3, y * .7, x - 5, y); c.quadraticCurveTo(x - 6, y * .4, x - 5, 0); }); P(c, '#33272c', () => { c.moveTo(x + 1, y * .86); c.lineTo(x - 5, y); c.lineTo(x - 5.6, y * .5); }); } c.restore();
  }
}
