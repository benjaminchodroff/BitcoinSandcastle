# The shared beach

A small Cloudflare Worker with one Durable Object. It keeps every castle and passes changes on to every phone. The game itself still runs on the phones: the server does not simulate sand, it decides who may change what. Without the server the game plays alone.

- `rules.js`: who may build where, and when a castle is over. No server in it, so `npm test` checks it.
- `orders.js`: what the owner has asked for, such as taking a castle down, and names to hide from the high scores.
- `scores.js`: the high scores of surfing.
- `index.js`: the Worker, the connections and the storage.
- `../wrangler.jsonc`: the settings.

## Put it online (from a phone is fine)

In the Cloudflare dashboard: Workers & Pages → Create → Import a repository → `BitcoinSandcastle`. Then:

- Project name: `bitcoin-sandcastle` (it must match `name` in `wrangler.jsonc`)
- Build command: empty
- Deploy command: `npx wrangler deploy`

The game is then at `https://bitcoinsandcastle.benchodroff.com`, the address in `wrangler.jsonc`, which Cloudflare sets up by itself because the domain is there too. `/status` says how many people and castles there are, and so does `https://bitcoin-sandcastle.benjaminchodroff.workers.dev`, where BTCPay sends its messages. `tools/build.mjs` puts the website together, and runs the tests first: if one fails, nothing is published.

The game used to be at `benjaminchodroff.github.io/BitcoinSandcastle`. GitHub Pages still publishes this repository there, but `index.html` goes straight on to `moved/index.html`, which takes what the browser had saved along (`moves.js`). The game looks for it there (`js/net/server.js`). Every push to `main` publishes it again.

## Emails about sales, and taking things down

Add the secret `OWNER_MAIL` in Cloudflare: your email address, the way [SETUP.md](SETUP.md) adds the others. From then on `sales.js` emails you about every payment, with a link to what was paid for. An email waits in the table `news` until Resend has taken it, for a week at most.

Sign in to the game with the same address, and the cards of other people's castles, Villas, rented plots and the board have **Take down**. The Worker's own page shows under `emails` whether this is on.

## If something is lost

Everything the beach keeps is in one database. There are two ways back, and both reach 30 days:

- **Rewind.** Cloudflare can take the database back to any moment. Best after a mistake that touched everything.
- **Daily copies.** Once a day `copies.js` puts a copy of everything into a second database (`vault.js`), which has nothing to do with the first. Best for one castle, or if the first database is damaged. Codes, sign-ins and castles that are over are not in it, so people sign in again.

Add one of these to `orders.js`, with the next id and the time now, and push it:

| Order | What it does |
|---|---|
| `{ id: 9, at: '…', do: 'restore castle', plot: 'powder:5', from: '2026-12-27T09:00:00Z' }` | One castle, from the last copy before `from`. What stands there now is put away. Not if the Villa has another owner now |
| `{ id: 9, at: '…', do: 'rewind', from: '…' }` | The whole beach, as it was at that moment |
| `{ id: 9, at: '…', do: 'restore copy', from: '…' }` | The whole beach, from the last daily copy before `from` |
| `{ id: 9, at: '…', do: 'drill' }` | Checks that rewinding works, away from the beach |

A copy is made before each of the great ones, so they can be taken back. The game then forgets payments made after `from`. An email to `OWNER_MAIL` lists them. Each order is done once. The Worker's own page shows under `backup` when the last copy was made, how many castles are in it, and whether the drill worked.

Rewinding does not work on your own computer: Cloudflare has it only for the real server.

## Orders from the owner

To take a castle down, bring one back, or remove a rude name, add a line to `orders.js` and push it. Only people who can change this repository can do that, so there is no password to keep. The server does it once, within a minute or two, when Cloudflare has published the change. Orders are public, like the rest of the repository.

`hide sats` adds sats of your own to the pool of hidden ones: see [HIDDEN-SATS.md](HIDDEN-SATS.md).

Castles that are over or taken down are kept in the table `past`, the last 1,000 of them.

## Signing in

