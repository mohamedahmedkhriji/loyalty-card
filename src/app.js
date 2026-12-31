import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { serveStatic } from '@hono/node-server/serve-static';
import path from 'node:path';
import { config, ROOT } from './config.js';
import { all, one, run } from './db.js';
import * as core from './core.js';
import * as stats from './analysis.js';
import * as adm from './admin.js';
import * as av from './admin-views.js';
import * as push from './push.js';
import { LANGS, lang, pl, tr, withLang } from './i18n.js';
import * as rev from './reviews.js';
import * as wal from './wallet.js';
import { isCountry } from './countries.js';
import * as use from './usage.js';
import * as bd from './birthday.js';
import * as nt from './notices.js';
import * as cases from './cases.js';
import * as mail from './mail.js';
import * as forgot from './forgot.js';
import * as leads from './leads.js';
import * as land from './landing.js';
import * as shops from './shops.js';
import * as sec from './security.js';
import * as v from './views.js';

export const app = new Hono();
const DAY = 86_400_000;
core.on.reward = (...x) => { push.reward(...x).catch(e => console.error(e)); };

// ---- Language ----
// 1. what the person chose, 2. the language of their phone or computer, 3. French.
app.use((c, next) => {
  const p = c.req.path, chosen = getCookie(c, 'lang'), wants = c.req.header('accept-language');
  const here = c.req.method === 'GET' ? p + new URL(c.req.url).search : `/${p.split('/')[1]}` === '/r' ? p : `/${p.split('/')[1]}`;
  return withLang(Object.hasOwn(LANGS, chosen || '') ? chosen : wants && !/^\s*(fr|\*)/i.test(wants) ? 'en' : 'fr', next, { back: here === '/contact' ? '/' : here, big: getCookie(c, 'texte') === 'grand' });
});
app.get('/langue/:l', c => {
  const l = c.req.param('l'), to = c.req.query('de') || '/'; if (!Object.hasOwn(LANGS, l)) return c.notFound();
  cookie(c, 'lang', l, 400); return c.redirect(/^\/(?![\/\\])[^\\\s]*$/.test(to) ? to : '/');
});

app.get('/texte/:t', c => {
  const t = c.req.param('t'), to = c.req.query('de') || '/owner'; if (t !== 'normal' && t !== 'grand') return c.notFound();
  cookie(c, 'texte', t, 400); return c.redirect(/^\/(?![\/\\])[^\\\s]*$/.test(to) ? to : '/owner');
});

// ---- Shared protections ----
app.use(async (c, next) => {
  await next();
  const h = (k, x) => c.res.headers.set(k, x);
  h('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  if (c.req.path.startsWith('/wallet/bouton/')) h('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
  h('X-Content-Type-Options', 'nosniff');
  h('Referrer-Policy', 'same-origin');
  h('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  h('Cache-Control', /^\/(public|lib|fonts)\//.test(c.req.path) ? 'no-cache' : 'no-store');
});
const small = bodyLimit({ maxSize: 20_000 }), big = bodyLimit({ maxSize: 60_000_000 });
app.use((c, next) => c.req.path === '/admin/wallet/boutons' ? next() : small(c, next)); // the official buttons are big: limited after the admin check
app.use(async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    const origin = c.req.header('origin'), site = c.req.header('sec-fetch-site');
    let ok = site ? site === 'same-origin' : true;
    if (origin) { try { ok = ok && new URL(origin).host === c.req.header('host'); } catch { ok = false; } }
    if (!ok) return c.text(tr('Demande refusée'), 403);
  }
  await next();
});
// After any change, wallet cards on the phones follow.
app.use(async (c, next) => { await next(); if (c.req.method === 'POST') setImmediate(() => wal.sync().catch(e => console.error(e))); });
// Totals of pages and buttons. The restaurant is read before, because a card can be deleted by the request itself.
app.use(async (c, next) => {
  const p = c.req.path, who = use.whoIs(p); if (!who || p === '/c/live') return next();
  let id = null; if (who === 'client') id = p.startsWith('/r/') ? one('SELECT id FROM shops WHERE slug=?', p.split('/')[2])?.id : myCard(c)?.shop.id;
  await next(); id ??= c.get('shop')?.id;
  if (id && c.res.status < 400 && !(c.req.method === 'GET' && c.res.status > 300 && p !== '/c/avis' && p !== '/c/google')) try { use.record(id, who, c.req.method, p, c.req.query()); } catch (e) { console.error(e); }
});
app.onError((e, c) => {
  if (!(e instanceof core.UserError)) { console.error(e); mail.alarm(`${c.req.method} ${c.req.path.replace(/[\w-]{16,}/g, '…')}`, e).catch(x => console.error(x)); return c.html(v.message(tr('Un problème est survenu'), tr('Réessayez dans un instant.')), 500); }
  return c.req.path.startsWith('/staff/api/') ? c.json({ error: e.message }, 400) : c.html(v.message(tr('Action impossible'), e.message), 400);
});
app.notFound(c => c.html(v.message(tr('Page introuvable'), tr('Vérifiez l’adresse ou scannez à nouveau le code.')), 404));

const rel = p => path.relative(process.cwd(), path.join(ROOT, p)) || '.';
// On Vercel these files are served before the app.
const files = (root, strip) => config.vercel ? (c, next) => next() : serveStatic({ root: rel(root), rewriteRequestPath: p => p.replace(strip, '') });
app.get('/public/*', files('public', '/public'));
app.get('/sw.js', files('public', /^(?!)/)); // at the root, so it covers the whole site
app.get('/lib/jsQR.js', files('node_modules/jsqr/dist', '/lib'));
app.get('/fonts/barlow/*', files('node_modules/@fontsource/barlow/files', '/fonts/barlow'));
app.get('/fonts/condensed/*', files('node_modules/@fontsource/barlow-condensed/files', '/fonts/condensed'));

// Railway writes the visitor's address in x-real-ip itself; a visitor cannot choose it.
const ip = c => (config.railway && c.req.header('x-real-ip')) || (config.trustProxy && c.req.header('x-forwarded-for')?.split(',').at(-1).trim()) || c.env?.incoming?.socket?.remoteAddress || 'local';
const isHttps = c => config.baseUrl.startsWith('https:') || (config.trustProxy && c.req.header('x-forwarded-proto') === 'https');
const cookie = (c, name, value, days) => setCookie(c, name, value, { httpOnly: true, sameSite: 'Lax', path: '/', secure: isHttps(c), maxAge: days * 86_400 });
const base = c => config.baseUrl || config.lanUrl || new URL(c.req.url).origin;
// A visitor who comes through the online test address also looks local, but carries these headers.
const onThisPc = c => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(c.req.header('host') || '') && !c.req.header('x-forwarded-for') && !c.req.header('cf-connecting-ip') && /^(::1|127\.|::ffff:127\.)/.test(c.env?.incoming?.socket?.remoteAddress || '');
const form = async c => { const f = await c.req.parseBody(); return Object.fromEntries(Object.entries(f).filter(([, x]) => typeof x === 'string')); };

