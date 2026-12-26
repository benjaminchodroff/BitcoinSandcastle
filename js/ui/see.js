// Links that open one thing on the beach: ?see=ad for the board, ?see=powder:5 for Villa #5, ?see=semi:3 for Beach #3.
import { PLOTS, W } from '../scene/layout.js';
import { PROPS } from '../scene/props.js';
export function asked(text) { if (text === 'ad') return { id: 'ad', x: PROPS.find(p => p.id === 'ad').x }; const p = PLOTS.find(p => `${p.zone}:${p.n}` === text); return p ? { id: `plot:${p.zone}:${p.n}:${p.y}`, x: p.x } : null; }
// Goes there once the castles have arrived. True if the address asked for something. Only once: loading the page again shows the beach as always.
export function see(G) {
  const u = new URL(location.href), o = asked(u.searchParams.get('see')); if (!o) return false; u.searchParams.delete('see'); history.replaceState(null, '', u); G.glide = 0; G.cam = Math.min(W - G.vw, Math.max(0, o.x - G.vw / 2));
  let n = 0; const go = () => { if (!G.shared.known && ++n < 40) { setTimeout(go, 200); return; } if (!G.yard.open && !G.ui.open) G.ui.show(o.id); }; setTimeout(go, 600); return true;
}
