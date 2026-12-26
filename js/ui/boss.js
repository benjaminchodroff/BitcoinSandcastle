// For the owner of the beach alone: taking things down. The server checks who asks; hiding the button is only tidiness.
import { put } from '../build/icons.js';
import { PLOTS } from '../scene/layout.js';
const NAMES = { wet: 'Surf', semi: 'Beach', path: 'Path', powder: 'Villa' };
// What can be taken down here: { p, name, down, back }, or null.
export function takes(id, G) {
  const S = G.shared; if (!S.boss || !S.online) return null; if (id === 'ad') { const d = G.ad.d; return G.ad.taken ? { p: 'ad', name: d.name ? `The board: ${d.name}` : 'The board', down: d.ver || d.name || d.link ? ['Take the picture down', 'It stays rented, and the renter can put up something else.'] : null, back: ['End the rental', 'The board is free for others at once.'] } : null; }
  const [k, zone, n] = String(id).split(':'), plot = k === 'plot' && PLOTS.find(p => p.zone === zone && p.n === +n); if (!plot) return null; const d = S.get(plot), it = `${NAMES[zone]} #${n}`, own = zone === 'powder' ? S.villa(plot) : zone === 'semi' ? S.rented(plot) : null; if (!d && !own || (own || d).mine) return null;
  return { p: `${zone}:${n}`, name: d?.n ? `${it}: ${d.n}` : it, down: d ? ['Take the castle down', own ? `They keep ${it} and can build again.` : 'Its builder keeps a copy on the phone.'] : null, back: own ? [`Take ${it} back`, own.bid ? 'It goes to the bidder at once.' : 'It is free for others at once.'] : null };
}
export function button(b, id, G) { const t = takes(id, G); b.hidden = !t; if (t) b.onclick = () => { G.ui.hide(); sheet(t, G); }; }
function sheet(t, G) {
  document.getElementById('boss')?.remove(); const el = document.createElement('section'); el.id = 'boss'; el.className = 'panel'; el.setAttribute('role', 'dialog'); el.innerHTML = `<button class="x" aria-label="Close">×</button><h2>Take down</h2><p class="what"></p><div class="ways"></div><p>No sats go back.</p><p class="said" role="status"></p>`; el.querySelector('.what').textContent = t.name; document.body.append(el); el.querySelector('.x').onclick = () => el.remove();
  for (const [way, all] of [[t.down, false], [t.back, true]]) if (way) { const b = document.createElement('button'), p = document.createElement('p'); b.className = 'go'; b.dataset.b = all ? 'back' : 'down'; put(b, all ? 'leave' : 'close', way[0]); p.textContent = way[1]; b.onclick = async () => { b.disabled = true; const r = await G.shared.ask('down', { p: t.p, all }); b.disabled = false; el.querySelector('.said').textContent = r.ok ? 'Done.' : r.no === 'gone' ? 'It is gone already.' : 'That did not work. Try again.'; if (r.ok) el.querySelector('.ways').remove(); }; el.querySelector('.ways').append(b, p); }
}