// ---- Sessions ----
const LIFE = { admin: 1, owner: 14, staff: 30 };
function login(c, kind, userId) {
  const t = sec.newToken();
  run('DELETE FROM sessions WHERE expires_at<?', Date.now());
  run('INSERT INTO sessions VALUES (?,?,?,?)', sec.sha(t), kind, userId, Date.now() + LIFE[kind] * DAY);
  cookie(c, `s_${kind}`, t, LIFE[kind]);
}
const session = (c, kind) => { const t = getCookie(c, `s_${kind}`); return t && one('SELECT * FROM sessions WHERE token_hash=? AND kind=? AND expires_at>?', sec.sha(t), kind, Date.now()); };
const logout = (kind, to) => c => { const t = getCookie(c, `s_${kind}`); if (t) run('DELETE FROM sessions WHERE token_hash=?', sec.sha(t)); deleteCookie(c, `s_${kind}`, { path: '/' }); return c.redirect(to); };
const CLOSED = { hold: ['Compte en attente', 'Ce compte est en attente. Contactez votre conseiller pour le réactiver. Les cartes de vos clients sont gardées.'], off: ['Compte arrêté', 'Ce compte est arrêté. Contactez votre conseiller pour le réactiver. Les cartes de vos clients sont gardées.'] };
const need = (kind, to) => async (c, next) => {
  const x = session(c, kind), user = x && x.user_id && one('SELECT * FROM users WHERE id=? AND active=1', x.user_id);
  if (!x || (kind !== 'admin' && !user)) return c.req.path.includes('/api/') ? c.json({ error: tr('Reconnectez-vous.') }, 401) : c.redirect(to);
  if (user) {
    const shop = one('SELECT * FROM shops WHERE id=?', user.shop_id);
    // On hold, the owner can still look at every page, but change nothing.
    const shut = CLOSED[shop.access], look = shop.access === 'hold' && kind === 'owner' && c.req.method === 'GET';
    if (shut && !look && !c.req.path.endsWith('/logout')) return c.req.path.includes('/api/') ? c.json({ error: tr(shut[1]) }, 403) : c.html(v.message(tr(shut[0]), tr(shut[1]), kind === 'owner' && shop.access === 'hold' ? '/owner' : ''), 403);
    c.set('user', user); c.set('shop', shop);
  }
  await next();
};
// 5 wrong tries per account (and 30 per address) in 15 minutes.
const locked = (c, key) => sec.tooMany(`a:${key}`, 5, 900_000) || sec.tooMany(`i:${ip(c)}`, 30, 900_000);
const LOCK = 'Trop d’essais. Réessayez dans 15 minutes.';

app.post('/u', async c => {
  const key = (await c.req.text()).slice(0, 20), x = session(c, 'owner'), shop = x && one('SELECT shop_id AS id FROM users WHERE id=?', x.user_id), card = myCard(c);
  if (!sec.tooMany(`u:${ip(c)}`, 1000, 600_000)) { const from = c.req.header('referer') || ''; if (/\/owner(\/|$|\?)/.test(from)) { if (shop) use.touch(shop.id, 'owner', key); } else if (card) use.touch(card.shop.id, 'client', key); }
  return c.body(null, 204);
});
app.get('/favicon.ico', c => c.redirect('/public/logo/favicon-32.png'));
// Read by the service that watches the site: the database must answer and accept a change.
let tested = 0;
app.get('/sante', c => {
  try { const now = Date.now(); if (now - tested > 60_000) { run('UPDATE health SET at=? WHERE id=1', now); tested = now; } one('SELECT at FROM health WHERE id=1'); return c.text('OK'); }
  catch (e) { console.error(e); return c.text('ERROR', 503); }
});
app.get('/', c => c.html(land.landingPage()));
app.get('/mentions-legales', c => c.html(land.legalPage()));
app.get('/confidentialite', c => c.html(land.privacyPage()));
app.post('/contact', async c => {
  const f = await form(c);
  if (f.site) return c.html(land.landingPage({ sent: tr('merci') })); // hidden field: only robots fill it
  if (sec.tooMany(`c:${ip(c)}`, 8, 3_600_000)) return c.html(land.landingPage({ f, err: tr('Trop de demandes. Réessayez plus tard.') }), 429);
  try { return c.html(land.landingPage({ sent: leads.addLead(f) })); }
  catch (e) { if (e instanceof core.UserError) return c.html(land.landingPage({ f, err: e.message }), 400); throw e; }
});

// Phone test modes: the admin page and the start page stay on this PC.
if (config.lan || config.online) {
  app.use('/admin', async (c, next) => onThisPc(c) ? next() : c.notFound());
  app.use('/admin/*', async (c, next) => onThisPc(c) ? next() : c.notFound());
  app.get('/phone', async c => {
    if (!onThisPc(c)) return c.notFound();
    const list = await Promise.all(all('SELECT name, slug FROM shops ORDER BY id LIMIT 12').map(async s => { const url = `${base(c)}/r/${s.slug}`; return { ...s, url, qr: await v.qrSvg(url) }; }));
    return c.html(v.phonePage(list, config.online, freeNumber()));
  });
}

// A number for tests that no card uses. 06 39 98 is kept for fiction in France.
const freeNumber = () => { for (;;) { const n = `063998${String(Math.floor(Math.random() * 10_000)).padStart(4, '0')}`; if (!one('SELECT 1 FROM cards WHERE phone=?', `+33${n.slice(1)}`)) return n.replace(/(\d\d)(?=\d)/g, '$1 '); } };

