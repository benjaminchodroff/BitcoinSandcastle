// Accounts: what a player has found, kept safe. You sign in with a code sent by email, or by signing with a Nostr key.
// No email address is ever stored, only a salted hash of it. `q` runs one SQL statement and answers its rows, so that this can be tested without a server.
import { schnorr } from '@noble/secp256k1';
import { FINDS } from '../js/comb/finds.js';
import { layOut, hourOf } from '../js/comb/strand.js'; import { laySea } from '../js/dive/old.js';
const PLACES = { mamsha: h => layOut(h, 'mamsha'), zonte: h => layOut(h, 'zonte'), 'mamsha-sea': h => laySea(h, 'mamsha'), 'zonte-sea': h => laySea(h, 'zonte') }; // where things are found: on the sand, and in the first version of diving. Dives of today: see dives.js
export const CODE_LASTS = 6e5, TRIES = 5, STAY = 180 * 864e5, HOUR = 36e5, PER_MAIL = 3, PER_NET = 10, PER_DAY = 80, OLD_MOST = 300, PHONES = 5; // how long a code and a sign-in last; how many codes may go out; the most of one kind brought along from before
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), bytes = s => Uint8Array.from(s.match(/../g) || [], v => parseInt(v, 16)), utf = s => new TextEncoder().encode(s), sha = async s => hex(await crypto.subtle.digest('SHA-256', utf(s)));
const token = n => hex(crypto.getRandomValues(new Uint8Array(n))), digits = () => { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294e6); return String(a[0] % 1e6).padStart(6, '0'); };
export const mailOf = s => { const m = typeof s === 'string' ? s.trim().toLowerCase() : ''; return m.length < 255 && /^[^\s@<>"',;:()[\]\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(m) ? m : ''; };
const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export class Accounts {
  // picked(acct, hour, beach, kind, now) hears of every new find from the beach.
  // dived(which, beach) says what the server knows of a find on a dive: { hour, kind }, or null.
  constructor(q, salt, dived = () => null, picked = () => {}) {
    this.dived = dived; this.picked = picked; this.q = q; this.salt = salt; for (const s of ['accounts (id TEXT PRIMARY KEY, made INTEGER, old TEXT)', 'logins (kind TEXT, val TEXT, acct TEXT, PRIMARY KEY (kind, val))', 'sessions (t TEXT PRIMARY KEY, acct TEXT, until INTEGER)', 'dares (c TEXT PRIMARY KEY, until INTEGER)', 'codes (mail TEXT PRIMARY KEY, code TEXT, until INTEGER, tries INTEGER)', 'mails (at INTEGER, mail TEXT, net TEXT)', 'finds (acct TEXT, kind TEXT, n INTEGER, PRIMARY KEY (acct, kind))', 'got (acct TEXT, h INTEGER, b TEXT, i TEXT, PRIMARY KEY (acct, h, b, i))']) q(`CREATE TABLE IF NOT EXISTS ${s}`);
  }
  hide(s) { return sha(this.salt + s); }
  one(s, ...a) { return this.q(s, ...a)[0]; }

  // Asks for a code. Answers { to, code } to be sent, or { no: why }.
  async start(address, net, now) {
    const to = mailOf(address); if (!to) return { no: 'address' }; const mail = await this.hide('mail:' + to); this.q('DELETE FROM mails WHERE at < ?', now - 24 * HOUR);
    if (this.one('SELECT COUNT(*) AS n FROM mails WHERE mail = ? AND at > ?', mail, now - HOUR).n >= PER_MAIL || this.one('SELECT COUNT(*) AS n FROM mails WHERE net = ? AND at > ?', net, now - HOUR).n >= PER_NET) return { no: 'often' }; if (this.one('SELECT COUNT(*) AS n FROM mails').n >= PER_DAY) return { no: 'full' };
    const code = digits(); this.q('INSERT INTO mails VALUES (?, ?, ?)', now, mail, net); this.q('INSERT OR REPLACE INTO codes VALUES (?, ?, ?, 0)', mail, await this.hide(`code:${mail}:${code}`), now + CODE_LASTS); return { to, code };
  }
  async finish(address, code, now, acct) {
    const mail = await this.hide('mail:' + mailOf(address)), given = await this.hide(`code:${mail}:${String(code).replace(/\D/g, '')}`), d = this.one('SELECT * FROM codes WHERE mail = ?', mail); if (!d || d.until < now || d.tries >= TRIES) return { no: 'old' };
    if (given !== d.code) { this.q('UPDATE codes SET tries = tries + 1 WHERE mail = ?', mail); return { no: 'wrong' }; } this.q('DELETE FROM codes WHERE mail = ?', mail); return this.login('mail', mail, now, acct);
  }
  // Is this the address they sign in with?
  async theirs(acct, address) { const m = mailOf(address); return m && this.one("SELECT 1 AS y FROM logins WHERE kind = 'mail' AND val = ? AND acct = ?", await this.hide('mail:' + m), acct) ? m : ''; }
  // Is this account the one of the address with this hash?
  is(acct, mail) { return !!acct && !!mail && !!this.one("SELECT 1 AS y FROM logins WHERE kind = 'mail' AND val = ? AND acct = ?", mail, acct); }
  // A challenge to sign. It is good once, for ten minutes, also if the phone has lost its line meanwhile: it was in the signer app.
  dare(now) { const c = token(16); this.q('DELETE FROM dares WHERE until < ?', now); this.q('INSERT INTO dares VALUES (?, ?)', c, now + CODE_LASTS); return c; }
  dared(e, now) { const c = Array.isArray(e?.tags) && e.tags.find(t => Array.isArray(t) && t[0] === 'challenge')?.[1]; if (typeof c !== 'string' || !this.one('SELECT 1 AS y FROM dares WHERE c = ? AND until > ?', c, now)) return ''; this.q('DELETE FROM dares WHERE c = ?', c); return c; }
  // A Nostr key signs a challenge that we made up a moment ago (NIP-42).
  async nostr(e, challenge, now, acct) {
    if (!e || !challenge || e.kind !== 22242 || !/^[0-9a-f]{64}$/.test(e.pubkey) || !/^[0-9a-f]{128}$/.test(e.sig) || !Array.isArray(e.tags) || typeof e.content !== 'string' || !(Math.abs(now / 1000 - e.created_at) < 600)) return { no: 'signature' };
    const tag = k => e.tags.find(t => Array.isArray(t) && t[0] === k)?.[1]; if (tag('challenge') !== challenge || !/^wss?:\/\/(bitcoin-sandcastle\.|bitcoinsandcastle\.benchodroff\.com|localhost)/.test(tag('relay') || '')) return { no: 'signature' };
    const id = await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])); let ok = false; try { ok = await schnorr.verifyAsync(bytes(e.sig), bytes(id), bytes(e.pubkey)); } catch { /* not a signature */ } return ok ? this.login('nostr', e.pubkey, now, acct) : { no: 'signature' };
  }
  // Signs in. Someone already signed in adds this as a second way in, unless it belongs to another account.
  async login(kind, val, now, acct) {
    const was = this.one('SELECT acct FROM logins WHERE kind = ? AND val = ?', kind, val)?.acct; if (was && acct && was !== acct) return { no: 'other' }; const id = was || acct || token(12);
    if (!was) { if (!acct) this.q('INSERT INTO accounts VALUES (?, ?, ?)', id, now, ''); this.q('INSERT INTO logins VALUES (?, ?, ?)', kind, val, id); } const t = token(32); this.q('DELETE FROM sessions WHERE until < ?', now); this.q('INSERT INTO sessions VALUES (?, ?, ?)', await this.hide('session:' + t), id, now + STAY); return { acct: id, session: t };
  }
  async who(t, now) { if (!/^[0-9a-f]{64}$/.test(t || '')) return null; const h = await this.hide('session:' + t), d = this.one('SELECT * FROM sessions WHERE t = ?', h); if (!d || d.until < now) return null; if (d.until < now + STAY - 864e5) this.q('UPDATE sessions SET until = ? WHERE t = ?', now + STAY, h); return d.acct; }
  async out(t) { this.q('DELETE FROM sessions WHERE t = ?', await this.hide('session:' + t)); }
  forget(acct) { for (const t of ['finds', 'got', 'sessions', 'logins']) this.q(`DELETE FROM ${t} WHERE acct = ?`, acct); this.q('DELETE FROM accounts WHERE id = ?', acct); }

  // Everything found, how to sign in, and what has been picked up this hour, so that another phone does not show it again.
  bag(acct, now) { const finds = {}, got = []; for (const d of this.q('SELECT kind, n FROM finds WHERE acct = ?', acct)) finds[d.kind] = d.n; for (const d of this.q('SELECT h, b, i FROM got WHERE acct = ? AND h >= ?', acct, hourOf(now))) got.push([d.h, d.b, d.i]); return { finds, got, ways: this.q('SELECT DISTINCT kind FROM logins WHERE acct = ?', acct).map(d => d.kind) }; }
  add(acct, kind, n) { this.q('INSERT INTO finds VALUES (?1, ?2, ?3) ON CONFLICT (acct, kind) DO UPDATE SET n = n + ?3', acct, kind, n); }
  // New finds: [hour, beach, which one]. Each must really have lain there, and counts once. Sats never go this way.
  save(acct, items, now) { let n = 0; const seen = {}; for (const [h, b, i] of (Array.isArray(items) ? items.slice(0, 200) : []).filter(Array.isArray)) { if (!whole(h, hourOf(now) - 168, hourOf(now) + 1) || typeof i !== 'string') continue; const dive = /^(mamsha|zonte)-dive$/.exec(b); if (!dive && !Object.hasOwn(PLACES, b)) continue; let o; if (dive) { o = this.dived(i, dive[1]); if (!o || o.hour !== h || this.one('SELECT 1 AS y FROM got WHERE b = ? AND i = ?', b, i)) continue; } else o = (seen[h + b] ||= PLACES[b](h)).find(o => o.id === i); if (!o || FINDS[o.kind].group === 'sats' || this.one('SELECT 1 AS y FROM got WHERE acct = ? AND h = ? AND b = ? AND i = ?', acct, h, b, i)) continue; this.q('INSERT INTO got VALUES (?, ?, ?, ?)', acct, h, b, i); this.add(acct, o.kind, 1); if (!dive) this.picked(acct, h, b, o.kind, now); n++; } this.q('DELETE FROM got WHERE acct = ? AND h < ?', acct, hourOf(now) - 170); return n; }
  // What was found before there were accounts. Once for each phone, and from five phones at most, because it cannot be checked. True if it is in.
  bring(acct, old, phone) { const had = (this.one('SELECT old FROM accounts WHERE id = ?', acct)?.old || '').split(' ').filter(Boolean); if (!old || typeof old !== 'object') return false; if (had.includes(phone)) return true; if (had.length >= PHONES) return false; for (const [k, n] of Object.entries(old)) if (Object.hasOwn(FINDS, k) && FINDS[k].group !== 'sats' && whole(n, 1, 1e6)) this.add(acct, k, Math.min(OLD_MOST, n)); this.q('UPDATE accounts SET old = ? WHERE id = ?', [...had, phone].join(' '), acct); return true; }
}
// The email itself, sent by Resend. Answers true if it was taken.
export const sendCode = (env, to, code) => sendMail(env, to, `${code} is your Bitcoin Sandcastle code`, `Your code is ${code}\n\nType it into the game to sign in. It works once, for ten minutes.\n\nIf you did not ask for it, you can ignore this email. Nobody can sign in without the code.\n`);
export async function sendMail(env, to, subject, text) {
  const r = await fetch(env.MAIL_API || 'https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.MAIL_FROM || 'Bitcoin Sandcastle <onboarding@resend.dev>', to: [to], subject, text }) }).catch(() => null);
  if (!r?.ok) console.log('email not sent', r?.status, (await r?.text().catch(() => ''))?.slice(0, 200)); return !!r?.ok;
}
