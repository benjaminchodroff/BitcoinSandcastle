// A kid at the left end of the beach flying a kite. The string never changes length: the kite swings on it in the wind.
import { LINE } from '../scene/layout.js';
import { daylight } from './director.js';
import { shadow } from '../scene/props.js';
import { P } from './creatures.js';
export const KID = { x: 98, y: LINE + 5 }, STRING = 520;
const HAND = [9, -37];
export function kiteAt(now) { // the hand, and the kite at the end of the string
  const a = .785 + Math.sin(now * .00042) * .045 + Math.sin(now * .0011 + 1) * .018, hx = KID.x + HAND[0] + Math.sin(now * .0011 + .6) * 1.5, hy = KID.y + HAND[1] + Math.sin(now * .0016) * 1.2;
  return { hx, hy, a, x: hx + Math.cos(a) * STRING, y: hy - Math.sin(a) * STRING };
}
export function drawKite(c, S) {
  const day = daylight(S); if (day <= 0) return; // home before dark
  const k = kiteAt(S.now), t = S.now; c.save(); c.globalAlpha = day;
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .9; c.beginPath(); c.moveTo(k.hx, k.hy); c.quadraticCurveTo((k.hx + k.x) / 2 + 14, (k.hy + k.y) / 2 + 16, k.x, k.y); c.stroke();
  c.save(); c.translate(k.x, k.y); c.rotate(.62 + Math.sin(t * .0021) * .09); c.scale(1.15, 1.15); // tail first, then the sail
  c.strokeStyle = '#ffd13f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 20); for (let i = 1; i < 16; i++) c.lineTo(Math.sin(i * .8 - t * .006) * i * .55, 20 + i * 3.6); c.stroke();
  for (const i of [4, 8, 12]) { const x = Math.sin(i * .8 - t * .006) * i * .55, y = 20 + i * 3.6; P(c, i === 8 ? '#2aa6b8' : '#f04e3e', () => { c.moveTo(x, y); c.lineTo(x - 5, y - 3); c.lineTo(x - 5, y + 3); c.lineTo(x + 5, y - 3); c.lineTo(x + 5, y + 3); }); }
  for (const [col, pts] of [['#f04e3e', [[0, -21], [14, -4], [0, -4]]], ['#ffd13f', [[0, -21], [-14, -4], [0, -4]]], ['#2aa6b8', [[-14, -4], [0, 21], [0, -4]]], ['#f7f1e2', [[14, -4], [0, 21], [0, -4]]]]) P(c, col, () => pts.forEach(([x, y]) => c.lineTo(x, y)));
  c.strokeStyle = 'rgba(70,40,20,.6)'; c.lineWidth = .9; c.beginPath(); c.moveTo(0, -21); c.lineTo(0, 21); c.moveTo(-14, -4); c.lineTo(14, -4); c.stroke(); c.restore();
  c.translate(KID.x, KID.y); shadow(c, S, 0, 0, 14, 36); const lean = Math.sin(t * .0011 + .6) * 1.5; c.lineCap = 'round'; // the kid, leaning back against the pull
  c.strokeStyle = '#8d5a3b'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-4, -11); c.moveTo(4, 0); c.lineTo(1, -11); c.stroke();
  P(c, '#2a6fb0', () => c.roundRect(-7, -17, 11, 8, 2)); P(c, '#f2b632', () => { c.moveTo(-7, -14); c.lineTo(-8 + lean * .3, -28); c.quadraticCurveTo(-3, -31, 2 + lean * .3, -28); c.lineTo(4, -14); });
  const hx = k.hx - KID.x, hy = k.hy - KID.y; c.strokeStyle = '#8d5a3b'; c.lineWidth = 3; c.beginPath(); c.moveTo(-1, -26); c.lineTo(hx, hy); c.moveTo(-5, -25); c.lineTo(3, -23); c.lineTo(hx - 1, hy + 3); c.stroke();
  P(c, '#8d5a3b', () => c.arc(-4 + lean * .4, -34, 5, 0, 7)); P(c, '#2a1c14', () => c.arc(-5 + lean * .4, -35.5, 5, 2.6, 6)); P(c, '#d8433b', () => { c.arc(-4.5 + lean * .4, -36.5, 5.2, Math.PI, 0); c.lineTo(5 + lean * .4, -36.5); c.lineTo(5 + lean * .4, -35.2); c.lineTo(-9.7 + lean * .4, -35.2); });
  c.restore();
}
