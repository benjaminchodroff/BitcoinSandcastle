// The sats that are hidden on the beach: how they are set aside, and how they are spread out.
// Nothing here runs in the game yet. It is meant for the server, which alone will know where sats are buried and who may have them.
export const SHARE = 2, SPREAD = 14, LEAST = 1; // percent of what comes in; days it takes, on average, to hand most of it out; smallest find
// received: sats that came in, ever. given: sats that were found, ever. buried: sats lying hidden now.
export const inPool = p => Math.max(0, Math.floor(p.received * SHARE / 100) - p.given - p.buried);
// Called every hour. Returns the amounts to bury now, as whole sats. Never more than the pool holds.
// On average a 1/SPREAD part of the pool goes out each day, at random hours and in random sizes, so it cannot be predicted.
// r must be a secure source of randomness, from 0 up to 1.
export function bury(p, r, most = 5) {
  let left = inPool(p); const out = [], mean = left / SPREAD / 24; if (left < LEAST) return out;
  const each = Math.max(LEAST, Math.min(left, left / SPREAD / 6)), chance = Math.min(.95, mean / each); // about six finds a day when there is enough, fewer when there is not
  for (let i = 0; i < most && r() < chance; i++) { const n = Math.min(left, Math.max(LEAST, Math.round(-Math.log(1 - r() * .98) * each))); if (n < LEAST) break; out.push(n); left -= n; if (left < LEAST) break; if (r() < .7) break; }
  return out;
}
