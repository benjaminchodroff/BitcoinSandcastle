// The board that can be rented: showing what is on it, and the sheet where its renter changes it.
import { ask } from '../pay/pay.js';
import { icon, pic, line } from '../build/icons.js';
import { ART } from '../scene/props.js';
const W = 1200, H = 600, MOST = 390000; // the picture; the most characters the server takes
const WHY = { out: 'Sign in first.', rented: 'You are not renting the board now.', link: 'The link does not look right. It must be a web address.', picture: 'That picture did not work. Try another one.', changes: 'No changes left this month.', line: 'No connection. Try again.', slow: 'Slow down a little.' };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), day = t => new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'long' }), sats = n => `${n.toLocaleString('en')} sats`;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export class Ad {
  constructor(G) {
    this.G = G; this.d = { price: 30000, days: 30 }; const el = this.el = document.createElement('section'); el.id = 'adEdit'; el.className = 'panel'; el.hidden = true;
    el.innerHTML = `<button class="x" aria-label="Close">×</button><h2>Your board</h2><canvas width="${W}" height="${H}" aria-label="Your picture"></canvas><div class="btns"><button type="button" data-ad="pick" ${pic('image', 'Choose a picture')}</button></div><input type="file" accept="image/*" hidden><form><label for="adName">Name</label><input id="adName" maxlength="40" autocomplete="off" placeholder="Who or what is it for?"><label for="adLink">Link</label><input id="adLink" type="text" inputmode="url" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="example.com"><p class="fine"></p><p class="said" role="status"></p><button class="go" ${pic('done', 'Put it up')}</button></form>`; document.body.append(el);
    this.$ = q => el.querySelector(q); this.$('.x').onclick = () => { el.hidden = true; }; this.$('[data-ad=pick]').onclick = () => { this.$('[type=file]').value = ''; this.$('[type=file]').click(); };
    this.$('[type=file]').onchange = e => this.pick(e.target.files[0]); this.$('form').onsubmit = e => { e.preventDefault(); this.save(); };
  }
  get mine() { return !!this.d.mine && this.d.until > this.now(); } get taken() { return this.d.until > this.now(); } now() { return this.G.shared.clock(); }
  // What the server says of the board. The picture is fetched once for each new one.
  hear(d) {
    const off = this.G.shared.off; this.d = { ...d, until: d.until ? d.until - off : 0 }; if (d.ver === this.ver) return; this.ver = d.ver; ART.pic = null; if (!d.ver) return;
    const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { if (this.ver === d.ver) ART.pic = img; }; img.src = `${this.G.shared.url.replace(/^ws/, 'http')}/ad/${d.ver}.jpg`;
  }
  // The card that opens when the board is tapped.
  card() {
    const d = this.d, G = this.G, buy = { icon: 'key', text: this.mine ? 'Renew' : 'Rent', run: () => this.rent() };
    if (!this.taken) return { title: 'Rent Me', body: `<p>Your picture on both beaches, for everybody to see.</p><dl>${line('month', `${d.days} days`, sats(d.price))}${line('image', 'Picture', `${W} × ${H}`)}${line('again', 'Changes', '4 a month')}${line('key', 'You need to sign in, so that you can change it')}</dl>`, pay: buy };
    const shown = `${d.ver ? '<canvas id="adShow" width="600" height="300"></canvas>' : '<p>Rented. The picture is on its way.</p>'}${d.link ? `<p><a href="${esc(d.link)}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(host(d.link))}</a></p>` : ''}<dl>`;
    if (this.mine) return { title: d.name || 'Your board', body: `${shown}${line('key', 'Yours until', day(d.until))}${line('again', 'Changes left', d.left)}${d.renew ? '' : line('clock', 'Can be renewed from', day(d.until - 7 * 864e5))}</dl>`, action: { icon: 'image', text: 'Change', run: () => this.open() }, pay: d.renew ? buy : null };
    return { title: d.name || 'Rent Me', body: `${shown}${line('key', 'Can be rented again from', day(d.until))}</dl>` };
  }
  drawn() { const cv = document.getElementById('adShow'); if (cv && ART.pic) cv.getContext('2d').drawImage(ART.pic, 0, 0, cv.width, cv.height); }
  rent() {
    const G = this.G, go = () => ask({ what: this.mine ? 'Renew the board' : 'Rent the board', note: `${this.d.days} days, on both beaches. A rude or misleading picture is taken down, without a refund.`, sats: this.d.price, soon: G.shared.payable ? '' : 'Not open yet.', ...(G.shared.payable ? { clock: () => Date.now() + G.shared.off, buy: () => G.shared.ask('rent', { p: 'ad' }), look: pay => G.shared.ask('paid', { pay }), paid: () => this.open() } : {}) });
    if (!G.shared.payable) go(); else G.signIn.open({ why: 'Sign in to rent the board. That is how you can change it and renew it later, in any browser.', then: go });
  }
  open() { this.el.hidden = false; this.fresh = null; this.$('#adName').value = this.d.name || ''; this.$('#adLink').value = this.d.link || ''; this.say(''); this.$('.fine').textContent = this.d.left === undefined ? '' : this.d.ver ? `${this.d.left} ${this.d.left === 1 ? 'change' : 'changes'} left. What you change together counts as one.` : ''; const c = this.$('canvas').getContext('2d'); c.fillStyle = '#dfe5e8'; c.fillRect(0, 0, W, H); if (ART.pic) c.drawImage(ART.pic, 0, 0, W, H); }
  say(t) { this.$('.said').textContent = t; }
  // Any picture from the phone: the middle of it is cut to the shape of the board.
  async pick(file) {
    if (!file) return; const url = URL.createObjectURL(file), img = new Image(); img.src = url; try { await img.decode(); } catch { this.say(WHY.picture); return; } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    const cv = this.$('canvas'), c = cv.getContext('2d'), k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    let text = ''; for (const q of [.86, .72, .58, .42, .28]) { text = cv.toDataURL('image/jpeg', q).split(',')[1]; if (text.length <= MOST) break; } this.fresh = text; this.say('');
  }
  async save() {
    const go = this.$('.go'); if (!this.fresh && !this.d.ver) { this.say('Choose a picture first.'); return; } go.disabled = true; this.say('Sending…');
    const r = await this.G.shared.ask('ad', { name: this.$('#adName').value, link: this.$('#adLink').value, ...(this.fresh ? { pic: this.fresh } : {}) }); go.disabled = false; if (r.no) { this.say(WHY[r.no] || 'That did not work.'); return; } this.fresh = null; this.el.hidden = true;
  }
}
