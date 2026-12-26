// The part of Finds where they are sold. The rules are on the server (server/market.js); this only shows them and asks.
import { icon } from '../build/icons.js';
const many = (n, one) => `${n.toLocaleString('en')} ${n === 1 ? one : one + 's'}`, WHY = { closed: 'Not open yet.', none: 'Nothing to sell.', little: 'Not enough yet.', week: 'You have had this week\'s payout.', net: 'Too many payouts from your network this week.', line: 'No connection. Try again later.', slow: 'Slow down a little.' };
export class Shop {
  // took(find): sats that are ready to be collected.
  constructor(el, G, took) {
    Object.assign(this, { el, G }); this.m = null; this.sure = ''; this.said = '';
    el.addEventListener('click', async e => {
      const a = e.target.closest('button[data-s]')?.dataset.s; if (!a || this.busy) return; this.said = ''; if (a === 'no') { this.sure = ''; this.draw(); return; } if ((a === 'all' || a === 'spare') && this.sure !== a) { this.sure = a; this.draw(); return; }
      this.busy = true; const r = await G.shared.ask(...a === 'cash' ? ['cash'] : ['sell', { keep: a === 'spare' }]); this.busy = false; this.sure = ''; if (r.market) this.m = r.market; if (r.sats) G.shared.sats = r.sats; if (r.me) G.account.learn(r.me); this.said = r.no ? WHY[r.no] || 'That did not work.' : r.sold ? `Sold for ${many(r.sold, 'point')}.` : ''; this.draw(); if (r.find) took(r.find);
    });
  }
  opened() { this.sure = this.said = ''; this.draw(); }
  show(m) { this.m = m; if (!this.busy) this.draw(); }
  draw() {
    const m = this.m; if (!m?.open || !this.G.account.in) { this.el.innerHTML = this.G.shared.sats.open && !this.G.account.in ? '<p class="fine">Sign in before you pick things up, and you can sell them for sats.</p>' : ''; return; }
    const days = Math.max(1, Math.ceil((m.ends - Date.now() - this.G.shared.off) / 864e5)), b = (a, t, c = '') => `<button type="button" data-s="${a}"${c && ` class="${c}"`}>${t}</button>`, some = m.spare.n && m.spare.n < m.all.n, l = this.sure && m[this.sure];
    this.el.innerHTML = `<h3>Sell your finds</h3>${l ? `<p>Sell ${many(l.n, 'find')} for ${many(l.points, 'point')}? They leave your bag.</p><div class="acts">${b(this.sure, 'Sell', 'go')}${b('no', 'Keep them')}</div>` : m.all.n ? `<p>${many(m.all.n, 'find')} worth ${many(m.all.points, 'point')}.</p><div class="acts">${b('all', 'Sell all')}${some ? b('spare', 'Keep one of each') : ''}</div>` : '<p>Nothing to sell yet. Rare finds and rubbish bring the most.</p>'}
      ${m.points ? `<p>You have ${many(m.points, 'point')} of ${m.total.toLocaleString('en')} this week: about <b>${many(m.about, 'sat')}</b>.</p>` : ''}<p class="fine">${many(m.pot, 'sat')} shared out by points in ${many(days, 'day')}.</p>
      ${m.purse ? m.purse >= m.least && !m.wait ? b('cash', `${icon('wallet')} Take your ${many(m.purse, 'sat')}`, 'go pay') : `<p>In your purse: <b>${many(m.purse, 'sat')}</b>. ${m.wait ? 'One payout a week.' : `You can take them from ${m.least}.`}</p>` : ''}<p class="said" role="status">${this.said}</p>`;
  }
}
