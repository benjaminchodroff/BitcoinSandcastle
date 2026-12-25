// Sun, moon, tide and the "which beach is it?" schedule. Pure functions of time (ms since epoch).
// faces: the compass direction you look in with the sand behind you. Mamsha looks almost due north, El Zonte due south.
export const BEACHES = {
  mamsha: { id: 'mamsha', name: 'Mamsha', place: 'UAE', lat: 24.54, lon: 54.40, faces: 355, tz: 'Asia/Dubai' },
  zonte: { id: 'zonte', name: 'Playa El Zonte', place: 'El Salvador', lat: 13.49, lon: -89.44, faces: 180, tz: 'America/El_Salvador' },
};
export const HOUR = 36e5, DAY = 864e5;
const R = Math.PI / 180, J2000 = Date.UTC(2000, 0, 1, 12);
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function altitude(loc, d, ra, dec) {
  const gmst = 280.46061837 + 360.98564736629 * d;
  const H = wrap(gmst + loc.lon - ra);
  const s = Math.sin(loc.lat * R) * Math.sin(dec * R) + Math.cos(loc.lat * R) * Math.cos(dec * R) * Math.cos(H * R);
  return { alt: Math.asin(s) / R, H, dec };
}
function equatorial(lon, lat, d) {
  const e = (23.439 - 4e-7 * d) * R, l = lon * R, b = lat * R;
  return {
    ra: Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / R,
    dec: Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / R,
  };
}
function sunLon(d) { const g = (357.529 + .98560028 * d) * R; return 280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g); }

// az: compass direction. rel: how far to the right of straight out to sea, -180 to 180; beyond 90 either way it is behind you.
// f: 0 when the disc has just dropped out of sight, 1 at its highest today. u: 0 rise, .5 noon, 1 set, and `turn` for a whole day.
function place(loc, p, edge) {
  const c = (Math.sin(edge * R) - Math.sin(loc.lat * R) * Math.sin(p.dec * R)) / (Math.cos(loc.lat * R) * Math.cos(p.dec * R));
  const H0 = Math.acos(Math.max(-1, Math.min(1, c))) / R, top = 90 - Math.abs(loc.lat - p.dec), lo = Math.sin(edge * R);
  const az = (Math.atan2(Math.sin(p.H * R), Math.cos(p.H * R) * Math.sin(loc.lat * R) - Math.tan(p.dec * R) * Math.cos(loc.lat * R)) / R + 180) % 360;
  return { az, rel: wrap(az - loc.faces), alt: p.alt, H: p.H, u: .5 + p.H / H0 / 2, turn: 180 / H0, f: (Math.sin(p.alt * R) - lo) / (Math.sin(top * R) - lo) };
}
// Where the stars are: a function from right ascension and declination to compass direction and height.
export function skyAt(loc, t) {
  const turn = 280.46061837 + 360.98564736629 * ((t - J2000) / DAY) + loc.lon, sl = Math.sin(loc.lat * R), cl = Math.cos(loc.lat * R);
  return (ra, dec) => { const H = (turn - ra) % 360 * R, sd = Math.sin(dec * R), cd = Math.cos(dec * R), az = (Math.atan2(Math.sin(H) * cd, Math.cos(H) * sl * cd - sd * cl) / R + 180) % 360; return { az, rel: wrap(az - loc.faces), alt: Math.asin(Math.max(-1, Math.min(1, sl * sd + cl * cd * Math.cos(H)))) / R }; };
}
export function sun(loc, t) {
  const d = (t - J2000) / DAY, q = equatorial(sunLon(d), 0, d);
  return place(loc, altitude(loc, d, q.ra, q.dec), -.833);
}
// How far through the day (sunrise to sunset) or the night (sunset to sunrise) it is.
export function dayBar(s) { return s.u >= 0 && s.u <= 1 ? { day: true, f: s.u } : { day: false, f: (s.u > 1 ? s.u - 1 : s.u + s.turn - 1) / (s.turn - 1) }; }
export function moon(loc, t) {
  const d = (t - J2000) / DAY, M = (134.963 + 13.064993 * d) * R, F = (93.272 + 13.22935 * d) * R;
  const lon = 218.316 + 13.176396 * d + 6.289 * Math.sin(M), q = equatorial(lon, 5.128 * Math.sin(F), d);
  const phase = ((lon - sunLon(d)) % 360 + 360) % 360 / 360; // 0 new, .5 full
  return { ...place(loc, altitude(loc, d, q.ra, q.dec), -.3), phase, lit: (1 - Math.cos(phase * 2 * Math.PI)) / 2 };
}
// Next time the sun crosses `alt` degrees, going up (dir 1) or down (dir -1).
export function nextSun(loc, t, dir, alt = -.833) {
  const step = 10 * 6e4; let a = sun(loc, t).alt - alt;
  for (let s = t; s < t + 2 * DAY; s += step) {
    const b = sun(loc, s + step).alt - alt;
    if (dir > 0 ? a < 0 && b >= 0 : a >= 0 && b < 0) {
      let lo = s, hi = s + step;
      while (hi - lo > 1000) { const m = (lo + hi) / 2; ((sun(loc, m).alt - alt >= 0) === (dir > 0)) ? hi = m : lo = m; }
      return hi;
    }
    a = b;
  }
  return NaN;
}