// ---- Customer ----
const shopOf = c => one('SELECT * FROM shops WHERE slug=?', c.req.param('slug'));
app.get('/r/:slug', c => {
  const shop = shopOf(c); if (!shop) return c.notFound();
  const t = getCookie(c, `card_${shop.id}`), card = t && core.cardByToken(t);
  if (card) { cookie(c, 'card', t, 400); return c.redirect('/c'); }
  // First start from the Home Screen icon: put the card there.
  const k = c.req.query('k') && sec.unseal(c.req.query('k')), mine = k && core.cardByToken(k);
  if (mine && mine.shop_id === shop.id) return giveCard(c, shop.id, k);
  if (shop.access !== 'on') return c.html(v.message(shop.name, tr('La carte de fidélité est en pause pour le moment.')));
  return c.html(v.joinPage(shop));
});
app.get('/r/:slug/app.webmanifest', c => {
  const shop = shopOf(c); if (!shop) return c.notFound();
  const k = c.req.query('k') || '', start = `/r/${shop.slug}${/^[\w-]{40,200}$/.test(k) ? `?k=${k}` : ''}`;
  const icons = [192, 512].map(n => ({ src: push.iconOf(shop.color, n), sizes: `${n}x${n}`, type: 'image/png' }));
  return c.body(JSON.stringify({ id: `/r/${shop.slug}`, name: shop.name, short_name: shop.name, lang: 'fr', start_url: start, scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: shop.color, icons }), 200, { 'Content-Type': 'application/manifest+json' });
});
app.get('/r/:slug/donnees', c => { const shop = shopOf(c); return shop ? c.html(v.dataPage(shop)) : c.notFound(); });
const giveCard = (c, shopId, token) => { cookie(c, `card_${shopId}`, token, 400); cookie(c, 'card', token, 400); return c.redirect('/c', 303); };
app.post('/r/:slug', async c => {
  const shop = shopOf(c); if (!shop) return c.notFound();
  if (shop.access !== 'on') return c.html(v.message(shop.name, tr('La carte de fidélité est en pause pour le moment.')), 403);
  const f = await form(c);
  // A whole restaurant can share one Wi-Fi address, so this stays generous.
  if (sec.tooMany(`j:${ip(c)}`, 40, 600_000)) return c.html(v.joinPage(shop, { err: tr('Trop d’inscriptions. Réessayez dans 10 minutes.'), ...f }), 429);
  try { const j = core.join(shop, f); run('UPDATE cards SET lang=? WHERE id=?', lang(), j.id); return giveCard(c, shop.id, j.token); }
  catch (e) { if (e instanceof core.UserError) return c.html(v.joinPage(shop, { err: e.message, first: f.first, phone: f.phone, phone_cc: f.phone_cc }), 400); throw e; }
});
const myCard = c => { const t = getCookie(c, 'card'), card = t && core.cardByToken(t); return card && { card, shop: one('SELECT * FROM shops WHERE id=?', card.shop_id) }; };
const lost = c => c.html(v.message(tr('Carte introuvable'), tr('Scannez à nouveau le code sur le comptoir, ou demandez en caisse de retrouver votre carte.')), 404);
const extras = card => {
  const review = rev.dueFor(card); if (review) rev.asked(card.id);
  return { review, apple: wal.online() && wal.appleReady(), google: wal.online() && wal.googleReady(), badges: wal.badges() };
};
app.get('/c', async c => { const m = myCard(c); if (m && m.card.lang !== lang()) { run('UPDATE cards SET lang=? WHERE id=?', lang(), m.card.id); run('UPDATE wallets SET dirty=1, updated_at=MAX(updated_at+1,?) WHERE card_id=?', Date.now(), m.card.id); } return m ? c.html(v.cardPage(m.card, m.shop, core.offerFor(m.card.id), await v.qrSvg(core.qrText(m.card)), { key: push.publicKey, install: sec.seal(getCookie(c, 'card'), 7 * DAY), on: push.hasPush(m.card.id), ...extras(m.card) })) : lost(c); });
app.get('/c/live', async c => { const m = myCard(c); return m ? c.json({ ...v.cardState(m.card, m.shop, core.offerFor(m.card.id)), qr: String(await v.qrSvg(core.qrText(m.card))) }) : c.text('', 404); });
app.post('/c/consent', async c => { const m = myCard(c); if (!m) return lost(c); const f = await form(c); run('UPDATE cards SET consent_at=? WHERE id=?', f.on ? Date.now() : null, m.card.id); if (f.on) run('UPDATE wallets SET silent=0 WHERE card_id=?', m.card.id); else core.silence(m.card.id); return c.redirect('/c', 303); });
app.post('/c/push', async c => {
  const m = myCard(c); if (!m) return c.json({ error: tr('Carte introuvable.') }, 404);
  if (sec.tooMany(`push:${m.card.id}`, 60, 3_600_000)) return c.json({ error: tr('Réessayez plus tard.') }, 429);
  let sub; try { sub = await c.req.json(); } catch { return c.json({ error: tr('Demande incorrecte.') }, 400); }
  try { if (push.addPush(m.card, sub)) push.welcome(m.card, m.shop).then(() => push.flush()).catch(e => console.error(e)); }
  catch (e) { if (e instanceof core.UserError) return c.json({ error: e.message }, 400); throw e; }
  return c.json({ ok: true });
});
app.post('/c/push/stop', c => { const m = myCard(c); if (!m) return c.json({}, 404); core.silence(m.card.id); return c.json({ ok: true }); });
const bdayDone = (c, m, n) => tr`C’est noté : ${v.dayText(n.day)}. ${n.counts ? tr`Votre cadeau ce jour-là : ${m.shop.bday_gift}.` : tr('Votre premier cadeau sera pour votre anniversaire suivant.')}`;
app.post('/c/anniversaire', async c => { // from the small window (JSON), or from a plain form when scripts are off
  const m = myCard(c); if (!m) return lost(c); const js = /json/.test(c.req.header('content-type') || '');
  if (!m.shop.bday_gift) throw new core.UserError(tr('Demande incorrecte.'));
  try { const t = bdayDone(c, m, bd.giveDate(m.card, js ? await body(c) : await form(c))); return js ? c.json({ text: t }) : c.redirect('/c', 303); }
  catch (e) { if (js && e instanceof core.UserError) return c.json({ error: e.message }, 400); throw e; }
});
app.post('/c/anniversaire/plus-tard', c => { const m = myCard(c); if (!m) return c.json({}, 404); bd.later(m.card); return c.json({ ok: true }); });
app.post('/c/anniversaire/effacer', c => { const m = myCard(c); if (!m) return lost(c); bd.forget(m.card); return c.redirect('/c', 303); });
app.get('/c/avis', c => { const m = myCard(c); if (!m) return lost(c); if (!m.shop.review_url) return c.redirect('/c'); rev.answered(m.card.id, 'open'); return c.redirect(m.shop.review_url); });
app.post('/c/avis/non', c => { const m = myCard(c); if (!m) return lost(c); rev.answered(m.card.id, 'no'); return c.redirect('/c', 303); });

// ---- Apple Wallet and Google Wallet ----
const passFile = (c, p) => c.body(p.file, 200, { 'Content-Type': 'application/vnd.apple.pkpass', 'Content-Disposition': 'attachment; filename="carte.pkpass"', 'Last-Modified': new Date(p.at).toUTCString() });
const slow = c => { if (sec.tooMany(`w:${ip(c)}`, 60, 600_000)) throw new core.UserError(tr('Trop de demandes. Réessayez dans 10 minutes.')); };
app.get('/wallet/bouton/:name{(apple|google)-(fr|en)\\.svg}', c => {
  const [b, l] = c.req.param('name').slice(0, -4).split('-'), f = wal.badgeFile(b, l); if (!f) return c.notFound();
  return c.body(f, 200, { 'Content-Type': 'image/svg+xml' });
});
app.get('/c/carte.pkpass', c => { const m = myCard(c); if (!m) return lost(c); slow(c); if (!wal.online()) throw new core.UserError(tr('Apple Wallet a besoin d’une adresse https.')); return passFile(c, wal.applePass(m.card, m.shop)); });
app.get('/c/google', async c => { const m = myCard(c); if (!m) return lost(c); slow(c); if (!wal.online()) throw new core.UserError(tr('Google Wallet a besoin d’une adresse https.')); return c.redirect(await wal.googleLink(m.card, m.shop)); });
const REG = '/wallet/v1/devices/:device/registrations/:type', auth = c => c.req.header('authorization');
app.post(`${REG}/:serial`, async c => { const b = await c.req.json().catch(() => ({})), { type, serial, device } = c.req.param(); return c.body(null, wal.appleRegister(auth(c), type, serial, device, b?.pushToken)); });
app.delete(`${REG}/:serial`, c => { const { type, serial, device } = c.req.param(); return c.body(null, wal.appleForget(auth(c), type, serial, device)); });
app.get(REG, c => { const r = wal.appleChanged(c.req.param('device'), c.req.param('type'), c.req.query('passesUpdatedSince')); return r ? c.json(r) : c.body(null, 204); });
app.get('/wallet/v1/passes/:type/:serial', c => { const p = wal.appleLatest(auth(c), c.req.param('type'), c.req.param('serial')); return p ? passFile(c, p) : c.body(null, 401); });
app.post('/wallet/v1/log', c => c.body(null, 200));
app.post('/c/delete', async c => {
  const m = myCard(c), f = await form(c); if (!m) return lost(c);
  if (!f.sure) return c.redirect('/c', 303);
  run('DELETE FROM cards WHERE id=?', m.card.id);
  deleteCookie(c, 'card', { path: '/' }); deleteCookie(c, `card_${m.shop.id}`, { path: '/' });
  return c.html(v.message(tr('Carte supprimée'), tr('Vos données ont été effacées.')));
});
app.get('/n/:token', c => c.html(v.recoverPage()));
// A new card made by the owner: opens alone. The page posts by itself, so a preview of the link does not use it up.
app.get('/carte/:token', c => core.linkWorks(c.req.param('token')) ? c.html(v.firstOpenPage()) : myCard(c) ? c.redirect('/c') : c.html(v.message(tr('Ce code a expiré'), tr('Demandez au restaurant d’afficher un nouveau code.')), 400));
app.post('/carte/:token', c => { const t = c.req.param('token'); if (!core.linkWorks(t)) return c.redirect(`/carte/${t}`, 303); const r = core.finishRecovery(t); return giveCard(c, r.shopId, r.token); });
app.post('/n/:token', c => { const r = core.finishRecovery(c.req.param('token')); return giveCard(c, r.shopId, r.token); });

