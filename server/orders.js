// What the owner of the beach has asked the server to do. Only people who can change this repository can add to it, so there is no password.
// Add a line at the end with the next id, and the time now. The server does each one once, when it is published; one more than an hour old is skipped.
//   do: 'remove' takes a castle down (its builder keeps a copy), 'restore' brings back the last one that stood there, 'unname' takes its name away.
//   'clear board' takes the picture, name and link off the board for rent. Its renter may then put up something else.
//   'hide sats' adds `sats` of your own to the pool of hidden sats, 100,000 at most, on top of its 2%.
//   'fill treasury' adds `sats` of your own to what is shared out for sold finds, 100,000 at most.
//   Great orders, for when something is lost (see README.md). `from` is a time in the last 30 days, such as '2026-12-27T09:00:00Z'. Each makes a copy first.
//   'rewind' takes the whole beach back to that moment. 'restore copy' puts back the last daily copy made before it. 'restore castle' brings one castle on `plot` back from that copy.
//   'drill' only checks that rewinding works, away from the beach.
//   name: if given, only a castle with that name.
export const ORDERS = [
  // { id: 9, at: '2026-12-27T10:00:00Z', do: 'rewind', from: '2026-12-27T09:00:00Z' },
  // { id: 1, at: '2026-12-25T03:30:00Z', do: 'remove', plot: 'path:3', name: 'Fort' },
  { id: 1, at: '2026-12-25T03:49:41Z', do: 'remove', plot: 'path:12', name: 'Order test' }, // a test: the owner's orders work
  { id: 2, at: '2026-12-26T22:15:54Z', do: 'drill' }, // does rewinding work? Away from the beach
];
// Names that are not shown on the board of high scores, in small letters and without spaces. Such a player is called Surfer there.
export const HIDDEN = [];
