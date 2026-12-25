// How to add an icon: draw it with lines only, in a box 24 by 24, keeping 2 clear at every edge. The colour and the thickness of the line come from
// style.css, so an icon follows the button it is in. Every button that shows only an icon also needs an aria-label, so that it can be read aloud.
// Tool pictures, drawn on a 24 by 24 grid.
const I = {
  sand: '<path d="M3 19c3-1 4-7 9-7s6 6 9 7z"/><circle cx="12" cy="5" r="2.2"/>', bucket: '<path d="M5 9h14l-2 11H7z"/><path d="M6 9a6 5 0 0 1 12 0"/>', stencil: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 16l3-8 3 8M10 13.4h4"/>',
  drip: '<path d="M7 3h10M12 6v2M12 11v1.5"/><path d="M8 21c1-3 2-7 4-7s3 4 4 7z"/>', shovel: '<path d="M15 3l6 6M18 6l-8 8"/><path d="M11.500 10.500l2 2-3 6c-2 2-6 2.500-7 1.500s-.500-5 1.500-7z"/>', knife: '<path d="M20 3c-6 2-11 7-13 12l3 1c4-3 8-7 10-13z"/><path d="M7 15l-3.500 5.500"/>',
  pat: '<path d="M7 13V6.500a1.500 1.500 0 0 1 3 0V11M10 10V4.500a1.500 1.500 0 0 1 3 0V10M13 10V5.500a1.500 1.500 0 0 1 3 0V12M16 9.500a1.500 1.500 0 0 1 3 0V14c0 4-3 7-6.500 7S7 19 5 15l-1-2.500c0-1.500 2-1.500 3 .500"/>', water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', look: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
  camera: '<path d="M3 8.500a2 2 0 0 1 2-2h2.500l1.500-2.500h6l1.500 2.500H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.500" r="3.500"/>',
  out: '<path d="M12 15V4M7.500 8.500L12 4l4.500 4.500M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', in: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', turn: '<path d="M19 13a7 7 0 1 1-2-6l3 3M20 4v6h-6"/>', left: '<path d="M5 13a7 7 0 1 0 2-6l-3 3M4 4v6h6"/>', undo: '<path d="M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3"/>', clear: '<path d="M5 7h14M10 7V4h4v3M7 7l1 14h8l1-14"/>',
};
export const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
