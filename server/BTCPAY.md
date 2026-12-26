# Setting up payments with BTCPay Server

Status on 25 December 2026: **the code is ready, and payments are off** until the secrets of step 6 are in Cloudflare. Adding them **opens renting Beach plots to everybody, with real sats**. Until then nothing is charged, and everything that is free stays free.

The game uses BTCPay's Greenfield API with an API key. It is used for Beach plots and the "Rent Me" board. Bids for Villas are not connected yet. Hidden sats have a guide of their own: [HIDDEN-SATS.md](HIDDEN-SATS.md). Surfing and diving are free.

You need a BTCPay Server, a Lightning node behind it that can receive, and the Cloudflare account that runs the game's server. The menu names below are those of BTCPay Server 2.5. An older version may differ a little.

**Never put the API key or the webhook secret in this repository or in a chat.** They go from BTCPay straight into Cloudflare.

## 1. Check that BTCPay can be reached

The game's server runs at Cloudflare, so it must be able to open your BTCPay address from the internet.

1. Turn off Wi-Fi on your phone and open the address. It must start with `https://` and show the sign-in page, with no warning about the certificate.
2. An address that works only at home or only over Tor will not do.
3. If a firewall or Cloudflare Access stands in front of it, it must let the game's server through to `/api/`.

## 2. Make a store for the game

Make a new store called `Bitcoin Sandcastle`, apart from any other you have. The key in step 4 then reaches nothing but the game.

Then open **Settings** → **General**, and copy the **store ID**. You need it in step 6.

## 3. Connect Lightning, and make sure it can receive

1. In the store, open **Lightning**. Choose **Use internal node** if your server runs one. Otherwise choose **Use custom node**, fill in the connection, press **Test connection** and save.
2. Open **Public Node Info**. The node must be **Online**.
3. Check that the node has **inbound liquidity**: room in its channels for sats to come in. A channel you have just opened yourself has none. You can buy a channel from a Lightning service provider. BTCPay's [guide to Lightning](https://docs.btcpayserver.org/LightningNetwork-Setup/) lists some.
4. Back up the node as that guide says. Sats in Lightning channels cannot be brought back from the seed words alone.

**Try it by hand before going on.** In the store, make an invoice of `1` in the currency `SATS`, and pay it over Lightning from a phone wallet. Then try `1000`. Both must become **Settled**. Renting a Beach plot starts at 1 sat, so do not go on if the small one fails. Some services have a minimum.

## 4. Make an API key

1. Open **Account** → **Manage Account** → **API Keys**, and generate a new key. Call it `bitcoin-sandcastle`.
2. Tick only these two permissions:

| Permission | Name in BTCPay |
| --- | --- |
| View invoices | `btcpay.store.canviewinvoices` |
| Create an invoice | `btcpay.store.cancreateinvoice` |

3. For **both**, choose **Select specific stores**, and pick `Bitcoin Sandcastle`.

Such a key can ask for money, and see whether it came. It cannot send any, and it cannot see your other stores. Do not tick anything about payouts, pull payments, wallets or the Lightning node. Paying out hidden sats has a key of its own: see [HIDDEN-SATS.md](HIDDEN-SATS.md).

## 5. Make a webhook

This is how BTCPay tells the game that somebody has paid.

1. In the store, open **Settings** → **Webhooks** → **Create Webhook**.
2. **Payload URL:** `https://bitcoin-sandcastle.benjaminchodroff.workers.dev/btcpay`
3. **Secret:** BTCPay fills one in. Press the eye and copy it for step 6.
4. Leave **Automatic redelivery** and **Enabled** on.
5. Under **Events**, choose **Send specific events**, and tick the two for **Is Settled** and **Expired**. Not "Payment Settled" or the other kinds of "Expired".
6. Press **Add Webhook**.

The game does not trust a delivery alone: it checks the signature, and then asks BTCPay itself whether the invoice is paid. If a delivery gets lost, the player's phone asks as well.

## 6. Add the secrets in Cloudflare

Open **Workers & Pages** → `bitcoin-sandcastle` → **Settings** → **Variables and Secrets** → **Add**.

| Type | Variable name | Value |
| --- | --- | --- |
| Secret | `BTCPAY_URL` | The address, such as `https://btcpay.example.com`, with no `/` at the end |
| Secret | `BTCPAY_STORE` | The store ID from step 2 |
| Secret | `BTCPAY_KEY` | The API key from step 4 |
| Secret | `BTCPAY_HOOK` | The webhook secret from step 5 |

**This turns payments on.** When you are ready, choose **Deploy**.

- Choose **Secret** for all four, not plain text. A plain variable is wiped the next time the repository is published. A secret stays.
- Do not use **Build variables and secrets**, a different list on the Build page. The running server cannot see those.


## 7. Check it

1. Open [the server's page](https://bitcoin-sandcastle.benjaminchodroff.workers.dev/). After `payments` it says how things are:

| `payments` | What it means |
| --- | --- |
| `off` | None of the secrets are there, or they were not deployed |
| `on` | All is well |
| `on, but BTCPAY_HOOK is missing` | It works, but only while the player's phone is open |
| `something is missing…` | One of the first three is missing, or the address does not start with `https://` |
| `the key is wrong` | `BTCPAY_KEY` was not copied whole, or was deleted in BTCPay |
| `the key may not see this store` | A permission is missing, or the key is for another store |
| `no such store or address` | `BTCPAY_STORE` or `BTCPAY_URL` is wrong |
| `BTCPay cannot be reached` | The server is down, or closed to the internet: see step 1 |

2. Reload the game, tap an empty Beach plot and then the key, and pay the 1 sat. A tick appears, and the plot opens.
3. In BTCPay the invoice is **Settled**, and under the webhook the delivery has a green mark.

If a storm comes up over the beach, BTCPay did not answer twice in a row. The Worker's own page says since when, under `lifeguard`. It clears by itself. If the game says that payments are down, BTCPay made no Lightning invoice. The Worker's live logs in Cloudflare say why, on a line that starts with `btcpay:`.

The same page counts what was `paid`, how many `sats`, and how many payments are `owed` back. An owed one came in after somebody else had got the plot. That should almost never happen. The logs name the invoice, and you can refund it in BTCPay.

## If the key gets out, or to turn payments off

- **The key:** delete it under **API Keys** in BTCPay. It stops working at once. Then make a new one, and replace `BTCPAY_KEY` in Cloudflare.
- **The webhook secret:** change it in the webhook in BTCPay, and replace `BTCPAY_HOOK` in Cloudflare.
- **To turn payments off:** delete `BTCPAY_KEY` in Cloudflare. Renting then says "Not open yet". Plots already rented stay rented until high tide.
