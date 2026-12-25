# Bitcoin Sandcastle

A mobile beach game, best played sideways. Upright phones get a taller beach to swipe along. By day the beach is **Mamsha** in Abu Dhabi. Once Mamsha's sunset has faded, the sign spins and it becomes **Playa El Zonte** in El Salvador, until first light in the UAE.

**Done:** the living beach; castle building and sand physics; walking the beach for finds; sharing the free plots with everyone; surfing; renting a Beach plot over Lightning, once the owner's BTCPay Server is connected. **Next:** bidding for Villas.

- **[SPEC.md](SPEC.md)**: what the game is and how everything works, live and planned
- **[CASTLE-FORMAT.md](CASTLE-FORMAT.md)**: the castle file format, for tools that make their own sandcastles

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm start              # prints an address for this computer, and one for your phone on the same Wi-Fi
npm run check -- my-castle.sandcastle.json   # is this castle file properly made?
npm test               # sun, moon, tide, sign, sand, old-castle and file-size checks; no install needed
npm install            # once, for the browser tests
npx playwright install chromium
npm run test:browser   # plays the game at phone size and saves pictures to tests/shots
npm install --no-save wrangler && npm run test:together   # two phones and the real server, on your computer
```

Add `?test` to the address for the testing buttons. Then tap the beach sign and Testing: move time, jump to any sunrise or sunset, watch the next beach change, play a day in 90 seconds, or call a rare sighting. Or open `/?t=2026-12-24T17:30+04:00` for an exact time.

## How the code is laid out

There is no build step: the browser loads small modules directly. A test keeps each one under 32 KB, so the game grows by adding files.

| File | Job |
|---|---|
| `js/world.js` | Sun, moon, tide and which beach it is. Pure functions of time, reusable on a server |
| `js/main.js` | Game loop, touch, camera |
| `js/handover.js` | The change from one beach to the other, as a short time-lapse through the night |
| `js/scene/` | Sky, sea, sand, signs and colours, and the light on things that cross the horizon. `layout.js` says where everything sits |
| `js/life/` | `creatures.js` draws the shared visitors, `mamsha.js` and `zonte.js` the local ones, `kite.js` the kid with the kite, `walkers.js` who comes along the Path, `director.js` decides when they appear |
| `js/build/` | Castles. `sand.js` is the physics and has no drawing in it, with the grid in `grid.js` and weight and breaking in `loads.js`; `tools.js` is what each tool does and `shapes.js` its letters, walls and buckets; `surface.js` draws the sand with the graphics chip, `view.js` places it and `effects.js` pours; `panel.js` the buttons; `yard.js` ties them together; `store.js` saves; `free.js` has the rules of the free plots; `file.js` reads and writes castle files; `extras.js` and `photo.js` are the name, Polaroid and file buttons |
| `js/dive/` | Scuba, put away for now (see `AWAY` in `js/scene/props.js`): the rules (shared with the server), cutting gear loose, what lives there, the logbook, and the squid |
| `js/surf/` | Surfing: how a board and a wave behave, and what they look like |
| `js/net/`, `server/` | The shared beach: the phone's side and the server's. See [server/README.md](server/README.md), and [server/SETUP.md](server/SETUP.md) to turn on sign-in by email, and [server/BTCPAY.md](server/BTCPAY.md) to get payments ready |
| `js/pay/` | The pay buttons' sheet. Not connected yet |
| `js/comb/` | The walk. `strand.js` lays out the finds, `finds.js` is what they are and look like, `walk.js` is the walk itself, `bag.js` keeps what was found; `pool.js` is how sats will be shared out, for the server |
| `js/music.js`, `js/sound.js` | The radio: original music played live, no recordings; and when it plays |
| `js/ui/` | Status, cards and the testing panel |
| `tests/`, `tools/` | Tests and the local web server |

## Never lose a castle

Every new version must open the castles of every version before it. `tests/saves` holds castles saved by each one, and publishing stops if any of them no longer opens whole. When the saved format changes: raise `FORMAT` in `js/build/sand.js`, keep the old reader, and add a sample saved by the new format. Never edit or delete a sample.

The game also keeps the original of any castle it upgrades, and leaves alone any castle it cannot read. A castle that loses its plot to somebody else is put aside on the phone, never deleted. Villas and Beach plots still live only in the browser that built them, so clearing its data, or a private tab, loses them.

## Plots

| Name | In the code | Sand | How you get it |
|---|---|---|---|
| **Villa** | `powder` | Dry powder, never flooded | Highest bid |
| **Path** | `path` | Dry, between the signs | Free. Stands 30 minutes, then a kid (by day) or a cat or dog (by night) knocks it down |
| **Beach** | `semi` | Semi-wet, until high tide | From 1 sat |
| **Surf** | `wet` | Wet, by the waves | Free, until the tide |

Nobody owns a castle on the Path or the Surf, so once it is finished it cannot be changed, even by its builder. The rules are in `js/build/free.js`.

## What is real

- **Sun and moon:** calculated for each beach. The sign turns when Mamsha's sun is 6° below the horizon. They stand where they really are, seen from a beach that looks almost due north (Mamsha) or due south (El Zonte), and shadows follow them.
- **Stars:** the real ones for the place and the minute. The lists in `js/scene/starlist.js` and `starfaint.js` are made from [d3-celestial](https://github.com/ofrohn/d3-celestial), © 2015 Olaf Frohn, BSD 3-Clause License.
- **The horizon:** the Guggenheim off to the left at Mamsha, and rocky green headlands on both sides at El Zonte, simplified. The cliff behind each beach is part invented.
- **Tide:** fitted to published tables for Abu Dhabi and La Libertad (December 2026 to January 2027), usually within about 10 minutes then, and up to about 30 minutes in other months checked. Around each spin the two tides ease into each other over two hours. For play only, never for navigation or swimming.

Nostr signatures are checked with [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1), © Paul Miller, MIT License, installed from npm. It is the only package the game needs, and only the server uses it.

Fonts: Caveat Brush and Figtree (SIL Open Font License), loaded from jsDelivr. Without a connection the game falls back to system fonts.
