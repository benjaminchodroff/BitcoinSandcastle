// What a player has found. Signed out, it lives on this phone. Signed in, the server keeps it, and only what it has not got yet waits here.
import { FINDS } from './finds.js';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or private */ } };
const plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, count = n => Number.isInteger(n) ? n : 0;
let safe = null; // the finds the server keeps, once signed in
// finds: counts on this phone. list: those of them that can be proved, as [hour, beach, which, kind].
// Kinds this version does not know are kept, so an older or newer version never throws anyone's finds away.
const here = () => plain(read('finds', {})), list = () => { const l = read('list', []); return Array.isArray(l) ? l : []; };
export const all = () => { const v = { ...here() }; if (safe) for (const k in safe) v[k] = count(v[k]) + safe[k]; return v; };
export function add(kind, proof) { const v = here(); v[kind] = count(v[kind]) + 1; write('finds', v); if (proof) write('list', [...list(), [...proof, kind]].slice(-2000)); return all()[kind]; }
export const total = () => Object.entries(all()).reduce((a, [k, n]) => a + (FINDS[k] ? count(n) : 0), 0);
export const kept = finds => { safe = finds; };
let held = () => false; export const holdBack = f => { held = f; }; // proofs that must wait, because the server has not heard of that dive yet
// What the server should have: the list, and in `old` the finds from before there was a list.
export function waiting() { const every = list(), items = every.filter(o => !held(o)), rest = { ...here() }; for (const [, , , k] of every) rest[k] = count(rest[k]) - 1; const old = {}; for (const k in rest) if (FINDS[k] && FINDS[k].group !== 'sats' && rest[k] > 0) old[k] = rest[k]; return { items, old: Object.keys(old).length && !read('stay', false) ? old : null }; }
export function sent(items, old, brought) {
  const v = here(); for (const [, , , k] of items) v[k] = count(v[k]) - 1; if (old && brought) for (const k in old) v[k] = count(v[k]) - old[k]; if (old && !brought) write('stay', true); for (const k in v) if (v[k] <= 0) delete v[k]; // stay: the account takes no more old finds, so these stay on this phone
  write('finds', v); const done = new Set(items.map(String)); write('list', list().filter(o => !done.has(String(o))));
}
const spot = (hour, beach) => `${hour}:${beach}`;
// What was picked up here this hour: { '495000:mamsha': ['s1', ...] }. An older version kept only one place, as { at, ids }.
const picked = () => { const v = plain(read('taken', {})); return typeof v.at === 'string' ? { [v.at]: v.ids } : v; };
export function taken(hour, beach) { const l = picked()[spot(hour, beach)]; return new Set(Array.isArray(l) ? l : []); }
export function take(hour, beach, id) { const all = picked(), s = taken(hour, beach); s.add(id); all[spot(hour, beach)] = [...s]; for (const k in all) if (parseInt(k) !== hour) delete all[k]; write('taken', all); }
let also = []; export const gone = (hour, beach, id) => { also.push(`${hour}:${beach}:${id}`); also = also.slice(-400); }; // picked up on another phone
export const isGone = (hour, beach, id) => also.includes(`${hour}:${beach}:${id}`);
