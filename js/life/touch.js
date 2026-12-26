// What happens when a player taps something that lives on the beach. Little things only: nothing here is saved or sent.
import { HZ, depth } from '../scene/layout.js';
import { clamp } from '../scene/palette.js';
import { P, splash } from './creatures.js';
import { PALMS, crown } from '../scene/props.js';
import { Sounds } from '../dive/diver.js';
// How big each is to a finger, from its middle, at full size: [half width, half height, how far up the middle is].
const REACH = { gull: [26, 20, 2], cloud: [62, 28, 4], sailboat: [36, 40, 30], windsurfer: [32, 36, 28], dhow: [56, 40, 28], lancha: [40, 22, 10], surfer: [30, 24, 14], crab: [15, 13, 4] };
const BOATS = ['sailboat', 'windsurfer', 'dhow', 'lancha'];
export class Touch {
  constructor(life) { this.life = life; this.fx = []; this.sound = new Sounds(); this.loud = () => true; }
  tone(...a) { if (this.loud()) this.sound.tone(...a); }
  // The one under the finger. sizeOf: how big it is drawn. pad: a finger is not a pencil.
  find(x, y, kinds, sizeOf, pad = 10) { let best = null, near = 1; for (const e of this.life.all) { const r = REACH[e.kind]; if (!r || !kinds(e.kind) || e.y === undefined || e.wiped) continue; const s = sizeOf(e), d = Math.hypot((x - e.x) / (r[0] * s + pad), (y - e.y + r[2] * s) / (r[1] * s + pad)); if (d < near) { near = d; best = e; } } return best; }
  // Answers 'surf' when the player should go surfing, true when something happened, and false when there was nothing there.
  tap(e, x) {
    if (!e) return false; const k = e.kind;
    if (k === 'surfer') return 'surf';
    if (k === 'gull') { if (!e.dive) { e.dive = { t: 0, y: e.y, sea: HZ + 34 + e.r * 26 }; this.tone(1250, 820, .16, .035, 'triangle'); this.tone(1400, 900, .2, .035, 'triangle', .19); } }
    else if (k === 'cloud') { this.life.all = this.life.all.filter(o => o !== e); this.fx.push({ kind: 'poof', layer: 'sky', x: e.x, y: e.y, tint: e.tint, wide: 1 + e.r * .4, t: 0, life: 1.1 }); this.tone(320, 110, .28, .06); }
    else if (BOATS.includes(k)) { if (e.turn === undefined) { e.turn = 0; this.tone(420, 520, .12, .03, 'triangle'); this.tone(620, 560, .16, .03, 'triangle', .13); } }
    else if (k === 'crab') { if (!e.flee) { e.flee = .001; e.dir = e.x >= x ? 1 : -1; for (let i = 0; i < 5; i++) this.tone(900 + i % 2 * 300, 700, .03, .03, 'square', i * .06); } }
    return true;
  }
  // Palms: the crown or the trunk. A coconut comes down, bounces, rolls a little and lies there for a while.
  palm(x, y, zonteK) {
    const i = PALMS.findIndex(p => { const [cx, cy] = crown(p, zonteK), s = p[2]; return Math.hypot((x - cx) / (50 * s), (y - cy - 4) / (34 * s)) < 1 || Math.abs(x - p[0]) < 12 * s && y > cy && y < p[1] + 6; }); if (i < 0) return false;
    const p = PALMS[i], [cx, cy] = crown(p, zonteK); p.shake = 1; if (this.fx.filter(f => f.kind === 'coconut' && f.palm === i).length >= 3) return true;
    this.fx.push({ kind: 'coconut', layer: 'sand', palm: i, x: cx + (Math.random() - .5) * 14, y: cy + 10, s: p[2], floor: p[1] + 5 + Math.random() * 9, vx: (p[0] < 900 ? 1 : -1) * (16 + Math.random() * 26), vy: 0, a: 0, t: 0, wait: .22, life: 26 }); return true;
  }
  // Moves whatever has been tapped. Answers true when it has taken over from the usual way of moving.
  move(e, dt) {
    if (e.dive) {
      const d = e.dive; d.t += dt; const down = .95, under = .35, up = 1.9;
      if (d.t < down) { const q = d.t / down; e.y = d.y + (d.sea - d.y) * q * q * (3 - 2 * q) ** .6; e.x += e.dir * (60 + 70 * q) * dt; e.tilt = 1.05 * Math.min(1, q * 3); e.fold = 1; }
      else if (d.t < down + under) { if (!d.wet) { d.wet = true; this.fx.push({ kind: 'splash', layer: 'sea', x: e.x, y: d.sea, t: 0, life: .7 }); this.tone(500, 90, .22, .06); this.tone(1500, 300, .12, .025, 'triangle', .03); } e.under = true; }
      else if (d.t < down + under + up) { if (e.under) { e.under = false; e.fish = true; e.fold = 0; this.tone(660, 990, .14, .035, 'triangle'); } const q = (d.t - down - under) / up, z = q * q * (3 - 2 * q); e.y = d.sea + (d.y - d.sea) * z; e.x += e.dir * 46 * dt; e.tilt = -.38 * (1 - q); }
      else { e.y = d.y; e.tilt = 0; e.dive = null; e.full = 7; }
      return true;
    }
    if (e.full > 0 && (e.full -= dt) <= 0) e.fish = false; // swallowed
    if (e.turn !== undefined) { const was = e.turn; e.turn += dt / 1.3; if (was < .5 && e.turn >= .5) e.dir = -e.dir; e.lean = Math.max(.08, Math.abs(Math.cos(Math.PI * e.turn))); if (e.turn >= 1) { delete e.turn; delete e.lean; } }
    if (e.flee) { e.flee += dt; if (e.flee < 1.9) { e.x += e.dir * 135 * dt; if (Math.random() < dt * 22) this.fx.push({ kind: 'dust', layer: 'shore', x: e.x - e.dir * 9, y: e.y, vx: -e.dir * 14, t: 0, life: .45 }); } else { e.dig = clamp((e.flee - 1.9) / .7); if (e.dig < 1 && Math.random() < dt * 40) this.fx.push({ kind: 'dust', layer: 'shore', x: e.x + (Math.random() - .5) * 14, y: e.y, vx: (Math.random() - .5) * 50, t: 0, life: .5 }); if (e.dig >= 1) e.gone = true; } return true; } // it runs, and digs itself in
    return false;
  }
  step(dt) {
    for (const p of PALMS) if (p.shake) p.shake = Math.max(0, p.shake - dt / 1.1);
    for (const f of this.fx) { if (f.wait > 0) { f.wait -= dt; continue; } f.t += dt; if (f.kind === 'dust') { f.x += f.vx * dt; continue; } if (f.kind !== 'coconut' || f.still) continue;
      f.vy += 760 * dt; f.y += f.vy * dt; if (f.y >= f.floor) { f.y = f.floor; if (f.vy > 60) { this.tone(f.hit ? 150 : 210, 60, .13, f.hit ? .06 : .13); if (!f.hit) for (let i = 0; i < 7; i++) this.fx.push({ kind: 'dust', layer: 'sand', x: f.x, y: f.floor, vx: (i - 3) * 16, t: 0, life: .5 }); f.hit = true; f.vy *= -.36; } else { f.vy = 0; f.vx *= Math.exp(-2.6 * dt); if (Math.abs(f.vx) < 2) f.still = true; } } if (f.hit) { f.x += f.vx * dt; f.a += f.vx * dt / (5 * f.s); } }
    this.fx = this.fx.filter(f => f.t < f.life);
  }
  draw(c, S, layer) {
    for (const f of this.fx) { if (f.layer !== layer) continue; const k = f.t / f.life; c.save(); c.translate(f.x, f.y);
      if (f.kind === 'poof') { c.globalAlpha = (1 - k) ** 1.4 * .85; for (const [x, y, r] of [[-34, 2, 14], [-16, -6, 19], [6, -9, 22], [27, -3, 17], [44, 4, 11], [-8, 8, 13], [18, 9, 12]]) { const o = 1 + 1.5 * (1 - (1 - k) ** 2); P(c, f.tint || '#fff', () => c.arc(x * f.wide * o, y * o - 10 * k, Math.max(.1, r * (1 + .25 * Math.sin(k * 3.1)) * (1 - k * .75)), 0, 7)); } }
      else if (f.kind === 'splash') { const s = depth(f.y) * 1.7; c.scale(s, s); splash(c, k, 11, 24); c.strokeStyle = `rgba(255,255,255,${.8 * (1 - k)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 2, 8 + 26 * k, 2 + 5 * k, 0, 0, 7); c.stroke(); }
      else if (f.kind === 'dust') { c.globalAlpha = .7 * (1 - k); P(c, '#d9bd8b', () => c.arc(0, -3 - 9 * Math.sin(k * Math.PI), 2.6 + 2 * k, 0, 7)); }
      else if (f.kind === 'coconut') { c.globalAlpha = clamp((f.life - f.t) / 1.5); const r = 5.4 * f.s; if (f.hit) P(c, 'rgba(60,40,20,.28)', () => c.ellipse(1, (f.floor - f.y) + r * .75, r * 1.05, r * .32, 0, 0, 7)); c.rotate(f.a); P(c, '#6b4526', () => c.arc(0, 0, r, 0, 7)); P(c, '#8a5e38', () => c.arc(-r * .25, -r * .3, r * .55, 0, 7)); for (const [x, y] of [[r * .35, -r * .1], [r * .62, r * .2], [r * .25, r * .32]]) P(c, '#3b2513', () => c.arc(x, y, r * .13, 0, 7)); }
      c.restore(); }
  }
}
