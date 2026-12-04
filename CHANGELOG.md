# Changelog

## 0.1.0
First release – the *Smart lists* module of Family Planer as its own integration, plus a secure web page.

- **All to-do lists** in a new sidebar panel *Lists*; new lists are added automatically, private lists can be left out.
- **Self-sorting categories** (built-in German/English knowledge, learned moves, 5–20 categories per list, optional AI).
- Panel: tabs, add, tick off, move, edit categories, optimise; follows the Home Assistant theme and works on phones.
- **Web page (optional)**: Cloudflare Worker behind Cloudflare Access, mobile first, light/dark, home-screen app; tick off items.
- **Security**: outgoing connections only, HMAC signatures in both directions with replay protection, strict schemas,
  only own random ids accepted, CSP without inline code, CSRF protection, rate limit, no logs.
- Diagnostic sensor *Web sync*, diagnostics without secrets.
