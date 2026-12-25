# The shared beach

A small Cloudflare Worker with one Durable Object. It keeps the castles on the free plots (Path and Surf) and passes changes on to every phone. The game itself still runs on the phones: the server does not simulate sand, it decides who may change what. Without the server the game plays alone.

- `rules.js`: who may build where, and when a castle is over. No server in it, so `npm test` checks it.
- `orders.js`: what the owner has asked for, such as taking a castle down.
- `index.js`: the Worker, the connections and the storage.
- `../wrangler.jsonc`: the settings.

## Put it online (from a phone is fine)

In the Cloudflare dashboard: Workers & Pages → Create → Import a repository → `BitcoinSandcastle`. Then:

- Project name: `bitcoin-sandcastle` (it must match `name` in `wrangler.jsonc`)
- Build command: empty
- Deploy command: `npx wrangler deploy`

It is then at `https://bitcoin-sandcastle.benjaminchodroff.workers.dev`, which says how many people and castles there are. The game looks for it there (`js/net/server.js`). Every push to `main` publishes it again.

## Orders from the owner

To take a castle down, bring one back, or remove a rude name, add a line to `orders.js` and push it. Only people who can change this repository can do that, so there is no password to keep. The server does it once, within a minute or two, when Cloudflare has published the change. Orders are public, like the rest of the repository.

Castles that are over or taken down are kept in the table `past`, the last 1,000 of them.

## Signing in

Finds can be kept in an account. `accounts.js` has the rules. A code by email needs two secrets in Cloudflare (Worker → Settings → Variables and Secrets):

- `RESEND_KEY`: an API key from [Resend](https://resend.com) that may only send
- `MAIL_FROM`: the sender, such as `Bitcoin Sandcastle <login@example.com>`, at a domain verified with Resend. Without it, the test address `onboarding@resend.dev` is used, which reaches only the owner of the Resend account.

`MAIL_API` is only for the tests: it sends the emails to a pretend mailbox instead of Resend.

Without `RESEND_KEY`, the game says that signing in is not open yet. A code has six digits, lasts ten minutes and allows five tries. An address gets at most 3 an hour, a network 10 an hour, and everybody together 80 a day. Signing in with Nostr needs no settings: the phone signs a challenge (NIP-42), and the package `@noble/secp256k1` checks it.

## What it knows about people

The phone makes up a random key, which proves that an unfinished castle is its own. The server stores only a hash of it, and a salted hash of the network address, to stop one person taking every plot. Neither is ever sent to other players.

An account holds counts of finds, and how its owner signs in: a salted hash of the email address, or a Nostr public key. The address itself passes through to Resend to send the code, and is not stored here. "Delete account" removes all of it.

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
| server | `{k:"people", n}` | How many are on the beach |
| phone | `{k:"ask", id, do, ...}` | About an account: `code`, `enter`, `dare`, `nostr`, `save`, `out` or `forget` |
| server | `{k:"said", id, ...}` | The answer, or `no` and why not |

## Try it on your computer

`npm run test:together` starts the server and two phones. By hand: `npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:8080`, `npm start`, then open `http://localhost:8080/?server=ws://localhost:8787`.
