// Aerial advertising letters: separate block capitals held between two lines, as towed behind a real plane.
// Each letter is a set of strokes on a grid 4 wide and 6 tall.
const L = {
  A: ['0,6 0,1.6 1.4,0 2.6,0 4,1.6 4,6', '0,3.6 4,3.6'], B: ['0,0 0,6 3,6 4,5 4,4 3,3 0,3', '0,0 2.8,0 3.7,.9 3.7,2.1 3,3'], C: ['4,1.2 4,0 0,0 0,6 4,6 4,4.8'], E: ['4,0 0,0 0,6 4,6', '0,3 3.2,3'],
  H: ['0,0 0,6', '4,0 4,6', '0,3 4,3'], K: ['0,0 0,6', '4,0 .4,3.2 4,6'], L: ['0,0 0,6 4,6'], M: ['0,6 0,0 2,3 4,0 4,6'], S: ['4,1.2 4,0 0,0 0,3 4,3 4,6 0,6 0,4.8'], T: ['0,0 4,0', '2,0 2,6'], U: ['0,0 0,6 4,6 4,0'], Y: ['0,0 2,3 4,0', '2,3 2,6'], ',': ['1.6,5.4 1.6,6.2 .9,7.2'],
};
for (const k in L) L[k] = L[k].map(s => s.split(' ').map(p => p.split(',').map(Number)));
const STEP = 5.9, U = 3.3;
export function banner(c, t, text, x0) { // x0: where the tow line meets the banner; it trails to the left
  const n = text.length, w = n * STEP * U, sway = x => Math.sin(x * .02 + t * .005) * 3.4, top = -3 * U - 1, low = 3 * U + 1;
  c.strokeStyle = 'rgba(40,40,46,.6)'; c.lineWidth = .8; for (const y of [top, low]) { c.beginPath(); for (let x = 0; x <= w + 6; x += 8) c.lineTo(x0 - x, sway(x) + y); c.stroke(); }
  c.lineWidth = 2.2; c.strokeStyle = '#33343a'; c.beginPath(); c.moveTo(x0, sway(0) + top - 2); c.lineTo(x0, sway(0) + low + 2); c.stroke(); // the pole at the front
  c.strokeStyle = '#c4161c'; c.lineWidth = 4; c.lineJoin = 'miter'; c.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    const g = L[text[i]]; if (!g) continue; const back = w - (i + .1) * STEP * U; c.save(); c.translate(x0 - back, sway(back)); c.rotate(Math.cos(back * .02 + t * .005) * -.05);
    for (const s of g) { c.beginPath(); s.forEach(([x, y], j) => c[j ? 'lineTo' : 'moveTo'](x * U, (y - 3) * U)); c.stroke(); } c.restore();
  }
}
