// Where the shared beach lives. On your own computer the game plays alone, unless the address says ?server=ws://localhost:8787
export const LIVE = 'wss://bitcoin-sandcastle.benjaminchodroff.workers.dev', HOME = 'benjaminchodroff.github.io';
export function address(loc) { const near = /^(localhost|127\.0\.0\.1)$/.test(loc.hostname), asked = near && new URLSearchParams(loc.search).get('server'); return asked || (loc.hostname === HOME ? LIVE : ''); }
