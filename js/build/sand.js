// The sand itself: a block of equal grains, each with a colour, a grain type, a wetness and how hard it is packed.
// No drawing and no browser in here, so it can be tested alone and later run on a server.
export const N = 48, TALL = 64, GROUND = 8;          // cells across, cells high, cells of beach underneath
export const FORMAT = '2'; // the version of saved castles
export const LAYERS = (TALL - GROUND) / 2, WAVE = 4.4, SLOPE = 8; // SLOPE: how much deeper the sea is at the back of a plot than at the front.
// One painted layer is two cells thick; waves reach WAVE above the sea.
export const SIZE = N * N * TALL;
export const EMPTY = 0, YELLOW = 1, WHITE = 2, RED = 3, BLACK = 4, LOCAL = 5; // LOCAL: whatever the beach is made of
export const DRIP = 3;                                // packing value for dribbled sand
export const at = (x, y, z) => (z * N + y) * N + x;
export const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < TALL;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], ROUND = [...SIDES, [1, 1], [-1, -1], [1, -1], [-1, 1]];
const curve = (pts, w) => { for (let i = 1; i < pts.length; i++) if (w <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (w - a) / (b - a); } return pts.at(-1)[1]; };

// How well grains hold together. Half wet is best; dry has no grip, and soaked sand runs.
const GRIP = [[0, 0], [.12, .08], [.25, .42], [.5, 1], [.75, .5], [.82, .16], [1, 0]];
export const grip = (w, coarse, pack) => pack === DRIP ? .45 : curve(GRIP, w) * (coarse ? .72 : 1) * (1 + .25 * pack);
// How many grains one grain can carry before it cracks. Quarter wet cracks early.
const CARRY = [[0, 2], [.12, 4], [.25, 12], [.5, 60], [.75, 26], [1, 8]];
export const carry = (w, coarse, pack) => pack === DRIP ? 22 : curve(CARRY, w) * (coarse ? 1.2 : 1) * (1 + .4 * pack);
export const reach = (w, coarse, pack, load) => Math.max(0, Math.round(grip(w, coarse, pack) * 8) - Math.floor(load / 4)); // widest overhang

export const ZONES = { powder: { wet: .05, water: 2 }, path: { wet: .3, water: 3 }, semi: { wet: .5, water: 4 }, wet: { wet: .7, water: 5 } }; // water: layers of the ground below the water table
export class Sand {
  constructor(zone = 'powder', seed = 1) {
    this.zone = zone; this.mat = new Uint8Array(SIZE); this.coarse = new Uint8Array(SIZE); this.wet = new Float32Array(SIZE); this.pack = new Uint8Array(SIZE); this.crack = new Uint8Array(SIZE);
    this.load = new Uint8Array(SIZE); this.span = new Uint8Array(SIZE); this.seed = seed; this.table = ZONES[zone].water; this.sea = null; this.fury = 1; this.now = 0; this.quiet = 0; this.washed = 0; this.hi = GROUND; this.pond = new Float32Array(N * N); this.wetTop = false; this.face = 0; this.soft = new Float32Array(N * N); this.lev = new Float32Array(N * N); this.flat = new Float32Array(N * N).fill(this.table); this.failing = false; // face: which side the sea is on. soft: how far each column has lost its hold, 0 to 1. pond: loose water standing on each column
    for (let z = 0; z < GROUND; z++) for (let i = z * N * N; i < (z + 1) * N * N; i++) { this.mat[i] = LOCAL; this.wet[i] = z < this.table ? 1 : ZONES[zone].wet; this.pack[i] = 1; }
  }
  random() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  solid(x, y, z) { return inside(x, y, z) ? this.mat[at(x, y, z)] !== 0 : z < GROUND; } // the beach carries on around the plot
  put(x, y, z, mat, coarse = 0, wet = .5, pack = 0) {
    if (!inside(x, y, z)) return false; const i = at(x, y, z); if (this.mat[i]) return false;
    this.mat[i] = mat; this.coarse[i] = coarse; this.wet[i] = wet; this.pack[i] = pack; this.crack[i] = 0; this.quiet = 0; if (z > this.hi) this.hi = z; return true;
  }
  take(x, y, z) { if (!inside(x, y, z)) return false; const i = at(x, y, z); if (!this.mat[i]) return false; this.mat[i] = 0; this.crack[i] = 0; this.quiet = 0; return true; }
  top(x, y) { for (let z = this.hi; z >= 0; z--) if (this.mat[at(x, y, z)]) return z; return -1; }
  move(a, b) { this.mat[b] = this.mat[a]; this.coarse[b] = this.coarse[a]; this.wet[b] = this.wet[a]; this.pack[b] = this.pack[a] === DRIP ? DRIP : 0; this.crack[b] = 0; this.mat[a] = 0; this.crack[a] = 0; }

