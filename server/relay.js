// A very small Nostr relay, for signing in only (NIP-46). It carries messages between the game and a signer app, and keeps each for ten minutes,
// because on a phone only one of the two is awake at a time. They are encrypted: the server cannot read them. It carries nothing for anybody else.
import { schnorr } from '@noble/secp256k1';
export const KIND = 24133, KEEP = 10 * 6e4, OPEN = 15 * 6e4, LONG = 20000, EACH = 60, SUBS = 4; // how long a message is kept, and a player may use the relay; the longest message; messages for each player; subscriptions on one line
const key = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s), bytes = s => Uint8Array.from(s.match(/../g), v => parseInt(v, 16)), hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const to = e => e.tags.find(t => Array.isArray(t) && t[0] === 'p')?.[1];
export async function real(e) { try { if (!key(e.pubkey) || !key(e.id) || !/^[0-9a-f]{128}$/.test(e.sig)) return false; const id = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))); return hex(id) === e.id && await schnorr.verifyAsync(bytes(e.sig), new Uint8Array(id), bytes(e.pubkey)); } catch { return false; } }
export const wants = (f, e) => f.p.includes(to(e)) && (!f.a || f.a.includes(e.pubkey)) && !(e.created_at < f.since);
export class Relay {
  constructor(q) { this.q = q; q('CREATE TABLE IF NOT EXISTS relay_keys (pub TEXT PRIMARY KEY, until INTEGER)'); q('CREATE TABLE IF NOT EXISTS relay_mail (id TEXT PRIMARY KEY, p TEXT, a TEXT, ev TEXT, at INTEGER)'); }
  // The game says which key it will use for this sign-in. Only messages to or from such a key are carried.
  open(pub, now) { if (!key(pub)) return { no: 'bad' }; this.q('DELETE FROM relay_keys WHERE until < ?', now); this.q('DELETE FROM relay_mail WHERE at < ?', now - KEEP); this.q('INSERT OR REPLACE INTO relay_keys VALUES (?, ?)', pub, now + OPEN); return { ok: true }; }
  knows(pub, now) { return key(pub) && this.q('SELECT 1 AS y FROM relay_keys WHERE pub = ? AND until > ?', pub, now).length > 0; }
  // Takes one message in. Answers '' or why not.
  async take(e, now) {
    if (e?.kind !== KIND || typeof e.content !== 'string' || !Array.isArray(e.tags) || JSON.stringify(e).length > LONG) return 'blocked: only messages for signing in'; const p = to(e), ours = this.knows(p, now) ? p : this.knows(e.pubkey, now) ? e.pubkey : ''; if (!ours) return 'blocked: only for signing in to Bitcoin Sandcastle'; if (!await real(e)) return 'invalid: signature';
    if (this.q('SELECT COUNT(*) AS n FROM relay_mail WHERE p = ?1 OR a = ?1', ours)[0].n >= EACH) return 'rate-limited: slow down'; this.q('INSERT OR IGNORE INTO relay_mail VALUES (?, ?, ?, ?, ?)', e.id, p || '', e.pubkey, JSON.stringify(e), now); return '';
  }
  // What a phone wants to hear, cut down to what is allowed. Null if it does not say for whom.
  filter(f) { const p = Array.isArray(f?.['#p']) ? f['#p'].filter(key).slice(0, 5) : [], a = Array.isArray(f?.authors) ? f.authors.filter(key).slice(0, 5) : null; return p.length && (!f.kinds || f.kinds.includes?.(KIND)) ? { p, ...(a ? { a } : {}), since: Number.isFinite(f.since) ? f.since : 0 } : null; }
  kept(f, now) { return f.p.flatMap(p => this.q('SELECT ev FROM relay_mail WHERE p = ? AND at > ? ORDER BY at', p, now - KEEP)).map(r => JSON.parse(r.ev)).filter(e => wants(f, e)); }
}
