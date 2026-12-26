// The parts of Nostr that signing in with an app needs: keys, signed messages, and their encryption (NIP-01 and NIP-44, version 2).
// The curve comes from js/vendor. It is only fetched when somebody signs in this way.
import { getSharedSecret, schnorr } from '../vendor/secp256k1.js';
const enc = new TextEncoder(), dec = new TextDecoder(), S = crypto.subtle, join = (...a) => { const o = new Uint8Array(a.reduce((n, b) => n + b.length, 0)); let i = 0; for (const b of a) { o.set(b, i); i += b.length; } return o; };
export const hex = b => [...b].map(v => v.toString(16).padStart(2, '0')).join(''), bytes = s => Uint8Array.from(s.match(/../g) || [], v => parseInt(v, 16)), random = n => crypto.getRandomValues(new Uint8Array(n));
const hmac = async (key, data) => new Uint8Array(await S.sign('HMAC', await S.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), data)), sha = async d => new Uint8Array(await S.digest('SHA-256', d));
export function chacha20(key, nonce, data) { // RFC 8439, counting from 0
  const v = new DataView(key.buffer, key.byteOffset), w = new DataView(nonce.buffer, nonce.byteOffset), s = new Uint32Array(16), out = new Uint8Array(data.length); s.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]); for (let i = 0; i < 8; i++) s[4 + i] = v.getUint32(i * 4, true); for (let i = 0; i < 3; i++) s[13 + i] = w.getUint32(i * 4, true);
  for (let at = 0; at < data.length; at += 64) {
    const x = s.slice(), q = (a, b, c, d) => { x[a] += x[b]; x[d] ^= x[a]; x[d] = x[d] << 16 | x[d] >>> 16; x[c] += x[d]; x[b] ^= x[c]; x[b] = x[b] << 12 | x[b] >>> 20; x[a] += x[b]; x[d] ^= x[a]; x[d] = x[d] << 8 | x[d] >>> 24; x[c] += x[d]; x[b] ^= x[c]; x[b] = x[b] << 7 | x[b] >>> 25; };
    for (let i = 0; i < 10; i++) { q(0, 4, 8, 12); q(1, 5, 9, 13); q(2, 6, 10, 14); q(3, 7, 11, 15); q(0, 5, 10, 15); q(1, 6, 11, 12); q(2, 7, 8, 13); q(3, 4, 9, 14); } const b = new DataView(new ArrayBuffer(64)); for (let i = 0; i < 16; i++) b.setUint32(i * 4, x[i] + s[i], true); for (let i = 0; i < 64 && at + i < data.length; i++) out[at + i] = data[at + i] ^ b.getUint8(i); s[12]++;
  } return out;
}
// What two keys have in common, and what is made of it for one message.
export const between = async (secret, pub) => hmac(enc.encode('nip44-v2'), getSharedSecret(bytes(secret), bytes('02' + pub)).slice(1));
const keys = async (common, nonce) => { let t = new Uint8Array(0), o = t; for (let i = 1; o.length < 76; i++) { t = await hmac(common, join(t, nonce, Uint8Array.of(i))); o = join(o, t); } return [o.slice(0, 32), o.slice(32, 44), o.slice(44, 76)]; };
export const padded = n => { if (n <= 32) return 32; const p = 2 ** (Math.floor(Math.log2(n - 1)) + 1), k = p <= 256 ? 32 : p / 8; return k * (Math.floor((n - 1) / k) + 1); };
export async function lock(common, text, nonce = random(32)) {
  const t = enc.encode(text), n = t.length; if (!n || n > 65535) throw new Error('too long'); const pad = new Uint8Array(2 + padded(n)); pad[0] = n >> 8; pad[1] = n & 255; pad.set(t, 2); const [k, c, m] = await keys(common, nonce), body = chacha20(k, c, pad), all = join(Uint8Array.of(2), nonce, body, await hmac(m, join(nonce, body))); let s = ''; for (const b of all) s += String.fromCharCode(b); return btoa(s);
}
export async function unlock(common, text) {
  const d = Uint8Array.from(atob(text), c => c.charCodeAt(0)); if (d[0] !== 2 || d.length < 99) throw new Error('unknown version'); const nonce = d.slice(1, 33), body = d.slice(33, -32), mac = d.slice(-32), [k, c, m] = await keys(common, nonce), good = await hmac(m, join(nonce, body)); let bad = 0; for (let i = 0; i < 32; i++) bad |= mac[i] ^ good[i]; if (bad) throw new Error('changed on the way');
  const p = chacha20(k, c, body), n = p[0] << 8 | p[1]; if (!n || p.length !== 2 + padded(n)) throw new Error('wrong length'); return dec.decode(p.slice(2, 2 + n));
}
export const fresh = () => { for (;;) { const k = random(32); try { return { secret: hex(k), pub: hex(schnorr.getPublicKey(k)) }; } catch { /* one in 2 to the 128: again */ } } };
export const pubOf = secret => hex(schnorr.getPublicKey(bytes(secret)));
const idOf = async e => sha(enc.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])));
export async function sign(secret, e) { const o = { ...e, pubkey: pubOf(secret) }, id = await idOf(o); return { ...o, id: hex(id), sig: hex(await schnorr.signAsync(id, bytes(secret))) }; }
export async function real(e) { try { const id = await idOf(e); return hex(id) === e.id && await schnorr.verifyAsync(bytes(e.sig), id, bytes(e.pubkey)); } catch { return false; } }
