// Lost fishing gear, and the bag of air that carries it up. Each piece stands on (0, 0), about 110 wide.
// layer: 'back' is behind whatever is caught in it, 'front' before it. Without a layer: both.
import { dice } from '../comb/strand.js';
const P = (c, col, f) => { c.fillStyle = col; c.beginPath(); f(); c.fill(); }, L = (c, col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); f(); c.stroke(); };
const mesh = (c, col, w, x0, x1, y0, y1, step) => L(c, col, w, () => { for (let x = x0 - (y1 - y0); x < x1 + (y1 - y0); x += step) { c.moveTo(x, y0); c.lineTo(x + (y1 - y0), y1); c.moveTo(x, y1); c.lineTo(x + (y1 - y0), y0); } });
const DRAW = {
  // The Gulf's dome of woven wire: fish swim in through a funnel, and cannot get out.
  gargoor(c, t, r, back, front) {
    const dome = () => { c.moveTo(-54, 0); c.bezierCurveTo(-56, -46, -34, -68, 0, -68); c.bezierCurveTo(34, -68, 56, -46, 54, 0); c.closePath(); }; if (back) { P(c, 'rgba(60,62,60,.4)', dome); P(c, 'rgba(20,26,30,.5)', () => c.ellipse(-36, -17, 9, 14, 0, 0, 7)); }
    if (front) { c.save(); c.beginPath(); dome(); c.clip(); mesh(c, 'rgba(172,170,152,.75)', 1.3, -56, 56, -70, 2, 11); c.restore(); L(c, '#8d8a78', 3.4, dome); L(c, '#8d8a78', 2.4, () => { c.moveTo(0, -68); c.bezierCurveTo(-18, -44, -18, -20, -16, 0); c.moveTo(0, -68); c.bezierCurveTo(18, -44, 18, -20, 16, 0); c.moveTo(-50, -26); c.quadraticCurveTo(0, -18, 50, -26); }); L(c, '#b0683a', 1.6, () => { c.moveTo(-52, -8); c.lineTo(-47, -20); c.moveTo(30, -52); c.lineTo(38, -45); }); L(c, '#d9cfae', 2.6, () => { c.moveTo(0, -68); c.quadraticCurveTo(12 + Math.sin(t * .001) * 6, -92, 34, -88); }); for (let i = 0; i < 9; i++) P(c, i % 2 ? '#7aa05a' : '#a86f8a', () => c.arc(-46 + r() * 92, -4 - r() * 14, 2 + r() * 2.4, 0, 7)); }
  },
  driftnet(c, t, r, back, front) {
    const s = Math.sin(t * .0011) * 4, net = () => { c.moveTo(-64, 0); c.quadraticCurveTo(-60, -44 + s, -38, -56); c.quadraticCurveTo(-18, -40, 0, -66 + s); c.quadraticCurveTo(20, -46, 42, -58 - s); c.quadraticCurveTo(62, -30, 66, 0); c.quadraticCurveTo(0, 7, -64, 0); }; if (back) P(c, 'rgba(40,86,82,.42)', net);
    if (front) { c.save(); c.beginPath(); net(); c.clip(); mesh(c, 'rgba(118,190,168,.75)', 1.1, -68, 68, -72, 6, 9.5); c.restore(); L(c, '#5fa08e', 2.4, () => { c.moveTo(-64, 0); c.quadraticCurveTo(-60, -44 + s, -38, -56); c.quadraticCurveTo(-18, -40, 0, -66 + s); c.quadraticCurveTo(20, -46, 42, -58 - s); c.quadraticCurveTo(62, -30, 66, 0); }); for (const [x, y] of [[-38, -58], [0, -68 + s], [42, -60 - s]]) { P(c, '#e9e2cf', () => c.ellipse(x, y, 7.5, 5, 0, 0, 7)); L(c, '#b9ad8e', 1.4, () => { c.moveTo(x, y - 5); c.lineTo(x, y + 5); }); } }
  },
  line(c, t, r, back, front) {
    if (back) { P(c, '#8d6f5c', () => { c.moveTo(-20, 0); c.quadraticCurveTo(-22, -20, -30, -34); c.lineTo(-20, -40); c.lineTo(-9, -22); c.lineTo(-6, -48); c.lineTo(5, -48); c.lineTo(8, -20); c.lineTo(22, -38); c.lineTo(30, -30); c.quadraticCurveTo(18, -16, 18, 0); }); } // a dead coral that it is caught on
    if (front) { L(c, 'rgba(214,240,248,.95)', 1.3, () => { for (let i = 0; i < 5; i++) { c.moveTo(-34, -30 + i * 6); c.bezierCurveTo(-12 + r() * 10, -58 + i * 12, 10 - r() * 14, 4 - i * 9, 34, -34 + i * 7); } c.moveTo(34, -34); c.bezierCurveTo(48, -50, 40, -66, 52 + Math.sin(t * .001) * 5, -74); }); L(c, '#aeb6bb', 2.4, () => { c.moveTo(34, -20); c.lineTo(34, -9); c.arc(29, -9, 5, 0, 2.6); }); P(c, '#d8432f', () => c.arc(-34, -28, 5, 0, 7)); P(c, '#fff', () => c.arc(-34, -28, 5, 3.14, 0)); }
  },
  rope(c, t, r, back, front) {
    const coil = (col, w, k) => L(c, col, w, () => { for (let i = k; i < 6; i += 2) { const y = -7 - i * 7; c.moveTo(-42 + i * 3, y); c.bezierCurveTo(-24, y - 15, 24, y + 12 - r() * 5, 43 - i * 3, y - 2); } }); if (back) { coil('#7a6338', 8, 0); coil('#c2a567', 5.4, 0); } if (front) { coil('#7a6338', 8, 1); coil('#d2b678', 5.4, 1); L(c, '#7a6338', 8, () => { c.moveTo(38, -6); c.quadraticCurveTo(58, -4, 62, -22 + Math.sin(t * .0011) * 4); }); L(c, '#d2b678', 5.4, () => { c.moveTo(38, -6); c.quadraticCurveTo(58, -4, 62, -22 + Math.sin(t * .0011) * 4); }); }
  },
};
export function gear(c, kind, t, turn, layer) { DRAW[kind](c, t, dice(turn % 9973 + 3), layer !== 'front', layer !== 'back'); }
// The lift bag: a balloon open at the bottom. full: 0 to 1.
export function liftbag(c, x, y, full, t) { const w = 9 + 17 * full, h = 22 + 22 * full; c.save(); c.translate(x, y); c.rotate(Math.sin(t * .002) * .05); L(c, '#e6e0cf', 1.6, () => { c.moveTo(0, 0); c.lineTo(-w * .7, -26); c.moveTo(0, 0); c.lineTo(w * .7, -26); }); P(c, '#f7931a', () => { c.moveTo(-w * .72, -24); c.bezierCurveTo(-w * 1.5, -h * 1.2 - 8, -w * .8, -h - 34, 0, -h - 34); c.bezierCurveTo(w * .8, -h - 34, w * 1.5, -h * 1.2 - 8, w * .72, -24); }); P(c, 'rgba(255,255,255,.35)', () => c.ellipse(-w * .5, -h - 14, w * .22, h * .26, .2, 0, 7)); L(c, '#a85a08', 1.6, () => { c.moveTo(-w * .72, -24); c.quadraticCurveTo(0, -20, w * .72, -24); }); c.restore(); }
