// Things that move over the sand for a moment: sand and water pouring from the hand, and the press of a palm.
import { css } from '../scene/palette.js';
import { FLAT } from './view.js';
export function drawEffects(c, yard, dt, now) {
  const v = yard.view, q = v.hw, p = yard.stream;
  if (p && now < p.until) {
    const top = yard.sand.top(p.x, p.y), [X, Y] = v.back(p.x, p.y), [x, low] = v.screen(X, Y, top + .5), y0 = low - q * 26, w = q * [1.1, 1.7, 2.6][p.size - 1], H = low - y0; c.save();
    if (p.kind === 'water') {
      const g = c.createLinearGradient(0, y0, 0, low); g.addColorStop(0, 'rgba(190,232,245,.55)'); g.addColorStop(1, 'rgba(120,200,225,.8)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - w, y0); for (let i = 0; i <= 8; i++) c.lineTo(x - w * (.7 + .22 * Math.sin(i * 1.9 + now * .02)), y0 + H * i / 8); for (let i = 8; i >= 0; i--) c.lineTo(x + w * (.7 + .22 * Math.sin(i * 2.3 - now * .023)), y0 + H * i / 8); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1, q * .3); for (let i = 0; i < 3; i++) { const u = (now * .0021 + i / 3) % 1; c.beginPath(); c.moveTo(x + (i - 1) * w * .4, y0 + H * u); c.lineTo(x + (i - 1) * w * .4, y0 + H * Math.min(1, u + .16)); c.stroke(); }
      for (let i = 0; i < 9; i++) { const u = (now * .0024 + i * .37) % 1, a = i * 2.4; c.globalAlpha = 1 - u; c.fillStyle = '#e6f7fb'; c.beginPath(); c.arc(x + Math.cos(a) * u * w * 3.4, low + Math.sin(a) * u * w * 1.3 - Math.sin(u * 3.14) * q * 4, q * .42, 0, 7); c.fill(); }
    } else { // wet sand falls in heavy drops strung on a thread
      const dark = p.colour.map(k => k * .66); c.strokeStyle = css(dark); c.lineCap = 'round'; c.lineWidth = w * .7; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + Math.sin(now * .006) * q, y0 + H * .5, x, low); c.stroke(); c.fillStyle = css(p.colour.map(k => k * .74));
      for (let i = 0; i < 6; i++) { const u = (now * .0019 + i / 6) % 1, r = w * (.62 + .3 * Math.sin(i * 2.7)); c.beginPath(); c.ellipse(x + Math.sin(u * 5 + i) * q * .5, y0 + H * u * u, r, r * (1.2 + u * .5), 0, 0, 7); c.fill(); }
    }
    c.restore();
  }
  yard.fx = yard.fx.filter(f => { f.age += dt / .32; if (f.age > 1) return false; const [X, Y] = v.back(f.x, f.y), [x, y] = v.screen(X, Y, f.z + .5), r = q * [2, 4, 7][f.size - 1] * (.85 + .5 * f.age); c.strokeStyle = `rgba(255,255,255,${.85 * (1 - f.age)})`; c.lineWidth = Math.max(1.5, q * .5); c.beginPath(); c.ellipse(x, y, r * 1.42, r * 1.42 * FLAT, 0, 0, 7); c.stroke(); c.fillStyle = `rgba(80,50,20,${.22 * (1 - f.age)})`; c.fill(); return true; });
}
