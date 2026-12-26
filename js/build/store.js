// The castles on this phone, and those on the shared beach. All plots are shared once the server has answered.
import { Sand, FORMAT, N, GROUND } from './sand.js';
import { PLOTS } from '../scene/layout.js';
import { cleanName } from './file.js';
import { due, trample, hitsBy, CLEAR } from './free.js';
import { gone } from './flood.js';
let shared = null; export const join = s => { shared = s; };
const on = p => !!shared?.on(p), rentedOut = p => { const r = shared.rented(p); return !!r && !r.mine; };
const key = p => `castle:${p.zone}:${p.n}`;
const lost = p => `lost:${p.zone}:${p.n}`;
const raw = p => { try { return localStorage.getItem(key(p)); } catch { return null; } };
// Times are always real time, even while the clock is being moved for testing. Returns false if the phone would not keep it.
// done: when it was finished, on the free plots. name: what its builder calls it. Our own castles are always kept on the phone too.
export function save(p, s, done, name) { const empty = !s.built(), text = empty ? '' : s.save(), t = Date.now(); let ok = true; try { if (empty) localStorage.removeItem(key(p)); else localStorage.setItem(key(p), JSON.stringify({ s: text, t, f: done || undefined, n: name || undefined })); } catch { ok = false; } if (on(p)) shared.put(p, text || s.save(), { done, name, t, empty }); return ok; }
export function onPhone(p, s, name) { try { if (s.built()) localStorage.setItem(key(p), JSON.stringify({ s: s.save(), t: Date.now(), n: name || undefined })); } catch { /* full */ } }
// What is on a plot, without building the sand. other: it is somebody else's.
export function peek(p) {
  if (on(p)) { const d = shared.get(p); return d && { s: d.s, t: d.t, f: d.f, name: cleanName(d.n), other: !d.mine }; }
  const text = raw(p); if (!text) return null; try { const d = JSON.parse(text); return { s: d.s, t: d.t || 0, f: d.f || 0, name: cleanName(d.n), text }; } catch { return { t: 0, f: 0, name: '' }; }
}
// null: nothing there. locked: there is a castle, but this version cannot open it, so it must be left alone.
export function load(p) {
  const d = peek(p); if (!d) return null;
  try { const sand = Sand.load(d.s, p.zone); if (d.text && d.s[0] !== FORMAT) try { const k = `v${d.s[0]}:${key(p)}`; if (!localStorage.getItem(k)) localStorage.setItem(k, d.text); } catch { /* no room for a spare */ } return { sand, t: d.t, f: d.f, name: d.name, other: d.other }; } // keep the original of anything we upgrade
  catch { return { locked: true, t: 0, other: d.other }; }
}
// The tide took it. The last one is put aside, so it can be brought back while we test.
export function wash(p) { try { const d = localStorage.getItem(key(p)); if (d) localStorage.setItem(lost(p), d); localStorage.removeItem(key(p)); } catch { /* private */ } shared?.forget(p); }
export function clear(p) { try { localStorage.removeItem(key(p)); } catch { /* private */ } shared?.forget(p); }
export const hasLost = p => { try { return !!localStorage.getItem(lost(p)); } catch { return false; } };
export function rescue(p) { try { const d = JSON.parse(localStorage.getItem(lost(p))); localStorage.removeItem(lost(p)); return d ? Sand.load(d.s, p.zone) : null; } catch { return null; } }
// Every castle still standing now. sand() builds it, which takes a moment; `same` changes only when it would look different.
export function standing(now = Date.now()) { const out = []; for (const p of PLOTS) { const d = peek(p); if (!d || !d.s) continue; if (gone(p, d, now)) { if (load(p).locked) continue; wash(p); continue; } const at = due(p, d), s = (now - at) / 1000; if (s * 1000 > CLEAR) { if (load(p).locked) continue; clear(p); continue; } const n = s > 0 ? hitsBy(s) : 0; out.push({ plot: p, at, same: `${n}:${d.s}`, sand: () => { const k = load(p); return !k || k.locked ? null : n ? trample(k.sand, n) : k.sand; } }); } return out; }

// ---- keeping in step with the shared beach
const open = PLOTS, find = k => open.find(p => `${p.zone}:${p.n}` === k);
// A castle of ours that has no plot any more is never thrown away: it waits here until it is put back.
const ASIDE = 'aside:';
export function aside(p) { try { const text = raw(p); if (!text) return false; localStorage.setItem(`${ASIDE}${p.zone}:${p.n}:${Date.now()}`, text); localStorage.removeItem(key(p)); return true; } catch { return false; } }
export function asides() { try { return Object.keys(localStorage).filter(k => k.startsWith(ASIDE)).sort((a, b) => b.split(':')[3] - a.split(':')[3]); } catch { return []; } }
export function putBack(zone) { for (const k of asides()) try { const d = JSON.parse(localStorage.getItem(k)); return { sand: Sand.load(d.s, zone), name: cleanName(d.n), done: () => localStorage.removeItem(k) }; } catch { /* a newer version made it: leave it */ } return null; }
const sent = p => { try { const d = JSON.parse(raw(p)); if (d && d.s === shared.get(p)?.s) { d.u = 1; localStorage.setItem(key(p), JSON.stringify(d)); } } catch { /* full */ } }; // u: the server has it
// On joining: castles made here while the server was out of reach go up, and those whose plot has gone to somebody else are put aside.
export function meet(now = Date.now()) {
  // The very same castle, of an account we have left, needs no putting aside.
  let kept = 0; for (const p of open) {
    if (!on(p)) continue; if (shared.wait.has(`${p.zone}:${p.n}`)) continue; let d; try { d = JSON.parse(raw(p)); Sand.load(d.s, p.zone); } catch { continue; } const r = shared.get(p);
    if (gone(p, d, now)) { try { localStorage.setItem(lost(p), raw(p)); localStorage.removeItem(key(p)); } catch { /* full */ } continue; } if (now > due(p, d) + CLEAR) { try { localStorage.removeItem(key(p)); } catch { /* private */ } continue; }
    if (r && !r.mine || !r && d.u || rentedOut(p)) { if (r && d.u && r.s === d.s) { try { localStorage.removeItem(key(p)); } catch { /* private */ } } else if (aside(p)) kept++; } else if (!d.u && (!r || !r.f && d.t > r.t)) shared.put(p, d.s, { done: d.f || 0, name: d.n || '', t: d.f || d.t });
  } return kept;
}
// What the server said about one plot. Returns true if a castle of ours was put aside.
export function heard(k, why) { const p = find(k); if (!p) return false; if (why === 'kept') sent(p); if (why === 'over') wash(p); if (why === 'cleared') { try { localStorage.removeItem(key(p)); } catch { /* private */ } return false; } return ['removed', 'taken', 'finished', 'one', 'network', 'closed', 'rented', 'owned', 'signin', 'villa'].includes(why) && aside(p); }
