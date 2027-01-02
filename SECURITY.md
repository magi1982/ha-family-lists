# Security

## Reporting a vulnerability
Please **do not** open a public issue. Use GitHub's *Report a vulnerability* (Security tab → Advisories).
You get an answer within 7 days.

## Threat model
| Asset | Protection |
|---|---|
| The home network / Home Assistant | Never reachable from the web: only outgoing HTTPS from Home Assistant. |
| What the web may change | Only the done flag of items Home Assistant published itself (random UUIDs). Reversible. |
| List contents on the web | Paired devices only (one-time code from Home Assistant → random 256-bit device key), or Cloudflare Access with Worker-side JWT check; no logs, no indexing. |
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

## Review summary (v0.4.0 – sign-in with pairing codes)
| # | Category (CWE) | Risk | Measure |
|---|---|---|---|
| P1 | Brute force of the code (CWE-307) | High | 6 digits from `secrets`, valid once, 10 min, 3 tries per address and 20 in total (counters in D1), then gone; 10 tries/min per address and 30/min overall. Only admins and the users an admin chose in *Pairing allowed for* (default: nobody) make codes; only admins remove devices. Expected success of an attacker: at most 20 in 1 000 000 per code that you made yourself. |
| P2 | Lock-out of the family (CWE-645) | Low | No account lock: a wrong try only uses up the current code; a new one is one tap away. |
| P3 | Code leaks from the database (CWE-312) | Low | Only HMAC(key A, code) is stored; device keys only as SHA-256. |
| P4 | Code in the QR link (CWE-598) | Low | Code is in the URL fragment (`#pair=`), never sent to the server, removed from the address at once; `Referrer-Policy: no-referrer`. |
| P5 | Session theft (CWE-614, CWE-1004) | Medium | `__Host-` cookie, Secure, HttpOnly, SameSite=Strict; header copy in the app's own storage (needed on iPhone Home Screen apps) – no third-party script can read it under the strict CSP. Removing a device works at once; idle expiry (default 90 days). |
| P6 | Privilege mix (CWE-441) | High | Device keys never open `/api/sync/*`; HMAC signatures never open page data. |
| P7 | Untrusted device list into the home (CWE-20) | Medium | Exact schema (uuid, name ≤ 40 cleaned, two integers), max. 100 entries; shown with `textContent` only. |
| P8 | Indexing / scraping | Low | `robots.txt` disallow all, `X-Robots-Tag: noindex, nofollow, noarchive, noai`; without a device only the empty app code is served. |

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

## Updates

Known gaps in packages: critical and high within 7 days, all others within 30 days. A weekly check looks for them.
Every scanner must first find a planted error (`.github/scripts/security_check.py`). If it does not, the check is red.
