# Security

## Reporting a vulnerability
Please **do not** open a public issue. Use GitHub's *Report a vulnerability* (Security tab → Advisories).
You get an answer within 7 days.

## Threat model
| Asset | Protection |
|---|---|
| The home network / Home Assistant | Never reachable from the web: only outgoing HTTPS from Home Assistant. |
| What the web may change | Only the done flag of items Home Assistant published itself (random UUIDs). Reversible. |
| List contents on the web | Cloudflare Access (allowed e-mails), Worker-side JWT check, no logs. |
| Keys | Two separate 256-bit keys (request / response), stored only in the config entry and as Worker secrets. |

## How the code is checked
| Check | Tool | Where |
|---|---|---|
| Static analysis Python + JavaScript | GitHub CodeQL (default setup) | repository settings |
| Python security linter | Bandit | `.github/workflows/security.yml` |
| Unsafe DOM sinks / eval | ESLint + `eslint-plugin-no-unsanitized` | same workflow |
| No real config committed | template placeholder check | same workflow |
| Secrets | GitHub secret scanning + push protection | repository settings |
| Dependencies | Dependabot (Actions, npm) | `.github/dependabot.yml` |
| Manifest / structure | hassfest, HACS validation | `validate.yml` |
| Protocol, signatures, access control | pytest + `node --test`, incl. Python ↔ Worker interop | `validate.yml` |

## Review summary (v0.1.0)
| # | Category (CWE) | Risk | Measure |
|---|---|---|---|
| 1 | Inbound attack surface (CWE-1125) | High | No inbound connection to the home at all; Home Assistant polls. |
| 2 | Missing authentication (CWE-306) | High | Cloudflare Access in front of everything + Worker verifies the Access JWT (RS256, `iss`, `aud`, `exp`, `nbf`) itself. |
| 3 | Confused deputy / privilege mix (CWE-441) | High | Service token (`common_name`) may only use `/api/sync/*`; e-mail users only the page. |
| 4 | Forged or tampered messages (CWE-345) | High | HMAC-SHA256 on every request (key A) and response (key B), separate keys, constant-time verify. |
| 5 | Replay (CWE-294) | Medium | ±60 s window, nonces stored in D1 and refused twice, response bound to the request nonce. |
| 6 | Untrusted input into the home (CWE-20) | High | Exact schema, size limit 64 KB, only own UUIDs, only shared lists, only status flags; everything else dropped. |
| 7 | Open redirect / SSRF (CWE-601, CWE-918) | Medium | Fixed https origin with DNS name only (no IP, port, path, userinfo); redirects never followed. |
| 8 | Stored XSS (CWE-79) | Medium | Page: CSP `default-src 'none'`, no inline code, `textContent` only. Panel: every value escaped, icons whitelisted. |
| 9 | CSRF (CWE-352) | Medium | Same `Origin`, `Sec-Fetch-Site`, custom header and JSON content type required. |
| 10 | Clickjacking (CWE-1021) | Low | `frame-ancestors 'none'`, `X-Frame-Options: DENY`. |
| 11 | Resource exhaustion (CWE-400) | Low | Body limits (1 MB / 1 KB), max. 50 lists × 500 items, rate limit 120 ticks/min, AI at most once per minute per list. |
| 12 | Information exposure (CWE-200, CWE-532) | Medium | Entity ids and uids stay home, e-mail addresses stripped from list names, no Worker logs, errors without details, diagnostics redacted. |
| 13 | Secrets in code (CWE-798) | High | Keys generated at runtime, shown once; Worker secrets via `wrangler secret`; real config only in git-ignored `wrangler.local.toml`. |
| 14 | Prompt injection (CWE-1427) | Low | AI output only becomes cleaned, length-limited category names. |
