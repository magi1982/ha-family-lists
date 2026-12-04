// Crypto helpers: HMAC signatures (Home Assistant <-> Worker) and Cloudflare Access JWT verification.
// Only the Web Crypto API is used – no dependencies.

const enc = new TextEncoder();
export const CLOCK_SKEW = 60; // seconds
const HEX64 = /^[0-9a-f]{64}$/;
const NONCE = /^[0-9a-f]{32}$/;

export function hexToBytes(hex) {
  if (typeof hex !== 'string' || hex.length % 2 || !/^[0-9a-f]*$/.test(hex)) throw new Error('hex');
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  return out;
}

export function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(bytes) {
  return bytesToHex(await crypto.subtle.digest('SHA-256', bytes));
}

async function hmacKey(hexKey) {
  if (!HEX64.test(String(hexKey || ''))) throw new Error('key');
  return crypto.subtle.importKey('raw', hexToBytes(hexKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function hmacHex(hexKey, text) {
  return bytesToHex(await crypto.subtle.sign('HMAC', await hmacKey(hexKey), enc.encode(text)));
}

export async function requestBase(method, path, ts, nonce, body) {
  return `FL1-REQ\n${method.toUpperCase()}\n${path}\n${ts}\n${nonce}\n${await sha256Hex(body)}`;
}

export async function responseBase(nonce, ts, status, body) {
  return `FL1-RES\n${nonce}\n${ts}\n${status}\n${await sha256Hex(body)}`;
}

/** Verify a signed request from Home Assistant. Returns the nonce or throws. Constant-time via subtle.verify. */
export async function verifyRequest(keyHex, method, path, headers, body, now = Date.now() / 1000) {
  const ts = headers.get('x-fl-time') || '';
  const nonce = headers.get('x-fl-nonce') || '';
  const sig = headers.get('x-fl-signature') || '';
  if (!/^\d{1,12}$/.test(ts) || !NONCE.test(nonce) || !HEX64.test(sig)) throw new Error('unsigned');
  if (Math.abs(Math.floor(now) - Number(ts)) > CLOCK_SKEW) throw new Error('clock');
  const base = await requestBase(method, path, ts, nonce, body);
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(keyHex), hexToBytes(sig), enc.encode(base));
  if (!ok) throw new Error('signature');
  return { nonce, ts: Number(ts) };
}

export async function signResponse(keyHex, nonce, status, body, now = Date.now() / 1000) {
  const ts = Math.floor(now);
  return { 'X-FL-Time': String(ts), 'X-FL-Signature': await hmacHex(keyHex, await responseBase(nonce, ts, status, body)) };
}

// ------------------------------------------------------------------------------------------------ Access JWT
const b64urlToBytes = (s) => {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const b64urlJson = (s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

let certCache = { team: '', at: 0, keys: [] };

async function accessKeys(team, fetcher, force = false) {
  const now = Date.now();
  if (!force && certCache.team === team && now - certCache.at < 3600_000 && certCache.keys.length) return certCache.keys;
  const res = await fetcher(`https://${team}/cdn-cgi/access/certs`, { redirect: 'error' });
  if (!res.ok) throw new Error('certs');
  const data = await res.json();
  const keys = (data && Array.isArray(data.keys) ? data.keys : []).filter((k) => k && k.kty === 'RSA' && typeof k.kid === 'string');
  certCache = { team, at: now, keys };
  return keys;
}

export function resetCertCache() { certCache = { team: '', at: 0, keys: [] }; }

/**
 * Verify the Cf-Access-Jwt-Assertion header (RS256, issuer, audience, expiry).
 * Cloudflare Access already blocks unauthenticated requests; this is the second lock inside the Worker.
 */
export async function verifyAccessJwt(token, { team, aud, fetcher = fetch, now = Date.now() / 1000 }) {
  if (!team || !aud || typeof token !== 'string' || token.length > 8192) throw new Error('jwt');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('jwt');
  let header; let claims;
  try { header = b64urlJson(parts[0]); claims = b64urlJson(parts[1]); } catch (e) { throw new Error('jwt'); }
  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('jwt');
  let keys = await accessKeys(team, fetcher);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) { keys = await accessKeys(team, fetcher, true); jwk = keys.find((k) => k.kid === header.kid); }
  if (!jwk) throw new Error('jwt_key');
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error('jwt_sig');
  const audList = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (claims.iss !== `https://${team}` || !audList.includes(aud)) throw new Error('jwt_claims');
  if (typeof claims.exp !== 'number' || claims.exp < now - CLOCK_SKEW) throw new Error('jwt_exp');
  if (typeof claims.nbf === 'number' && claims.nbf > now + CLOCK_SKEW) throw new Error('jwt_nbf');
  return claims;
}
