// How big the screen really is. innerWidth and innerHeight cannot be trusted: after a phone is turned, or while its bars come and go, they can differ from the area that is drawn on.
// Then everything would be drawn stretched, and a tap would land beside what it was meant for. So this measures the area itself.
export const size = { w: 0, h: 0 };
let probe;
// Answers true if it has changed.
export function measure() {
  if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1'; document.body.append(probe); }
  const r = probe.getBoundingClientRect(), w = Math.round(r.width) || innerWidth, h = Math.round(r.height) || innerHeight; if (w === size.w && h === size.h) return false; size.w = w; size.h = h; return true;
}