Finds can be kept in an account. `accounts.js` has the rules. A code by email needs two secrets in Cloudflare, `RESEND_KEY` and `MAIL_FROM`. [SETUP.md](SETUP.md) says how to set them up, step by step. [BTCPAY.md](BTCPAY.md) does the same for payments: `btcpay.js` talks to BTCPay, and `pays.js` keeps the book of payments and rents.

`MAIL_API` is only for the tests: it sends the emails to a pretend mailbox instead of Resend.

Without `RESEND_KEY`, the game says that signing in is not open yet. A code has six digits, lasts ten minutes and allows five tries. An address gets at most 3 an hour, a network 10 an hour, and everybody together 80 a day. Signing in with Nostr needs no settings: the phone signs a challenge (NIP-42), and the package `@noble/secp256k1` checks it.

## Dives

`dives.js` makes up each dive as one random number. `js/dive/rules.js` lays out the sea from it, the same on the phone and here. When a dive is over, the server checks the result against the gear it placed and the time that has passed, and works out the weight itself. Each dive counts once.

The totals are in the table `reefs`. To change how anything about dives is kept, add a step at the end of `STEPS`: it runs once, on what is already there. Never change an old step, and never empty the table.

## What it knows about people

The phone makes up a random key, which proves that an unfinished castle is its own. The server stores only a hash of it, and a salted hash of the network address, to stop one person taking every plot. Neither is ever sent to other players.

An account holds counts of finds, and how its owner signs in: a salted hash of the email address, or a Nostr public key. The address itself passes through to Resend to send the code, and is not stored here, with one exception: the owner of a Villa can ask for an email when somebody bids. Then the address is kept until they stop it or delete the account. The address of the owner of the beach is a secret in Cloudflare. "Delete account" removes all of it.

## Messages

JSON over a WebSocket at `/live`. A plot is written `path:3` or `wet:12`. Times are in milliseconds since 1970, by the server's clock.