// The sign turns once Mamsha's sky has gone dark (sun 6 degrees down), and back at first light,
// so Mamsha's whole sunset and sunrise are seen before each spin.
export const SPIN_ALT = -6;
export const beachAt = t => sun(BEACHES.mamsha, t).alt >= SPIN_ALT ? 'mamsha' : 'zonte';
export function nextSpin(t) { return nextSun(BEACHES.mamsha, t, beachAt(t) === 'mamsha' ? -1 : 1, SPIN_ALT); }

const cache = new Map();
function spinsOf(day) { // dawn and dusk spins of one UAE calendar day
  if (!cache.has(day)) {
    if (cache.size > 60) cache.clear();
    const t0 = day * DAY - 4 * HOUR;
    cache.set(day, [nextSun(BEACHES.mamsha, t0, 1, SPIN_ALT), nextSun(BEACHES.mamsha, t0, -1, SPIN_ALT)]);
  }
  return cache.get(day);
}
export function mamshaWeight(t) { // 1 = Mamsha's tide, 0 = El Zonte's, easing over an hour either side of a spin
  const [up, down] = spinsOf(Math.floor((t + 4 * HOUR) / DAY));
  return smooth((t - up + HOUR) / (2 * HOUR)) * (1 - smooth((t - down + HOUR) / (2 * HOUR)));
}

// Harmonic constants [amplitude m, phase deg], fitted to published tide tables for Abu Dhabi and La Libertad.
const TIDES = {
  mamsha: { z: .921, lo: -.12, hi: 1.9, M2: [.4297, 265.7], S2: [.1588, 301.4], N2: [.0647, 240.5], K1: [.2436, 106.7], O1: [.1559, 58.2], Q1: [.031, 39.3], M4: [.0022, 11.4] },
  zonte: { z: 1.114, lo: -.12, hi: 2.42, M2: [.7754, 242.4], S2: [.2223, 300.8], N2: [.192, 205.9], K1: [.0997, 94.8], O1: [.0553, 118.6], Q1: [.016, 133.2], M4: [.0041, 67] },
};
export function tideHeight(id, t) {
  const c = TIDES[id], d = (t - J2000) / DAY, T = 360 * (d % 1);
  const s = 218.316 + 13.17639648 * d, h = 280.466 + .98564736 * d, p = 83.353 + .11140353 * d, N = (125.045 - .05295377 * d) * R;
  const cN = Math.cos(N), sN = Math.sin(N), w = (k, f, a) => f * c[k][0] * Math.cos((a - c[k][1]) * R);
  const fm = 1 - .037 * cN, fo = 1.009 + .187 * cN, k1 = 1.006 + .115 * cN;
  return c.z + w('M2', fm, 2 * (T - s + h) - 2.1 * sN) + w('S2', 1, 2 * T) + w('S2', .272 * (1.024 + .286 * cN), 2 * T + 2 * h - 17.7 * sN)
    + w('N2', fm, 2 * T - 3 * s + 2 * h + p - 2.1 * sN) + w('K1', k1, T + h - 90 - 8.9 * sN) + w('K1', .331, T - h + 90)
    + w('O1', fo, T - 2 * s + h + 90 + 10.8 * sN) + w('Q1', fo, T - 3 * s + h + p + 90 + 10.8 * sN) + w('M4', 1, 4 * (T - s + h));
}
// 0 = lowest water of the year, 1 = highest. Each beach is scaled to its own range so both use the same sand.
const level = (id, t) => (tideHeight(id, t) - TIDES[id].lo) / (TIDES[id].hi - TIDES[id].lo);
export function tide(t) {
  const w = mamshaWeight(t);
  return Math.min(1.03, Math.max(-.03, (w > 0 ? w * level('mamsha', t) : 0) + (w < 1 ? (1 - w) * level('zonte', t) : 0)));
}
export function nextTurn(t) { // next high or low water
  const st = 4 * 6e4, rising = tide(t + 6e4) > tide(t);
  let a = tide(t);
  for (let s = t + st; s < t + DAY; s += st) { const b = tide(s); if (rising ? b < a : b > a) return { t: s - st, high: rising, level: a }; a = b; }
  return { t: NaN, high: rising, level: a };
}
export function timeIn(loc, t) { return new Intl.DateTimeFormat('en-GB', { timeZone: loc.tz, hour: '2-digit', minute: '2-digit' }).format(t); }
