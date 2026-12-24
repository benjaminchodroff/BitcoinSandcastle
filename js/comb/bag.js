// What a player has found, kept on this phone for now. Later the server keeps it, above all anything worth money.
import { FINDS } from './finds.js';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or private */ } };
// Kinds this version does not know are kept, so an older or newer version never throws anyone's finds away.
export const all = () => { const v = read('finds', {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
export function add(kind) { const v = all(); v[kind] = (Number.isInteger(v[kind]) ? v[kind] : 0) + 1; write('finds', v); return v[kind]; }
export const total = () => Object.entries(all()).reduce((a, [k, n]) => a + (FINDS[k] && Number.isInteger(n) ? n : 0), 0);
const spot = (hour, beach) => `${hour}:${beach}`;
export function taken(hour, beach) { const v = read('taken', null); return new Set(v && v.at === spot(hour, beach) ? v.ids : []); }
export function take(hour, beach, id) { const s = taken(hour, beach); s.add(id); write('taken', { at: spot(hour, beach), ids: [...s] }); }
