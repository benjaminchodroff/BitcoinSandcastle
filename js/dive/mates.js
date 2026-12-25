// Other people who are diving off the same beach right now, faint in the background. They cannot help or hinder: everybody has a dive of their own.
// The server passes on where they are, every second or two, under a number made up for this visit. Never who they are.
import { SEAS, bed } from './sea.js';
import { clamp } from '../scene/palette.js';
export const EVERY = 1500, GONE = 9, PARTY = 10; // how often a phone says where it is; seconds of silence until a diver fades away; how many share the water
const COLOURS = ['#3fb8a8', '#e0567a', '#7d6fe0', '#f2c230', '#58a83e', '#e8743a', '#4a90d9', '#c25fc0'];
export class Mates {
  constructor() { this.all = new Map(); this.said = 0; }
  // What the server says of one diver: { i, x, y, a, up } or { i, gone }.
  hear(m) {
    if (m.gone) { const o = this.all.get(m.i); if (o) o.quiet = Math.max(o.quiet, GONE - 1); return; } let o = this.all.get(m.i);
    if (!o) { if (this.all.size >= PARTY) return; const n = parseInt(m.i, 16) || 0; this.all.set(m.i, o = { x: m.x, y: m.y, a: m.a, vx: 0, vy: 0, kick: n % 6, knife: 0, show: 0, col: COLOURS[n % COLOURS.length], breath: 1, bags: [] }); } o.tx = m.x; o.ty = m.y; o.ta = m.a; o.quiet = 0; if (m.up) o.bags.push({ x: m.x + 40, y: m.y + 40 });
  }
  step(dt, beach, bubble) {
    for (const [i, o] of this.all) {
      o.quiet += dt; if (o.quiet > GONE) { this.all.delete(i); continue; } o.show = clamp(o.show + (o.quiet > GONE - 1 ? -dt : dt)); const e = Math.min(1, dt * 1.5), x = o.x, y = o.y; o.x += (o.tx - o.x) * e; o.y += (o.ty - o.y) * e; o.y = Math.min(o.y, bed(beach, o.x) - 30); const v = Math.hypot(o.x - x, o.y - y) / (dt || 1); o.a += Math.atan2(Math.sin(o.ta - o.a), Math.cos(o.ta - o.a)) * Math.min(1, dt * 3); o.kick += dt * (2 + v * .055);
      if ((o.breath -= dt) < 0) { o.breath = 4; for (let k = 0; k < 4; k++) bubble(o.x + Math.cos(o.a) * 18 + k * 2, o.y - 6 - k * 5); } for (const b of o.bags) b.y -= 110 * dt; o.bags = o.bags.filter(b => b.y > -40);
    }
  }
  // Is it time to say where we are? Rounded, and only what others need to see.
  say(now, d, up) { if (now - this.said < EVERY && !up) return null; this.said = now; return { k: 'swim', b: d.beach, x: Math.round(d.x), y: Math.round(d.y), a: Math.round(d.a * 100) / 100, ...(up ? { up: 1 } : {}) }; }
}
// For the server: where somebody says they are, if that can be true. Otherwise null.
export function where(m) { if (!Object.hasOwn(SEAS, String(m.b)) || ![m.x, m.y, m.a].every(Number.isFinite)) return null; const S = SEAS[m.b]; return m.x < 0 || m.x > S.long || m.y < -60 || m.y > 2200 || Math.abs(m.a) > 1000 ? null : { x: Math.round(m.x), y: Math.round(m.y), a: m.a, ...(m.up ? { up: 1 } : {}) }; }
