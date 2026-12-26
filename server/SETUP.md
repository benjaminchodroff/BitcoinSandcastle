# Setting up sign-in by email

Status on 26 December 2026: **not set up yet.** Until it is, the game says that signing in by email is not set up yet. Then only people with a Nostr signer can sign in, and only they can rent the board. Everything else works. No code has to change: the steps below are all in Resend and Cloudflare, and can be done from a phone.

You need a [Resend](https://resend.com) account, a domain of your own, and the Cloudflare account that runs the server. **Never put the API key in this repository or in a chat.** It goes from Resend straight into Cloudflare.

## 1. Verify the domain in Resend

1. Open **Domains** → **Add Domain** and type your domain.
2. If its DNS is at Cloudflare, choose **Sign in to Cloudflare**, and Resend adds the records itself. Otherwise copy each record from the **Records** tab to your DNS provider, exactly as shown.
3. Wait until the domain says **verified**. That often takes 15 minutes, but can take up to 72 hours.

To try things out first, skip this step and leave out `MAIL_FROM` below. Codes then come from `onboarding@resend.dev`, and reach only the address of your own Resend account.

## 2. Make an API key in Resend

Open **API Keys** → **Create API Key**. Call it `bitcoin-sandcastle`, choose the permission **Sending access**, and limit it to your domain if you verified one. Resend shows the key once, so go straight on to step 3.

## 3. Add the secrets in Cloudflare

Open **Workers & Pages** → `bitcoin-sandcastle` → **Settings** → **Variables and Secrets** → **Add**.

| Type | Variable name | Value |
| --- | --- | --- |
| Secret | `RESEND_KEY` | The key from step 2 |
| Secret | `MAIL_FROM` | `Bitcoin Sandcastle <login@example.com>`, with your verified domain |

Then choose **Deploy**.

- Choose **Secret** for both, not plain text. A plain variable is wiped the next time the repository is published. A secret stays.
- Do not use **Build variables and secrets**, a different list on the Build page. The running server cannot see those.

## 4. Check it

1. Reload the game, tap the beach sign and choose **Sign in**. There is now a box for an email address.
2. Send yourself a code and sign in. Look in the spam folder if it does not come.
3. Sign in on a second phone. The same finds should be there.
4. With a verified domain, try an address that is not the one of your Resend account.

## If it does not work

| The game says | What to look at |
| --- | --- |
| Signing in by email is not set up yet | `RESEND_KEY` is missing, misspelt or not deployed, or the page was not reloaded |
| The email could not be sent | Resend refused it. The domain is not verified, `MAIL_FROM` uses another domain, or the key is wrong. Resend's **Logs** page says which. So do the Worker's live logs in Cloudflare, on a line that starts with `email not sent` |
| Too many codes | One address gets 3 an hour, one network 10 an hour |
| No more emails today | 80 a day for everybody together. Resend's free plan allows 100 a day. The number is `PER_DAY` in `accounts.js` |

## To change the key, or turn it off

To change it, make a new key in Resend, replace `RESEND_KEY` in Cloudflare, check that a code arrives, and then delete the old key in Resend. To turn email off, delete `RESEND_KEY` in Cloudflare. People stay signed in, and no finds are lost.

## Nostr

Needs no setup, and works already. The button appears only in a browser with a Nostr signer (NIP-07), which browsers on an iPhone usually do not have.

## Optional: stop the failing preview builds

Cloudflare also tries to build every branch that is not `main`. For this Worker those previews fail, whatever the code is. The real build of `main` is not affected. To stop them, turn off **Enable Preview Builds** in the Worker's **Settings** → **Build** → **Branch control**.
