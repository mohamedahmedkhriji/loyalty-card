// Notifications on the customer's lock screen (standard Web Push: no app store, no paid service).
import { dates, tr, withLang } from './i18n.js';
import { createECDH, createHmac } from 'node:crypto';
import { sendNotification } from 'web-push';
import { brand } from './brand.js';
import { config } from './config.js';
import { RETURN_DAYS, UserError } from './core.js';
import { toTell } from './birthday.js';
import { DUE, asked } from './reviews.js';
import { tell } from './wallet.js';
import { all, one, run, tx } from './db.js';

const DAY = 86_400_000, OPEN = 9, CLOSE = 21; // offers leave between 9:00 and 21:00, Paris time

// The key pair comes from SECRET, so there is nothing more to set up. A new SECRET means customers must switch notifications on again.
function keys() {
  for (let i = 0; ; i++) {
    const k = createHmac('sha256', config.secret).update(`web-push:${i}`).digest(), e = createECDH('prime256v1');
    try { e.setPrivateKey(k); return { publicKey: e.getPublicKey('base64url'), privateKey: k.toString('base64url') }; } catch { /* outside the curve: try the next one */ }
  }
}
const pair = keys();
export const publicKey = pair.publicKey;
const subject = () => brand.email ? `mailto:${brand.email}` : config.baseUrl.startsWith('https:') ? config.baseUrl : 'mailto:contact@example.com';

let send = (sub, text, options) => sendNotification(sub, text, { ...options, timeout: 10_000, vapidDetails: { subject: subject(), ...pair } });
export const useSender = fn => { send = fn; }; // for the tests

// The address comes from the phone, so only the real notification services are accepted.
const SERVICES = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;
const size = t => typeof t === 'string' && /^[\w-]+=*$/.test(t) ? Buffer.from(t, 'base64url').length : 0;
export function addPush(card, sub, now = Date.now()) {
  let url; try { url = new URL(String(sub?.endpoint)); } catch { /* refused below */ }
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.href.length > 1000 || !SERVICES.test(url.hostname) || size(sub.keys?.p256dh) !== 65 || size(sub.keys?.auth) !== 16) throw new UserError(tr('Ce téléphone ne peut pas recevoir de notifications.'));
  return tx(() => {
    const old = one('SELECT card_id FROM pushes WHERE endpoint=? AND card_id=?', url.href, card.id);
    run('INSERT INTO pushes (card_id,endpoint,p256dh,auth,at) VALUES (?,?,?,?,?) ON CONFLICT (card_id,endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth', card.id, url.href, sub.keys.p256dh, sub.keys.auth, now);
    run('DELETE FROM pushes WHERE card_id=? AND id NOT IN (SELECT id FROM pushes WHERE card_id=? ORDER BY id DESC LIMIT 3)', card.id, card.id);
    return !old;
  });
}
export const hasPush = cardId => !!one('SELECT 1 FROM pushes WHERE card_id=?', cardId);

// The last tries, kept in memory for the admin's Notifications page.
export const tries = [];
const remember = (p, ok, code = '') => { tries.unshift({ at: Date.now(), push_id: p.id, card_id: p.card_id, ok, code: String(code).slice(0, 60) }); tries.length = Math.min(tries.length, 20); };
export const phones = () => all('SELECT p.id, p.at, p.endpoint, c.first, s.name AS shop FROM pushes p JOIN cards c ON c.id=p.card_id JOIN shops s ON s.id=c.shop_id ORDER BY p.id DESC LIMIT 30').map(({ endpoint, ...p }) => ({ ...p, by: serviceOf(endpoint) }));
export const phoneCount = () => one('SELECT COUNT(*) AS n FROM pushes').n;
const serviceOf = u => { const h = new URL(u).hostname; return h.endsWith('apple.com') ? 'Apple' : h.endsWith('googleapis.com') ? 'Google' : h.endsWith('mozilla.com') ? 'Mozilla' : 'Microsoft'; };
// One test to one phone. Answers '' when the service accepted it, else the reason.
export async function testPhone(id) {
  const p = one('SELECT p.*, c.first, c.lang, s.name, s.slug, s.color FROM pushes p JOIN cards c ON c.id=p.card_id JOIN shops s ON s.id=c.shop_id WHERE p.id=?', id); if (!p) return 'gone';
  const text = withLang(p.lang, () => JSON.stringify({ ...look(p), body: tr`Test réussi, ${p.first} ! Les notifications marchent sur ce téléphone.`, tag: `test-${Date.now()}` }));
  try { await send({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } }, text, { TTL: 300, urgency: 'high' }); remember(p, true); return ''; }
  catch (e) { const code = e.statusCode || e.code || e.message; remember(p, false, code); if (code === 404 || code === 410) { run('DELETE FROM pushes WHERE id=?', p.id); return 'gone'; } return String(code); }
}

// True when at least one phone accepted it. Phones that said stop are forgotten.
async function notify(cardId, { title, body, url, icon, tag }, { ttl = DAY, urgency = 'normal', wallet = body } = {}) {
  const text = JSON.stringify({ title, body, url, icon, tag });
  const done = await Promise.all(all('SELECT * FROM pushes WHERE card_id=?', cardId).map(async p => {
    try { await send({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } }, text, { TTL: Math.round(ttl / 1000), urgency }); remember(p, true); return true; }
    catch (e) {
      remember(p, false, e.statusCode || e.code || e.message);
      if (e.statusCode === 404 || e.statusCode === 410) run('DELETE FROM pushes WHERE id=?', p.id);
      else console.error('Notification not sent:', e.statusCode || e.code || e.message, String(e.body || '').slice(0, 200));
      return false;
    }
  }));
  return done.some(Boolean) || (wallet ? tell(cardId, title, wallet) : false); // no web notification: use the wallet card
}
export const iconOf = (color, size = 192) => `/public/icons/${/^#[0-9a-f]{6}$/.test(color) ? color.slice(1) : '9c1c12'}-${size}.png`;
const look = shop => ({ title: shop.name, url: `/r/${shop.slug}`, icon: iconOf(shop.color) });
const dateFr = dates({ day: 'numeric', month: 'long' });

