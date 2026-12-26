// The clouds and boats behind the wave, which can be tapped as on the beach. A cloud goes poof and comes back later; a boat turns around.
const POOF = 1, AWAY = 20, TURN = 1.1, SAIL = 9; // seconds a poof takes, and until there is a cloud again; seconds to turn; how fast a boat drifts on afterwards
export class Fun {
  constructor() { this.reset(); }
  reset() { this.poofs = new Map(); this.boats = new Map(); this.seen = []; }
  step(dt) { for (const [n, t] of this.poofs) if (t + dt > AWAY) this.poofs.delete(n); else this.poofs.set(n, t + dt); for (const b of this.boats.values()) { if (b.turn < 1) { b.turn = Math.min(1, b.turn + dt / TURN); if (b.turn >= .5 && !b.done) { b.done = true; b.dir = -b.dir; } } else b.x = Math.max(-150, Math.min(150, b.x + b.dir * SAIL * dt)); } }
  boat(n) { const b = this.boats.get(n); return b ? { x: b.x, face: b.dir * Math.max(.08, Math.abs(Math.cos(Math.PI * b.turn))) } : { x: 0, face: 1 }; }
  // Draws the poof of a cloud that has been tapped. True when there is no cloud to draw.
  cloud(c, n, x, y) {
    const t = this.poofs.get(n); if (t === undefined) { this.seen.push({ kind: 'cloud', n, x, y: y - 6 }); return false; } if (t < POOF) { const k = t / POOF, o = 1 + 1.6 * (1 - (1 - k) ** 2); c.save(); c.fillStyle = '#fff'; c.globalAlpha = .85 * (1 - k) ** 1.4; for (const [a, b, r] of [[-30, 2, 10], [-15, -9, 13], [4, -12, 15], [20, -8, 13], [34, 2, 9], [-4, 5, 10], [14, 6, 9]]) { c.beginPath(); c.arc(x + a * o, y + b * o - 8 * k, Math.max(.1, r * (1 - k * .7)), 0, 7); c.fill(); } c.restore(); } return true;
  }
  tap(x, y) {
    let hit = null, near = 1; for (const o of this.seen) { const d = Math.hypot((x - o.x) / (o.kind === 'cloud' ? 52 : 34), (y - o.y) / (o.kind === 'cloud' ? 30 : 32)); if (d < near) { near = d; hit = o; } } if (!hit) return null; if (hit.kind === 'cloud') { this.poofs.set(hit.n, 0); this.seen = this.seen.filter(o => o !== hit); return 'cloud'; }
    const b = this.boats.get(hit.n); if (b?.turn < 1) return 'busy'; this.boats.set(hit.n, { dir: b?.dir ?? 1, x: b?.x || 0, turn: 0, done: false }); return 'boat';
  }
}
