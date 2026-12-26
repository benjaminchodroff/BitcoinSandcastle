// The sheet behind the castle's name: its name, a Polaroid, and castle files in and out.
import { cleanName, NAME_MAX, toText, fromText, fileName, FILE_MAX } from './file.js';
import { icon, pic } from './icons.js';
import { accountRow } from '../ui/signin.js';
import { polaroid } from './photo.js';
import { asides, putBack } from './store.js';
const give = (blob, name) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
export function extras(yard, root) {
  const el = document.createElement('div'); el.id = 'more'; el.className = 'panel'; el.hidden = true;
  el.innerHTML = `<button class="x" data-more="close" aria-label="Close">×</button><h2 id="moreTitle"></h2>
  <form><label for="castleName">Name</label><input id="castleName" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Letters and numbers"></form>
  <div class="btns"><button data-more="photo" class="ic" ${pic('camera', 'Photo')}</button><button data-more="export" class="ic" ${pic('out', 'Export')}</button><button data-more="import" class="ic" ${pic('in', 'Import')}</button><button data-more="again" class="ic" ${pic('kept', 'My kept castle')}</button></div><p id="moreNote" role="status"></p><div id="castleAcc"></div><input id="castleFile" type="file" accept=".json,.sandcastle,application/json" hidden>`;
  const shot = document.createElement('div'); shot.id = 'photo'; shot.hidden = true; shot.innerHTML = `<img alt="Photo of your castle"><div class="btns"><button data-more="download" class="ic" ${pic('out', 'Download')}</button><button data-more="share" class="ic" ${pic('share', 'Share')}</button><button data-more="back" class="ic" ${pic('close', 'Close')}</button></div>`; root.append(el, shot);
  const $ = q => root.querySelector(q); accountRow($('#castleAcc'), yard.G, 'Sign in to go on building in any browser.'); const input = $('#castleName'), say = t => { $('#moreNote').innerHTML = t; }; let blob = null, link = '';
  const act = {
    close() { el.hidden = true; input.blur(); }, back() { shot.hidden = true; URL.revokeObjectURL(link); $('#photo img').removeAttribute('src'); blob = null; },
    async photo() { act.close(); const cv = polaroid(yard, yard.G.S); blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob || !yard.open) return; link = URL.createObjectURL(blob); $('#photo img').src = link; const f = new File([blob], fileName(yard.name, '.png'), { type: 'image/png' }); $('[data-more=share]').hidden = !navigator.canShare?.({ files: [f] }); shot.hidden = false; },
    download() { give(blob, fileName(yard.name, '.png')); }, share() { navigator.share({ files: [new File([blob], fileName(yard.name, '.png'), { type: 'image/png' })] }).catch(() => {}); }, // closing the share sheet is not an error
    export() { const s = yard.before || yard.sand; if (!s.built()) { say('There is nothing to export yet.'); return; } give(new Blob([toText(s, yard.name)], { type: 'application/json' }), fileName(yard.name, '.sandcastle.json')); say('Exported.'); },
    async again() { if (!await sure()) return; const d = putBack(yard.plot.zone); if (!d || !yard.adopt(d.sand, d.name)) { say('This castle needs a newer version of the game.'); return; } d.done(); act.close(); },
    import() { $('#castleFile').value = ''; $('#castleFile').click(); },
  };
  // Another castle is about to take the place of this one.
  const sure = async () => { const p = yard.plot; return !(yard.before || yard.sand).built() || await yard.p.ask('This will replace everything you have built here.', 'Replace it', 'Keep it') && yard.plot === p; };
  $('#castleFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { if (f.size > FILE_MAX) throw new Error('The file is too big.'); const { sand, name } = fromText(await f.text(), yard.plot.zone); if (!await sure()) return; if (!yard.adopt(sand, name)) return; act.close(); } catch (err) { $('#moreNote').textContent = err.message; } };
  input.oninput = () => { yard.rename(cleanName(input.value)); }; input.onblur = () => { input.value = yard.name; }; el.querySelector('form').onsubmit = e => { e.preventDefault(); act.close(); };
  root.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (b) act[b.dataset.more](); });
  return { open() { $('#moreTitle').textContent = yard.label0(); input.value = yard.name; input.disabled = !yard.mine(); $('[data-more=import]').hidden = !yard.mine(); $('[data-more=export]').hidden = yard.other; $('[data-more=again]').hidden = !yard.mine() || !asides().length; say(''); el.hidden = false; }, photo: act.photo, close() { act.close(); if (!shot.hidden) act.back(); } };
}