// ---- Staff ----
app.post('/staff/logout', logout('staff', '/caisse'));
app.get('/caisse', c => { const slug = getCookie(c, 'till'); return slug && one('SELECT 1 FROM shops WHERE slug=?', slug) ? c.redirect(tr`/staff/${slug}`) : c.html(v.message(tr('Caisse'), tr('Ouvrez l’adresse donnée par votre responsable.'))); });
app.get('/staff', need('staff', '/caisse'), c => c.html(v.staffPage(c.get('shop'), c.get('user'))));
const staffForm = (shop, err) => v.loginPage({ title: tr`Caisse ${shop.name}`, err, color: shop.color, fields: [{ label: tr('Prénom'), name: 'login', auto: 'username' }, { label: tr('Code à 6 chiffres'), name: 'pin', type: 'password', num: true, auto: 'current-password' }] });
app.get('/staff/:slug', c => { const shop = shopOf(c); return shop ? c.html(staffForm(shop)) : c.notFound(); });
app.post('/staff/:slug', async c => {
  const shop = shopOf(c); if (!shop) return c.notFound();
  const f = await form(c), name = String(f.login || '').trim(), key = `${shop.id}:${name.toLowerCase()}`;
  if (locked(c, key)) return c.html(staffForm(shop, tr(LOCK)), 429);
  const u = one("SELECT * FROM users WHERE shop_id=? AND role='staff' AND active=1 AND login=?", shop.id, name);
  if (!sec.checkUser(String(f.pin || ''), u)) return c.html(staffForm(shop, tr('Prénom ou code incorrect.')), 401);
  sec.clearHits(`a:${key}`); login(c, 'staff', u.id); cookie(c, 'till', shop.slug, 400); return c.redirect('/staff', 303);
});
app.use('/staff/api/*', need('staff', '/staff'));
const body = async c => { try { const b = await c.req.json(); return b && typeof b === 'object' ? b : {}; } catch { throw new core.UserError(tr('Demande incorrecte.')); } };
app.post('/staff/api/lookup', async c => {
  const b = await body(c), u = c.get('user');
  if (!b.qr && sec.tooMany(`l:${u.id}`, 30, 600_000)) throw new core.UserError(tr('Trop de recherches sans scan. Réessayez dans 10 minutes.'));
  return c.json(core.lookup(c.get('shop'), u, b));
});
app.post('/staff/api/act', async c => c.json(core.act(c.get('shop'), c.get('user'), await body(c))));
app.post('/staff/api/recover', async c => {
  const url = `${base(c)}/n/${core.startRecovery(c.get('shop'), c.get('user'), (await body(c)).ticket)}`;
  return c.json({ svg: String(await v.qrSvg(url)) });
});

// ---- Owner ----
const ownerForm = (err, note) => v.loginPage({ title: tr('Espace restaurant'), err, note, ours: true, more: v.link('/owner/oubli', tr('Mot de passe oublié ?')), fields: [{ label: tr('Email'), name: 'email', type: 'email', auto: 'username' }, { label: tr('Mot de passe'), name: 'password', type: 'password', auto: 'current-password' }] });
app.get('/owner/login', c => c.html(ownerForm()));
app.post('/owner/login', async c => {
  const f = await form(c), email = String(f.email || '').trim().toLowerCase();
  if (locked(c, `o:${email}`)) return c.html(ownerForm(tr(LOCK)), 429);
  const u = one("SELECT * FROM users WHERE role='owner' AND active=1 AND login=?", email);
  if (!sec.checkUser(String(f.password || ''), u)) return c.html(ownerForm(tr('Email ou mot de passe incorrect.')), 401);
  sec.clearHits(`a:o:${email}`); login(c, 'owner', u.id); return c.redirect('/owner', 303);
});
// Forgot password. The page says the same thing whether or not the email has an account.
const askForm = (err, note) => v.loginPage({ title: tr('Mot de passe oublié'), err, note, ours: true, text: note ? '' : tr('Écrivez votre email. Vous recevez un lien pour choisir un nouveau mot de passe.'), button: tr('Recevoir le lien'), fields: [{ label: tr('Email'), name: 'email', type: 'email', auto: 'username' }], more: v.link('/owner/login', tr('Retour à la connexion')) });
const newForm = err => v.loginPage({ title: tr('Nouveau mot de passe'), err, ours: true, button: tr('Enregistrer'), fields: [{ label: tr('Nouveau mot de passe (10 caractères ou plus)'), name: 'password', type: 'password', auto: 'new-password', min: 10 }, { label: tr('Le même mot de passe encore une fois'), name: 'again', type: 'password', auto: 'new-password', min: 10 }] });
const DEAD = 'Ce lien ne marche plus. Demandez-en un nouveau.';
app.get('/owner/oubli', c => c.html(askForm()));
app.post('/owner/oubli', async c => {
  const email = String((await form(c)).email || '').trim().toLowerCase().slice(0, 100);
  if (sec.tooMany(`f:${ip(c)}`, 8, 900_000)) return c.html(askForm(tr(LOCK)), 429);
  // The link must not be built from an address chosen by a visitor.
  const link = config.baseUrl || (onThisPc(c) ? base(c) : ''); forgot.ask(email, link).catch(e => console.error(e)); // not awaited: the answer takes the same time for everyone
  return c.html(askForm('', mail.ready() ? tr('Si cet email a un compte, un lien arrive dans quelques minutes. Regardez aussi les courriers indésirables.') : tr('Votre demande est enregistrée. Votre conseiller va vous donner un nouveau mot de passe.')));
});
app.get('/owner/oubli/:t', c => forgot.check(c.req.param('t')) ? c.html(newForm()) : c.html(askForm(tr(DEAD)), 404));
app.post('/owner/oubli/:t', async c => {
  const f = await form(c); if (sec.tooMany(`f:${ip(c)}`, 20, 900_000)) return c.html(newForm(tr(LOCK)), 429);
  if (f.password !== f.again) return c.html(newForm(tr('Les deux mots de passe sont différents.')), 400);
  try { const r = forgot.change(c.req.param('t'), f.password); if (!r) return c.html(askForm(tr(DEAD)), 404); sec.clearHits(`a:o:${r.login}`); return c.html(ownerForm('', tr('Mot de passe changé. Vous pouvez vous connecter.'))); }
  catch (e) { if (e instanceof core.UserError) return c.html(newForm(e.message), 400); throw e; }
});
app.post('/owner/logout', logout('owner', '/owner/login'));
app.use('/owner', need('owner', '/owner/login'));
app.use('/owner/*', need('owner', '/owner/login'));
const UNSENT = `SELECT COUNT(*) AS n FROM targets t JOIN campaigns k ON k.id=t.campaign_id JOIN cards c ON c.id=t.card_id
  WHERE k.shop_id=? AND t.held=0 AND t.sent_at IS NULL AND t.returned_event IS NULL AND (c.consent_at IS NOT NULL OR EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id)) AND k.at>?`;
