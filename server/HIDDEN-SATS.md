# Setting up hidden sats and selling finds

Status on 26 December 2026: **the code is ready, and hidden sats are off** until the three secrets below are in Cloudflare. Adding them means that **real sats leave your node**, to strangers. Check first whether giving prizes away like this is allowed where your players are.

Payments must work already: see [BTCPAY.md](BTCPAY.md). The menu names are those of BTCPay Server 2.5.

**Never put a secret in this repository or in a chat.** Each goes straight into Cloudflare.

## 1. The captcha: Cloudflare Turnstile

1. In the Cloudflare dashboard open **Turnstile** → **Add widget**. Call it `Bitcoin Sandcastle`.
2. **Hostname:** `bitcoinsandcastle.benchodroff.com`. Mode: **Managed**.
3. Create it. Cloudflare shows a **site key** and a **secret key**. You need both in step 4.

## 2. Let BTCPay send Lightning by itself

In your store, open **Settings** → **Payout Processors**. For Lightning, set up the **Automated Lightning Sender**, and tick the option that processes approved payouts instantly. Without it, wallets are told to wait and nothing is sent.

Your node needs **outbound** liquidity: sats on your own side of a channel. Those that players have paid you count.

## 3. A second API key, only for this

Open **Account** → **Manage Account** → **API Keys** and generate a key called `sandcastle-payout`. For the store `Bitcoin Sandcastle` alone, tick two permissions:

| Permission in BTCPay | Name |
| --- | --- |
| Create pull payments | `btcpay.store.cancreatepullpayments` |
| Archive pull payments | `btcpay.store.canarchivepullpayments` |

**This key can give away what your node can send.** The game limits itself to the pool, but somebody who stole the key would not. Keep only as much on the node as you could lose, and delete the key in BTCPay if in doubt.

## 4. Add the secrets in Cloudflare

Open **Workers & Pages** → `bitcoin-sandcastle` → **Settings** → **Variables and Secrets** → **Add**. Choose **Secret** for all three, then **Deploy**.

| Variable name | Value |
| --- | --- |
| `TURNSTILE_SITE` | The site key from step 1 |
| `TURNSTILE_SECRET` | The secret key from step 1 |
| `BTCPAY_PAYOUT_KEY` | The key from step 3 |

## 5. Check it

[The server's page](https://bitcoin-sandcastle.benjaminchodroff.workers.dev/) says how things are, under `hidden`: `sats` is `on`, `off`, or what is wrong. `pool` is what can still be found, `given` what has gone out, and `found` how many finds were paid.

**The pool starts almost empty.** It gets 2% of what the game takes in, so one month of the board adds 600 sats. To add some of your own, put an order in `orders.js`: `{ id: 2, at: '...', do: 'hide sats', sats: 1000 }`, with the next id and the time now. They are buried over the following two weeks or so.

**Selling finds** opens with the same three secrets. Its treasury gets 10% of the income, shown under `market` on the server's page. To add some of your own: `{ id: 3, at: '...', do: 'fill treasury', sats: 5000 }`. A quarter of it is shared out each Monday.

**Bids for Villas** that somebody owns open with `BTCPAY_PAYOUT_KEY` alone, because a bidder may get their sats back.

## To turn it off

Delete `BTCPAY_PAYOUT_KEY` in Cloudflare. Nothing more is buried or given. Links that were made already still work until they run out, within a day. To stop those too, archive them in BTCPay under **Pull Payments**.

## What it guards against, and what not

- Scripts cannot read where the sats are, cannot rush over the beach, and cannot skip the captcha.
- Services that solve captchas for money exist, and so do people with many accounts. That is why there is a limit for each player and network, and why the pool is small.
