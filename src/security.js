import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

export const newToken = () => randomBytes(24).toString('base64url');
export const sha = t => createHash('sha256').update(t).digest('hex');
export const digits = n => Array.from({ length: n }, () => randomInt(10)).join('');

export function hashSecret(plain) {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${scryptSync(plain, salt, 32).toString('base64url')}`;
}
export function checkSecret(plain, stored) {
  const [salt, hash] = String(stored).split('.');
  if (!salt || !hash) return false;
  return timingSafeEqual(scryptSync(plain, Buffer.from(salt, 'base64url'), 32), Buffer.from(hash, 'base64url'));
}
const DUMMY = hashSecret('nobody');
// Same work whether or not the account exists, so timing does not reveal it.
export const checkUser = (plain, user) => checkSecret(plain, user ? user.pass_hash : DUMMY) && !!user;

const mac = text => createHmac('sha256', config.secret).update(text).digest('base64url').slice(0, 22);
export const sign = parts => { const t = parts.join('.'); return `${t}.${mac(t)}`; };
export function unsign(text) {
  const s = String(text), i = s.lastIndexOf('.');
  if (i < 1) return null;
  const a = Buffer.from(s.slice(i + 1)), b = Buffer.from(mac(s.slice(0, i)));
  return a.length === b.length && timingSafeEqual(a, b) ? s.slice(0, i).split('.') : null;
}

// A secret text that only this server can read, for a limited time.
const boxKey = () => createHmac('sha256', config.secret).update('seal').digest();
export function seal(text, ms, now = Date.now()) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', boxKey(), iv);
  return Buffer.concat([iv, c.update(`${now + ms}.${text}`), c.final(), c.getAuthTag()]).toString('base64url');
}
export function unseal(sealed, now = Date.now()) {
  try {
    const b = Buffer.from(String(sealed), 'base64url'), d = createDecipheriv('aes-256-gcm', boxKey(), b.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(b.subarray(-16));
    const t = Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString(), i = t.indexOf('.');
    return Number(t.slice(0, i)) > now ? t.slice(i + 1) : null;
  } catch { return null; }
}

// In-memory limiter: enough for one server process.
const hits = new Map();
export function tooMany(key, max, ms) {
  const now = Date.now(), h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + ms }); return false; }
  return ++h.n > max;
}
export const clearHits = key => hits.delete(key);
setInterval(() => { const n = Date.now(); for (const [k, h] of hits) if (h.until < n) hits.delete(k); }, 60_000).unref();
