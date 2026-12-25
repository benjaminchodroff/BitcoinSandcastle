// A Polaroid of one castle: the beach as it is right now, a white frame, and the castle's name written underneath.
import { N, GROUND } from './sand.js';
import { View, FLAT, UP } from './view.js';
import { drawBackdrop } from '../scene/scene.js';
import { BEACHES } from '../world.js';
const W = 1160, H = 1400, PIC = 1040, EDGE = (W - PIC) / 2;
export function polaroid(yard, S) {
  const pic = document.createElement('canvas'); pic.width = pic.height = PIC; const p = pic.getContext('2d', { alpha: false }), s = yard.sand, v = Object.assign(new View(), yard.view), tall = 2 * N * FLAT + (s.height() + 3) * UP;
  v.hw = Math.min(PIC * .84 / (2 * N), PIC * .8 / tall); v.cx = PIC / 2; v.cy = PIC * .9 - N * FLAT * v.hw; drawBackdrop(p, S, yard.plot.zone, yard.G.life, yard.shore(v, pic), v.angle, 0, v.screen((N - 1) / 2, (N - 1) / 2, GROUND - .5)); const castle = v.render(s, PIC, PIC); if (castle) p.drawImage(castle, 0, 0); yard.dirty = true;
  const g = p.createRadialGradient(PIC / 2, PIC / 2, PIC * .45, PIC / 2, PIC / 2, PIC * .78); g.addColorStop(0, 'rgba(255,240,210,.05)'); g.addColorStop(1, 'rgba(50,25,10,.3)'); p.fillStyle = g; p.fillRect(0, 0, PIC, PIC); // an old lens
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { alpha: false }), paper = c.createLinearGradient(0, 0, W, H); paper.addColorStop(0, '#fffdf7'); paper.addColorStop(1, '#f3eee2'); c.fillStyle = paper; c.fillRect(0, 0, W, H);
  c.drawImage(pic, EDGE, EDGE); c.strokeStyle = 'rgba(60,45,30,.22)'; c.lineWidth = 2; c.strokeRect(EDGE, EDGE, PIC, PIC);
  const b = BEACHES[yard.G.beach], day = new Intl.DateTimeFormat('en-GB', { timeZone: b.tz, day: 'numeric', month: 'long', year: 'numeric' }).format(yard.G.t), write = (t, y, size, font, colour) => { c.fillStyle = colour; do c.font = `${size}px ${font}`; while (c.measureText(t).width > PIC - 40 && (size -= 2) > 20); c.fillText(t, W / 2, y); };
  c.textAlign = 'center'; c.textBaseline = 'middle'; write(yard.name || yard.label0(), 1204, 100, '"Caveat Brush", "Segoe Print", "Bradley Hand", cursive', '#2b3a55'); write(`${b.name}, ${b.place}  ·  ${day}`, 1290, 36, 'Figtree, system-ui, sans-serif', '#6b6459'); write('Bitcoin Sandcastle', 1342, 28, 'Figtree, system-ui, sans-serif', '#a39a8a');
  return cv;
}