// Each customer gets the notification in the language of their card.
export const welcome = (card, shop) => withLang(card.lang, () => notify(card.id, { ...look(shop), body: tr`C’est activé, ${card.first} ! Vos cadeaux et vos offres arriveront ici.`, tag: 'hello' }, { urgency: 'high', wallet: '' }));
export const reward = (card, shop, name, menu) => withLang(card.lang, () => notify(card.id, { ...look(shop), body: menu ? tr`Burger complet, ${card.first} ! ${name} offert : montrez votre carte en caisse.` : tr`Bravo ${card.first} ! Vous avez gagné ${name}. Montrez votre carte en caisse.`, tag: 'gift' }, { urgency: 'high', wallet: '' }));
export const askBody = (first, name, gift) => tr`${first}, quel jour est votre anniversaire ? ${name} vous offre ${gift} ce jour-là. Touchez pour répondre.`;
export const askBirthday = (card, shop) => withLang(card.lang, () => notify(card.id, { ...look(shop), body: askBody(card.first, shop.name, shop.bday_gift), tag: 'birthday' }, { ttl: 2 * DAY, urgency: 'high' }));
export const birthdayBody = (first, gift) => tr`Joyeux anniversaire ${first} ! Votre cadeau : ${gift.name}, avec un menu, jusqu’au ${dateFr.format(Date.parse(`${gift.until}T12:00:00Z`))}.`;
export const announce = (card, shop, body, id) => notify(card.id, { ...look(shop), body, tag: `notice-${id}` }, { ttl: 2 * DAY, urgency: 'high' });
export const offerBody = (first, gift, at) => tr`${first}, ça fait longtemps ! On vous offre ${gift} avec votre prochain menu, jusqu’au ${dateFr.format(at + RETURN_DAYS * DAY)}.`;

const hourFr = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' });
export const awake = (now = Date.now()) => { const h = Number(hourFr.format(now)); return h >= OPEN && h < CLOSE; };

// Sends every offer that waits for a phone with notifications. Called after a OUI and every 5 minutes.
let busy = null;
export const flush = (now = Date.now()) => busy ??= work(now).finally(() => { busy = null; });
async function work(now) {
  if (!awake(now)) return 0;
  const list = all(`SELECT t.id, t.card_id, k.gift, k.at, c.first, c.lang, s.name, s.slug, s.color FROM targets t JOIN campaigns k ON k.id=t.campaign_id JOIN cards c ON c.id=t.card_id JOIN shops s ON s.id=k.shop_id
    WHERE t.held=0 AND t.sent_at IS NULL AND t.used_at IS NULL AND t.returned_event IS NULL AND s.access='on' AND k.at>? AND EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id) ORDER BY k.at, t.id`, now - RETURN_DAYS * DAY);
  let sent = 0;
  const next = async () => {
    for (let t; (t = list.shift());) {
      // Marked first, so nobody can send the same offer twice at the same moment.
      if (!run("UPDATE targets SET sent_at=?, via='push' WHERE id=? AND sent_at IS NULL", now, t.id).changes) continue;
      if (await withLang(t.lang, () => notify(t.card_id, { ...look(t), body: offerBody(t.first, t.gift, t.at), tag: `offer-${t.id}` }, { ttl: 3 * DAY }))) sent++;
      else run('UPDATE targets SET sent_at=NULL, via=NULL WHERE id=?', t.id);
    }
  };
  await Promise.all(Array.from({ length: 15 }, next));
  // Google review: once per customer, between 2 hours and 7 days after a visit.
  const ask = all(`SELECT c.id, c.lang, s.name, s.slug, s.color, s.review_url FROM cards c JOIN shops s ON s.id=c.shop_id WHERE ${DUE} AND s.access='on' AND c.review_asked_at IS NULL AND c.last_visit>? AND EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id) LIMIT 500`, now - 2 * 3_600_000, now - 7 * DAY);
  const invite = async () => { for (let c; (c = ask.shift());) if (asked(c.id, now).changes) await withLang(c.lang, () => notify(c.id, { ...look(c), body: tr`Que pensez-vous de ${c.name} ? Votre avis sur Google compte.`, tag: 'review' }, { wallet: tr`Que pensez-vous de ${c.name} ? Votre avis sur Google : ${c.review_url}` })); };
  await Promise.all(Array.from({ length: 15 }, invite));
  const party = toTell(now);
  const wish = async () => { for (let x; (x = party.shift());) {
    run('UPDATE cards SET bday_told=? WHERE id=?', now, x.card.id);
    if (!await withLang(x.card.lang, () => notify(x.card.id, { ...look(x.shop), body: birthdayBody(x.card.first, x.gift), tag: 'birthday' }, { urgency: 'high' }))) run('UPDATE cards SET bday_told=? WHERE id=?', x.card.bday_told, x.card.id); // try again in 5 minutes
  } };
  await Promise.all(Array.from({ length: 15 }, wish));
  return sent;
}