  // How far a spot is from the sea side of the plot: 0 at the back corner, 1 at the front.
  away(x, y) { const m = N - 1; return (this.face === 0 ? x + y : this.face === 1 ? m - y + x : this.face === 2 ? 2 * m - x - y : y + m - x) / (2 * m); }
  calm(x, y) { return this.sea === null ? this.table : Math.max(this.table, GROUND + this.sea + (.5 - this.away(x, y)) * SLOPE); } // still water. `sea` is its height in the middle of the plot
  // Height of the water over one spot, in cells, with waves sweeping forward.
  level(x, y) {
    if (this.sea === null) return this.table;
    const d = this.away(x, y), k = (this.now / 5200 % 1) * 1.7 - d, pulse = k < 0 ? 0 : Math.exp(-k * 2.6) * (1 - .3 * d);
    return Math.max(this.table, GROUND + this.sea + (.5 - d) * SLOPE + WAVE * pulse);
  }
  water(x, y, z) { return z < this.level(x, y) && !this.solid(x, y, z); }

  // One tick, about a tenth of a second. Returns true if anything moved or changed look.
  step(ms = 100) {
    this.now += ms; if (this.sea === null && this.quiet > 25) return false;
    let moved = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { this.flat[y * N + x] = this.calm(x, y); this.lev[y * N + x] = this.level(x, y); }
    moved += this.puddles(); moved += this.soak(); moved += this.wash(); moved += this.slump(); this.weigh(); moved += this.settle();
    this.quiet = moved ? 0 : this.quiet + 1; return moved > 0;
  }
  pour(x, y, n) { this.pond[y * N + x] = Math.min(12, this.pond[y * N + x] + n); this.wetTop = true; this.quiet = 0; }
  // Poured water runs downhill, stands in hollows, sinks in, and carries a little sand with it.
  puddles() { if (!this.wetTop) return 0; this.trickle(); this.trickle(); return this.trickle(); }
  trickle() {
    if (!this.wetTop) return 0; const { pond, mat, wet } = this; let left = 0; const tops = this.tops ||= new Int16Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tops[y * N + x] = this.top(x, y);
    const flip = this.random() < .5; for (let q = 0; q < N * N; q++) {
      const k = flip ? N * N - 1 - q : q; if (pond[k] < .01) { pond[k] = 0; continue; } const x = k % N, y = k / N | 0;
      for (const [dx, dy] of SIDES) { const u = x + dx, v = y + dy, here = tops[k] + pond[k]; if (!inside(u, v, 0)) { const f = Math.min(pond[k] * .2, Math.max(0, here - GROUND + 1) * .2); pond[k] -= f; continue; } const j = v * N + u, diff = here - tops[j] - pond[j]; if (diff > .04) { const f = Math.min(pond[k] * .24, diff * .24); pond[k] -= f; pond[j] += f; if (diff > 2.5 && f > .05 && tops[k] >= GROUND && this.random() < .16) { const i = at(x, y, tops[k]); if (mat[i]) { const to = at(u, v, tops[j] + 1); this.move(i, to); wet[to] = 1; tops[k]--; tops[j]++; } } } }
      const i = tops[k] < 0 ? -1 : at(x, y, tops[k]), deep = tops[k] < this.flat[k]; if (i >= 0 && !deep) { for (let d = 0, t = i; d < 5 && t >= 0 && mat[t]; d++, t -= N * N) if (wet[t] < 1) { const f = Math.min(pond[k], (1 - wet[t]) * .3, .06); wet[t] += f; pond[k] -= f * .8; if (f > .02) break; } pond[k] -= Math.min(pond[k], .004); } else pond[k] -= Math.min(pond[k], .05);
      left += pond[k];
    }
    if (left < .05) { pond.fill(0); this.wetTop = false; } return 1;
  }
  // Water above half wet trickles down and out. Sand near water drinks it up.
  soak() {
    const { mat, wet, flat, lev } = this; let changed = 0; const old = q => Math.round(q * 4);
    for (let z = this.hi; z >= 0; z--) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = at(x, y, z); if (!mat[i]) continue; const was = old(wet[i]), table = flat[y * N + x];
      if (z < table) wet[i] = Math.min(1, wet[i] + .1);
      else {
        for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z) && !mat[at(x + dx, y + dy, z)] && z < lev[(y + dy) * N + x + dx]) wet[i] = Math.min(1, wet[i] + .12);
        if (z < TALL - 1 && !mat[at(x, y, z + 1)] && z + 1 < lev[y * N + x]) wet[i] = Math.min(1, wet[i] + .12);
        if (z > 0 && z < table + 3 && mat[at(x, y, z - 1)] && wet[at(x, y, z - 1)] > .95) wet[i] = Math.min(z < table + 3 ? 1 : .8, Math.max(wet[i], wet[i] + .03)); // it creeps up from below
        else if (wet[i] > .5 && z > 0) {
          const b = at(x, y, z - 1), over = wet[i] - .5; let q;
          if (mat[b]) {
            q = Math.min(over * .12, Math.max(0, 1 - wet[b])); if (wet[b] < .15 && q > .1 && z > GROUND && this.random() < .3) this.crack[b] = 250; // a rush of water washes dry sand out
            wet[b] += q; wet[i] -= q; if (z <= GROUND) wet[b] = Math.max(Math.min(wet[b], ZONES[this.zone].wet + .3), wet[b] - .05); // the beach drains it away
          }
          for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z)) { const j = at(x + dx, y + dy, z); if (mat[j] && wet[j] < wet[i]) { q = Math.max(0, wet[i] - .5) * .03; wet[j] += q; wet[i] -= q; } }
        }
      }
      if (old(wet[i]) !== was) changed++;
    }
    return changed;
  }
  // Waves carry off the grains they run over, loose ones first.
  wash() {
    if (this.sea === null || this.sea < -WAVE - SLOPE / 2 - .1) return 0; let gone = 0;
    for (let z = GROUND; z < TALL && z < GROUND + this.sea + SLOPE / 2 + WAVE + 1; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = at(x, y, z); if (!this.mat[i] || z < TALL - 1 && this.mat[i + N * N]) continue; let hit = Math.min(2.5, this.lev[y * N + x] - z);
      if (hit > 0 && this.random() < .0008 * this.fury * (1 + .5 * hit) / (1 + .7 * (this.pack[i] % DRIP)) / (this.coarse[i] ? 1.6 : 1)) { this.mat[i] = 0; gone++; }
    }
    this.washed += gone; return gone;
  }
  // Water at the foot of a castle takes away its hold. A piece of the side cracks, breaks loose, and runs down into a wet slope.
  slump() {
    if (this.sea === null && !this.wetTop && !this.failing) return 0; const { mat, wet, pack, coarse, crack, soft, lev, pond } = this, M = N * N, tops = this.tops ||= new Int16Array(M); let moved = 0, any = false; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tops[y * N + x] = this.top(x, y);
    const speed = .0018 * this.fury ** .6, broke = [];
    for (let k = 0; k < M; k++) {
      const h = tops[k]; if (h < GROUND) { soft[k] = 0; continue; } const x = k % N, y = k / N | 0; let touch = 0, near = 0, bare = 0;
      for (const [dx, dy] of SIDES) { const u = x + dx, v = y + dy, on = inside(u, v, 0), j = on ? v * N + u : k, t = on ? tops[j] : GROUND - 1; if (t >= h) { near = Math.max(near, soft[j]); continue; } if (h - t > 4) bare++; touch = Math.max(touch, lev[j] - t - 1, on && pond[j] > .4 ? pond[j] * .5 : 0); if (on) near = Math.max(near, soft[j]); }
      const foot = at(x, y, GROUND), was = soft[k];
      if (touch > 0) soft[k] += speed * (1 + .75 * Math.sin(x * .62 + this.now * 1e-5) * Math.cos(y * .53)) * Math.min(2.2, .6 + touch * .35) / (1 + .4 * (pack[foot] % DRIP)) / (coarse[foot] ? 1.5 : 1); else soft[k] = Math.max(0, soft[k] - .0001);
      if (near > soft[k] + .15) soft[k] += (near - soft[k] - .15) * .035; // the weakness works its way in
      if (bare > 2 && near > .5 && soft[k] < .8) soft[k] = .8; // nothing thin is left standing when the sand around it goes
      if (bare && near > .6 && soft[k] < .6) soft[k] += speed * 2; // a bare face with nothing leaning on it soon follows
      if (soft[k] > .28 && soft[k] < .5) for (let z = h; z > h - 9 && z >= GROUND; z--) { const i = at(x, y, z); if (mat[i] && crack[i] < 110) crack[i] = 110; }
      if (was < .5 && soft[k] >= .5) broke.push(k); if (soft[k] > 0) any = true; if (soft[k] > 1) soft[k] = 1;
    }
    for (const k of broke) { const x = k % N, y = k / N | 0, r = 1.5 + this.random() * 3.5; for (let v = Math.max(0, y - 5); v <= Math.min(N - 1, y + 5); v++) for (let u = Math.max(0, x - 5); u <= Math.min(N - 1, x + 5); u++) if (Math.hypot(u - x, v - y) <= r) { const j = v * N + u; if (tops[j] >= GROUND) soft[j] = Math.max(soft[j], .62); } } // a whole piece goes at once
    for (let pass = 0; pass < 2; pass++) { const flip = this.random() < .5; for (let q = 0; q < M; q++) {
      const k = flip ? M - 1 - q : q; if (soft[k] < .5 || tops[k] < GROUND) continue; const x = k % N, y = k / N | 0, hold = 3.4 - 2.7 * (soft[k] - .5) * 2; let best = 0, to = -2, low = 0; const s = this.random() * 8 | 0;
      for (let n = 0; n < 8; n++) { const [dx, dy] = ROUND[(s + n) % 8], u = x + dx, v = y + dy, on = inside(u, v, 0), t = on ? tops[v * N + u] : GROUND - 1, far = dx && dy ? 1.41 : 1, over = (tops[k] - t) / far - hold; if (over > best) { best = over; to = on ? v * N + u : -1; low = t; } }
      if (to === -2) continue; const n = Math.min(3, Math.ceil(best / 5)); for (let c = 0; c < n && tops[k] >= GROUND && tops[k] > low + 1; c++) { const i = tops[k] * M + k; if (to < 0) { mat[i] = 0; crack[i] = 0; } else { const j = (tops[to] + 1) * M + to; this.move(i, j); pack[j] = 0; wet[j] = Math.max(wet[j], .7); tops[to]++; soft[to] = Math.max(soft[to], soft[k] * .96); low++; } do tops[k]--; while (tops[k] >= 0 && !mat[tops[k] * M + k]); moved++; }
    } }
    this.failing = any; return moved;
  }
  // A foot comes down: what is under it is squashed, and the rest around it loses its hold.
  stomp(x, y, r) {
    const { mat, soft } = this; for (let v = Math.max(0, y - r - 5); v <= Math.min(N - 1, y + r + 5); v++) for (let u = Math.max(0, x - r - 5); u <= Math.min(N - 1, x + r + 5); u++) {
      const d = Math.hypot(u - x, v - y), k = v * N + u; let z = this.top(u, v); if (d > r + 5 || z < GROUND) continue; soft[k] = Math.max(soft[k], .8); if (d > r) continue;
      const low = GROUND + Math.floor((z - GROUND) * (.4 + .3 * d / r)); for (; z > low; z--) { const i = z * N * N + k; if (!mat[i]) continue; let p = 0, w = 0; for (let n = 0; n < 9; n++) { const a = this.random() * 6.283, q = (r + 1 + this.random() * 6) * (1 - n * .09); p = Math.round(x + Math.cos(a) * q); w = Math.round(y + Math.sin(a) * q); if (Math.abs(p - N / 2) < N / 2 - 3 && Math.abs(w - N / 2) < N / 2 - 3) break; } p = Math.max(1, Math.min(N - 2, p)); w = Math.max(1, Math.min(N - 2, w)); const t = this.top(p, w) + 1; if (t < TALL && t * N * N + w * N + p !== i) { this.move(i, at(p, w, t)); if (soft[w * N + p] < .8) soft[w * N + p] = .8; } }
    }
    this.failing = true; this.quiet = 0; this.hi = TALL - 1;
  }
  get mid() { return N / 2; }
  weigh() { // what each grain carries, and how far each overhanging grain is from support
    const { mat, load, span } = this; let hi = GROUND - 1; for (let i = SIZE - 1; i >= 0; i--) if (mat[i]) { hi = Math.max(hi, i / (N * N) | 0); break; } this.hi = hi;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let l = 0; for (let z = hi; z >= 0; z--) { const i = at(x, y, z); if (mat[i]) load[i] = l++; else l = 0; } }
    for (let z = 0; z <= hi; z++) {
      let hang = 0; for (let i = z * N * N; i < (z + 1) * N * N; i++) { span[i] = 99; if (mat[i]) { if (z === 0 || mat[i - N * N]) span[i] = 0; else hang++; } }
      for (let pass = 0; hang && pass < 12; pass++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = at(x, y, z); if (!mat[i] || !span[i]) continue; for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z)) { const j = at(x + dx, y + dy, z); if (mat[j] && span[j] + 1 < span[i]) span[i] = span[j] + 1; } }
    }
  }
  settle() {
    const { mat, wet, coarse, pack, crack, load, span } = this; let moved = 0; const flip = this.random() < .5;
    for (let z = 1; z <= this.hi; z++) for (let q = 0; q < N * N; q++) {
      const k = flip ? N * N - 1 - q : q, x = k % N, y = (k / N) | 0, i = z * N * N + k; if (!mat[i]) continue;
      if (!mat[i - N * N]) { // nothing underneath: hold as an arch, or fall
        if (span[i] > (this.soft[k] > .5 ? 0 : reach(wet[i], coarse[i], pack[i], load[i]))) { let to = i, n = 0; while (n < 5 && to >= N * N && !mat[to - N * N]) { to -= N * N; n++; } this.move(i, to); moved++; }
        continue;
      }
      if (z < GROUND && !SIDES.some(([dx, dy]) => inside(x + dx, y + dy, z) && !mat[at(x + dx, y + dy, z)])) continue; // buried in the beach
      if ((!load[i] || wet[i] > .8 && load[i] < 6) && grip(wet[i], coarse[i], pack[i]) < .2 && this.slip(i, x, y, z, true)) { moved++; continue; } // loose and soaked grains run down a slope
      const most = carry(wet[i], coarse[i], pack[i]);
      if (load[i] > most || crack[i] >= 250) { // too much on top: it cracks, then gives way at an open side
        if (crack[i] < 250) { const c = crack[i]; crack[i] = Math.min(250, c + (pack[i] === DRIP ? 14 : 6) + (load[i] - most) + this.random() * 6); if ((c > 0) !== (crack[i] > 0) || (c > 120) !== (crack[i] > 120)) moved++; }
        if (crack[i] >= 250) { if (pack[i] === DRIP) for (let j = i + N * N; j < SIZE && mat[j]; j += N * N) if (this.random() < .7) crack[j] = 250; // a spire topples from the break up
          const above = i + N * N; if (this.slip(i, x, y, z, false)) { moved++; for (const j of [above, above + N * N, i + 1, i - 1, i + N, i - N]) if (j > 0 && j < SIZE && mat[j] && load[j] > 1 && z >= GROUND) crack[j] = Math.min(255, crack[j] + 70); } else { crack[i] = 130; for (const j of [i + 1, i - 1, i + N, i - N]) if (mat[j] && z >= GROUND) crack[j] = Math.min(255, crack[j] + 60); } } // a break weakens its neighbours, so walls shear
      } else if (crack[i]) { crack[i] = Math.max(0, crack[i] - 4); if (!crack[i]) moved++; }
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
  height() { for (let i = SIZE - 1; i >= GROUND * N * N; i--) if (this.mat[i]) return (i / (N * N) | 0) - GROUND + 1; return 0; } // cells above the beach
  count() { let n = 0; for (let i = GROUND * N * N; i < SIZE; i++) if (this.mat[i]) n++; return n; }

  // One short piece of text per castle: runs of identical grains.
  save() {
    const out = []; let last = -1, run = 0; const push = () => { if (run) out.push((run > 1 ? run.toString(36) : '') + '.' + last.toString(36)); };
    for (let i = 0; i < SIZE; i++) { const v = this.mat[i] ? this.mat[i] + 8 * (this.coarse[i] + 2 * (this.pack[i] + 4 * Math.round(this.wet[i] * 8))) : 0; if (v === last) run++; else { push(); last = v; run = 1; } }
    push(); return FORMAT + this.zone[0] + out.join(',');
  }
  // Opens a castle from any version ever released. NEVER drop an old format: add a new branch, and a sample to tests/saves.
  // Throws if the text is from a newer version or damaged, so that nobody saves over it.
  static load(text, zone) {
    if (typeof text !== 'string' || !/^[12][a-z][0-9a-z.,]*$/.test(text)) throw new Error('unknown castle format');
    const s = new Sand(zone), old = text[0] === '1'; let i = 0; if (!old) s.mat.fill(0);
    if (old) { // castles from the first version had grains twice the size
      for (const part of text.slice(2).split(',')) { const [r, v] = part.split('.'), n = r ? parseInt(r, 36) : 1, q = parseInt(v, 36); for (let k = 0; k < n; k++, i++) { const z = i / 576 | 0; if (!q || z < 5) continue; for (let c = 0; c < 8; c++) s.put((i % 24) * 2 + (c & 1), ((i / 24 | 0) % 24) * 2 + (c >> 1 & 1), GROUND + (z - 5) * 2 + (c >> 2), q & 7, q >> 3 & 1, Math.min(1, (q >> 6) / 8), q >> 4 & 3); } }
      return s;
    }
    for (const part of text.slice(2).split(',')) { const [r, v] = part.split('.'), n = r ? parseInt(r, 36) : 1, q = parseInt(v, 36); for (let k = 0; k < n && i < SIZE; k++, i++) if (q) { s.mat[i] = q & 7; s.coarse[i] = q >> 3 & 1; s.pack[i] = q >> 4 & 3; s.wet[i] = Math.min(1, (q >> 6) / 8); } }
    if (i !== SIZE) throw new Error('damaged castle'); s.hi = TALL - 1; s.weigh(); return s;
  }
  copy() { const s = Object.create(Sand.prototype); Object.assign(s, this); for (const k of ['mat', 'coarse', 'wet', 'pack', 'crack', 'pond', 'soft', 'lev', 'flat']) s[k] = this[k].slice(); s.tops = null; return s; }
}