// Month, week or day on the home page. The last choice is kept.
const spanOf = c => { const q = c.req.query('p'), k = getCookie(c, 'vue'), ok = x => Object.hasOwn(stats.SPANS, x || ''); if (ok(q) && q !== k) cookie(c, 'vue', q, 400); return ok(q) ? q : ok(k) ? k : 'mois'; };
const home = (c, note, err) => {
  const s = c.get('shop'), has = (sql) => !!one(sql, s.id);
  return c.html(v.ownerHome(s, {
    w: core.weekly(s), today: stats.count(s, spanOf(c)), alerts: core.alerts(s), last: core.history(s, 5), tell: cases.toTell(s), sample: core.offerText(s, 'Sarah', s.gift, base(c)), unsent: one(UNSENT, s.id, Date.now() - core.RETURN_DAYS * DAY).n,
    steps: [{ text: tr('Vérifier le nom, le cadeau et la couleur'), done: has("SELECT 1 FROM users WHERE shop_id=? AND role='staff'") || has('SELECT 1 FROM cards WHERE shop_id=?'), href: '/owner/reglages' },
      { text: tr('Ajouter un employé'), done: has("SELECT 1 FROM users WHERE shop_id=? AND role='staff'"), href: '/owner/equipe' },
      { text: tr('Imprimer l’affiche et créer une première carte'), done: has('SELECT 1 FROM cards WHERE shop_id=?'), href: '/owner/affiche' }],
  }, note, err), err ? 400 : 200);
};
const attempt = (c, show, fn) => { try { return show(fn()); } catch (e) { if (e instanceof core.UserError) return show('', e.message); throw e; } };
app.get('/owner', c => home(c));
app.post('/owner/oui', async c => { const f = await form(c); return attempt(c, (n, e) => home(c, n, e), () => { const r = core.sayYes(c.get('shop'), Date.now(), f.gift); push.flush().catch(x => console.error(x)); return tr`C’est parti : ${r.sent} client${pl(r.sent) ? tr('s vont') : tr(' va')} recevoir l’offre.${r.push ? ` ${v.many(r.push, tr('notification'))} ${push.awake() ? (pl(r.push) ? tr('partent') : tr('part')) + tr(' tout de suite') : (pl(r.push) ? tr('partiront') : tr('partira')) + tr(' à 9 h, pour ne pas déranger la nuit')}.` : ''}${r.held ? tr` ${r.held} ${pl(r.held) ? tr('restent') : tr('reste')} sans message, pour mesurer le vrai résultat.` : ''}`; }); });
// q: a customer; n: how many actions. After a cancel, both come back in the form's "to".
const actionsPage = (c, note, e, to = c.req.url) => {
  const p = new URL(to, 'http://x').searchParams, find = (p.get('q') || '').trim().slice(0, 40), size = Math.min(Math.max(Math.trunc(Number(p.get('n'))) || 100, 100), 2000), s = c.get('shop'), num = find.replace(/\D/g, '').replace(/^0+/, '');
  const ids = find ? all('SELECT id, first, phone, code FROM cards WHERE shop_id=?', s.id).filter(k => plain(k.first).includes(plain(find)) || (num.length >= 3 && (k.phone.includes(num) || k.code.includes(num)))).map(k => k.id) : null;
  const list = core.history(s, size + 1, null, ids);
  return c.html(v.actionsPage(s, { list: list.slice(0, size), more: list.length > size && size < 2000, find, size }, note, e), e ? 400 : 200);
};
app.get('/owner/actions', c => actionsPage(c));
const client = (c, id, n, e) => {
  const s = c.get('shop'), k = Number.isInteger(id) && stats.clients(s).find(x => x.id === id);
  return k ? c.html(v.clientPage(s, k, core.history(s, 100, id), n, e), e ? 400 : 200) : c.notFound();
};
app.post('/owner/annuler', async c => {
  const f = await form(c), id = /^\/owner\/clients\/(\d+)$/.exec(f.to || '')?.[1];
  return attempt(c, (n, e) => id ? client(c, Number(id), n, e) : /^\/owner\/actions(\?|$)/.test(f.to || '') ? actionsPage(c, n, e, f.to) : home(c, n, e), () => { core.cancelEvent(c.get('shop'), Number(f.id)); return tr('Action annulée.'); });
});
app.get('/owner/analyse', c => { const s = c.get('shop'), d = Number(c.req.query('j')); return c.html(v.analysisPage(s, stats.analysis(s, d in stats.PERIODS ? d : 30), core.results(s))); });
const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
app.get('/owner/clients', c => clientList(c));
const clientList = (c, note) => {
  const s = c.get('shop'), find = (c.req.query('q') || '').trim().slice(0, 40), g = Object.hasOwn(v.GROUPS, c.req.query('g') || '') ? c.req.query('g') : '';
  const every = stats.clients(s), counts = { regular: 0, cooling: 0, lost: 0, new: 0 }, num = find.replace(/[^\d]/g, '').replace(/^0(?=\d{4,})/, '');
  for (const k of every) counts[k.group]++;
  const list = every.filter(k => (!g || k.group === g) && (!find || plain(k.first).includes(plain(find)) || num.length >= 3 && (k.phone.includes(num) || k.code.includes(find.replace(/\s/g, '')))));
  return c.html(v.clientsPage(s, { list: list.slice(0, 100), total: list.length, find, g, counts, note }));
};

