// The board on the beach, rented by the month. Only somebody who is signed in can rent it, so that they can change it, renew it, and be known again.
// It holds one picture, a name and a link. The picture goes up at once; the owner of the beach can take it down (orders.js).
import { cleanName } from '../js/build/file.js';
export const DAYS = 30, PRICE = 30000, CHANGES = 4, AHEAD = 7, BIG = 400000, SIZE = [1200, 600], NAME = 40; // for how long; sats; changes for each month; days before the end from when it can be renewed; the most characters of a picture; its size; the longest name
const MONTH = DAYS * 864e5;
// To change what is kept, add a step at the end. Never change or remove one.
export const STEPS = [q => q('CREATE TABLE IF NOT EXISTS ad (id INTEGER PRIMARY KEY, o TEXT, since INTEGER, until INTEGER, left INTEGER, name TEXT, link TEXT, pic TEXT, ver TEXT)')];
// A JPEG picture of the right size, as base64 text. Looks inside it, so that nothing else can be put there. Answers its bytes, or null.
export function jpeg(text) {
  if (typeof text !== 'string' || text.length > BIG || !/^[A-Za-z0-9+/]+={0,2}$/.test(text)) return null; let b; try { b = Uint8Array.from(atob(text), c => c.charCodeAt(0)); } catch { return null; } if (b[0] !== 255 || b[1] !== 216 || b[b.length - 2] !== 255 || b[b.length - 1] !== 217) return null;
  for (let i = 2; i + 9 < b.length && b[i] === 255;) { const k = b[i + 1]; if (k >= 0xc0 && k <= 0xc2) return b[i + 5] * 256 + b[i + 6] === SIZE[1] && b[i + 7] * 256 + b[i + 8] === SIZE[0] ? b : null; if (k === 0xda) return null; i += 2 + b[i + 2] * 256 + b[i + 3]; } return null;
}
// A web address that is safe to show: https, a real host, and no name or password in it. '' if there is none; null if it is wrong.
export function web(s) { s = typeof s === 'string' ? s.trim() : ''; if (!s) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s; let u; try { u = new URL(s); } catch { return null; } return u.protocol === 'https:' && !u.username && !u.password && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/.test(u.hostname) && u.href.length <= 200 ? u.href : null; }
export const says = s => [...String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .,&'!?-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME).join('').trim();
export class Ad {
  constructor(q, id = () => crypto.randomUUID().replaceAll('-', '').slice(0, 16), steps = STEPS) { this.q = q; this.id = id; q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(q("SELECT v FROM facts WHERE k = 'ad'")[0]?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('ad', ?)", String(i + 1)); } }
  now(now) { return this.q('SELECT * FROM ad WHERE id = 1 AND until > ?', now)[0] || null; }
  // May this account rent it, or go on renting it? Null if so, or why not.
  may(who, now) { if (!who?.startsWith('u:')) return 'out'; const d = this.now(now); return !d ? null : d.o !== who ? 'rented' : d.until - now > AHEAD * 864e5 ? 'early' : null; }
  // Paid. True if it is theirs. A renewal begins when the month before it ends.
  grant(who, now) { const d = this.now(now); if (d && d.o !== who) return false; if (d) this.q('UPDATE ad SET until = ?, left = left + ? WHERE id = 1', d.until + MONTH, CHANGES); else this.q('INSERT OR REPLACE INTO ad VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)', who, now, now + MONTH, CHANGES, '', '', '', ''); return true; }
  // New picture, name or link, by whoever rents it. Whatever is not given stays. Answers { ok } or { no: why }.
  change(who, { pic, name, link }, now) {
    const d = this.now(now); if (!d || d.o !== who) return { no: 'rented' }; const to = link === undefined ? d.link : web(link); if (to === null) return { no: 'link' }; if (pic !== undefined && !jpeg(pic)) return { no: 'picture' };
    const n = name === undefined ? d.name : says(name), fresh = pic !== undefined && pic !== d.pic; if (!fresh && n === d.name && to === d.link) return { ok: true }; const first = !d.ver; if (!first && d.left < 1) return { no: 'changes' }; // the first picture is not a change
    this.q('UPDATE ad SET pic = ?, name = ?, link = ?, ver = ?, left = left - 1 WHERE id = 1', fresh ? pic : d.pic, n, to, fresh ? this.id() : d.ver); if (first) this.q('UPDATE ad SET left = left + 1 WHERE id = 1'); return { ok: true };
  }
  // Taken down by the owner of the beach. The board stays rented, and the renter may put up something else.
  clear(now) { const d = this.now(now); if (!d) return false; this.q("UPDATE ad SET pic = '', name = '', link = '', ver = '' WHERE id = 1"); return true; }
  end() { this.q('DELETE FROM ad WHERE id = 1'); } // the same, and the rental is over
  forget(who) { this.q('DELETE FROM ad WHERE o = ?', who); } // the account is deleted, and the rental with it
  // What everybody may know. Never whose it is.
  say(who, now) { const d = this.now(now); return { price: PRICE, days: DAYS, ...(d ? { until: d.until, mine: d.o === who, ver: d.ver, name: d.name, link: d.link, ...(d.o === who ? { left: d.left, renew: d.until - now <= AHEAD * 864e5 } : {}) } : {}) }; }
  // The picture itself, by its number, which changes with each new one.
  picture(ver, now) { const d = this.now(now); return d && ver && d.ver === ver ? jpeg(d.pic) : null; }
}
