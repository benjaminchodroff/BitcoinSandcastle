// A dive: find lost fishing gear, cut it loose, free what is caught in it, and send it up before the air runs out.
import { size } from '../ui/size.js';
import { FINDS } from '../comb/finds.js';
import { tell } from '../comb/walk.js';
import { pic, put, line } from '../build/icons.js';
import { clamp } from '../scene/palette.js';
import { SEAS, METRE, bed } from './sea.js';
import { GEAR, LASTS, TOP, HIT, WARN, TANGLED, AIM, POINTS, layDive, tally, use, level } from './rules.js';
import { Cut, view, inView } from './cut.js';
import { Squid } from './squid.js';
import { Reef } from './reef.js';
import { Sounds } from './diver.js';
import { Record } from './record.js';
import { showLog, known, face } from './log.js';
import { paint } from './paint.js';
import { Mates } from './mates.js';
const SHOW = 430, NEAR = 46, REACH = 96, SEES = 270, STEADY = 26, STING = 3; // how much sea the short side of the screen shows; how close to pick up, to cut, and to photograph; how far the finger may move while aiming; seconds between two stings
export const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`; // also for surfing
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Dive {
  constructor(G) {
    this.G = G; this.record = new Record(G); const el = this.el = document.createElement('section'); el.id = 'dive'; el.hidden = true;
    el.innerHTML = `<canvas aria-label="Under water"></canvas><div id="diveTop"><button data-d="log" aria-label="Logbook" title="Logbook"></button><div id="air" role="timer" aria-label="Air left"><i></i><span></span></div><div id="depth">Score <b>0</b></div><button data-d="up" ${pic('up', 'Go up')}</button></div><button id="cut" data-d="act" hidden></button><div id="diveSay" role="status" hidden></div><div id="diveEnd" class="panel" hidden><h2></h2><dl></dl><div class="btns"><button class="go" data-d="again" ${pic('again', 'Dive again')}</button><button data-d="log" ${pic('camera', 'Logbook')}</button><button data-d="close">Back to the beach</button></div></div>`; document.body.append(el);
    const $ = this.$ = q => el.querySelector(q); this.cv = $('canvas'); this.c = this.cv.getContext('2d', { alpha: false }); this.sound = new Sounds(); this.mates = new Mates(); G.shared.onswim = m => { if (this.open) this.mates.hear(m); }; G.account.hear(() => this.count());
    const act = { log: () => showLog(el, this.beach), up: () => this.up(''), act: () => this.act(), again: () => this.enter(), close: () => this.close() }; el.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) act[b.dataset.d](); });
    const cv = this.cv; cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.press(e.clientX, e.clientY); }); cv.addEventListener('pointermove', e => this.drag(e.clientX, e.clientY)); cv.addEventListener('pointerup', () => this.lift(true)); cv.addEventListener('pointercancel', () => this.lift());
    this.keys = {}; addEventListener('keydown', e => { if (!this.open) return; if (e.key.startsWith('Arrow')) { this.keys[e.key] = 1; e.preventDefault(); } if (e.key === ' ' && e.target.tagName !== 'BUTTON') { this.act(); e.preventDefault(); } }); addEventListener('keyup', e => { delete this.keys[e.key]; }); addEventListener('resize', () => this.fit()); addEventListener('blur', () => { this.keys = {}; });
  }
  get open() { return !this.el.hidden; }
  get still() { return !!this.el.querySelector('#log:not([hidden])'); } // looking at the logbook: time stands still
  get secs() { return Math.round(this.time * 10) / 10; }
  async enter() { if (this.starting) return; this.starting = true; try { const n = await this.record.begin(this.G.beach); this.start(n.beach, n.seed); } finally { this.starting = false; } }
  start(beach, seed) {
    this.beach = beach; const S = this.sea = SEAS[beach], lay = this.lay = layDive(seed, beach), fl = x => bed(beach, x), lv = this.level = level(this.record.kg(beach));
    this.gear = lay.gear.map(o => ({ ...o, y: fl(o.x), slips: 0, done: 0, trapped: !!o.animal })); this.wild = [...lay.animals.slice(0, 11 + lv * 3), ...(lay.rare ? [lay.rare] : [])].map(o => this.settle({ ...o })); this.hazards = lay.hazards.map((o, i) => ({ ...o, x0: o.x, y: 0, dir: i % 2 ? 1 : -1, hazard: true, p: i * 1.9 }));
    this.squid = lay.squid ? new Squid(lay.squid.x, lay.squid.y) : null; this.reef = new Reef(beach, lay.animals, lv); this.mates.all.clear(); this.news = 0; this.fresh = [];
    Object.assign(this, { x: S.boat + 92, y: 70, a: .7, vx: 0, vy: 0, kick: 0, knife: 0, air: 1, time: 0, deepest: 0, over: 0, hurt: 0, fx: [], rising: [], loot: [], away: [], bubbles: [], breath: 1, cam: { x: S.boat + 92, y: 160 }, go: null, finger: null, aim: null, told: {}, shake: 0, ink: null, cutting: null, tangled: 0, flash: 0, stung: 0 }); this.keys = {};
    this.el.hidden = false; this.$('#diveEnd').hidden = true; this.$('#cut').hidden = true; const log = this.el.querySelector('#log'); if (log) log.hidden = true; this.fit(); this.count(); this.G.radio.under(true); this.say('Hold a finger where you want to swim. Follow the bubbles.', 5000); this.hint = 7;
  }
  settle(o) { const f = FINDS[o.kind], fl = bed(this.beach, o.x), rest = f.move === 'rest', d = f.deep[0] + o.at * (f.deep[1] - f.deep[0]); o.x0 = o.x; o.y0 = o.y = rest ? fl - f.size * 7 : f.home === 'anemone' ? fl - 46 : Math.min(fl * d, fl - f.size * 9 - 12); o.dir = Math.cos(o.go) < 0 ? -1 : 1; return o; }
  close() { this.el.hidden = true; this.G.shared.tellNow({ k: 'swim', out: 1 }); this.G.radio.under(false); }
  fit() { if (!this.open) return; const d = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.round(size.w * d); this.cv.height = Math.round(size.h * d); this.k = Math.min(this.cv.width, this.cv.height) / SHOW; this.d = d; }
  toSea(px, py) { return { x: (px * this.d - this.cv.width / 2) / this.k + this.cam.x, y: (py * this.d - this.cv.height / 2) / this.k + this.cam.y }; }
  toCut(px, py) { return inView(view(this.cv.width, this.cv.height), px * this.d, py * this.d); }
  say(t, ms = 2600) { const f = this.$('#diveSay'); f.innerHTML = t; f.hidden = !t; clearTimeout(this.quiet); if (t) this.quiet = setTimeout(() => { f.hidden = true; }, ms); }
  count() { this.$('[data-d=log]').innerHTML = face(this.beach || this.G.beach); }
  get score() { return this.record.now ? tally(this.lay, this.record.now).score + this.news * POINTS.species : this.last?.score || 0; }

  // A finger on the water. In the cutting view it leads the knife. Held on an animal it takes a photo. Otherwise the diver swims there.
  press(x, y) {
    if (this.over || this.still || this.tangled > 0) return; if (this.cutting) { const p = this.toCut(x, y); if (Math.hypot(p.x, p.y) > 80) this.leave(); else this.cutting.press(p); return; }
    this.go = null; this.pressed = performance.now(); this.finger = [x, y]; const p = this.toSea(x, y), o = this.subjects().filter(o => far(o, p) < 26 + (FINDS[o.what].size || 1) * 9).sort((a, b) => far(a, p) - far(b, p))[0]; this.aim = o && far(o, this) < SEES + FINDS[o.what].size * 10 ? { o, t: 0, x, y } : null;
  }
  drag(x, y) { if (this.cutting) { this.cutting.move(this.toCut(x, y)); return; } if (!this.finger) return; if (this.aim && Math.hypot(x - this.aim.x, y - this.aim.y) > STEADY) this.aim = null; this.finger = [x, y]; }
  lift(up) { if (this.cutting) this.cutting.lift(); if (this.finger && up && performance.now() - this.pressed < 260) this.go = this.toSea(...this.finger); this.finger = this.aim = null; } // a tap: swim there
  // What can be photographed. Once each on a dive.
  subjects() { const n = this.record.now?.notes || []; return [...this.wild.map(o => { o.what = o.kind; o.note = o.id; return o; }), ...this.hazards.map(o => { o.what = o.kind; o.note = o.id; return o; }), ...this.away.map(o => { o.what = o.kind; return o; }), ...this.gear.filter(o => o.trapped).map(o => ({ x: o.x, y: o.y - 34, what: o.animal, note: o.id + '~', of: o }))].filter(o => !n.includes(o.note)); }
  photo(o) { const f = FINDS[o.what], first = !known(o.what); this.record.note(o.note, o.what, this.secs); if (first) { this.news++; this.fresh.push(o.what); } this.flash = 1; this.sound.shutter(); if (first || f.rare > 1) this.sound.find(f.rare); this.count(); this.say(first ? `${f.name}  +${POINTS.species}` : f.name); }

  lose() { this.air = Math.max(0, this.air - HIT); this.hurt = 1; this.shake = .4; this.leave(); this.aim = null; }
  leave() { this.cutting = null; }
  up(why) { if (this.over) return; this.over = .001; this.leave(); this.tangled = 0; this.finger = this.go = this.aim = null; if (why) this.say(why, 3000); if (this.squid?.mood === 'hold') this.squid.leave(); }
  end() {
    this.over = 9; this.say(''); this.G.shared.tellNow({ k: 'swim', out: 1 }); const n = this.record.now, t = tally(this.lay, n), score = this.score, best = this.record.best; this.last = { score }; this.record.end(this.secs, score); this.$('#diveEnd h2').innerHTML = `★ ${score.toLocaleString('en')}${score > best && best ? ' <small>Record!</small>' : ''}`;
    this.$('#diveEnd dl').innerHTML = line('lift', 'Gear sent up', `${n.gear.length} of ${this.gear.length}, ${t.kg} kg`) + line('fish', 'Animals freed', t.freed) + (t.hurt ? line('', 'Animals hurt', t.hurt) : '') + line('camera', 'New photos', this.news) + line('people', 'Cleared here by everybody', `${(this.record.kg(this.beach) + (n.id ? t.kg : 0)).toLocaleString('en')} kg`) + (best ? line('trophy', 'Record', Math.max(best, score).toLocaleString('en')) : ''); this.$('#diveEnd').hidden = false; this.$('#cut').hidden = true;
  }
  // What the button is for just now.
  get task() {
    const q = this.squid; if (this.over || this.tangled > 0) return null; if (q && (q.mood === 'hold' || q.mood === 'hunt' && far(q, this) < 260)) return { q, icon: 'knife', text: q.mood === 'hold' ? 'Cut free' : 'Knife' }; if (this.cutting) return { back: true, icon: 'back', text: 'Back' };
    let best = null, d = REACH; for (const o of this.gear) { const l = Math.hypot(o.x - this.x, o.y - 30 - this.y); if (!o.gone && l < d) { d = l; best = o; } } return best && (best.done >= GEAR[best.kind].cuts ? { o: best, icon: 'lift', text: 'Send it up' } : { o: best, icon: 'knife', text: `Cut the ${GEAR[best.kind].name.toLowerCase()}` });
  }
  act() {
    const t = this.task; if (!t || this.still) return; if (t.back) { this.leave(); return; }
    if (t.q) { this.knife = 1; this.sound.cut(); if (t.q.cut(this)) { this.ink = { x: t.q.x, y: t.q.y, age: 0 }; this.shake = .4; if (!this.record.now.notes.includes('q0')) { this.record.note('q0', 'squid', this.secs); this.count(); } this.say('It flees!'); } return; }
    const o = t.o; this.go = this.finger = this.aim = null; if (t.icon === 'knife') { this.cutting = new Cut(o, this.beach === 'zonte' ? 7.5 : 2.5); if (!this.told.cut) { this.told.cut = true; this.say('Trace the line slowly', 3400); } return; }
    o.gone = true; this.rising.push({ kind: o.kind, x: o.x, y: o.y, turn: o.turn, full: 0, v: 0 }); this.record.raised(o.id, o.slips, this.secs); this.G.shared.tellNow(this.mates.say(Date.now(), this, true)); this.sound.air(); this.sound.find(0); this.say(`${GEAR[o.kind].kg} kg on its way up  +${GEAR[o.kind].kg * POINTS.kg}`); if (o.under) this.loot.push({ id: o.id, kind: o.under, x: o.x, y: o.y - 5, a: Math.sin(o.turn) * .6, age: 0 });
  }
  // The last line is cut: whatever was caught swims off.
  loose(o) {
    this.leave(); if (!o.trapped) { this.say('Now send it up'); return; } o.trapped = false; const f = FINDS[o.animal], ridley = o.animal === 'ridley'; this.away.push({ kind: o.animal, note: o.id + '~', x: o.x, y: o.y - 36, dir: o.x < this.x ? -1 : 1, age: 0, slow: ridley ? .7 : 1 });
    if (ridley && !o.slips) this.free = o.id; if (o.slips) { this.say(`${f.name} hurt −${-POINTS.hurt}`); this.sound.low(); } else { this.say(`${f.name} free +${POINTS.freed}`); this.sound.find(1); }
  }
  frame(dt, S) { const w = size.w * this.d; if (Math.abs(this.cv.width - w) > 2) this.fit(); if (!this.still && this.over < 5) this.move(dt, S); paint(this, S, this.still ? 0 : dt); }
  move(dt, S) {
    const q = this.squid, held = q?.mood === 'hold', K = this.keys, fl = x => bed(this.beach, x), T = S.now; let tx = 0, ty = 0; if (!this.over) this.time += dt; this.tangled = Math.max(0, this.tangled - dt); this.flash = Math.max(0, this.flash - dt * 2.4); this.stung = Math.max(0, this.stung - dt);
    if (this.over) { this.over += dt; ty = -1.5; if (this.over > 2.6) { this.end(); return; } }
    else if (!held && !this.tangled && !this.cutting) {
      const kx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ky = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0), to = this.finger ? this.toSea(...this.finger) : this.go; if (this.aim) { const a = this.aim, d = far(a.o, this); this.a += (Math.cos(Math.atan2(a.o.y - this.y, a.o.x - this.x)) < 0 ? Math.PI - this.a : -this.a) * Math.min(1, dt * 4); a.t += dt; if (d > SEES + 90) this.aim = null; else if (a.t >= AIM) { this.photo(a.o); this.aim = null; this.finger = null; } }
      else if (kx || ky) { const l = Math.hypot(kx, ky); tx = kx / l; ty = ky / l; this.go = null; } else if (to) { const dx = to.x - this.x, dy = to.y - this.y, l = Math.hypot(dx, dy); if (l > 12) { const v = Math.min(this.finger ? 1 : .5, l / 170); tx = dx / l * v; ty = dy / l * v; } else this.go = null; } // the farther the finger, the faster, and the more air it costs
    }
    const e = 1 - Math.exp(-dt * 3.2), surge = this.beach === 'zonte' && !this.over ? Math.sin(T * .00125) * 58 * clamp(this.y / 200) * (this.cutting ? .15 : 1) : 0; this.vx += (tx * TOP - this.vx) * e; this.vy += (ty * TOP - this.vy) * e; if (held) { this.vx *= 1 - e; this.vy = 10; } this.x = clamp(this.x + (this.vx + surge) * dt, 60, this.sea.long - 60); this.surge = surge; this.y = clamp(this.y + this.vy * dt, this.over ? -40 : 14, fl(this.x) - 20);
    const v = Math.hypot(this.vx, this.vy), turn = (w, s) => { this.a += Math.atan2(Math.sin(w - this.a), Math.cos(w - this.a)) * Math.min(1, dt * s); }; if (v > 14) turn(Math.atan2(this.vy, this.vx), 6); else if (!this.aim) turn(Math.cos(this.a) < 0 ? Math.PI : 0, 1.6);
    this.kick += dt * (2 + v * .055); this.knife = Math.max(0, this.knife - dt * 4); this.hurt = Math.max(0, this.hurt - dt * 1.2); this.shake = Math.max(0, this.shake - dt); this.deepest = Math.max(this.deepest, this.y); this.fast = Math.hypot(tx, ty) > .55;
    if (!this.over) { this.air -= dt * use(Math.hypot(tx, ty) * TOP) / LASTS; for (const w of WARN) if (this.air <= w && !this.told[w]) { this.told[w] = true; if (this.air > 0) { this.say(`Only ${Math.round(w * 100)}% air left`); this.sound.low(); } } if (this.air <= 0) { this.air = 0; this.up('Out of air'); } else if (this.y < 22 && this.deepest > 200) this.up(''); }
    if (this.cutting) { const o = this.cutting.o, r = this.cutting.step(dt); if (r === 'slip' || r === 'tangled') { this.hurt = .5; this.sound.sting(); if (r === 'tangled') { this.tangled = TANGLED; this.leave(); this.say(`Tangled! ${TANGLED} seconds`, TANGLED * 1000); } else this.say('The knife slipped. Slower!'); } else if (r === 'cut') this.sound.cut(); else if (r === 'free') { this.sound.cut(); this.loose(o); } }
    if ((this.breath -= dt) < 0) { this.breath = held ? 1.4 : this.fast ? 2.1 : 3.9; const n = held ? 14 : 8; for (let i = 0; i < n; i++) this.bubbles.push({ x: this.x + Math.cos(this.a) * 26 + Math.random() * 8, y: this.y - 4 - Math.random() * 12, r: 1.6 + Math.random() * 4, p: Math.random() * 6 }); if (S.music || this.G.sound.want) this.sound.breath(); }
    for (const o of this.gear) if (!o.gone && Math.abs(o.x - this.x) < 520 && Math.random() < dt * (o.trapped ? 4.5 : 2)) this.bubbles.push({ x: o.x + (Math.random() - .5) * 40, y: o.y - 50, r: 1.4 + Math.random() * 3, p: Math.random() * 6 }); // gear gives itself away
    for (const b of this.bubbles) { b.y -= (46 + b.r * 9) * dt; b.x += (Math.sin(T * .004 + b.p) * 14 + surge * .6) * dt; b.r += dt * .35; } this.bubbles = this.bubbles.filter(b => b.y > 2).slice(-160);
    this.mates.step(dt, this.beach, (x, y) => this.bubbles.push({ x, y, r: 1.2 + Math.random() * 2, p: Math.random() * 6 })); const here = !this.over && this.G.isLive && this.mates.say(Date.now(), this); if (here) this.G.shared.tellNow(here);
    this.life(dt, S); if (q && !this.over) this.hunt(dt, q);
    const w = this.cv.width / this.k / 2, h = this.cv.height / this.k / 2, c = this.cam, z = Math.min(1, dt * 3); c.x += (this.x + this.vx * .42 - c.x) * z; c.y += (this.y + this.vy * .3 - c.y) * z; c.x = clamp(c.x, w, this.sea.long - w); let deep = 0; for (let i = -4; i <= 4; i++) deep = Math.max(deep, fl(c.x + w * i / 4)); c.y = Math.max(h - 90, Math.min(c.y, Math.max(h - 90, deep + 90 - h)));
    if (this.hint > 0 && (this.hint -= dt) <= 0 && !this.cutting && !this.over) this.say('Hold a finger still on an animal to photograph it.', 4500);
    const t = this.task, b = this.$('#cut'); b.hidden = !t; if (t) put(b, t.icon, t.text); b.classList.toggle('now', !!t?.q); this.el.classList.toggle('cutting', !!this.cutting);
  }
  life(dt, S) {
    const T = S.now, fl = x => bed(this.beach, x);
    for (const o of this.wild) {
      const f = FINDS[o.kind], near = far(o, this) < 80 + f.size * 8, calm = this.aim?.o === o; if (f.move === 'swim') { const shy = near && this.fast && f.size < 4 && !calm, v = (f.size > 4 ? 26 : 20) * (o.fast = Math.max(1, (o.fast || 1) - dt * .5, shy ? 3.4 : 1)); if (shy && !o.fled) { o.fled = true; o.dir = o.x < this.x ? -1 : 1; } if (!near) o.fled = false; o.x += o.dir * v * dt * (calm ? .3 : 1); if (Math.abs(o.x - o.x0) > o.roam && !near) o.dir = o.x > o.x0 ? -1 : 1; o.y = Math.min(o.y0 + Math.sin(T * .0007 + o.go) * 14, fl(o.x) - f.size * 9 - 6); }
      else if (f.move === 'float') { o.x = o.x0 + Math.sin(T * .001 + o.go) * 16; o.y = o.y0 + Math.sin(T * .0016 + o.go) * 6; }
    }
    for (const o of this.hazards) { const f = FINDS[o.kind], ray = o.kind === 'stingray', going = ray && Math.sin(T * .0004 + o.p) > .1; if (going) { o.x += o.dir * 34 * dt; if (Math.abs(o.x - o.x0) > 130) o.dir = o.x > o.x0 ? -1 : 1; } o.up = (o.up || 0) + ((going ? 26 : 0) - (o.up || 0)) * Math.min(1, dt * 2); o.y = fl(o.x) - f.size * 6 - o.up; if (this.over || this.stung || this.cutting) continue; const l = far(o, this); if (l < (ray ? 40 : 34)) { this.stung = STING; this.lose(); this.sound.sting(); this.vx = (this.x - o.x) / (l || 1) * 240; this.vy = -190; this.go = this.finger = null; this.say(`${f.name}! −10% air`); } }
    for (const o of this.away) { o.age += dt; o.x += o.dir * (30 + o.age * 34) * o.slow * dt; o.y -= (12 + o.age * 10) * dt; } if (this.free && !this.record.now?.notes.includes(this.free + '!') && !this.gear.some(g => g.id === this.free && !g.gone)) { this.record.note(this.free + '!', 'freed', this.secs); this.free = null; } // a turtle counts once its net has gone up
    this.away = this.away.filter(o => o.age < 9); for (const o of this.rising) { o.full = Math.min(1, o.full + dt * .9); if (o.full > .75) { o.v = Math.min(210, o.v + 90 * dt); o.y -= o.v * dt; if (Math.random() < dt * 14) this.bubbles.push({ x: o.x + (Math.random() - .5) * 30, y: o.y - 30, r: 2 + Math.random() * 3, p: Math.random() * 6 }); } } this.rising = this.rising.filter(o => o.y > -60);
    for (const o of this.loot) { o.age += dt; if (!this.over && o.age > .6 && far(o, this) < NEAR) { o.gone = true; const f = FINDS[o.kind]; this.fx.push({ kind: o.kind, x: o.x, y: o.y, age: 0 }); this.record.note(o.id, o.kind, this.secs); this.sound.find(f.rare); this.say(tell(f)); } } this.loot = this.loot.filter(o => !o.gone);
    this.fx = this.fx.filter(f => (f.age += dt * 1.1) < 1); if (this.ink && (this.ink.age += dt / 5) > 1) this.ink = null;
  }
  hunt(dt, q) {
    const news = q.update(dt, this); if (!news) return; if (news === 'watch') { this.sound.growl(); this.shake = .5; this.say('Something is watching you', 3400); } else if (news === 'hunt') { this.sound.growl(); this.shake = .6; this.say('Giant squid! Get away', 3600); } else if (news === 'hold') { this.sound.growl(); this.lose(); this.shake = .8; this.go = this.finger = null; this.say('Cut yourself free', 4000); } else if (news === 'tired') { this.ink = { x: q.x, y: q.y, age: 0 }; this.say('It lets you go'); }
  }
}

