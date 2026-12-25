// The giant squid at the bottom of the trench: how it behaves, and what it looks like.
// It leaves alone whoever stays out of the deep. It watches, then hunts, then holds on. The knife drives it off.
export const DEEP = 1000, LIGHT = 800, GRIP = 5, TIRES = 9, RESTS = 80, COST = 6; // where its water begins; where it turns back; cuts to get free; seconds until it lets go by itself; seconds before it comes again; extra air lost each second it holds you
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Squid {
  constructor(x, y) { this.home = { x, y }; this.x = x; this.y = y; this.mood = 'rest'; this.t = 0; this.wait = 0; this.a = 0; }
  turn(mood) { this.mood = mood; this.t = 0; return mood; }
  // Moves it on. Answers with what has just happened, if anything: watch, hunt, hold, bored, tired.
  update(dt, d) {
    this.t += dt; this.wait = Math.max(0, this.wait - dt); const s = far(this, d), go = (p, v) => { const l = far(this, p); if (l > 1) { this.x += (p.x - this.x) / l * Math.min(l, v * dt); this.y += (p.y - this.y) / l * Math.min(l, v * dt); } if (l > 30) this.a = Math.atan2(p.y - this.y, p.x - this.x); };
    if (this.mood === 'rest') { go(this.home, 120); if (!this.wait && d.y > DEEP && s < 560) return this.turn('watch'); }
    else if (this.mood === 'watch') { this.a = Math.atan2(d.y - this.y, d.x - this.x); if (s > 720 || d.y < LIGHT) { this.turn('rest'); return 'bored'; } if (this.t > 3.5) return this.turn('hunt'); }
    else if (this.mood === 'hunt') { if (d.y < LIGHT || far(this.home, d) > 950 || this.t > 25) { this.wait = 20; this.turn('rest'); return 'bored'; } go(d, 128); if (s < 62) { this.grip = GRIP; return this.turn('hold'); } }
    else if (this.mood === 'hold') { this.x += (d.x - this.x) * Math.min(1, dt * 6); this.y += (d.y + 78 - this.y) * Math.min(1, dt * 6); if (this.t > TIRES) { this.leave(); return 'tired'; } }
    else if (this.mood === 'flee') { go({ x: this.home.x, y: this.home.y }, 330); if (this.t > 5) this.turn('rest'); }
    return null;
  }
  leave() { this.wait = RESTS; this.turn('flee'); }
  // A cut with the knife. True when that drives it off. It must be close.
  cut(d) { if (this.mood === 'hold') { if (--this.grip > 0) return false; } else if (this.mood !== 'hunt' || far(this, d) > 175) return false; this.leave(); return true; }
  get awake() { return this.mood !== 'rest'; }
}
// The arms that hold the diver. Drawn over the diver; the rest of it is drawn before.
export function arms(c, q, d, t) { c.lineCap = 'round'; for (let i = 0; i < Math.max(1, q.grip); i++) for (const [col, w] of [['#6e2422', 9], ['#a53a34', 6.4]]) { const x = d.x - 26 + i * 12; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(q.x - 12 + i * 6, q.y - 34); c.quadraticCurveTo(x - 12, d.y + 26, x - 5, d.y + 6); c.quadraticCurveTo(x, d.y - 17 + Math.sin(t * .008 + i) * 2, x + 9, d.y - 5); c.stroke(); } }
export function draw(c, q, d, t) {
  const hold = q.mood === 'hold', look = q.mood === 'flee' ? q.a + Math.PI : q.a, L = (col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); f(); c.stroke(); }, P = (col, f) => { c.fillStyle = col; c.beginPath(); f(); c.fill(); };
  c.save(); c.translate(q.x, q.y); c.rotate(hold ? -1.35 : look); // it faces along x, arms first
  for (let i = 0; i < 8; i++) { const u = i / 7 - .5, w = Math.sin(t * .003 + i * 1.3), long = q.mood === 'hunt' ? 92 : hold ? 40 : 78; L(i % 2 ? '#7d2a28' : '#93332f', 11 - Math.abs(u) * 4, () => { c.moveTo(26, u * 26); c.bezierCurveTo(50, u * 74, 60 + long * .3, u * 60 + w * 16, 34 + long, u * (hold ? 96 : 66) + w * 20); }); L('rgba(255,205,180,.5)', 1.6, () => { c.moveTo(34, u * 32 + 2); c.bezierCurveTo(52, u * 74 + 3, 60 + long * .3, u * 60 + w * 16 + 3, 30 + long, u * (hold ? 96 : 66) + w * 20 + 2); }); }
  for (const k of [-1, 1]) { const w = Math.sin(t * .0024 + k) * 18, l = q.mood === 'hunt' ? 190 : hold ? 62 : 130; L('#93332f', 5, () => { c.moveTo(26, k * 6); c.bezierCurveTo(80, k * 40 + w, l * .8, -k * 26, l, k * 18 + w); }); P('#a53a34', () => c.ellipse(l + 6, k * 18 + w, 15, 6.5, k * .3, 0, 7)); }
  P('#8d2f2a', () => { c.moveTo(-176, 0); c.quadraticCurveTo(-150, -58, -104, -44); c.lineTo(-104, 44); c.quadraticCurveTo(-150, 58, -176, 0); });
  P('#b1403a', () => { c.moveTo(-178, 0); c.bezierCurveTo(-130, -40, -30, -44, 4, -30); c.quadraticCurveTo(34, -28, 36, 0); c.quadraticCurveTo(34, 28, 4, 30); c.bezierCurveTo(-30, 44, -130, 40, -178, 0); });
  P('rgba(255,190,160,.22)', () => c.ellipse(-60, -16, 86, 9, .1, 0, 7)); for (let i = 0; i < 16; i++) P('rgba(90,20,24,.4)', () => c.arc(-140 + i * 9.4, Math.sin(i * 2.3) * 17, 2.4 + i % 3, 0, 7));
  P('#f6e3b0', () => c.ellipse(14, 0, 13, 14.5, 0, 0, 7)); P('#ffc830', () => c.arc(15, 0, 10.6, 0, 7)); const e = q.mood === 'watch' ? 4 : 6.4; P('#120a0a', () => c.ellipse(17, 0, e, e + 1.4, 0, 0, 7)); P('#fff', () => c.arc(14, -4, 2, 0, 7)); c.restore();
}