| From | Message | Meaning |
|---|---|---|
| phone | `{k:"hello", key}` | First message. The key is 32 hex digits |
| server | `{k:"all", v, now, people, castles}` | Everything standing now |
| phone | `{k:"put", id, p, s, n, done, ago}` | My castle on plot `p`: the sand `s`, as the game saves it, its name, whether it is finished, and how long ago that was. Empty sand clears the plot |
| server | `{k:"ok", id, p, now, t, f}` | Kept |
| server | `{k:"no", id, p, why, now, castle}` | Not kept: `taken`, `finished`, `one`, `network`, `over`, `closed`, `slow`, `bad` or `newer`, with the castle that is there |
| server | `{k:"castle", now, castle}` | Someone's castle has changed: `{p, s, t, f, n, mine}` |
| server | `{k:"gone", p}` | A plot was cleared |
| server | `{k:"people", n, surf}` | How many are on the beach, and how many are surfing at each |
| phone | `{k:"surf", do:"in", beach}`, `{k:"surf", do:"out"}` | Start and stop surfing |
| server | `{k:"surf", at, you}` or `{k:"surf", full:true}` | Your place on the wave, 0 to 9, or no room |
| server | `{k:"surf", came}`, `{k:"surf", left}` | Somebody came or went |
| both | `{k:"surf", v:[14 numbers]}` | Where a surfer is (`pack` in `js/surf/ride.js`). The server adds `i`, the place, and passes it to the others on that beach. It keeps nothing. About 3 to 7 a second with company, one every 4 seconds alone, at most 15 a second |
| phone | `{k:"ask", id, do, ...}` | About an account: `code`, `enter`, `dare`, `nostr`, `save`, `out` or `forget` |
| phone | `{k:"ask", id, do:"link", pub}` | Signing in with a signer app (Nostr Connect): the game will use this key on `/relay` for 15 minutes |
| phone | `{k:"ask", id, do:"dive", beach}` | Starts a dive. Answered with `{dive, seed, at, reef}`. No account needed |
| phone | `{k:"ask", id, do:"dived", dive, gear, notes, secs}` | A dive is over: `gear` is `[which, slips]` for each piece sent up, `notes` the photos and finds. Answered with `{kg, reef}`, or `no` and why |
| phone | `{k:"swim", b, x, y, a, up}` | Where I am diving, about every 1.5 seconds. `{k:"swim", out:1}` when I am out of the water |
| server | `{k:"swim", i, x, y, a, up}` | Another diver, under a number made up for this dive. `gone` when they leave. Passed on, never kept |
| phone | `{k:"ask", id, do:"ride", beach}` | A minute of surfing begins. Answered with `{run}`, good once |
| phone | `{k:"ask", id, do:"rode", run, rides, name}` | It is over: what the finger did, as `js/surf/tape.js` writes it. The server rides it again and counts the points. Answered like `board`, or `no` |
| phone | `{k:"coil", b, x, y}` | Where the detector is, when signed in. Answered with `{k:"coil", v}`: how loud, 0 to 1 |
| phone | `{k:"ask", id, do:"dig", b, x, y}` | Digs for hidden sats. `{find: {id, n, until}}` if there were any |
| phone | `{k:"ask", id, do:"rent", p:"powder:5", sats}` | An invoice for a Villa: to buy it, to bid, or to keep it. Which of them follows from who asks. `paid` then answers `paid`, or `back` if the sats go back |
| phone | `{k:"ask", id, do:"refund", bid}` | A link for the sats of a bid that go back. `refunded` says whether they have been taken |
| phone | `{k:"ask", id, do:"alert", mail}` | An email when somebody bids for a Villa of theirs. Empty: no more |
| phone | `{k:"ask", id, do:"sell", keep}` | Sells finds for points; `keep` leaves one of each. Answered with `{sold, market, me}` |
| phone | `{k:"ask", id, do:"cash"}` | Takes the purse out. The `find` in the answer is then claimed like hidden sats |
| phone | `{k:"ask", id, do:"claim", find, token}` | The answer of the captcha. The find then has a `link` for wallets |
| phone | `{k:"ask", id, do:"took", find}` | Has the wallet taken them? `{state}`. `mine` lists those that wait |
| phone | `{k:"ask", id, do:"score", name}` | A surfing score, with any name; an empty name takes the player off. Answered like `board`, or `no`: `taken`, `often` or `bad` |
| phone | `{k:"ask", id, do:"board"}` | The high scores. Answered with `{top: [{n, s, ok, me}], all, me, rank}`; `ok` is a name that belongs to an account |
| phone | `{k:"ask", id, do:"rent", p}` | An invoice for a Beach plot. Answered with `{pay, request, sats, due}`, or `no` and why: `built` if somebody else has a castle there |
| phone | `{k:"ask", id, do:"paid", pay}` | Is it paid? Answered with `{state}`: `new`, `paid`, `owed`, `over` or `down` |
| phone | `{k:"ask", id, do:"rent", p:"ad"}` | An invoice for the board. `out`: sign in first; `rented`; `early` to renew |
| phone | `{k:"ask", id, do:"ad", pic, name, link}` | Its renter changes the board. `pic` is a JPEG of 1200 × 600 as base64 |
| server | `{k:"ad", ad}` | The board has changed: price, days, until, name, link, and the number of its picture, which is at `/ad/<number>.jpg` |
| server | `{k:"rents", pay, price, rents}` | Which Beach plots are rented, until when, and whether by you. Never by whom |
| server | `{k:"reef", reef}` | Kilograms of gear removed at each beach, by everybody |
| server | `{k:"said", id, ...}` | The answer, or `no` and why not |

## Try it on your computer

`npm run test:together` starts the server and two phones. By hand: `npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:8080`, `npm start`, then open `http://localhost:8080/?server=ws://localhost:8787`.

## The small relay

`/relay` is a Nostr relay for signing in only (NIP-46, kind 24133). It carries messages between the game and a player's signer app, only for keys announced with `link`, and keeps each for ten minutes, because on a phone only one of the two apps is awake at a time. The messages are encrypted: the server cannot read them. A challenge to sign (`dare`) is kept for the same reason.
