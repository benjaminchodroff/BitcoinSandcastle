// Draws the sand as one continuous, sunlit surface, on the graphics chip.
// From a distance it reads as a sandcastle; close up, the single grains appear.
import { N, TALL, GROUND, LOCAL, SLOPE } from './sand.js';
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler3D; precision highp sampler2D;
uniform sampler3D solid, tint, props; uniform sampler2D pool;
uniform vec2 centre, size; uniform float hw, zTop, sea, time, night, damp; uniform mat2 spin; uniform vec3 sun, local, water, amb; uniform vec2 land; uniform bool beach, only; // only: only the shadow on the beach
out vec4 col;
const float N = ${N}., T = ${TALL}., G = ${GROUND}., FLAT = .414, UP = 1.12;
float hash(vec3 q) { q = fract(q * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash3(vec3 q) { return vec3(hash(q), hash(q + 17.3), hash(q + 41.7)); }
float noise(vec3 q) { vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
// view cell (X, Y) to plot cell, then to texture
vec3 plot(vec3 v) { return vec3(spin * (v.xy - (N - 1.) * .5) + (N - 1.) * .5, v.z); }
vec3 tex(vec3 g) { return (g + .5) / vec3(N, N, T); }
bool out2(vec3 v) { vec2 q = abs(plot(v).xy - (N - 1.) * .5); return max(q.x, q.y) > N * .5; }
float rimOf(vec3 v) { vec2 q = N * .5 - abs(plot(v).xy - (N - 1.) * .5); return min(q.x, q.y); }
float dens(vec3 v) { if (out2(v)) return v.z < G - .5 ? 1. : 0.; return texture(solid, tex(plot(v))).r; }
float shade(vec3 v, vec3 l) { // how much sun gets here
  float lit = 1., t = 1.4; for (int i = 0; i < 26; i++) { vec3 q = v + l * t; if (q.z > zTop + 1. || out2(q) && q.z > G) { if (q.z > zTop + 1.) break; } float d = out2(q) ? 0. : texture(solid, tex(plot(q))).r; lit = min(lit, 1. - smoothstep(.2, .62, d)); if (lit < .02) break; t += .75 + t * .07; } return lit;
}
// The same for flat beach, however far from the castle: only the part of the way that lies over the plot is looked at, in small steps, for several points of the sun. That gives a clean edge, softer the further it falls.
float one(vec3 v, vec3 l) {
  vec2 p = plot(v).xy - (N - 1.) * .5, d = spin * l.xy; d += step(abs(d), vec2(1e-4)) * 1e-4; vec2 a = (-N * .5 - p) / d, b = (N * .5 - p) / d, lo = min(a, b), hi = max(a, b); float t = max(max(lo.x, lo.y), 1.), end = min(min(hi.x, hi.y), (zTop + 1. - v.z) / l.z); if (t >= end) return 1.;
  float lit = 1., go = max(.8, (end - t) / 78.); for (int i = 0; i < 80; i++) { if (t > end) break; vec3 q = v + l * t; lit = min(lit, 1. - smoothstep(.12, .62, texture(solid, tex(plot(q))).r)); if (lit < .02) return 0.; t += go; } return lit;
}
float soft(vec3 v) { vec3 s = normalize(cross(sun, vec3(0, 0, 1))), u = cross(s, sun); float lit = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + .5) / 8.) * .024; lit += one(v, normalize(sun + s * cos(a) * r + u * sin(a) * r)); } return lit / 8.; }
// Nearest grain in a jumbled packing: distance, and a number unique to it.
vec4 grains(vec3 q) { vec3 i = floor(q), f = fract(q), best = vec3(0); float d = 9., id = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z), c = o + .5 + (hash3(i + o) - .5) * .62 - f; float e = dot(c, c); if (e < d) { d = e; best = c; id = hash(i + o + 7.7); } } return vec4(-best, id); }
float still(vec3 v) { return sea + (-dot(v.xy - (N - 1.) * .5, land) / (2. * N - 2.)) * float(${SLOPE}); } // the sea, deeper toward the back
void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float u = (px.x - centre.x) / hw, zs = zTop + 1.5, s0 = (px.y - centre.y) / (hw * FLAT) + (N - 1.), k = UP / FLAT; // X - Y, and X + Y at a height
  // start at the top of the castle and move away from the eye: X and Y fall as z falls
  float sum = s0 + (zs - G + .5) * k; vec3 o = vec3((sum + u) * .5, (sum - u) * .5, zs), dir = -normalize(vec3(k * .5, k * .5, 1.));
  float t = 0., was = 0.; bool hit = false, ground = false; float wet0 = -1.; vec3 v = o;
  if (only) { v = o + dir * ((G - .5 - o.z) / dir.z); float far = length(max(abs(plot(v).xy - (N - 1.) * .5) - N * .5, 0.)), dry = 1. - smoothstep(-.9, .7, still(v) - G + .5); col = vec4(.16, .09, .05, 1.) * (1. - soft(v + vec3(0, 0, .8))) * dry * (1. - .8 * smoothstep(20., 110., far)); return; }
  // skip to where the ray enters the plot
  vec2 po = plot(o).xy - (N - 1.) * .5, pd = spin * dir.xy; pd += step(abs(pd), vec2(1e-4)) * 1e-4; vec2 ta = (-N * .5 - po) / pd, tb = (N * .5 - po) / pd, lo2 = min(ta, tb), hi2 = max(ta, tb); float tin = max(0., max(lo2.x, lo2.y)), tout = min(hi2.x, hi2.y), floorT = (G - .5 - o.z) / dir.z; t = tout < tin ? floorT : min(tin, floorT);
  bool dug = tout > tin && o.z + dir.z * tout < G - .9; // this ray leaves the plot below the beach, so it can end on the side of a hole
  for (int i = 0; i < 230; i++) {
    v = o + dir * t; bool off = out2(v);
    if (off && v.z <= G - .5) { if (dug && t > tout - .01) { t = tout; v = o + dir * t; hit = true; } else ground = true; break; } if (off && t > tout) { t = floorT; v = o + dir * t; ground = true; break; } if (v.z < -.5) { t = (-.5 - o.z) / dir.z; v = o + dir * t; hit = true; break; } // the floor, if everything has been dug away
    if (!off && wet0 < 0.) { vec2 g = plot(v).xy; float w = texture(pool, (g + .5) / N).r * T; if (w > .05 && v.z <= w - .5) wet0 = t; }
    float d = off ? 0. : texture(solid, tex(plot(v))).r; if (d > .4) { hit = true; float a = t - .55, b = t; for (int j = 0; j < 5; j++) { float m = (a + b) * .5; if (dens(o + dir * m) > .4) b = m; else a = m; } t = b; v = o + dir * t; break; } t += .5;
  }
  if (!beach && hit && v.z < G - .4 && v.z > G - 1.8) ground = true; // a small picture leaves out the bare beach, but not a hole or the water in it
  float line0 = still(v), under = smoothstep(-.9, .7, line0 - G + .5);
  if (ground || !hit) { col = vec4(0); return; } // plain beach beside the plot: the shadow there is drawn on its own
  float e = 1.1; vec3 n = vec3(dens(v - vec3(e,0,0)) - dens(v + vec3(e,0,0)), dens(v - vec3(0,e,0)) - dens(v + vec3(0,e,0)), dens(v - vec3(0,0,e)) - dens(v + vec3(0,0,e))); n = normalize(n + vec3(0, 0, .02));
  vec3 g = plot(v - n * .75); vec4 c = texture(tint, tex(g)), q = texture(props, tex(g)); float occ = max(c.a, .02); vec3 base = c.a < .02 ? local : c.rgb / occ; q /= occ; float wet = clamp(q.r, 0., 1.), rough = clamp(q.g, 0., 1.), crack = clamp(q.b, 0., 1.), beachy = clamp(q.a, 0., 1.);
  // grain: size on screen decides whether we see balls or just texture
  float f = mix(5.6, 3., step(.5, rough)), seen = smoothstep(2.6, 7., hw / f * 1.0); vec3 gp = plot(v); vec4 gr = grains(gp * f);
  vec3 bump = gr.xyz; bump.xy = bump.xy * spin; bump -= n * dot(bump, n); float rr = length(bump) / .54, edge = smoothstep(.62, 1.05, rr); vec3 ball = normalize(n * sqrt(max(.03, 1. - rr * rr)) + bump / .54);
  vec3 m = normalize(mix(n, ball, mix(.16, mix(.72, .95, rough), seen)));
  float fleck = hash(floor(vec3(px, 1.) / max(1., hw * .16)) + 3.); base *= 1. + (gr.w - .5) * mix(.16, .26, seen) + (fleck - .5) * .11 * (1. - seen); base *= 1. - edge * mix(.05, mix(.34, .42, rough), seen);
  base = mix(base, base * vec3(1.12, 1.08, 1.02), step(.93, gr.w)); base *= .965 + .07 * noise(gp * .55); // clumps
  base = mix(base, base * vec3(.70, .62, .54), wet * wet * .62 + wet * .1);
  float lit = shade(v + n * .8, sun), nl = max(dot(m, sun), 0.), sky = .5 + .5 * m.z, ao = 1.; for (int i = 1; i <= 4; i++) { float r = float(i) * 1.5; ao -= max(0., dens(v + (n + vec3(0, 0, .35)) * r) - .04) * .34 / float(i); } ao = clamp(ao, .28, 1.);
  float key = mix(.95, .5, night), flat0 = key * max(sun.z, .25) + .52; vec3 warm = mix(vec3(1.06, 1., .9), vec3(.92, .98, 1.1), night), cool = vec3(.93, .98, 1.08);
  vec3 light = warm * key * nl * lit + cool * (.3 + .34 * sky) * ao + vec3(.16, .12, .08) * max(0., -m.z * .5 + .5) * ao * .8; vec3 rgb = base * light / flat0;
  if (wet > .6) { vec3 h = normalize(sun - dir); rgb += vec3(1., .97, .9) * pow(max(dot(m, h), 0.), 40.) * (wet - .6) * .9 * lit; }
  if (crack > .02) { float w = abs(noise(gp * .8 + 5.) - .5); rgb *= 1. - (1. - smoothstep(.0, .05 + .06 * crack, w)) * min(1., crack * 2.) * .72; }
  float a = 1.; float flat1 = beachy * smoothstep(.5, .86, n.z) * step(G - 1.7, v.z) * (1. - min(1., crack * 4.)); // untouched beach is left to the picture behind; only shade and damp are added
  if (v.z < G - .3) { float bd = rimOf(v); if (v.z > G - 1.6) a = smoothstep(0., 2.6, bd + noise(gp * .7) - .5); a *= 1. - under; }
  if (flat1 > 0.) { float dark = 1. - mix(.7, 1., ao) * (1. - .42 * clamp((wet - damp) * 1.6, 0., 1.)); vec4 soft = vec4(vec3(.16, .09, .05) * dark, dark); vec4 full = vec4(rgb * a, a); full = mix(full, soft * (1. - under), flat1); a = full.a; rgb = a > .001 ? full.rgb / a : rgb; }
  if (wet0 >= 0. && wet0 < t && !(sea > -50. && beachy > .5 && v.z > G - 1.8)) { // standing water over the sand. The wash of the sea over bare beach is in the picture behind
    float deep = (t - wet0) * .62; vec3 w = o + dir * wet0, wp = plot(w); float r1 = noise(vec3(wp.xy * .5, time * .7)), r2 = noise(vec3(wp.yx * .9 + 9., time * .9)); vec3 wn = normalize(vec3((r1 - .5) * .5, (r2 - .5) * .5, 1.)); float spec = pow(max(dot(wn, normalize(sun - dir)), 0.), 60.);
    float clear = exp(-deep * .55); rgb = mix(water, rgb * vec3(.72, .88, .92), clear * .85); rgb += spec * .8 + .05; rgb = mix(rgb, vec3(.93, .98, 1.), smoothstep(.5, .1, deep) * .45); a = max(a, .9 * (1. - under) * smoothstep(0., 5., rimOf(w) + r1 * 2. - 1.)); }
  if (under > 0. && v.z < line0 + .9) { float line = line0 + (noise(vec3(gp.xy * .4, time * .8)) - .5) * .8, foam = 1. - smoothstep(0., .9, abs(v.z - line)); if (v.z < line) { a *= 1. - under * (.6 + .4 * smoothstep(0., 3., line - v.z)); rgb = mix(rgb, water, .45 * under); } foam *= under * (1. - beachy); rgb = mix(rgb, vec3(1.), foam); a = max(a, foam); }
  col = vec4(min(rgb, 1.) * amb * a, a);
}`;

const HOT = Array.from({ length: 33 }, (_, i) => { const v = i / 32, a = [70, 168, 88], b = [245, 200, 60], c = [214, 48, 36], [p, q, t] = v < .6 ? [a, b, v / .6] : [b, c, (v - .6) / .4]; return p.map((n, k) => n + (q[k] - n) * t); }), hot = v => HOT[Math.round(Math.min(1, v) * 32)];
export class Surface {
  constructor() {
    this.cv = document.createElement('canvas'); const g = this.g = this.cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); this.ok = !!g; if (!g) return;
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); this.cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.stamp = null; });
    this.solid = new Uint8Array(N * N * TALL); this.a = new Float32Array(N * N * TALL); this.b = new Float32Array(N * N * TALL); this.tint = new Uint8Array(4 * N * N * TALL); this.props = new Uint8Array(4 * N * N * TALL); this.pool = new Uint8Array(N * N); this.setup();
  }
  setup() {
    const g = this.g, sh = (t, s) => { const k = g.createShader(t); g.shaderSource(k, s); g.compileShader(k); if (!g.getShaderParameter(k, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(k)); return k; }, p = this.p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, VERT)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); g.useProgram(p); this.u = new Proxy({}, { get: (o, k) => o[k] ??= g.getUniformLocation(p, k) });
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1); this.t = ['solid', 'tint', 'props', 'pool'].map((n, i) => { const t = g.createTexture(), D = n === 'pool' ? g.TEXTURE_2D : g.TEXTURE_3D; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(D, t); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(D, k, g.CLAMP_TO_EDGE); g.texParameteri(D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.uniform1i(this.u[n], i); return t; });
  }
  // Turn the grains into a soft solid with colour. Lone grains must survive the softening.
  // heat: how near its limit each grain is, 0 to 1. If given, it is shown instead of the colour: green, yellow, red.
  load(s, local, colours, heat = null) {
    const g = this.g, { mat, wet, coarse, crack } = s, { a, b, solid, tint, props } = this, M = N * N; let hi = GROUND; for (let i = mat.length - 1; i >= 0; i--) if (mat[i]) { hi = i / M | 0; break; } this.hi = hi; const top = Math.min(TALL, Math.max(hi + 3, this.last || 0)), n = top * M; this.last = hi + 3;
    for (let i = 0; i < n; i++) { const m = mat[i], j = i * 4; a[i] = m ? 1 : 0; if (m) { const c = m === LOCAL ? local : heat ? hot(heat[i]) : colours[m]; tint[j] = c[0]; tint[j + 1] = c[1]; tint[j + 2] = c[2]; tint[j + 3] = 255; props[j] = wet[i] * 255; props[j + 1] = coarse[i] * 255; props[j + 2] = crack[i]; props[j + 3] = m === LOCAL ? 255 : 0; } else { tint[j] = tint[j + 1] = tint[j + 2] = tint[j + 3] = props[j] = props[j + 1] = props[j + 2] = props[j + 3] = 0; } }
    const pass = (p, q, d, lim, size) => { for (let i = 0; i < n; i++) { const c = (i / d | 0) % size, v = p[i]; q[i] = v * .5 + (c > 0 ? p[i - d] : lim(i, v)) * .25 + (c < size - 1 && i + d < n ? p[i + d] : lim(i, v)) * .25; } };
    const edge = (i, v) => i < GROUND * M ? 1 : 0; pass(a, b, 1, edge, N); const c1 = this.c1 ||= new Float32Array(a.length); pass(b, c1, N, edge, N); pass(c1, b, M, (i, v) => i < M ? 1 : 0, TALL);
    for (let i = 0; i < n; i++) solid[i] = 255 * Math.min(1, a[i] * .42 + b[i] * .58);
    const up = (i, d, F, f) => { g.activeTexture(g.TEXTURE0 + i); if (this.made?.[i]) g.texSubImage3D(g.TEXTURE_3D, 0, 0, 0, 0, N, N, top, f, g.UNSIGNED_BYTE, d); else g.texImage3D(g.TEXTURE_3D, 0, F, N, N, TALL, 0, f, g.UNSIGNED_BYTE, d); (this.made ||= [])[i] = 1; }; up(0, solid, g.R8, g.RED); up(1, tint, g.RGBA8, g.RGBA); up(2, props, g.RGBA8, g.RGBA);
  }
  water(s) { // the height of any water standing on each column
    const p = this.pool; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, t = s.top(x, y), l = s.level(x, y), q = s.pond[i] > .12 ? t + 1 + s.pond[i] : 0; p[i] = Math.min(255, Math.max(l > t + .6 ? l : 0, q) / TALL * 255); }
    const g = this.g; g.activeTexture(g.TEXTURE3); g.texImage2D(g.TEXTURE_2D, 0, g.R8, N, N, 0, g.RED, g.UNSIGNED_BYTE, p);
  }
  // o: w, h, cx, cy, hw, rot, sun, local, water, sea, under, time, night, beach. Colours are 0-255.
  draw(o) {
    const g = this.g, u = this.u; if (this.cv.width < o.w || this.cv.height < o.h) { this.cv.width = Math.max(this.cv.width, o.w); this.cv.height = Math.max(this.cv.height, o.h); } const low = this.cv.height; /* the picture is in the top left corner of a sheet that only ever grows */ g.viewport(0, 0, this.cv.width, low); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    const half = o.hw * N * (o.cast ? 6 : 1.75), x0 = Math.max(0, Math.floor(o.cx - half)), x1 = Math.min(o.w, Math.ceil(o.cx + half)), up = o.hw * (N * (o.cast ? 3 : .42) + (this.hi - GROUND + 3) * 1.12), y0 = Math.max(0, Math.floor(o.cy - up)), y1 = Math.min(o.h, Math.ceil(o.cy + o.hw * N * (o.cast ? 3 : .8))); if (x1 <= x0 || y1 <= y0) return; g.enable(g.SCISSOR_TEST); g.scissor(x0, low - y1, x1 - x0, y1 - y0);
    g.uniform2f(u.centre, o.cx, o.cy); g.uniform2f(u.size, o.w, low); g.uniform1f(u.hw, o.hw); g.uniform1f(u.zTop, this.hi); const A = o.rot * Math.PI / 2 + (o.angle || 0), c = Math.cos(A), s = Math.sin(A), ca = Math.cos(o.angle || 0), sa = Math.sin(o.angle || 0); g.uniformMatrix2fv(u.spin, false, [c, -s, s, c]); g.uniform2f(u.land, ca - sa, sa + ca);
    g.uniform3fv(u.sun, o.sun); g.uniform3fv(u.water, o.water.map(v => v / 255)); g.uniform3fv(u.local, o.local.map(v => v / 255)); g.uniform1f(u.sea, o.sea ?? -99); g.uniform1f(u.time, o.time || 0); g.uniform1f(u.night, o.night || 0); g.uniform1f(u.damp, o.damp || 0); g.uniform3fv(u.amb, o.amb || [1, 1, 1]); g.uniform1i(u.beach, o.beach ? 1 : 0); g.uniform1i(u.only, o.cast ? 1 : 0); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST);
  }
}
