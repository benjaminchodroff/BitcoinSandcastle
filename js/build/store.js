// Castles kept on this phone for now. Later this is the only file that needs to talk to the server.
import { Sand, FORMAT, N, GROUND } from './sand.js';
import { PLOTS, SHORE_LOW, SHORE_HIGH } from '../scene/layout.js';
import { tide } from '../world.js';
import { cleanName } from './file.js';
import { isDry, due, trample, hitsBy, CLEAR } from './free.js';
export const plotLevel = y => (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); // the tide that reaches this row
const key = p => `castle:${p.zone}:${p.n}`;
const lost = p => `lost:${p.zone}:${p.n}`;
// Times are always real time, even while the clock is being moved for testing. Returns false if the phone would not keep it.
// done: when it was finished, on the free plots. name: what its builder calls it.
export function save(p, s, done, name) { try { if (!s.count() && !dug(s)) localStorage.removeItem(key(p)); else localStorage.setItem(key(p), JSON.stringify({ s: s.save(), t: Date.now(), f: done || undefined, n: name || undefined })); return true; } catch { return false; } }
const dug = s => { for (let i = 0; i < N * N * GROUND; i++) if (!s.mat[i]) return true; return false; };
// null: nothing there. locked: there is a castle, but this version cannot open it, so it must be left alone.
export function load(p) {
  let text = null; try { text = localStorage.getItem(key(p)); } catch { return null; } if (!text) return null;
  try { const d = JSON.parse(text), sand = Sand.load(d.s, p.zone); if (d.s[0] !== FORMAT) try { const k = `v${d.s[0]}:${key(p)}`; if (!localStorage.getItem(k)) localStorage.setItem(k, text); } catch { /* no room for a spare */ } return { sand, t: d.t || 0, f: d.f || 0, name: cleanName(d.n) }; } // keep the original of anything we upgrade
  catch { return { locked: true, t: 0 }; }
}
// The tide took it. The last one is put aside, so it can be brought back while we test.
export function wash(p) { try { const d = localStorage.getItem(key(p)); if (d) localStorage.setItem(lost(p), d); localStorage.removeItem(key(p)); } catch { /* private */ } }
export function clear(p) { try { localStorage.removeItem(key(p)); } catch { /* private */ } }
export const hasLost = p => { try { return !!localStorage.getItem(lost(p)); } catch { return false; } };
export function rescue(p) { try { const d = JSON.parse(localStorage.getItem(lost(p))); localStorage.removeItem(lost(p)); return d ? Sand.load(d.s, p.zone) : null; } catch { return null; } }
export function floodedBetween(p, a, b) { if (isDry(p.zone)) return false; if (b - a > 36 * 36e5) return true; for (let t = a; t < b; t += 6e5) if (tide(t) > plotLevel(p.y) + .05) return true; return false; }
// Every castle still standing now.
export function standing(now = Date.now()) { const out = []; for (const p of PLOTS) { const d = load(p); if (!d || d.locked) continue; if (floodedBetween(p, d.t, now)) { wash(p); continue; } const at = due(p, d), s = (now - at) / 1000; if (s * 1000 > CLEAR) { clear(p); continue; } out.push({ plot: p, sand: s > 0 ? trample(d.sand, hitsBy(s)) : d.sand, at }); } return out; }
