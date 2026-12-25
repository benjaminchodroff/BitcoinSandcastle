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
export function dugong(c, t, e) { // a long grey grazer with a blunt, down-turned snout and a tail like a dolphin's. It breathes, then dives tail up
  const q = e.age ?? .4, up = Math.min(1, q * 7, (1 - q) * 5), dive = Math.max(0, Math.min(1, (q - .66) / .16)), bob = Math.sin(t * .0013) * 1.5;
  const body = () => { c.moveTo(58, 9); c.quadraticCurveTo(62, 0, 54, -5); c.quadraticCurveTo(46, -9, 38, -7); c.quadraticCurveTo(8, -19, -24, -6); c.quadraticCurveTo(-42, 1, -54, 1); c.quadraticCurveTo(-68, -7, -76, -6); c.quadraticCurveTo(-69, 2, -75, 11); c.quadraticCurveTo(-64, 11, -54, 6); c.quadraticCurveTo(-20, 15, 20, 13); c.quadraticCurveTo(40, 14, 50, 14); c.quadraticCurveTo(57, 14, 58, 9); };
  c.save(); c.translate(0, bob + 6 * (1 - up) + 9 * dive); c.rotate(dive * .22); c.save(); c.globalAlpha *= .5 * up; P(c, '#4f5f66', body); P(c, '#46555c', () => c.ellipse(26, 14, 5, 12, .7, 0, 7)); c.restore(); // seen through the water
  c.restore(); c.save(); c.beginPath(); c.rect(dive > 0 ? -44 : -90, -60, 180, 60); c.clip(); c.translate(0, bob + 6 * (1 - up) + 9 * dive); c.rotate(dive * .22); P(c, '#8d8a86', body); c.globalAlpha *= .5; P(c, '#b3b0aa', () => { c.moveTo(40, -6); c.quadraticCurveTo(8, -17, -24, -5); c.quadraticCurveTo(8, -12, 40, -6); }); P(c, '#4a4642', () => { c.ellipse(55, -3.5, 1.4, .9, .5, 0, 7); }); c.restore();
  if (up > .2 && dive < .9) ripple(c, 46, 2);
  if (dive > 0) { const h = Math.sin(Math.min(1, dive) * Math.PI / 2) * Math.min(1, (1 - q) * 7); c.save(); c.translate(-58, 3); c.beginPath(); c.rect(-40, -50, 80, 50); c.clip(); c.translate(0, 26 * (1 - h)); P(c, '#77736f', () => { c.moveTo(-5, 4); c.quadraticCurveTo(-3, -12, -2, -17); c.quadraticCurveTo(-12, -28, -25, -25); c.quadraticCurveTo(-14, -32, 0, -24); c.quadraticCurveTo(14, -32, 25, -25); c.quadraticCurveTo(12, -28, 2, -17); c.quadraticCurveTo(3, -12, 5, 4); }); c.restore(); c.save(); c.translate(-58, 3); ripple(c, 13, 1); c.restore(); }
}
export function flamingos(c, t, e) { // a long loose line
  for (let i = 0; i < 8; i++) {
    const f = Math.sin(t * .008 + i * .8) * 9; c.save(); c.translate(-i * 25, Math.abs(i - 2) * 5 + Math.sin(t * .001 + i) * 2);
    c.strokeStyle = '#f07f93'; c.lineCap = 'round'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(14, 2, 21, -1); c.moveTo(-6, 0); c.lineTo(-22, 1); c.stroke();
    P(c, '#f6a5b1', () => c.ellipse(0, 0, 7.5, 3, 0, 0, 7)); P(c, '#33272c', () => c.arc(23, -.5, 1.4, 0, 7));
    for (const [col, k, x] of [['#dc6a80', .8, 4], ['#f28a9c', 1, 0]]) { const y = -4 - f * 1.5 * k; P(c, col, () => { c.moveTo(x + 5, -1); c.quadraticCurveTo(x + 3, y * .7, x - 5, y); c.quadraticCurveTo(x - 6, y * .4, x - 5, 0); }); P(c, '#33272c', () => { c.moveTo(x + 1, y * .86); c.lineTo(x - 5, y); c.lineTo(x - 5.6, y * .5); }); } c.restore();
  }
}
