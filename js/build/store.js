// Castles kept on this phone for now. Later this is the only file that needs to talk to the server.
import { Sand } from './sand.js';
import { PLOTS, SHORE_LOW, SHORE_HIGH } from '../scene/layout.js';
import { tide } from '../world.js';
export const plotLevel = y => (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); // the tide that reaches this row
const key = p => `castle:${p.zone}:${p.n}`;
export function save(p, s, t) { try { if (!s.count() && !dug(s)) localStorage.removeItem(key(p)); else localStorage.setItem(key(p), JSON.stringify({ s: s.save(), t })); } catch { /* storage full or private */ } }
const dug = s => { for (let i = 0; i < 24 * 24 * 5; i++) if (!s.mat[i]) return true; return false; };
export function load(p) { try { const d = JSON.parse(localStorage.getItem(key(p))); return d ? { sand: Sand.load(d.s, p.zone), t: d.t } : null; } catch { return null; } }
export function remove(p) { try { localStorage.removeItem(key(p)); } catch { /* private */ } }
export function floodedBetween(p, a, b) { if (p.zone === 'powder') return false; if (b - a > 36 * 36e5) return true; for (let t = a; t < b; t += 6e5) if (tide(t) > plotLevel(p.y) + .05) return true; return false; }
// Every castle still standing at time t.
export function standing(t, live) { const out = []; for (const p of PLOTS) { const d = load(p); if (!d) continue; if (live && floodedBetween(p, d.t, t)) remove(p); else out.push({ plot: p, sand: d.sand }); } return out; }
