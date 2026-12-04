// Cross-check: signatures made in Python verify in the Worker and vice versa. Called by test_interop.py.
import { verifyRequest, signResponse } from '../worker/src/security.js';
const [keyReq, keyRes, method, path, ts, nonce, sig, bodyHex, now] = process.argv.slice(2);
const body = Uint8Array.from(Buffer.from(bodyHex, 'hex'));
const headers = new Headers({ 'x-fl-time': ts, 'x-fl-nonce': nonce, 'x-fl-signature': sig });
try {
  await verifyRequest(keyReq, method, path, headers, body, Number(now));
  const out = await signResponse(keyRes, nonce, 200, body, Number(now));
  process.stdout.write(JSON.stringify({ ok: true, ...out }));
} catch (e) {
  process.stdout.write(JSON.stringify({ ok: false, error: e.message }));
}
