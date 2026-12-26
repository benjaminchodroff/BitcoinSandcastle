// "Are you a person?", asked by Cloudflare Turnstile before any sats are paid. The browser gets a token from Cloudflare, and here Cloudflare is asked whether it is good.
// Both keys are set in Cloudflare: see HIDDEN-SATS.md.
export const ACTION = 'sats';
export class Captcha {
  constructor(env, get = (...a) => fetch(...a)) { this.site = String(env.TURNSTILE_SITE || '').trim(); this.secret = String(env.TURNSTILE_SECRET || '').trim(); this.url = env.TURNSTILE_API || 'https://challenges.cloudflare.com/turnstile/v0/siteverify'; this.hosts = String(env.ALLOWED_ORIGINS || '').split(',').map(o => { try { return new URL(o.trim()).hostname; } catch { return ''; } }).filter(Boolean); this.get = get; }
  get ready() { return !!this.site && !!this.secret; }
  // what: the find it is for, so that a token cannot be used for another one. Answers 'yes', 'no', or 'down' if we cannot know.
  async person(token, what) {
    if (typeof token !== 'string' || !token || token.length > 2048) return 'no'; let d; try { const r = await this.get(this.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: this.secret, response: token }), signal: AbortSignal.timeout(8000) }); d = await r.json(); } catch { return 'down'; }
    if (!d?.success) { const why = d?.['error-codes'] || []; console.log('captcha:', why.join(' ')); return why.some(w => /secret|internal/.test(w)) ? 'down' : 'no'; } return d.action === ACTION && d.cdata === what && this.hosts.includes(d.hostname) ? 'yes' : 'no';
  }
}
