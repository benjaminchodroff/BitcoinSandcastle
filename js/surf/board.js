// High scores: the best on this phone, and the board that everybody shares. A name is needed to be on it; an account is not.
import { pic, icon } from '../build/icons.js';
import { cleanName } from '../build/file.js';
import { accountRow } from '../ui/signin.js';
import { NAME } from './ride.js';
const KEY = 'surf60', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }; // of rides since surfing lasts one minute. Older ones, from longer sessions, stay under 'surf'
export const best = read, keep = b => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* private mode */ } };
export const nameOf = () => { try { return localStorage.getItem('surfer') || ''; } catch { return ''; } };
export const records = (b = best()) => b.score ? `High score <b>${b.score.toLocaleString('en')}</b> · Longest ride <b>${b.up || 0} s</b>` : '';
const WHY = { taken: 'That name belongs to a player who has signed in. Choose another one.', often: 'Too many new names from here today.', line: 'No connection. Try again later.', bad: 'That did not work.', slow: 'Slow down a little.' };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nice = s => [...cleanName(s)].slice(0, NAME).join('').trim();
export class Board {
  constructor(root, G, done) {
    this.G = G; const el = this.el = document.createElement('div'); el.id = 'surfBoard'; el.className = 'panel'; el.hidden = true;
    el.innerHTML = `<h2>Top 10</h2><ol></ol><p class="mine"></p><form><label for="surfName">Your name on the board</label><div><input id="surfName" maxlength="${NAME}" autocomplete="nickname" enterkeyhint="done" placeholder="Any name"><button class="go" ${pic('done', 'Save')}</button></div><p class="said" role="status"></p></form><div id="surfAcc"></div><div class="btns"><button type="button" data-b="back" ${pic('back', 'Back')}</button></div>`; root.append(el);
    this.$ = q => el.querySelector(q); this.$('[data-b=back]').onclick = () => { el.hidden = true; done(); }; accountRow(this.$('#surfAcc'), G, 'Sign in for a green tick. Then nobody else can use your name.');
    this.$('form').onsubmit = async e => { e.preventDefault(); const n = nice(this.$('#surfName').value), was = nameOf(); try { localStorage.setItem('surfer', n); } catch { /* private mode */ } this.$('#surfName').value = n; this.$('#surfName').blur(); this.say(''); const r = await this.send(n, was); if (r?.no) { if (r.no === 'taken') try { localStorage.setItem('surfer', was); } catch { /* private mode */ } this.say(WHY[r.no] || WHY.bad); } else this.say(!n ? 'You are off the board.' : r ? 'Saved.' : 'Saved. Surf once, and you are on the board.'); };
    G.account.hear(() => { if (G.account.in && !this.was && nameOf()) this.send(); this.was = G.account.in; });
  }
  // Your own best, and the record of everybody, in a line or two. Asks the server for the record if it is not known yet.
  top(el, mine = best()) {
    const show = () => { const t = this.last?.top[0]; el.innerHTML = [records(mine), t ? `All-time record <b>${t.s.toLocaleString('en')}</b> by ${t.me ? 'you' : esc(t.n)}` : ''].filter(Boolean).join('<br>'); }; show(); if (!this.last || Date.now() - (this.asked || 0) > 6e4) { this.asked = Date.now(); this.G.shared.ask('board').then(r => { if (!r.no) { this.last = r; show(); } }); }
  }
  say(t) { this.$('.said').textContent = t; }
  // Puts our name to what the server has counted for us, or takes it off.
  async send(name = nameOf(), was = name) { if (!name && !was) return null; const r = await this.G.shared.ask('score', { name }); if (!r.no) { this.last = r; this.draw(); } return r.no || r.rank || !name ? r : null; }
  // Sends a minute of surfing. The server rides it again and counts the points itself: see tape.js.
  async prove(run, rides) { if (!run) return { no: 'line' }; const r = await this.G.shared.ask('rode', { run, rides, name: nameOf() }); if (r.top) { this.last = r; this.draw(); } return r; }
  async open() { this.el.hidden = false; this.say(''); this.$('#surfName').value = nameOf(); this.draw(); const r = nameOf() && await this.send() || await this.G.shared.ask('board'); if (r && !r.no) { this.last = r; this.draw(); } else if (r?.no === 'taken') this.say(WHY.taken); else if (!this.last) this.$('ol').innerHTML = `<li class="none">${WHY.line}</li>`; }
  draw() {
    const r = this.last; if (!r) { this.$('ol').innerHTML = '<li class="none">Looking…</li>'; this.$('.mine').textContent = ''; return; }
    this.$('ol').innerHTML = r.top.map((d, i) => `<li${d.me ? ' class="me"' : ''}><i>${i + 1}</i><span>${esc(d.n)}${d.ok ? `<b class="ok" title="Signed in">${icon('done')}</b>` : ''}</span><b>${d.s.toLocaleString('en')}</b></li>`).join('') || '<li class="none">Nobody yet. Be the first.</li>';
    this.$('.mine').textContent = r.rank > r.top.length ? `You are number ${r.rank.toLocaleString('en')} of ${r.all.toLocaleString('en')}, with ${r.me.s.toLocaleString('en')}.` : '';
  }
}
