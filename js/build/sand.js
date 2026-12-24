// The sand itself: a block of equal grains, each with a colour, a grain type, a wetness and how hard it is packed.
// No drawing and no browser in here, so it can be tested alone and later run on a server.
export const N = 24, TALL = 34, GROUND = 5;          // grains across, grains high, layers of beach underneath
export const SIZE = N * N * TALL;
export const EMPTY = 0, YELLOW = 1, WHITE = 2, RED = 3, BLACK = 4, LOCAL = 5; // LOCAL: whatever the beach is made of
export const DRIP = 3;                                // packing value for dribbled sand
export const at = (x, y, z) => (z * N + y) * N + x;
export const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < TALL;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const curve = (pts, w) => { for (let i = 1; i < pts.length; i++) if (w <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (w - a) / (b - a); } return pts.at(-1)[1]; };

// How well grains hold together. Half wet is best; dry has no grip, and soaked sand runs.
const GRIP = [[0, 0], [.12, .08], [.25, .42], [.5, 1], [.75, .62], [1, .1]];
export const grip = (w, coarse, pack) => pack === DRIP ? .45 : curve(GRIP, w) * (coarse ? .72 : 1) * (1 + .25 * pack);
// How many grains one grain can carry before it cracks. Quarter wet cracks early.
const CARRY = [[0, 1], [.12, 2], [.25, 6], [.5, 30], [.75, 13], [1, 4]];
export const carry = (w, coarse, pack) => pack === DRIP ? 8 : curve(CARRY, w) * (coarse ? 1.2 : 1) * (1 + .4 * pack);
export const reach = (w, coarse, pack, load) => Math.max(0, Math.round(grip(w, coarse, pack) * 4) - Math.floor(load / 5)); // widest overhang

const ZONES = { powder: { wet: .05, water: 1 }, semi: { wet: .5, water: 2 }, wet: { wet: .7, water: 3 } }; // water: layers of the ground below the water table
export class Sand {
  constructor(zone = 'powder', seed = 1) {
    this.zone = zone; this.mat = new Uint8Array(SIZE); this.coarse = new Uint8Array(SIZE); this.wet = new Float32Array(SIZE); this.pack = new Uint8Array(SIZE); this.crack = new Uint8Array(SIZE);
    this.load = new Uint8Array(SIZE); this.span = new Uint8Array(SIZE); this.seed = seed; this.table = ZONES[zone].water; this.sea = null; this.fury = 1; this.now = 0; this.quiet = 0; this.washed = 0;
    for (let z = 0; z < GROUND; z++) for (let i = z * N * N; i < (z + 1) * N * N; i++) { this.mat[i] = LOCAL; this.wet[i] = z < this.table ? 1 : ZONES[zone].wet; this.pack[i] = 1; }
  }
  random() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  solid(x, y, z) { return inside(x, y, z) ? this.mat[at(x, y, z)] !== 0 : z < GROUND; } // the beach carries on around the plot
  put(x, y, z, mat, coarse = 0, wet = .5, pack = 0) {
    if (!inside(x, y, z)) return false; const i = at(x, y, z); if (this.mat[i]) return false;
    this.mat[i] = mat; this.coarse[i] = coarse; this.wet[i] = wet; this.pack[i] = pack; this.crack[i] = 0; this.quiet = 0; return true;
  }
  take(x, y, z) { if (!inside(x, y, z)) return false; const i = at(x, y, z); if (!this.mat[i]) return false; this.mat[i] = 0; this.crack[i] = 0; this.quiet = 0; return true; }
  top(x, y) { for (let z = TALL - 1; z >= 0; z--) if (this.mat[at(x, y, z)]) return z; return -1; }
  move(a, b) { this.mat[b] = this.mat[a]; this.coarse[b] = this.coarse[a]; this.wet[b] = this.wet[a]; this.pack[b] = this.pack[a] === DRIP ? DRIP : 0; this.crack[b] = 0; this.mat[a] = 0; this.crack[a] = 0; }

  // Height of the water over one spot, in layers. The sea lies behind the plot (low x + y) and waves sweep forward.
  level(x, y) {
    if (this.sea === null) return this.table;
    const d = (x + y) / (2 * N - 2), k = (this.now / 5200 % 1) * 1.7 - d, pulse = k < 0 ? 0 : Math.exp(-k * 2.6) * (1 - .3 * d);
    return Math.max(this.table, GROUND + this.sea + 2.2 * pulse);
  }
  water(x, y, z) { return z < this.level(x, y) && !this.solid(x, y, z); }

