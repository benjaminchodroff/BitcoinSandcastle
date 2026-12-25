// A dive: ten minutes of air, the reef below the beach, treasure, sea life, and the squid.
import { FINDS, RARE } from '../comb/finds.js';
import { hourOf } from '../comb/strand.js';
import * as bag from '../comb/bag.js';
import { icon, pic, put } from '../build/icons.js';
import { clamp } from '../scene/palette.js';
import { SEAS, METRE, AIR, bed, laySea, place } from './sea.js';
import { Squid, DEEP, COST, draw as drawSquid, arms } from './squid.js';
import { Reef, dark, gloom } from './reef.js';
import { diver, jelly, chest, Sounds } from './diver.js';
const SHOW = 430, SPEED = 168, NEAR = 46, SPOT = 150, CUTS = 4, STING = 20; // how much sea the short side of the screen shows; units a second; how close to pick up and to see; cuts to free the turtle or open a chest; seconds of air a sting costs
export const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;
export class Dive {
  constructor(G) {
    this.G = G; const el = this.el = document.createElement('section'); el.id = 'dive'; el.hidden = true;
    el.innerHTML = `<canvas aria-label="Under water"></canvas><div id="diveTop"><button data-d="bag" aria-label="Finds" title="Finds">${icon('bag')} <b></b></button><div id="air" role="timer" aria-label="Air left"><i></i><span></span></div><div id="depth" aria-label="Depth"></div><button data-d="up" ${pic('up', 'Go up')}</button></div><button id="cut" data-d="cut" hidden></button><div id="diveSay" role="status" hidden></div><div id="diveEnd" class="panel" hidden><h2>Back on board</h2><dl></dl><div class="btns"><button class="go" data-d="again" ${pic('again', 'Dive again')}</button><button data-d="close" ${pic('done', 'Done')}</button></div></div>`; document.body.append(el);
    const $ = this.$ = q => el.querySelector(q); this.cv = $('canvas'); this.c = this.cv.getContext('2d', { alpha: false }); this.sound = new Sounds(); G.account.hear(() => { this.count(); if (this.items) this.items = this.items.filter(o => !this.known(o)); });
    const act = { bag: () => G.walk.showBag(el), up: () => this.up('You swim back up.'), cut: () => this.cut(), again: () => this.enter(), close: () => this.close() }; el.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) act[b.dataset.d](); });
    const cv = this.cv, at = e => { this.finger = [e.clientX, e.clientY]; }; cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.go = null; this.pressed = performance.now(); at(e); }); cv.addEventListener('pointermove', e => { if (this.finger) at(e); });
    const off = e => { if (this.finger && e.type === 'pointerup' && performance.now() - this.pressed < 260) this.go = this.toSea(...this.finger); this.finger = null; }; cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off); // a tap: swim there
    this.keys = {}; addEventListener('keydown', e => { if (!this.open) return; if (e.key.startsWith('Arrow')) { this.keys[e.key] = 1; e.preventDefault(); } if (e.key === ' ' && e.target.tagName !== 'BUTTON') { this.cut(); e.preventDefault(); } }); addEventListener('keyup', e => { delete this.keys[e.key]; }); addEventListener('resize', () => this.fit());
  }
  get open() { return !this.el.hidden; }
  get still() { return !!this.el.querySelector('#bag:not([hidden])'); } // looking at the finds: time stands still
  known(o) { return bag.isGone(this.hour, place(this.beach), o.id); }
  enter() {
    this.beach = this.G.beach; this.hour = hourOf(this.G.t); const S = this.sea = SEAS[this.beach], gone = bag.taken(this.hour, place(this.beach)), all = laySea(this.hour, this.beach), fl = x => bed(this.beach, x);
    this.items = all.filter(o => !o.squid && !gone.has(o.id) && !this.known(o)); for (const o of this.items) { const f = FINDS[o.kind]; if (o.lies) o.y = fl(o.x) - 5; else if (o.caught) { o.y = fl(o.x) - 74; o.left = CUTS; } else { const rest = f.move === 'rest', big = f.size * 9; o.x0 = o.x; o.y0 = rest ? fl(o.x) - f.size * 7 : f.home === 'anemone' ? fl(o.x) - 46 : Math.min(fl(o.x) * o.at, fl(o.x) - big - 12); o.y = o.y0; o.dir = Math.cos(o.go) < 0 ? -1 : 1; } if (o.chest) o.left = CUTS; }
    this.squid = S.trench ? new Squid(S.trench, fl(S.trench) - 120) : null; this.reef = new Reef(this.beach, all); this.jellies = Array.from({ length: 7 }, (_, i) => { const x = 1000 + (i + Math.random()) / 7 * (S.long - 1300); return { x, y: 0, x0: x, y0: 130 + Math.random() * (fl(x) * .62 - 130), p: i * 1.7 }; });
    Object.assign(this, { x: S.boat + 92, y: 70, a: .7, vx: 0, vy: 0, kick: 0, knife: 0, air: AIR, deepest: 0, got: 0, met: 0, over: 0, hurt: 0, fx: [], bubbles: [], breath: 1, cam: { x: S.boat + 92, y: 160 }, go: null, finger: null, told: {}, shake: 0, ink: null }); this.keys = {};
    this.el.hidden = false; this.$('#diveEnd').hidden = true; this.$('#cut').hidden = true; this.fit(); this.count(); this.G.radio.under(true); this.say('Hold a finger where you want to swim', 5000);
  }
  close() { this.el.hidden = true; this.G.radio.under(false); }
  fit() { if (!this.open) return; const d = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.round(innerWidth * d); this.cv.height = Math.round(innerHeight * d); this.k = Math.min(this.cv.width, this.cv.height) / SHOW; this.d = d; }
  toSea(px, py) { return { x: (px * this.d - this.cv.width / 2) / this.k + this.cam.x, y: (py * this.d - this.cv.height / 2) / this.k + this.cam.y }; }
  say(t, ms = 2800) { const f = this.$('#diveSay'); f.textContent = t; f.hidden = !t; clearTimeout(this.quiet); if (t) this.quiet = setTimeout(() => { f.hidden = true; }, ms); }
  count() { this.$('[data-d=bag] b').textContent = bag.total() || ''; }
  // Something found or seen. It is written down at once, with its proof.
  note(o, words) {
    const here = place(this.beach), f = FINDS[o.kind]; if (bag.taken(this.hour, here).has(o.id)) return; bag.take(this.hour, here, o.id); const n = bag.add(o.kind, this.G.isLive ? [this.hour, here, o.id] : null); this.count(); this.G.account.send(); this.sound.find(f.rare); if (f.group === 'seen') this.met++; else this.got++;
    if (words || f.group !== 'seen' || n === 1 || f.rare > 1) this.say(words || (f.rare > 1 ? `${f.name}. ${RARE[f.rare]}!${n === 1 ? ' Your first' : ''}` : n === 1 ? `${f.name}. Your first!` : f.group === 'trash' ? `${f.name}. Cleaned up` : f.group === 'seen' ? `${f.name}, seen ${n} times` : `${f.name}, ${n} so far`));
  }
  lose(s) { this.air -= s; this.hurt = 1; }
  up(why) { if (this.over) return; this.over = .001; this.why = why; this.say(why, 3000); this.finger = this.go = null; if (this.squid && this.squid.mood === 'hold') this.squid.leave(); }
  end() {
    this.over = 9; this.say(''); const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`; this.$('#diveEnd dl').innerHTML = row('Found', this.got) + row('Sea life seen', this.met) + row('Deepest', `${Math.round(this.deepest / METRE)} m`) + row('Air left', clock(this.air)); this.$('#diveEnd').hidden = false; this.$('#cut').hidden = true;
  }
  // What the knife is for just now.
  get task() {
    const q = this.squid; if (this.over) return null; if (q && (q.mood === 'hold' || q.mood === 'hunt' && Math.hypot(q.x - this.x, q.y - this.y) < 260)) return { q, text: q.mood === 'hold' ? 'Cut free!' : 'Knife!' };
    let best = null, d = 88; for (const o of this.items) if (o.left && !o.free) { const l = Math.hypot(o.x - this.x, o.y - this.y); if (l < d) { d = l; best = o; } } return best && { o: best, text: best.chest ? 'Open' : 'Cut the net' };
  }
  cut() {
    const t = this.task; if (!t || this.still) return; this.knife = 1; this.sound.cut(); if (t.q) { if (t.q.cut(this)) { this.ink = { x: t.q.x, y: t.q.y, age: 0 }; this.shake = .4; const had = bag.taken(this.hour, place(this.beach)).has('q0'); if (had) this.say('It lets go and flees'); else this.note({ id: 'q0', kind: 'squid' }, 'You drove off the giant squid!'); } return; }
    const o = t.o; this.a = Math.atan2(o.y - this.y, o.x - this.x); if (--o.left > 0) return; if (o.chest) { this.note(o); this.fx.push({ kind: o.kind, x: o.x, y: o.y - 20, age: 0 }); } else { o.free = .001; this.note(o, 'The turtle is free!'); }
  }
  frame(dt, S) { const w = innerWidth * this.d; if (Math.abs(this.cv.width - w) > 2) this.fit(); if (!this.still && this.over < 5) this.move(dt, S); this.draw(S, dt); }
  move(dt, S) {
    const q = this.squid, held = q && q.mood === 'hold', K = this.keys, fl = x => bed(this.beach, x); let tx = 0, ty = 0;
    if (this.over) { this.over += dt; ty = -1.5; if (this.over > 2.6) { this.end(); return; } }
    else if (!held) { const kx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ky = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0), to = this.finger ? this.toSea(...this.finger) : this.go; if (kx || ky) { const l = Math.hypot(kx, ky); tx = kx / l; ty = ky / l; this.go = null; } else if (to) { const dx = to.x - this.x, dy = to.y - this.y, l = Math.hypot(dx, dy); if (l > 12) { const v = Math.min(1, l / 70); tx = dx / l * v; ty = dy / l * v; } else this.go = null; } }
    const e = 1 - Math.exp(-dt * 3.2); this.vx += (tx * SPEED - this.vx) * e; this.vy += (ty * SPEED - this.vy) * e; if (held) { this.vx *= 1 - e; this.vy = 10; } this.x = clamp(this.x + this.vx * dt, 60, this.sea.long - 60); const low = fl(this.x) - 20; this.y = clamp(this.y + this.vy * dt, this.over ? -40 : 16, low);
    const v = Math.hypot(this.vx, this.vy); if (v > 14) { const w = Math.atan2(this.vy, this.vx); this.a += Math.atan2(Math.sin(w - this.a), Math.cos(w - this.a)) * Math.min(1, dt * 6); } else { const w = Math.cos(this.a) < 0 ? Math.PI : 0; this.a += Math.atan2(Math.sin(w - this.a), Math.cos(w - this.a)) * Math.min(1, dt * 1.6); } this.kick += dt * (2 + v * .055); this.knife = Math.max(0, this.knife - dt * 4); this.hurt = Math.max(0, this.hurt - dt * 1.2); this.shake = Math.max(0, this.shake - dt); this.deepest = Math.max(this.deepest, this.y);
    if (!this.over) { this.air -= dt * (held ? 1 + COST : 1); if (held) this.hurt = Math.max(this.hurt, .5); for (const [s, w] of [[120, 'Two minutes of air left'], [60, 'One minute of air left'], [20, 'Almost out of air']]) if (this.air <= s && !this.told[s]) { this.told[s] = true; if (this.air > s - 25) { this.say(w); this.sound.low(); } } if (this.air <= 0) { this.air = 0; this.up('Out of air. Up you go!'); } }
    if ((this.breath -= dt) < 0) { this.breath = held ? 1.4 : 3.9; const n = held ? 14 : 8; for (let i = 0; i < n; i++) this.bubbles.push({ x: this.x + Math.cos(this.a) * 26 + Math.random() * 8, y: this.y - 4 - Math.random() * 12, r: 1.6 + Math.random() * 4, p: Math.random() * 6 }); if (S.music || this.G.sound.want) this.sound.breath(); }
    for (const b of this.bubbles) { b.y -= (46 + b.r * 9) * dt; b.x += Math.sin(S.now * .004 + b.p) * 14 * dt; b.r += dt * .35; } this.bubbles = this.bubbles.filter(b => b.y > 2).slice(-90);
    this.life(dt, S); if (q && !this.over) this.hunt(dt, q);
    const w = this.cv.width / this.k / 2, h = this.cv.height / this.k / 2, c = this.cam, z = Math.min(1, dt * 3); c.x += (this.x + this.vx * .42 - c.x) * z; c.y += (this.y + this.vy * .3 - c.y) * z; c.x = clamp(c.x, w, this.sea.long - w); let deep = 0; for (let i = -4; i <= 4; i++) deep = Math.max(deep, fl(c.x + w * i / 4)); c.y = Math.max(h - 90, Math.min(c.y, Math.max(h - 90, deep + 90 - h)));
    const t = this.task, b = this.$('#cut'); b.hidden = !t; if (t) put(b, t.o?.chest ? 'open' : 'knife', t.text); b.classList.toggle('now', !!t?.q);
  }
  life(dt, S) {
    const T = S.now, fl = x => bed(this.beach, x);
    for (const o of this.items) {
      const f = FINDS[o.kind], d = Math.hypot(o.x - this.x, o.y - this.y); if (o.lies) { if (!o.chest && d < NEAR && !this.over) { o.gone = true; this.fx.push({ kind: o.kind, x: o.x, y: o.y, a: o.a, age: 0 }); this.note(o); } continue; }
      if (o.caught) { if (o.free) { o.free += dt; o.x += 90 * dt; o.y -= 42 * dt; if (o.free > 7) o.gone = true; } else o.y = fl(o.x) - 74 + Math.sin(T * .002) * 4; continue; }
      if (f.move === 'swim') { const near = d < 90 + f.size * 8, v = (f.size > 4 ? 26 : 20) * (o.fast = Math.max(1, (o.fast || 1) - dt * .5, near && f.size < 4 ? 3.4 : 1)); if (near && f.size < 4 && !o.fled) { o.fled = true; o.dir = o.x < this.x ? -1 : 1; } if (!near && o.fast < 1.2) o.fled = false; o.x += o.dir * v * dt; if (Math.abs(o.x - o.x0) > o.roam * (f.size > 4 ? 2.4 : 1) && !near) o.dir = o.x > o.x0 ? -1 : 1; o.y = Math.min(o.y0 + Math.sin(T * .0007 + o.go) * 14, fl(o.x) - f.size * 9 - 6); }
      else if (f.move === 'float') { o.x = o.x0 + Math.sin(T * .001 + o.go) * 16; o.y = o.y0 + Math.sin(T * .0016 + o.go) * 6; if (d > 30) o.dir = Math.cos(T * .001 + o.go) < 0 ? -1 : 1; }
      if (d < SPOT + f.size * 6 && !o.noted && !this.over && !(this.squid && this.squid.awake)) { o.noted = true; this.note(o); }
    }
    this.items = this.items.filter(o => !o.gone); this.fx = this.fx.filter(f => (f.age += dt * 1.1) < 1); if (this.ink && (this.ink.age += dt / 5) > 1) this.ink = null;
    for (const j of this.jellies) { j.x = j.x0 + Math.sin(T * .00013 + j.p) * 120; j.y = j.y0 + Math.sin(T * .0005 + j.p * 2) * 36; if (this.over || this.hurt > .05 || j.wait > T) continue; const dx = this.x - j.x, dy = this.y - j.y - 12, l = Math.hypot(dx, dy); if (l < 38) { j.wait = T + 4000; this.lose(STING); this.sound.sting(); this.vx = dx / (l || 1) * 260; this.vy = dy / (l || 1) * 260; this.go = null; this.say(`Stung by a jellyfish. ${STING} seconds of air lost`); } }
  }
  hunt(dt, q) {
    if (!this.told.deep && this.y > DEEP - 130) { this.told.deep = true; this.say('It is dark down here. Something big lives below', 4200); } const news = q.update(dt, this);
    if (news === 'watch') { this.sound.growl(); this.shake = .5; this.say('Something is watching you', 3400); } else if (news === 'hunt') { this.sound.growl(); this.shake = .6; this.say('The giant squid! Swim up, or use your knife', 4200); } else if (news === 'hold') { this.sound.growl(); this.shake = .8; this.go = null; this.finger = null; this.say('It has got you! Cut yourself free', 4000); } else if (news === 'bored') this.say('It sinks back into the dark'); else if (news === 'tired') { this.ink = { x: q.x, y: q.y, age: 0 }; this.say('It lets you go. Quick, up!'); }
  }
  draw(S, dt = 0) {
    const { c, k, cam } = this, w = this.cv.width, h = this.cv.height, j = this.shake > 0 ? Math.sin(S.now * .09) * this.shake * 7 : 0, V = { x0: cam.x - w / k / 2 + j, y0: cam.y - h / k / 2 + j * .6 }; V.x1 = V.x0 + w / k; V.y1 = V.y0 + h / k; const T = S.now, inside = (o, m) => o.x > V.x0 - m && o.x < V.x1 + m && o.y > V.y0 - m && o.y < V.y1 + m, R = this.reef;
    c.setTransform(k, 0, 0, k, -V.x0 * k, -V.y0 * k); R.water(c, V, T); const big = this.items.filter(o => !o.lies && FINDS[o.kind].size > 4), rest = this.items.filter(o => !big.includes(o));
    const put = o => { const f = FINDS[o.kind], z = f.size || 1; if (!inside(o, 24 * z + 30)) return; c.save(); c.translate(o.x, o.y); if (o.chest) { c.translate(0, -5); chest(c, 1 - o.left / CUTS); c.restore(); return; } if (o.lies) { c.rotate(o.a); c.scale(1.15, 1.15); f.draw(c, 0); c.restore(); return; } if (o.caught && !o.free) c.rotate(Math.sin(T * .005) * .12); c.scale((o.dir || 1) * z, z); (o.free ? FINDS[this.beach === 'mamsha' ? 'hawksbill' : 'ridley'] : f).draw(c, T * (o.fast || 1)); c.restore(); };
    big.forEach(put); R.wreck(c, V); R.fish(c, V, T, this.still ? 0 : dt, this); R.ground(c, V, T); rest.forEach(put); for (const o of rest) if (o.lies && FINDS[o.kind].rare > 1 && !o.chest && inside(o, 20)) { const a = .5 + .5 * Math.sin(T * .004 + o.x); c.fillStyle = `rgba(255,250,210,${a})`; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 1.6 : 8 * a; c.lineTo(o.x + 10 + Math.cos(i * .785) * r, o.y - 13 + Math.sin(i * .785) * r); } c.fill(); }
    for (const o of this.jellies) if (inside(o, 60)) jelly(c, o, T); if (this.squid && inside(this.squid, 330)) drawSquid(c, this.squid, this, T);
    diver(c, this, T); if (this.squid && this.squid.mood === 'hold') arms(c, this.squid, this, T); if (this.ink) for (let i = 0; i < 14; i++) { const a = this.ink.age, q = i * 2.4; c.fillStyle = `rgba(16,12,26,${.62 * (1 - a)})`; c.beginPath(); c.arc(this.ink.x + Math.cos(q) * (20 + i * 5) * (1 + a * 1.6), this.ink.y + Math.sin(q) * (14 + i * 4) * (1 + a * 1.6), 30 + a * 46, 0, 7); c.fill(); }
    R.surface(c, V, T, S); dark(c, V, S, this, this.beach);
    c.lineWidth = 1.2; for (const b of this.bubbles) if (inside(b, 10)) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.fillStyle = 'rgba(210,240,250,.22)'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.stroke(); }
    const g = gloom(this.beach, this.y, S.L.night); for (let i = 0; i < 46; i++) { const x = V.x0 + ((i * 137.5 + T * .004 * (1 + i % 3) - V.x0 * .9) % (V.x1 - V.x0) + (V.x1 - V.x0)) % (V.x1 - V.x0), y = V.y0 + ((i * 71.3 + Math.sin(T * .0005 + i) * 12 - V.y0 * .9) % (V.y1 - V.y0) + (V.y1 - V.y0)) % (V.y1 - V.y0), glow = g > .5 && Math.hypot(x - this.x, y - this.y) < 130; if (y < 6) continue; c.fillStyle = glow ? 'rgba(110,255,226,.85)' : 'rgba(255,255,255,.24)'; c.beginPath(); c.arc(x, y, glow ? 1.8 : 1.1, 0, 7); c.fill(); } // specks in the water, that glow when stirred in the dark
    const q = this.squid; if (q && (q.mood === 'watch' || q.mood === 'hunt') && inside(q, 60)) { const a = q.a, x = q.x + Math.cos(a) * 15, y = q.y + Math.sin(a) * 15, l = c.createRadialGradient(x, y, 1, x, y, 34); l.addColorStop(0, 'rgba(255,205,60,.85)'); l.addColorStop(1, 'rgba(255,180,40,0)'); c.fillStyle = l; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); } // its eye shines in the dark
    for (const f of this.fx) { c.save(); c.translate(f.x, f.y - f.age * 54); c.scale(1.2 + f.age, 1.2 + f.age); c.globalAlpha = clamp((1 - f.age) * 2); FINDS[f.kind].draw(c, 0); c.restore(); }
    for (const o of this.items) if (o.left && !o.free && inside(o, 40) && Math.hypot(o.x - this.x, o.y - this.y) < 330) { c.strokeStyle = `rgba(255,255,255,${.45 + .35 * Math.sin(T * .006)})`; c.lineWidth = 2.4; c.beginPath(); c.arc(o.x, o.y - 6, o.chest ? 38 : 58, 0, 7); c.stroke(); }
    if (this.hurt > 0) { c.setTransform(1, 0, 0, 1, 0, 0); const r = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .6); r.addColorStop(0, 'rgba(200,30,30,0)'); r.addColorStop(1, `rgba(200,30,30,${this.hurt * .55})`); c.fillStyle = r; c.fillRect(0, 0, w, h); }
    const s = clock(this.air); if (s !== this.shown) { this.shown = s; this.$('#air span').textContent = s; this.$('#air i').style.width = `${this.air / AIR * 100}%`; this.$('#air').classList.toggle('low', this.air < 60); } const m = `${Math.max(0, Math.round(this.y / METRE))} m`; if (m !== this.shownDepth) this.$('#depth').textContent = this.shownDepth = m;
  }
}