const mustConfirm = f => { if (!f.sure) throw new core.UserError(tr('Confirmez d’abord cette action.')); };
const paramId = c => Number(c.req.param('id'));
app.get('/owner/clients/nouveau', c => c.html(v.newClientPage(c.get('shop'))));
app.post('/owner/clients/nouveau', async c => {
  const f = await form(c);
  try { return c.redirect(`/owner/clients/${core.join(c.get('shop'), f, Date.now(), c.get('user')).id}/carte`, 303); }
  catch (e) { if (e instanceof core.UserError) return c.html(v.newClientPage(c.get('shop'), f, e.message), 400); throw e; }
});
app.get('/owner/clients/:id{[0-9]+}', c => client(c, paramId(c)));
app.post('/owner/clients/:id{[0-9]+}', async c => { const f = await form(c); return attempt(c, (n, e) => client(c, paramId(c), n, e), () => { core.editCard(c.get('shop'), paramId(c), f); return tr('Fiche enregistrée.'); }); });
app.post('/owner/clients/:id{[0-9]+}/tampons', async c => { const f = await form(c); return attempt(c, (n, e) => client(c, paramId(c), n, e), () => { core.adjustStamps(c.get('shop'), c.get('user'), paramId(c), f); return tr('Tampons corrigés.'); }); });
// The QR code of a new card. A new code at each visit of the page, until the customer has opened the card.
app.get('/owner/clients/:id{[0-9]+}/carte', async c => {
  const s = c.get('shop'), id = paramId(c), card = one('SELECT * FROM cards WHERE id=? AND shop_id=?', id, s.id); if (!card) return c.notFound();
  const link = core.firstLink(s, c.get('user'), id); if (!link) return c.redirect(`/owner/clients/${id}`);
  const url = `${base(c)}/carte/${link}`;
  return c.html(v.newCardPage(s, card, await v.qrSvg(url), /^https?:\/\/(localhost|127\.|\[::1\])/.test(url)));
});
app.get('/owner/clients/:id{[0-9]+}/carte/etat', c => { const k = one('SELECT opened_at FROM cards WHERE id=? AND shop_id=?', paramId(c), c.get('shop').id); return k ? c.json({ open: !!k.opened_at }) : c.json({}, 404); });
app.post('/owner/clients/:id{[0-9]+}/telephone', async c => {
  const s = c.get('shop'), link = core.ownerRecovery(s, c.get('user'), paramId(c));
  return c.html(v.phoneCardPage(s, one('SELECT * FROM cards WHERE id=? AND shop_id=?', paramId(c), s.id), await v.qrSvg(`${base(c)}/n/${link}`)));
});
app.post('/owner/clients/:id{[0-9]+}/supprimer', async c => {
  if (!(await form(c)).sure) return client(c, paramId(c), '', tr('Confirmez d’abord cette action.'));
  core.deleteCard(c.get('shop'), paramId(c)); return clientList(c, tr('Client supprimé.'));
});
const gifts = (c, n, e) => { const s = one('SELECT * FROM shops WHERE id=?', c.get('shop').id); return c.html(v.giftsPage(s, core.rewardsOf(s), n, e), e ? 400 : 200); };
const giftDo = (path, fn, done) => app.post(path, async c => { const f = await form(c); return attempt(c, (n, e) => gifts(c, n, e), () => { fn(c, f); return tr(done); }); });
app.get('/owner/cadeaux', c => gifts(c));
giftDo('/owner/cadeaux', (c, f) => core.addGift(c.get('shop'), f), 'Cadeau ajouté.');
giftDo('/owner/cadeaux/menu', (c, f) => { const m = String(f.menu || '').trim().slice(0, 40); if (!m) throw new core.UserError(tr('Entrez le nom du menu.')); run('UPDATE shops SET menu=? WHERE id=?', m, c.get('shop').id); }, 'Menu enregistré.');
giftDo('/owner/cadeaux/:id{[0-9]+}', (c, f) => core.editGift(c.get('shop'), paramId(c), f), 'Cadeau enregistré.');
giftDo('/owner/cadeaux/:id{[0-9]+}/supprimer', (c, f) => { mustConfirm(f); core.deleteGift(c.get('shop'), paramId(c)); }, 'Cadeau supprimé.');
const offers = (c, n, e) => c.html(v.offersPage(c.get('shop'), core.campaignsOf(c.get('shop')), core.weekly(c.get('shop')), n, e), e ? 400 : 200);
app.get('/owner/offres', c => offers(c));
app.post('/owner/offres/:id{[0-9]+}/arreter', async c => { const f = await form(c); return attempt(c, (n, e) => offers(c, n, e), () => { mustConfirm(f); return core.stopCampaign(c.get('shop'), paramId(c)); }); });
const writePage = (c, note, err, f = {}) => { const s = c.get('shop'); return c.html(v.noticePage(s, { ...nt.audience(s), list: nt.notices(s), req: sec.newToken(), night: !push.awake(), note, err, f }), err ? 400 : 200); };
app.get('/owner/message', c => writePage(c, '', '', { ids: c.req.query('client') || [] }));
app.post('/owner/message', async c => {
  const f = await c.req.parseBody({ all: true }); // several customers can be ticked
  try {
    mustConfirm(f);
    const n = await nt.sendNotice(c.get('shop'), f), rest = n.total - n.sent;
    if (!n.done) return writePage(c, tr`Message enregistré pour ${v.many(n.total, tr('client'))}. Les notifications sont en train de partir.`);
    return writePage(c, tr`Message envoyé à ${v.many(n.total, tr('client'))}. ${n.sent ? tr`${v.many(n.sent, tr('notification'))} sur ${pl(n.sent) ? tr('leur') : tr('son')} téléphone. ` : ''}${rest ? tr`${n.sent ? `${rest} ${pl(rest) ? tr('autres le liront') : tr('autre le lira')}` : pl(rest) ? tr('Ils le liront') : tr('Il le lira')} en ouvrant ${pl(rest) ? tr('leur') : tr('sa')} carte.` : ''}`);
  } catch (e) { if (e instanceof core.UserError) return writePage(c, '', e.message, f); throw e; }
});
const casesPage = (c, o = {}) => { const s = one('SELECT * FROM shops WHERE id=?', c.get('shop').id); return c.html(v.casesPage(s, { list: cases.overview(s), req: sec.newToken(), night: !push.awake(), open: c.req.query('cas'), ...o }), o.err ? 400 : 200); };
app.get('/owner/notifications', c => casesPage(c));
app.post('/owner/notifications/:kind{[a-z0-9]+}', async c => {
  const f = await c.req.parseBody({ all: true }), kind = c.req.param('kind');
  try {
    mustConfirm(f);
    const n = await cases.sendCase(c.get('shop'), kind, f), rest = n.total - n.sent;
    return casesPage(c, { note: `${tr`Message envoyé à ${v.many(n.total, tr('client'))}.`} ${n.done && n.sent ? tr`${v.many(n.sent, tr('notification'))} sur leur téléphone.` : ''} ${n.done && rest ? tr('Les autres le liront en ouvrant leur carte.') : ''}`.trim() });
  } catch (e) { if (e instanceof core.UserError) return casesPage(c, { err: e.message, open: kind, f }); throw e; }
});
app.post('/owner/notifications/:kind{[a-z0-9]+}/auto', async c => {
  const f = await form(c), kind = c.req.param('kind');
  try { const on = cases.setAuto(c.get('shop'), kind, f); return casesPage(c, { open: kind, note: on ? tr`C’est activé : « ${tr(cases.CASES[kind].title)} » part tout seul.` : tr`C’est arrêté : « ${tr(cases.CASES[kind].title)} » ne part plus tout seul.` }); }
  catch (e) { if (e instanceof core.UserError) return casesPage(c, { err: e.message, open: kind }); throw e; }
});
const birthdays = (c, n, e) => { const s = one('SELECT * FROM shops WHERE id=?', c.get('shop').id); return c.html(v.birthdayPage(s, bd.overview(s), n, e), e ? 400 : 200); };
app.get('/owner/anniversaires', c => birthdays(c));
app.post('/owner/anniversaires', async c => { const g = bd.saveGift(c.get('shop'), await form(c)); return birthdays(c, g ? tr('Cadeau enregistré.') : tr('Les cadeaux d’anniversaire sont arrêtés.')); });
app.post('/owner/anniversaires/demander', async c => {
  const f = await form(c), s = c.get('shop');
  try {
    mustConfirm(f); if (!String(f.gift || '').trim()) throw new core.UserError(tr('Entrez le nom du cadeau.'));
    const r = await bd.askAll({ ...s, bday_gift: bd.saveGift(s, f) }), rest = r.total - r.sent;
    if (!r.done) return birthdays(c, tr`Demande faite à ${v.many(r.total, tr('client'))}. Les notifications sont en train de partir.`);
    return birthdays(c, tr`Demande faite à ${v.many(r.total, tr('client'))}. ${r.sent ? tr`${v.many(r.sent, tr('notification'))} sur ${pl(r.sent) ? tr('leur') : tr('son')} téléphone. ` : ''}${rest ? tr`${r.sent ? v.many(rest, tr('client')) : pl(rest) ? tr('Ils') : tr('Il')} ${pl(rest) ? tr('verront') : tr('verra')} la question en ouvrant ${pl(rest) ? tr('leur') : tr('sa')} carte.` : ''}`);
  } catch (e) { if (e instanceof core.UserError) return birthdays(c, '', e.message); throw e; }
});
const reviewPage = (c, n, e, f) => { const s = one('SELECT * FROM shops WHERE id=?', c.get('shop').id); return c.html(v.reviewPage(s, rev.reviewStats(s), n, e, f), e ? 400 : 200); };
app.get('/owner/avis', c => reviewPage(c));
app.post('/owner/avis', async c => { const f = await form(c); return attempt(c, (n, e) => reviewPage(c, n, e, e ? f : undefined), () => { rev.saveReview(c.get('shop'), f); return f.url?.trim() ? tr('Invitation activée.') : tr('Invitation arrêtée.'); }); });
app.get('/owner/clients.csv', c => {
  // A leading quote stops a spreadsheet from running a name as a formula.
  const cell = x => { let t = String(x ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
  const rows = all('SELECT * FROM cards WHERE shop_id=? ORDER BY id', c.get('shop').id).map(k => [k.first, k.phone, k.code, k.stamps, k.last_visit ? core.dayOf(k.last_visit) : '', k.consent_at ? tr('oui') : tr('non')]);
  return c.body('\ufeff' + [[tr('Prénom'), tr('Téléphone'), tr('Carte'), tr('Tampons'), tr('Dernier passage'), tr('Accepte les offres')], ...rows].map(r => r.map(cell).join(';')).join('\r\n'), 200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="clients.csv"' });
});
const team = async (c, o = {}) => { const url = `${base(c)}/staff/${c.get('shop').slug}`; return c.html(v.teamPage(c.get('shop'), core.staffWork(c.get('shop')), { ...o, url, qr: await v.qrSvg(url) }), o.err ? 400 : 200); };
const teamTry = (c, fn) => { try { return team(c, { created: fn() }); } catch (e) { if (e instanceof core.UserError) return team(c, { err: e.message }); throw e; } };
app.get('/owner/equipe', c => team(c));
app.post('/owner/equipe', async c => { const f = await form(c); return teamTry(c, () => shops.addStaff(c.get('shop').id, f.login)); });
const teamDo = (c, fn, note) => { try { fn(); return team(c, { note }); } catch (e) { if (e instanceof core.UserError) return team(c, { err: e.message }); throw e; } };
app.post('/owner/equipe/nom', async c => { const f = await form(c); return teamDo(c, () => shops.renameStaff(c.get('shop').id, Number(f.id), f.login), tr('Prénom changé. Il sert aussi à se connecter.')); });
app.post('/owner/equipe/supprimer', async c => { const f = await form(c); return teamDo(c, () => { mustConfirm(f); shops.deleteStaff(c.get('shop').id, Number(f.id)); }, tr('Employé supprimé.')); });
app.post('/owner/equipe/code', async c => { const f = await form(c); return teamTry(c, () => shops.resetPin(c.get('shop').id, Number(f.id))); });
app.post('/owner/equipe/actif', async c => { const f = await form(c); shops.toggleStaff(c.get('shop').id, Number(f.id)); return c.redirect('/owner/equipe', 303); });
const settings = (c, o = {}) => c.html(v.settingsPage(one('SELECT * FROM shops WHERE id=?', c.get('shop').id), o), o.err ? 400 : 200);
app.get('/owner/reglages', c => settings(c));
app.post('/owner/reglages', async c => {
  const f = await form(c), t = k => String(f[k] || '').trim().slice(0, 40), n = (k, a, b) => { const x = Number(f[k]); return Number.isInteger(x) && x >= a && x <= b ? x : null; };
  const val = [t('name'), t('gift'), f.color in v.COLORS ? f.color : null, n('cooldown_min', 1, 1440), n('daily_limit', 1, 2000), n('absent_days', 7, 180)];
  const price = t('price').replace(/[\s€]/g, '').replace(',', '.'), cents = price ? Math.round(Number(price) * 100) : null;
  if (cents !== null && !(cents >= 50 && cents <= 50_000)) return settings(c, { err: tr('Vérifiez le prix moyen, par exemple 12,50.') });
  if (val.some(x => x === null || x === '')) return settings(c, { err: tr('Vérifiez les champs.') });
  run('UPDATE shops SET name=?,gift=?,color=?,cooldown_min=?,daily_limit=?,absent_days=?,price_cents=?,country=? WHERE id=?', ...val, cents, isCountry(f.country) ? f.country : c.get('shop').country, c.get('shop').id);
  return settings(c, { note: tr('Réglages enregistrés.') });
});
app.post('/owner/motdepasse', async c => {
  const f = await form(c), u = c.get('user');
  if (locked(c, `p:${u.id}`)) return settings(c, { err: tr(LOCK) });
  if (!sec.checkUser(String(f.old || ''), u)) return settings(c, { err: tr('Le mot de passe actuel est incorrect.') });
  if (String(f.new || '').length < 10) return settings(c, { err: tr('Choisissez au moins 10 caractères.') });
  run('UPDATE users SET pass_hash=? WHERE id=?', sec.hashSecret(f.new), u.id);
  run('DELETE FROM sessions WHERE user_id=?', u.id); login(c, 'owner', u.id);
  return settings(c, { note: tr('Mot de passe changé.') });
});
app.get('/owner/affiche', async c => { const s = c.get('shop'), url = `${base(c)}/r/${s.slug}`; return c.html(v.posterPage(s, await v.qrSvg(url), url, config.online || LOCAL.test(url))); });

// ---- Admin ----
const adminForm = err => v.loginPage({ title: tr('Administration'), err, ours: true, fields: [{ label: tr('Mot de passe'), name: 'password', type: 'password', auto: 'current-password' }] });
app.get('/admin/login', c => c.html(adminForm()));
app.post('/admin/login', async c => {
  if (locked(c, 'admin')) return c.html(adminForm(tr(LOCK)), 429);
  if (!sec.checkSecret(String((await form(c)).password || ''), config.adminHash)) return c.html(adminForm(tr('Mot de passe incorrect.')), 401);
  sec.clearHits('a:admin'); login(c, 'admin', null); return c.redirect('/admin', 303);
});
app.post('/admin/logout', logout('admin', '/admin/login'));
app.use('/admin', need('admin', '/admin/login'));
app.use('/admin/*', need('admin', '/admin/login'));
const since = () => Date.now() - core.RETURN_DAYS * DAY;
app.get('/admin', c => c.html(av.homePage({ o: adm.overview(), t: adm.totals(c.req.query('p')), p: c.req.query('p'), asks: leads.newLeads(), waiting: adm.queueCount(since()), stuck: forgot.stuck(), mailOk: mail.ready() })));
const mailPage = (c, note, err) => c.html(av.mailPage({ s: mail.settings(), ready: mail.ready(), url: base(c), safe: /^https:/.test(base(c)) && !config.online, note, err, waiting: adm.queueCount(since()) }), err ? 400 : 200);
app.get('/admin/emails', c => mailPage(c));
app.post('/admin/emails', async c => { const f = await form(c); return attempt(c, (n, e) => mailPage(c, n, e), () => { mail.save(f); return tr('Enregistré. Envoyez-vous un email de test.'); }); });
app.post('/admin/emails/test', async c => { const r = await mail.send(mail.settings().to, tr('Email de test'), [tr('Les emails marchent.')]); return mailPage(c, r.ok ? tr`Envoyé à ${mail.settings().to}. Regardez aussi les courriers indésirables.` : '', r.ok ? '' : r.why); });
const shopList = (c, note) => {
  const every = adm.shopList(), find = (c.req.query('q') || '').trim().slice(0, 40), k = ['active', 'trial', 'urgent'].includes(c.req.query('k')) ? c.req.query('k') : '', e = Object.hasOwn(adm.ACCESS, c.req.query('e') || '') ? c.req.query('e') : '';
  const list = every.filter(s => (!e || s.access === e) && (!k || (k === 'urgent' ? s.worries.length : s.status === k)) && (!find || [s.name, s.city, s.email].some(x => plain(x || '').includes(plain(find)))));
  return c.html(av.listPage({ list, all: every, find, k, e, note, waiting: adm.queueCount(since()) }));
};
app.get('/admin/restaurants', c => shopList(c));
const oneShop = (c, id, o = {}) => {
  let s; try { s = adm.shop(id); } catch { return c.notFound(); }
  return c.html(av.shopPage({ s, a: stats.analysis(s, 30), base: base(c), today: core.dayOf(Date.now()), waiting: adm.queueCount(since()), ...o }), o.err ? 400 : 200);
};
const shopDo = (path, fn) => app.post(path, async c => {
  const f = await form(c), id = paramId(c);
  try { adm.shop(id); } catch { return c.notFound(); }
  try { return oneShop(c, id, fn(id, f)); } catch (e) { if (e instanceof core.UserError) return oneShop(c, id, { err: e.message }); throw e; }
});
app.get('/admin/restaurants/nouveau', c => { const l = leads.lead(Number(c.req.query('demande'))); return c.html(av.newPage({ f: l ? { name: l.shop, city: l.city, contact: l.phone } : {}, waiting: adm.queueCount(since()) })); });
app.post('/admin/restaurants/nouveau', async c => {
  const f = await form(c);
  try { const s = shops.createShop({ ...f, fee: adm.cents(f.fee) }); return oneShop(c, s.id, { created: s }); }
  catch (e) { if (e instanceof core.UserError) return c.html(av.newPage({ f, err: e.message, waiting: adm.queueCount(since()) }), 400); throw e; }
});
app.get('/admin/restaurants/:id{[0-9]+}', c => oneShop(c, paramId(c)));
shopDo('/admin/restaurants/:id{[0-9]+}', (id, f) => { adm.editShop(id, f); return { note: tr('Restaurant enregistré.') }; });
shopDo('/admin/restaurants/:id{[0-9]+}/paiement', (id, f) => ({ note: tr`Paiement enregistré. Payé jusqu’au ${v.dayText(adm.addPayment(id, f))}.` }));
shopDo('/admin/restaurants/:id{[0-9]+}/paiement/annuler', (id, f) => { mustConfirm(f); adm.undoPayment(id); return { note: tr('Paiement supprimé.') }; });
const DONE = { on: 'est actif.', hold: 'est en attente.', off: 'est arrêté.' };
app.post('/admin/restaurants/:id{[0-9]+}/etat', async c => {
  const f = await form(c), id = paramId(c);
  try { adm.shop(id); } catch { return c.notFound(); }
  try { adm.setAccess(id, f.to); const note = `${adm.shop(id).name} ${tr(DONE[f.to])}`; return f.from === 'list' ? shopList(c, note) : oneShop(c, id, { note }); }
  catch (e) { if (e instanceof core.UserError) return oneShop(c, id, { err: e.message }); throw e; }
});
const pushPage = (c, note, err) => c.html(av.pushPage({ url: base(c), safe: base(c).startsWith('https:'), count: push.phoneCount(), phones: push.phones(), tries: push.tries, note, err, waiting: adm.queueCount(since()) }), err ? 400 : 200);
app.get('/admin/notifications', c => pushPage(c));
app.post('/admin/notifications/test', async c => {
  const why = await push.testPhone(Number((await form(c)).id));
  if (!why) return pushPage(c, tr('Envoyé. Regardez le téléphone : la notification arrive en quelques secondes.'));
  return pushPage(c, '', why === 'gone' ? tr('Ce téléphone n’accepte plus les notifications. Ouvrez sa carte et activez-les de nouveau.') : why === '401' || why === '403' ? tr`Refusé (${why}). Sur le téléphone, arrêtez les notifications, puis activez-les de nouveau.` : tr`Pas envoyé (${why}). Vérifiez la connexion internet de ce PC, le VPN et l’antivirus.`);
});
app.get('/admin/utilisation', c => {
  const q = c.req.query(), who = Object.hasOwn(use.WHO, q.qui || '') ? q.qui : 'owner', span = Object.hasOwn(stats.SPANS, q.p || '') ? q.p : 'mois', shops = all('SELECT id, name FROM shops ORDER BY name COLLATE NOCASE'), id = shops.find(s => s.id === Number(q.r))?.id || null;
  return c.html(av.usagePage({ u: use.ranking(who, span, id), who, span, id, shops, waiting: adm.queueCount(since()) }));
});
shopDo('/admin/restaurants/:id{[0-9]+}/acces', id => ({ created: adm.newOwnerPassword(id) }));
app.post('/admin/restaurants/:id{[0-9]+}/supprimer', async c => {
  const f = await form(c);
  try { mustConfirm(f); return shopList(c, tr`${adm.deleteShop(paramId(c), f.typed)} est supprimé.`); }
  catch (e) { if (e instanceof core.UserError) return oneShop(c, paramId(c), { err: e.message }); throw e; }
});
const LOCAL = /\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const messages = (c, note, err) => {
  const url = base(c), queue = adm.queue(since()).map(t => {
    const text = withLang(t.lang, () => core.offerText({ name: t.shop, slug: t.slug }, t.first, t.gift, url));
    return { ...t, text, sms: `sms:${t.phone}?&body=${encodeURIComponent(text)}`, wa: `https://wa.me/${t.phone.slice(1)}?text=${encodeURIComponent(text)}` };
  });
  return c.html(av.messagesPage({ queue, local: config.online || LOCAL.test(url), sent: adm.sentLately(Date.now() - 7 * DAY), waiting: adm.queueCount(since()), note, err }), err ? 400 : 200);
};
app.get('/admin/messages', c => messages(c));
const messageDo = (path, fn, note) => app.post(path, async c => { const f = await form(c); return attempt(c, (n, e) => messages(c, n, e), () => { fn(Number(f.id)); return tr(note); }); });
messageDo('/admin/messages/envoye', id => adm.markSent(id), 'Marqué envoyé.');
messageDo('/admin/messages/remettre', id => adm.unmarkSent(id), 'Remis dans la liste à envoyer.');
messageDo('/admin/messages/stop', id => adm.stopMessages(id), 'Ce client ne recevra plus de messages.');

const asks = (c, note, err) => c.html(av.leadsPage({ list: leads.leads(), waiting: adm.queueCount(since()), note, err }), err ? 400 : 200);
const walletPage = (c, n, e) => c.html(av.walletPage({ ...wal.status(), badges: wal.badges() }, config.online, n, e), e ? 400 : 200);
const fileOf = async x => x && typeof x !== 'string' && x.size ? Buffer.from(await x.arrayBuffer()) : null;
app.get('/admin/wallet', c => walletPage(c));
app.post('/admin/wallet/boutons', big, async c => {
  const b = await c.req.parseBody({ all: true }), files = await Promise.all([b.file].flat().filter(x => x && typeof x !== 'string' && x.size).map(async x => ({ name: x.name, data: Buffer.from(await x.arrayBuffer()) })));
  return attempt(c, (n, e) => walletPage(c, n, e), () => { if (!files.length) throw new core.UserError(tr('Choisissez un fichier.')); return wal.addBadges(b.brand, files); });
});
app.post('/admin/wallet/google/test', async c => { try { return walletPage(c, await wal.testGoogle()); } catch (e) { if (e instanceof core.UserError) return walletPage(c, '', e.message); throw e; } });
app.post('/admin/wallet/demande', c => c.body(wal.appleRequest(), 200, { 'Content-Type': 'application/pkcs10', 'Content-Disposition': 'attachment; filename="demande-apple.certSigningRequest"' }));
app.post('/admin/wallet/apple', async c => { const file = await fileOf((await c.req.parseBody()).file); return attempt(c, (n, e) => walletPage(c, n, e), () => { if (!file) throw new core.UserError(tr('Choisissez un fichier.')); return wal.addAppleFile(file); }); });
app.post('/admin/wallet/google', async c => { const b = await c.req.parseBody(), file = await fileOf(b.file); return attempt(c, (n, e) => walletPage(c, n, e), () => { wal.addGoogle({ file, issuer: typeof b.issuer === 'string' ? b.issuer : '' }); return tr('Google Wallet enregistré.'); }); });
app.get('/admin/demandes', c => asks(c));
const askDo = (path, fn, note) => app.post(path, async c => { const f = await form(c); return attempt(c, (n, e) => asks(c, n, e), () => { fn(paramId(c), f); return tr(note); }); });
askDo('/admin/demandes/:id{[0-9]+}', (id, f) => leads.editLead(id, f), 'Demande enregistrée.');
askDo('/admin/demandes/:id{[0-9]+}/supprimer', (id, f) => { mustConfirm(f); leads.deleteLead(id); }, 'Demande supprimée.');