  // One tick, about a tenth of a second. Returns true if anything moved or changed look.
  step(ms = 100) {
    this.now += ms; if (this.sea === null && this.quiet > 25) return false;
    let moved = 0; if (this.sea !== null) this.table = Math.max(ZONES[this.zone].water, Math.min(GROUND + this.sea, TALL)); else this.table = ZONES[this.zone].water;
    moved += this.soak(); moved += this.wash(); this.weigh(); moved += this.settle();
    this.quiet = moved ? 0 : this.quiet + 1; return moved > 0;
  }
  // Water above half wet trickles down and out. Sand near water drinks it up.
  soak() {
    const { mat, wet } = this; let changed = 0; const old = q => Math.round(q * 4);
    for (let z = TALL - 1; z >= 0; z--) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = at(x, y, z); if (!mat[i]) continue; const was = old(wet[i]);
      if (z < this.table) wet[i] = Math.min(1, wet[i] + .1);
      else {
        for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z) && !mat[at(x + dx, y + dy, z)] && z < this.level(x + dx, y + dy)) wet[i] = Math.min(1, wet[i] + .12);
        if (z < TALL - 1 && !mat[at(x, y, z + 1)] && z + 1 < this.level(x, y)) wet[i] = Math.min(1, wet[i] + .12);
        if (z > 0 && z < this.table + 2 && mat[at(x, y, z - 1)] && wet[at(x, y, z - 1)] > .95) wet[i] = Math.min(z < this.table + 1 ? 1 : .8, Math.max(wet[i], wet[i] + .03)); // it creeps up from below
        else if (wet[i] > .5 && z > 0) {
          const b = at(x, y, z - 1), over = wet[i] - .5; let q;
          if (mat[b]) {
            q = Math.min(over * .3, Math.max(0, 1 - wet[b])); if (wet[b] < .15 && q > .1 && z > GROUND && this.random() < .3) this.crack[b] = 250; // a rush of water washes dry sand out
            wet[b] += q; wet[i] -= q; if (z <= GROUND) wet[b] = Math.max(Math.min(wet[b], ZONES[this.zone].wet + .3), wet[b] - .05); // the beach drains it away
          }
          for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z)) { const j = at(x + dx, y + dy, z); if (mat[j] && wet[j] < wet[i]) { q = Math.max(0, wet[i] - .5) * .06; wet[j] += q; wet[i] -= q; } }
        }
      }
      if (old(wet[i]) !== was) changed++;
    }
    return changed;
  }
  // Waves carry off the grains they touch, loose ones first.
  wash() {
    if (this.sea === null || this.sea < -2.3) return 0; let gone = 0;
    for (let z = GROUND; z < TALL && z < GROUND + this.sea + 3; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = at(x, y, z); if (!this.mat[i]) continue; let hit = 0;
      for (const [dx, dy] of SIDES) { const u = x + dx, v = y + dy; if (!this.solid(u, v, z)) hit = Math.max(hit, this.level(Math.max(0, Math.min(N - 1, u)), Math.max(0, Math.min(N - 1, v))) - z); }
      if (hit > 0 && this.random() < .0015 * this.fury * (1 + 1.5 * hit) / (1 + .7 * (this.pack[i] % DRIP)) / (this.coarse[i] ? 1.6 : 1)) { this.mat[i] = 0; gone++; }
    }
    this.washed += gone; return gone;
  }
  weigh() { // what each grain carries, and how far each overhanging grain is from support
    const { mat, load, span } = this;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let l = 0; for (let z = TALL - 1; z >= 0; z--) { const i = at(x, y, z); if (mat[i]) load[i] = l++; else l = 0; } }
    for (let z = 0; z < TALL; z++) {
      let hang = 0; for (let i = z * N * N; i < (z + 1) * N * N; i++) { span[i] = 99; if (mat[i]) { if (z === 0 || mat[i - N * N]) span[i] = 0; else hang++; } }
      for (let pass = 0; hang && pass < 7; pass++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = at(x, y, z); if (!mat[i] || !span[i]) continue; for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z)) { const j = at(x + dx, y + dy, z); if (mat[j] && span[j] + 1 < span[i]) span[i] = span[j] + 1; } }
    }
  }
  settle() {
    const { mat, wet, coarse, pack, crack, load, span } = this; let moved = 0; const flip = this.random() < .5;
    for (let z = 1; z < TALL; z++) for (let q = 0; q < N * N; q++) {
      const k = flip ? N * N - 1 - q : q, x = k % N, y = (k / N) | 0, i = z * N * N + k; if (!mat[i]) continue;
      if (!mat[i - N * N]) { // nothing underneath: hold as an arch, or fall
        if (span[i] > reach(wet[i], coarse[i], pack[i], load[i])) { let to = i, n = 0; while (n < 3 && to >= N * N && !mat[to - N * N]) { to -= N * N; n++; } this.move(i, to); moved++; }
        continue;
      }
      if (z < GROUND && !SIDES.some(([dx, dy]) => inside(x + dx, y + dy, z) && !mat[at(x + dx, y + dy, z)])) continue; // buried in the beach
      const most = carry(wet[i], coarse[i], pack[i]);
      if (load[i] > most || crack[i] >= 250) { // too much on top: it cracks, then gives way at an open side
        if (crack[i] < 250) { const c = crack[i]; crack[i] = Math.min(250, c + (pack[i] === DRIP ? 14 : 6) + (load[i] - most) * 2 + this.random() * 6); if ((c > 0) !== (crack[i] > 0) || (c > 120) !== (crack[i] > 120)) moved++; }
        if (crack[i] >= 250) { if (pack[i] === DRIP) for (let j = i + N * N; j < SIZE && mat[j]; j += N * N) if (this.random() < .7) crack[j] = 250; // a spire topples from the break up
          if (this.slip(i, x, y, z, false)) moved++; else crack[i] = 130; }
      } else if (crack[i]) { crack[i] = Math.max(0, crack[i] - 4); if (!crack[i]) moved++; }
      else if (!load[i] && grip(wet[i], coarse[i], pack[i]) < .2 && this.slip(i, x, y, z, true)) moved++; // loose grains roll down a slope
    }
    return moved;
  }
  slip(i, x, y, z, downhill) {
    const s = this.random() * 4 | 0;
    for (let n = 0; n < 4; n++) {
      const [dx, dy] = SIDES[(s + n) % 4], u = x + dx, v = y + dy; if (!inside(u, v, z)) { if (z > GROUND || z === GROUND && !downhill) { this.mat[i] = 0; this.crack[i] = 0; return true; } continue; } // off the edge of the plot
      const j = at(u, v, z); if (this.mat[j]) continue; const low = !this.mat[j - N * N]; if (downhill && !low) continue;
      this.move(i, low ? j - N * N : j); return true;
    }
    return false;
  }
  count() { let n = 0; for (let i = GROUND * N * N; i < SIZE; i++) if (this.mat[i]) n++; return n; }

  // One short piece of text per castle: runs of identical grains.
  save() {
    const out = []; let last = -1, run = 0; const push = () => { if (run) out.push((run > 1 ? run.toString(36) : '') + '.' + last.toString(36)); };
    for (let i = 0; i < SIZE; i++) { const v = this.mat[i] ? this.mat[i] + 8 * (this.coarse[i] + 2 * (this.pack[i] + 4 * Math.round(this.wet[i] * 8))) : 0; if (v === last) run++; else { push(); last = v; run = 1; } }
    push(); return '1' + this.zone[0] + out.join(',');
  }
  static load(text, zone) {
    const s = new Sand(zone); if (text[0] !== '1') return s; let i = 0; s.mat.fill(0);
    for (const part of text.slice(2).split(',')) { const [r, v] = part.split('.'), n = r ? parseInt(r, 36) : 1, q = parseInt(v, 36); for (let k = 0; k < n && i < SIZE; k++, i++) if (q) { s.mat[i] = q & 7; s.coarse[i] = q >> 3 & 1; s.pack[i] = q >> 4 & 3; s.wet[i] = Math.min(1, (q >> 6) / 8); } }
    return s;
  }
  copy() { const s = Object.create(Sand.prototype); Object.assign(s, this); for (const k of ['mat', 'coarse', 'wet', 'pack', 'crack']) s[k] = this[k].slice(); return s; }
}
