process.env.NODE_ENV = 'test'; process.env.DB_FILE = ':memory:'; process.env.SECRET = 'x'.repeat(40);
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path';
process.env.WALLET_DIR = mkdtempSync(path.join(tmpdir(), 'wallet-')); // never the real certificates
process.env.MAIL_FILE = path.join(process.env.WALLET_DIR, 'mail.json');
import test from 'node:test';
import assert from 'node:assert/strict';
const core = await import('../src/core.js'), { one, run, all } = await import('../src/db.js'), { createShop, addStaff, resetPin } = await import('../src/shops.js');
const sec = await import('../src/security.js');
process.env.ADMIN_HASH = '';
const { config } = await import('../src/config.js'); config.adminHash = sec.hashSecret('admin-test');
const { app } = await import('../src/app.js');
const MIN = 60_000, DAY = 86_400_000, T0 = Date.UTC(2026, 10, 2, 11);
let n = 0; const rid = () => `request-${++n}`;
function setup() {
  const m = createShop({ name: 'Test ' + ++n, email: `o${n}@example.com`, menu: 'Menu', gift: 'une boisson' }, T0), shop = one('SELECT * FROM shops WHERE id=?', m.id);
  const st = addStaff(shop.id, 'Ana'), user = one('SELECT * FROM users WHERE id=?', st.id);
  const add = (consent = true, at = T0) => { const j = core.join(shop, { first: 'Zoé', phone: '0639980' + String(++n).padStart(3, '0'), consent }, at); return { ...j, get row() { return one('SELECT * FROM cards WHERE id=?', j.id); } }; };
  const scan = (c, at) => core.lookup(shop, user, { qr: core.qrText(c.row, at) }, at);
  const stamp = (c, at, qty = 1) => core.act(shop, user, { ticket: scan(c, at).ticket, type: 'stamp', qty, reqId: rid() }, at);
  return { m, st, shop, user, add, scan, stamp };
}
const no = (fn, re) => assert.throws(fn, e => e instanceof core.UserError && re.test(e.message));

test('phone numbers', () => {
  assert.equal(core.normalPhone('06 39 98 00 01'), '+33639980001'); assert.equal(core.normalPhone('0033 6 39 98 00 01'), '+33639980001');
  assert.equal(core.normalPhone('+216 22 000 000'), '+21622000000'); for (const x of ['', '123', '06 39 98', 'abc']) assert.equal(core.normalPhone(x), null);
});
test('the QR code changes only when the till scans it or types the number, and works once', () => {
  const x = setup(), c = x.add(), at = T0 + MIN, first = core.qrText(c.row), look = (q, t = at) => core.lookup(x.shop, x.user, { qr: q }, t);
  no(() => look(first.slice(0, -1) + (first.endsWith('A') ? 'B' : 'A')), /pas une carte/); no(() => core.lookup(x.shop, x.user, { code: '000' }, at), /Aucune carte/); assert.equal(core.qrText(c.row), first);
  // a typed number (card or phone) changes it, and the code shown before is dead
  core.lookup(x.shop, x.user, { code: c.row.phone }, at); const second = core.qrText(c.row); assert.notEqual(second, first); no(() => look(first), /déjà utilisé/);
  const typed = core.lookup(x.shop, x.user, { code: c.row.code }, at), qr = core.qrText(c.row); assert.notEqual(qr, second); no(() => look(second), /déjà utilisé/);
  // time, a stamp and a correction do not
  core.act(x.shop, x.user, { ticket: typed.ticket, type: 'stamp', qty: 1, reqId: rid() }, at); core.adjustStamps(x.shop, x.user, c.id, { qty: 1, way: 'add', note: 'test' }, at); assert.equal(core.qrText(c.row), qr);
  // a scan does, even weeks later and even if the worker adds nothing
  const v = look(qr, at + 20 * DAY), next = core.qrText(c.row); assert.notEqual(next, qr); assert.equal(v.stamps, 3); no(() => look(qr, at + 20 * DAY), /déjà utilisé/);
  assert.equal(core.act(x.shop, x.user, { ticket: v.ticket, type: 'stamp', qty: 1, reqId: rid() }, at + 20 * DAY).stamps, 4); assert.equal(core.qrText(c.row), next); // the stamp itself changes nothing more
  // two scans, one after the other: only one can add the stamps
  const a = look(next, at + 30 * DAY), b = look(core.qrText(c.row), at + 30 * DAY), add = z => core.act(x.shop, x.user, { ticket: z.ticket, type: 'stamp', qty: 1, reqId: rid() }, at + 30 * DAY); assert.equal(add(a).stamps, 5); no(() => add(b), /changé/);
  // card moved to a new phone: the code of the old phone is dead
  const old = core.qrText(c.row); core.finishRecovery(core.ownerRecovery(x.shop, x.user, c.id, at), at); no(() => look(old), /déjà utilisé/);
});
test('waiting time between stamps, and safe retry', () => {
  const x = setup(), c = x.add(), at = T0 + MIN, t = x.scan(c, at).ticket, req = { ticket: t, type: 'stamp', qty: 2, reqId: rid() };
  assert.equal(core.act(x.shop, x.user, req, at).stamps, 3); assert.equal(core.act(x.shop, x.user, req, at + 5000).stamps, 3); assert.equal(c.row.stamps, 3);
  no(() => core.act(x.shop, x.user, { ...req, reqId: rid() }, at), /changé/);
  assert.equal(x.scan(c, at + 10 * MIN).waitMin, 20); no(() => x.stamp(c, at + 10 * MIN), /déjà tamponnée/);
  assert.equal(x.stamp(c, at + 30 * MIN).stamps, 4); no(() => x.stamp(c, at + 90 * MIN, 4), /1, 2 ou 3/);
});
test('rewards are given once and extra stamps are kept', () => {
  const x = setup(), c = x.add(); let at = T0, r; const act = type => core.act(x.shop, x.user, { ticket: x.scan(c, at).ticket, type, at: 5, reqId: rid() }, at);
  no(() => act('gift'), /pas disponible/);
  for (let i = 0; i < 4; i++) { at += DAY; r = x.stamp(c, at, i === 3 ? 2 : 3); }
  assert.equal(r.stamps, 12); no(() => act('menu'), /d’abord le cadeau/);
  assert.deepEqual(act('gift').gifts, []); no(() => act('gift'), /pas disponible/);
  assert.equal(act('menu').stamps, 2); no(() => act('menu'), /pas encore/);
  const ev = one("SELECT id FROM events WHERE card_id=? AND type='menu'", c.id).id; core.cancelEvent(x.shop, ev, at); assert.equal(c.row.stamps, 12); assert.equal(c.row.given, 32);
  no(() => core.cancelEvent(x.shop, ev, at), /ne peut pas/);
});
test('daily limit creates one alert; cancelled stamps are removed', () => {
  const x = setup(); run('UPDATE shops SET daily_limit=2 WHERE id=?', x.shop.id); x.shop.daily_limit = 2;
  const a = x.add(), b = x.add(); x.stamp(a, T0 + MIN, 2); for (let i = 0; i < 2; i++) no(() => x.stamp(b, T0 + 2 * MIN), /Limite/);
  assert.equal(all('SELECT * FROM alerts WHERE shop_id=?', x.shop.id).length, 1);
  core.cancelEvent(x.shop, one("SELECT id FROM events WHERE card_id=? AND type='stamp'", a.id).id); assert.equal(a.row.stamps, 1); assert.equal(a.row.last_visit, null);
});
test('one restaurant cannot touch another', () => {
  const x = setup(), y = setup(), c = x.add(); x.stamp(c, T0);
  no(() => core.lookup(y.shop, y.user, { qr: core.qrText(c.row, T0) }, T0), /autre restaurant/); no(() => core.lookup(y.shop, y.user, { code: c.row.code }, T0), /Aucune carte/);
  no(() => core.act(y.shop, y.user, { ticket: x.scan(c, T0).ticket, type: 'stamp', qty: 1, reqId: rid() }, T0), /Scannez/);
  no(() => core.cancelEvent(y.shop, one('SELECT MAX(id) AS id FROM events WHERE shop_id=?', x.shop.id).id), /annulée/); no(() => resetPin(y.shop.id, x.user.id), /introuvable/);
});
test('weekly OUI: consent, comparison group, return and one-time offer', () => {
  const x = setup(), yes = Array.from({ length: 10 }, () => x.add()), without = x.add(false), once = x.add();
  for (const c of [...yes, without]) { x.stamp(c, T0); x.stamp(c, T0 + DAY); } x.stamp(once, T0);
  const now = T0 + 40 * DAY; assert.deepEqual([core.weekly(x.shop, now).absent, core.weekly(x.shop, now).reach], [11, 10]);
  assert.deepEqual(core.sayYes(x.shop, now), { sent: 8, held: 2, push: 0 }); no(() => core.sayYes(x.shop, now + DAY), /déjà partie/); no(() => core.sayYes(x.shop, now + 8 * DAY), /Aucun client/);
  const t = all('SELECT * FROM targets JOIN campaigns k ON k.id=campaign_id WHERE k.shop_id=?', x.shop.id); assert.ok(!t.some(r => r.card_id === without.id));
  run('UPDATE targets SET sent_at=? WHERE campaign_id=? AND held=0', now, t[0].campaign_id);
  const c = yes.find(k => k.id === t.find(r => !r.held).card_id), held = yes.find(k => k.id === t.find(r => r.held).card_id);
  assert.equal(x.scan(held, now).offer, null); assert.equal(x.scan(c, now + DAY).offer, 'une boisson'); const r = x.stamp(c, now + DAY);
  assert.equal(core.act(x.shop, x.user, { ticket: r.ticket, type: 'offer', reqId: rid() }, now + DAY).offer, null);
  assert.deepEqual({ ...core.results(x.shop) }, { n: 8, back: 1, hn: 2, hback: 0, extra: null });
});
test('new phone: link works once and the old phone stops', () => {
  const x = setup(), c = x.add(), link = core.startRecovery(x.shop, x.user, x.scan(c, T0).ticket, T0), r = core.finishRecovery(link, T0 + MIN);
  assert.equal(core.cardByToken(c.token), undefined); assert.equal(core.cardByToken(r.token).id, c.id); no(() => core.finishRecovery(link, T0 + MIN), /expiré/);
});

const jar = () => { const k = new Map(); return async (url, o = {}) => {
  const h = { host: 'localhost', ...(o.headers || {}), cookie: [...k].map(e => e.join('=')).join('; ') }; let b;
  if (o.form) { b = new URLSearchParams(o.form).toString(); h['content-type'] = 'application/x-www-form-urlencoded'; } if (o.json) { b = JSON.stringify(o.json); h['content-type'] = 'application/json'; }
  const r = await app.request('http://localhost' + url, { method: b != null || o.post ? 'POST' : 'GET', headers: h, body: b });
  for (const s of r.headers.getSetCookie()) { const [a, v] = s.split(';')[0].split('='); v ? k.set(a, v) : k.delete(a); } return r; }; };

test('whole journey through the website', async () => {
  const x = setup(), cust = jar(), till = jar(), owner = jar();
  assert.equal((await cust(`/r/${x.shop.slug}`, { form: { first: '<script>x</script>', phone: '0639981234', consent: '1' } })).status, 303);
  const pg = await (await cust('/c')).text(); assert.ok(pg.includes('&lt;script&gt;x') && !pg.includes('<script>x'));
  assert.equal((await till(`/staff/${x.shop.slug}`, { form: { login: 'ana', pin: '000' } })).status, 401);
  assert.equal((await till('/staff/api/lookup', { json: { code: '1' } })).status, 401);
  assert.equal((await till(`/staff/${x.shop.slug}`, { form: { login: 'ana', pin: x.st.pin } })).status, 303); assert.equal((await till('/staff')).status, 200);
  const card = one('SELECT * FROM cards WHERE phone=?', '+33639981234');
  const f = await (await till('/staff/api/lookup', { json: { qr: core.qrText(card) } })).json();
  const a = await (await till('/staff/api/act', { json: { ticket: f.ticket, type: 'stamp', qty: 3, reqId: rid() } })).json(); assert.equal(a.stamps, 4);
  const live = await (await cust('/c/live')).json(); assert.equal(live.stamps, 4); assert.equal(live.line, 'Encore 1 pour une boisson'); assert.match(live.qr, /^<svg/);
  assert.equal((await owner('/owner')).status, 302); assert.equal((await owner('/owner/login', { form: { email: x.m.email, password: x.m.password } })).status, 303);
  for (const p of ['', '/clients', '/clients?q=0639981234', '/clients.csv', '/equipe', '/reglages', '/affiche']) assert.equal((await owner('/owner' + p)).status, 200, p);
  assert.equal((await (await owner('/owner/clients?q=0639981234')).text()).match(/clients\/\d+/g).length, 1);
  assert.equal((await owner('/admin')).status, 302); assert.equal((await owner('/owner/oui', { form: {}, headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await cust('/c/delete', { form: { sure: '1' } })).status, 200); assert.equal((await cust('/c')).status, 404); assert.equal(one('SELECT * FROM cards WHERE id=?', card.id), undefined);
});
test('admin creates a restaurant, and wrong passwords get locked', async () => {
  const ad = jar(); assert.equal((await ad('/admin/login', { form: { password: 'admin-test' } })).status, 303);
  assert.match(await (await ad('/admin/restaurants/nouveau', { form: { name: 'Chez Éva', email: 'eva@example.com', menu: 'Menu', gift: 'un café', fee: '29', trial: '30' } })).text(), /Accès de Chez Éva/); assert.ok(one("SELECT 1 FROM shops WHERE slug='chez-eva'"));
  const bad = jar(); let s; for (let i = 0; i < 7; i++) s = (await bad('/owner/login', { form: { email: 'eva@example.com', password: 'no' } })).status; assert.equal(s, 429);
});

test('phone mode picks the Wi-Fi address, not a virtual one', async () => {
  const { addresses } = await import('../src/network.js'), a = address => [{ family: 'IPv4', internal: false, address }];
  assert.deepEqual(addresses({ 'vEthernet (WSL)': a('172.20.0.1'), 'VirtualBox Host-Only': a('192.168.56.1'), 'Wi-Fi': a('192.168.1.20'), Public: a('8.8.4.4') }).map(x => x.ip), ['192.168.1.20', '172.20.0.1', '192.168.56.1']);
});
test('analysis: visits, groups, comparison and separation between restaurants', async () => {
  const st = await import('../src/analysis.js'), x = setup(), y = setup(), noon = Date.UTC(2026, 10, 30, 11);
  const a = x.add(), b = x.add(), c = x.add(), d = x.add(), e = x.add(); x.add();
  y.stamp(y.add(), noon);
  x.stamp(a, noon - 40 * DAY, 2); x.stamp(a, noon - 35 * DAY); x.stamp(b, noon - 28 * DAY); x.stamp(b, noon - 20 * DAY);
  x.stamp(c, noon - 3 * DAY); x.stamp(c, noon - DAY, 3); x.stamp(d, noon); x.stamp(e, noon - 2 * DAY);
  x.stamp(c, noon + 60 * MIN); // second scan the same day as d, first of the day for c
  core.cancelEvent(x.shop, one("SELECT id FROM events WHERE card_id=? AND type='stamp'", e.id).id, noon);
  x.shop.created_at = noon - 90 * DAY; const r = st.analysis(x.shop, 7, noon + 2 * 60 * MIN);
  assert.deepEqual([r.cur.visits, r.cur.people, r.cur.back, r.cur.menus], [4, 2, 1, 6]);
  assert.deepEqual(r.groups, { regular: 1, cooling: 1, lost: 1, new: 3 }); assert.equal(r.bars.length, 7); assert.equal(r.bars.reduce((n, q) => n + q.n, 0), 4); assert.equal(r.bars.at(-1).n, 2);
  assert.equal(r.heat[0][1], 2); assert.equal(r.prev.visits, 0); assert.equal(st.analysis(x.shop, 84, noon).bars.length, 12); assert.equal(st.analysis(y.shop, 30, noon).cur.visits, 1);
  assert.equal(st.count(x.shop, 'jour', noon + 2 * 60 * MIN).visits, 2); assert.equal(st.change(15, 10), 50); assert.equal(st.change(5, 3), null);
});
test('owner pages: every page opens, price is checked, other restaurants stay hidden', async () => {
  const x = setup(), y = setup(), o = jar(), c = x.add(), z = y.add(); x.stamp(c, Date.now());
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } });
  for (const p of ['', '/analyse', '/analyse?j=7', '/analyse?j=84', '/analyse?j=zz', '/actions', '/clients?g=new', '/clients?g=toString', `/clients/${c.id}`]) assert.equal((await o('/owner' + p)).status, 200, p);
  assert.equal((await o(`/owner/clients/${z.id}`)).status, 404); assert.match(await (await o('/owner/clients?q=zoe')).text(), /Zoé/);
  const f = { name: 'A', gift: 'b', color: '#17457a', cooldown_min: '30', daily_limit: '9', absent_days: '30' };
  assert.equal((await o('/owner/reglages', { form: { ...f, price: '12,50 €' } })).status, 200); assert.equal(one('SELECT price_cents AS p FROM shops WHERE id=?', x.shop.id).p, 1250);
  assert.equal((await o('/owner/reglages', { form: { ...f, price: 'abc' } })).status, 400); assert.match(await (await o('/owner/analyse')).text(), /Calcul : 1 menus? × 12,50/);
  const ev = one("SELECT id FROM events WHERE card_id=? AND type='stamp'", c.id).id; assert.match(await (await o('/owner/annuler', { form: { id: ev, to: `/owner/clients/${c.id}` } })).text(), /Action annulée/);
});

test('gifts can be added, moved and removed without giving one twice', () => {
  const x = setup(), y = setup(), c = x.add(); let at = T0; const give = pos => core.act(x.shop, x.user, { ticket: x.scan(c, at).ticket, type: 'gift', at: pos, reqId: rid() }, at);
  no(() => core.addGift(x.shop, { at: 5, name: 'a' }), /déjà un cadeau/); no(() => core.addGift(x.shop, { at: 10, name: 'a' }), /entre 2 et 9/); core.addGift(x.shop, { at: '3', name: ' un  dessert ' }); no(() => core.addGift(x.shop, { at: 7, name: 'a' }), /maximum/);
  at += DAY; assert.deepEqual(x.stamp(c, at, 3).gifts, [{ at: 3, name: 'un dessert' }]); assert.deepEqual(give(3).gifts, []); no(() => give(3), /pas disponible/);
  const g = core.rewardsOf(x.shop)[0]; core.editGift(x.shop, g.id, { at: 4, name: 'un dessert' }); assert.deepEqual(x.scan(c, at).gifts, []);
  no(() => core.editGift(y.shop, g.id, { at: 4, name: 'x' }), /introuvable/); no(() => core.deleteGift(y.shop, g.id), /introuvable/);
  for (let i = 0; i < 2; i++) { at += DAY; x.stamp(c, at, 3); } assert.equal(c.row.stamps, 10); give(5); core.act(x.shop, x.user, { ticket: x.scan(c, at).ticket, type: 'menu', reqId: rid() }, at); assert.deepEqual([c.row.stamps, c.row.given], [0, 0]);
  core.cancelEvent(x.shop, one("SELECT MAX(id) AS id FROM events WHERE card_id=?", c.id).id, at); assert.deepEqual([c.row.stamps, c.row.given], [10, 48]);
  core.deleteGift(x.shop, g.id); assert.equal(core.rewardsOf(x.shop).length, 1);
});
test('owner manages customers, employees and offers through the website', async () => {
  const x = setup(), y = setup(), o = jar(), z = y.add(), post = async (u, form) => { const r = await o('/owner' + u, { form }); return { s: r.status, t: await r.text(), to: r.headers.get('location') }; };
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } });
  const n = await post('/clients/nouveau', { first: 'Rose', phone: '0639987001' }), id = Number(n.to.split('/').at(-2)), row = () => one('SELECT * FROM cards WHERE id=?', id); assert.equal(n.s, 303); assert.equal(row().consent_at, null);
  assert.match((await post('/clients/nouveau', { first: 'Bis', phone: '0639987001' })).t, /déjà une carte/);
  assert.match((await post(`/clients/${id}`, { first: 'Rosa', phone: '0639987002', consent: '1' })).t, /Fiche enregistrée/); assert.deepEqual([row().first, row().phone, !!row().consent_at], ['Rosa', '+33639987002', true]);
  assert.equal((await post(`/clients/${id}/tampons`, { way: 'add', qty: '4', note: '' })).s, 400); assert.match((await post(`/clients/${id}/tampons`, { way: 'add', qty: '4', note: 'Oubli' })).t, /Correction \+4 : Oubli/); assert.equal(row().stamps, 5); assert.equal(row().last_visit, null);
  assert.match((await post(`/clients/${id}/tampons`, { way: 'remove', qty: '9', note: 'x' })).t, /seulement 5/); assert.match((await post(`/clients/${id}/telephone`, {})).t, /<svg/);
  for (const u of [`/clients/${z.id}`, `/clients/${z.id}/tampons`, `/clients/${z.id}/telephone`, `/clients/${z.id}/supprimer`]) assert.ok((await post(u, { first: 'H', phone: '0639987009', way: 'add', qty: '1', note: 'h', sure: '1' })).s >= 400, u); assert.equal(z.row.first, 'Zoé');
  assert.match((await post(`/clients/${id}/supprimer`, {})).t, /Confirmez/); assert.match((await post(`/clients/${id}/supprimer`, { sure: '1' })).t, /Client supprimé/); assert.equal(row(), undefined);
  assert.match((await post('/equipe/nom', { id: x.user.id, login: 'Anna' })).t, /Prénom changé/); assert.match((await post('/equipe/nom', { id: y.user.id, login: 'Hack' })).t, /introuvable/); await post('/equipe/supprimer', { id: y.user.id, sure: '1' }); assert.ok(one('SELECT 1 FROM users WHERE id=?', y.user.id));
  assert.match((await post('/cadeaux', { at: '3', name: 'un café' })).t, /Cadeau ajouté/); assert.match(await (await o('/r/' + x.shop.slug)).text(), /Au 3e : un café/);
  const old = Date.now() - 40 * DAY, c = x.add(true, old - 2 * DAY); x.stamp(c, old - DAY); x.stamp(c, old);
  assert.match((await post('/oui', { gift: 'une glace' })).t, /C’est parti/); assert.equal(core.offerFor(c.id).gift, 'une glace'); const k = core.campaignsOf(x.shop)[0].id; no(() => core.stopCampaign(y.shop, k), /introuvable/);
  assert.match((await post(`/offres/${k}/arreter`, {})).t, /Confirmez/); assert.match((await post(`/offres/${k}/arreter`, { sure: '1' })).t, /Offre supprimée/); assert.equal(core.offerFor(c.id), undefined); assert.equal(core.weekly(x.shop).open, true);
  await post('/equipe/supprimer', { id: x.user.id, sure: '1' }); assert.equal(one('SELECT 1 FROM users WHERE id=?', x.user.id), undefined); assert.equal(one("SELECT COUNT(*) AS n FROM events WHERE card_id=? AND type='stamp'", c.id).n, 2);
});

test('super admin: subscriptions, warnings, pause, access and deletion', async () => {
  const A = await import('../src/admin.js'), x = setup(), y = setup(), ad = jar(), o = jar(), till = jar(), id = x.shop.id, row = () => one('SELECT * FROM shops WHERE id=?', id), now = Date.UTC(2026, 11, 28, 11);
  assert.equal(A.addMonths('2027-01-31', 1), '2027-02-28'); assert.equal(A.addMonths('2026-12-28', 12), '2027-12-28'); assert.equal(A.cents('29,90 €'), 2990); no(() => A.cents('abc'), /montant/);
  const w = s => A.worries({ status: 'active', created_at: now - 9 * DAY, last: now, access: 'on', paid_until: '2027-01-05', ...s }, now);
  assert.deepEqual(w({}), []); assert.deepEqual(w({ paid_until: '2026-12-25', last: now - 4 * DAY }), ['Paiement en retard de 3 jours', 'Aucun scan depuis 4 jours']); assert.deepEqual(w({ status: 'trial', trial_end: '2026-12-29', last: null }), ['N’a jamais scanné', 'Essai fini dans 1 jour']); assert.deepEqual(w({ access: 'hold', last: null }), []);
  const until = A.addPayment(id, { amount: '29', months: '1', day: '2026-12-20' }, now); assert.equal(until, '2027-01-20'); assert.equal(A.addPayment(id, { amount: '58', months: '2' }, now), '2027-03-20'); no(() => A.addPayment(id, { amount: '29', months: '1', day: '2027-01-01' }, now), /date/);
  A.undoPayment(id); assert.deepEqual([row().paid_until, row().status], ['2027-01-20', 'active']); A.undoPayment(id); assert.deepEqual([row().paid_until, row().status], [null, 'trial']);
  run("UPDATE shops SET trial_end='2027-01-10' WHERE id=?", id); assert.equal(A.addPayment(id, { amount: '29', months: '1' }, now), '2027-02-10'); A.undoPayment(id);
  assert.equal((await ad('/admin/restaurants')).status, 302); await ad('/admin/login', { form: { password: 'admin-test' } });
  for (const p of ['', '/restaurants', '/restaurants?k=urgent&q=test', '/restaurants/nouveau', `/restaurants/${id}`, '/messages']) assert.equal((await ad('/admin' + p)).status, 200, p); assert.equal((await ad('/admin/restaurants/99999')).status, 404);
  const f = { name: 'Nouveau nom', email: x.m.email, fee: '35', status: 'trial', trial_end: '2027-02-01', city: 'Lyon', memo: 'a\nb' }, save = g => ad(`/admin/restaurants/${id}`, { form: { ...f, ...g } });
  assert.equal((await save({ email: y.m.email })).status, 400); assert.equal((await save({})).status, 200); assert.deepEqual([row().name, row().fee_cents, row().city], ['Nouveau nom', 3500, 'Lyon']);
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); await till(`/staff/${x.shop.slug}`, { form: { login: 'Ana', pin: x.st.pin } }); assert.equal((await o('/owner')).status, 200);
  const state = (to, more = {}) => ad(`/admin/restaurants/${id}/etat`, { form: { to, ...more } }), T = async (j, p, f) => { const r = await j(p, f && { form: f }); return [r.status, await r.text()]; }, menu = () => T(o, '/owner/cadeaux/menu', { menu: 'Menu X' });
  assert.equal((await jar()(`/admin/restaurants/${id}/etat`, { form: { to: 'off' } })).status, 302); assert.equal((await state('paused')).status, 400); assert.equal((await save({ status: 'paused' })).status, 400); assert.equal(row().access, 'on'); assert.match((await T(o, '/owner/reglages'))[1], /Votre compte : <span class="tag a-on">Actif/);
  // on hold: look, change nothing, till closed
  assert.match(await (await state('hold', { from: 'list' })).text(), /Nouveau nom est en attente\.[\s\S]*<ul class="people shops">/); { const [s, h] = await T(o, '/owner/analyse'); assert.equal(s, 200); assert.match(h, /class="hold"/); } assert.equal((await menu())[0], 403); assert.notEqual(row().menu, 'Menu X'); assert.equal((await till('/staff')).status, 403);
  assert.deepEqual([(await T(ad, '/admin/restaurants?e=hold'))[1].includes('Nouveau nom'), (await T(ad, '/admin/restaurants?e=on'))[1].includes('Nouveau nom')], [true, false]); A.addPayment(id, { amount: '29', months: '1' }, now); assert.equal(row().access, 'hold'); A.undoPayment(id);
  { const r = await ad(`/admin/restaurants/${id}/etat?e=on`, { form: { to: 'hold', from: 'list' } }), h = await r.text(); assert.match(h, /href="\/admin\/restaurants\?e=on" aria-current/); assert.doesNotMatch(h, new RegExp(`action="/admin/restaurants/${id}/etat`)); } // the chosen filter stays
  // off: closed for everybody
  await state('off'); { const [s, h] = await T(o, '/owner'); assert.equal(s, 403); assert.match(h, /Compte arrêté/); } assert.equal((await till('/staff/api/lookup', { json: { code: '1' } })).status, 403);
  assert.equal((await jar()(`/r/${x.shop.slug}`, { form: { first: 'A', phone: '0639984321' } })).status, 403); await state('on'); assert.equal((await o('/owner')).status, 200); assert.equal((await menu())[0], 200); assert.equal(row().menu, 'Menu X');
  const pg = await (await ad(`/admin/restaurants/${id}/acces`, { form: {} })).text(), pw = /Mot de passe : <b>([^<]+)/.exec(pg)[1]; assert.equal((await o('/owner')).status, 302); assert.equal((await o('/owner/login', { form: { email: x.m.email, password: pw } })).status, 303);
  x.add(); assert.match(await (await ad(`/admin/restaurants/${id}/supprimer`, { form: { sure: '1', typed: 'autre' } })).text(), /ne correspond pas/); assert.ok(row()); assert.match(await (await ad(`/admin/restaurants/${id}/supprimer`, { form: { sure: '1', typed: 'nouveau NOM' } })).text(), /est supprimé/);
  for (const q of ['cards', 'users', 'events', 'rewards']) assert.equal(one(`SELECT COUNT(*) AS n FROM ${q} WHERE shop_id=?`, id).n, 0, q); assert.equal(row(), undefined); assert.ok(one('SELECT 1 FROM shops WHERE id=?', y.shop.id));
});
test('super admin messages: send, undo, stop', async () => {
  const A = await import('../src/admin.js'), x = setup(), c = x.add(); const at = Date.now() - 40 * DAY; x.stamp(c, at - DAY); x.stamp(c, at); core.sayYes(x.shop); const t = one('SELECT * FROM targets WHERE card_id=?', c.id), mine = () => A.queue(at).filter(q => q.shop === x.shop.name).length;
  const ad = jar(); await ad('/admin/login', { form: { password: 'admin-test' } }); const go = (u, id = t.id) => ad('/admin/messages/' + u, { form: { id } });
  assert.equal(mine(), 1); await go('envoye'); assert.equal(mine(), 0); assert.match(await (await go('remettre')).text(), /Remis/); assert.equal(mine(), 1); await go('envoye'); x.stamp(c, Date.now()); assert.equal((await go('remettre')).status, 400);
  await go('stop'); assert.equal(c.row.consent_at, null);
});

test('home page: request a call, robots ignored, follow-up in the super admin', async () => {
  const L = await import('../src/leads.js'), v = jar(), ad = jar(), f = { shop: '<b>Chez Léo</b>', first: 'Léo', city: 'Lyon', phone: '06 39 98 55 55' };
  const home = await (await v('/')).text(); assert.match(home, /On les fait revenir/); assert.match(home, /contact#contact/); assert.match(home, /noindex/); assert.equal((await v('/mentions-legales')).status, 200); assert.equal((await v('/confidentialite')).status, 200);
  assert.equal((await v('/contact', { form: { ...f, phone: '12' } })).status, 400); await v('/contact', { form: { ...f, site: 'spam' } }); assert.equal(L.newLeads(), 0);
  assert.match(await (await v('/contact', { form: f })).text(), /C’est noté, Léo/); await v('/contact', { form: { ...f, city: 'Paris' } }); assert.equal(L.newLeads(), 1); const l = L.leads()[0]; assert.equal(l.city, 'Paris');
  assert.equal((await ad('/admin/demandes')).status, 302); await ad('/admin/login', { form: { password: 'admin-test' } }); const pg = await (await ad('/admin/demandes')).text(); assert.ok(pg.includes('&lt;b&gt;Chez') && !pg.includes('<b>Chez')); assert.match(await (await ad(`/admin/restaurants/nouveau?demande=${l.id}`)).text(), /value="6 39 98 55 55"/);
  assert.match(await (await ad(`/admin/demandes/${l.id}`, { form: { stage: 'called', note: 'Mardi' } })).text(), /Mardi/); assert.equal(L.newLeads(), 0); await ad(`/admin/demandes/${l.id}/supprimer`, { form: {} }); assert.ok(L.lead(l.id)); await ad(`/admin/demandes/${l.id}/supprimer`, { form: { sure: '1' } }); assert.equal(L.lead(l.id), undefined);
});

test('notifications: sign-up, gift, offer, dead phone, night, stop', async () => {
  const P = await import('../src/push.js'), A = await import('../src/admin.js'), http = await import('node:crypto'), x = setup(), y = setup(), got = []; let dead = null;
  P.useSender(async (sub, text, o) => { if (sub.endpoint === dead) throw Object.assign(new Error('gone'), { statusCode: 410 }); got.push({ to: sub.endpoint, o, ...JSON.parse(text) }); });
  const ec = http.createECDH('prime256v1'); ec.generateKeys(); const keys = { p256dh: ec.getPublicKey('base64url'), auth: http.randomBytes(16).toString('base64url') }, sub = (id, host = 'web.push.apple.com') => ({ endpoint: `https://${host}/${id}`, keys });
  assert.equal(Buffer.from(P.publicKey, 'base64url').length, 65);
  const u = jar(), join = await u(`/r/${x.shop.slug}`, { form: { first: 'Léa', phone: '0639987654' } }); assert.equal(join.status, 303);
  const pg = await (await u('/c')).text(); assert.ok(pg.includes(P.publicKey)); assert.match(pg, /app\.webmanifest/);
  const man = await (await u(`/r/${x.shop.slug}/app.webmanifest`)).json(); assert.equal(man.display, 'standalone'); assert.equal((await u(man.icons[0].src)).status, 200);
  const sw = await u('/sw.js'); assert.equal(sw.status, 200); assert.match(sw.headers.get('content-type'), /javascript/);
  for (const bad of ['localhost', '169.254.169.254', 'evil.com', 'web.push.apple.com.evil.com', 'xpush.apple.com', 'web.push.apple.com:8443']) assert.equal((await u('/c/push', { json: sub(1, bad) })).status, 400, bad);
  assert.equal((await u('/c/push', { json: { endpoint: sub(1).endpoint, keys: { p256dh: 'x', auth: 'y' } } })).status, 400); assert.equal((await jar()('/c/push', { json: sub(1) })).status, 404); assert.equal(got.length, 0);
  assert.equal((await u('/c/push', { json: sub('lea') })).status, 200); await u('/c/push', { json: sub('lea') }); assert.equal(got.length, 1); assert.match(got[0].body, /activé, Léa/); assert.equal(got[0].title, x.shop.name);
  // a gift, once, even when the till sends the same request twice
  const c = x.add(false), send = (at, qty) => x.stamp(c, at, qty), old = Date.now() - 45 * DAY; P.addPush(c.row, sub('zoe')); got.length = 0;
  send(old, 3); assert.equal(got.length, 0); const q = { ticket: x.scan(c, old + DAY).ticket, type: 'stamp', qty: 1, reqId: rid() }; core.act(x.shop, x.user, q, old + DAY); core.act(x.shop, x.user, q, old + DAY); assert.equal(got.length, 1); assert.match(got[0].body, /gagné une boisson/); send(old + 2 * DAY, 3); assert.equal(got.length, 1); send(old + 3 * DAY, 3); assert.equal(got.length, 2); assert.match(got[1].body, /Burger complet, Zoé/);
  // an offer: accepted by notification only, so it never goes to the SMS list
  const day = new Date(); day.setUTCHours(11, 0, 0, 0); const noon = +day, night = noon + 12 * 3_600_000; got.length = 0;
  assert.equal(c.row.consent_at, null); assert.equal(core.sayYes(x.shop, noon - 1000).push, 1); const t = () => one('SELECT * FROM targets WHERE card_id=?', c.id); assert.equal(A.queue(0).some(z => z.shop === x.shop.name), false);
  assert.equal(P.awake(noon), true); assert.equal(P.awake(night), false); assert.equal(await P.flush(night), 0); assert.equal(t().sent_at, null);
  assert.equal(await P.flush(noon), 1); assert.equal(await P.flush(noon), 0); assert.equal(got.length, 1); assert.match(got[0].body, /Zoé, ça fait longtemps ! On vous offre une boisson/); assert.equal(got[0].url, `/r/${x.shop.slug}`); assert.equal(t().via, 'push'); no(() => A.unmarkSent(t().id), /notification/);
  // a phone that removed the app: forgotten, and the offer goes back to the SMS list only with consent
  const d = y.add(true); y.stamp(d, old); y.stamp(d, old + DAY); P.addPush(d.row, sub('dead')); dead = sub('dead').endpoint; core.sayYes(y.shop, noon - 1000); assert.equal(await P.flush(noon), 0); assert.equal(P.hasPush(d.id), false); assert.equal(A.queue(0).filter(z => z.shop === y.shop.name).length, 1);
  await u('/c/push/stop', { json: {} }); assert.equal(one('SELECT COUNT(*) AS n FROM pushes WHERE endpoint=?', sub('lea').endpoint).n, 0); await u('/c/push', { json: sub('lea') }); await u('/c/consent', { form: {} }); assert.equal(one('SELECT COUNT(*) AS n FROM pushes WHERE endpoint=?', sub('lea').endpoint).n, 0);
  P.addPush(c.row, sub('zoe')); core.finishRecovery(core.ownerRecovery(x.shop, one("SELECT * FROM users WHERE shop_id=? AND role='owner'", x.shop.id), c.id)); assert.equal(P.hasPush(c.id), false);
});

test('owner writes to chosen customers: card, notification, own customers only, once', async () => {
  const P = await import('../src/push.js'), Nt = await import('../src/notices.js'), x = setup(), y = setup(), ad = jar(), z = jar(), got = []; P.useSender(async (s, t) => { if (s.endpoint.endsWith('dead')) throw Object.assign(new Error(), { statusCode: 410 }); got.push({ to: s.endpoint, ...JSON.parse(t) }); });
  const { createECDH } = await import('node:crypto'), e = createECDH('prime256v1'); e.generateKeys(); const sub = id => ({ endpoint: 'https://web.push.apple.com/' + id, keys: { p256dh: e.getPublicKey('base64url'), auth: 'A'.repeat(22) } });
  await ad('/owner/login', { form: { email: x.m.email, password: x.m.password } }); assert.match(await (await ad('/owner/message')).text(), /Aucun client pour/);
  const a = x.add(), b = x.add(), d = x.add(), silent = x.add(), other = y.add(), mail = c => Nt.inboxOf(c.id).map(m => m.text);
  const f = (o = {}) => ({ form: { who: 'all', text: 'Bonjour {prénom}, <b>frites</b> offertes', req: rid() + '-0123456789abcdef', sure: '1', ...o } }), send = async o => (await ad('/owner/message', f(o))).text();
  assert.equal((await jar()('/owner/message', f())).status, 302); assert.match(await send({ sure: '' }), /Confirmez/); assert.match(await send({ text: ' ' }), /Écrivez/); assert.match(await send({ text: 'a'.repeat(141) }), /140/); assert.match(await send({ who: 'constructor' }), /Choisissez/); assert.match(await send({ who: 'pick' }), /au moins un/); assert.match(await send({ who: 'pick', ids: other.id }), /au moins un/); assert.match(await send({ who: 'lost' }), /aucun client dans ce groupe/);
  assert.deepEqual([a, b, d, silent, other].flatMap(mail), []);
  assert.match(await send({ who: 'pick', ids: silent.id, text: 'Sans notification' }), /Message envoyé à 1 client\. Il le lira en ouvrant sa carte/); assert.deepEqual(mail(silent), ['Sans notification']); assert.deepEqual(mail(a), []);
  for (const [c, id] of [[a, 'a'], [b, 'b'], [d, 'dead'], [other, 'o']]) P.addPush(c.row, sub(id));
  const req = 'same-request-0123456789', pg = await send({ req }); assert.match(pg, /Message envoyé à 4 clients\. 2 notifications sur leur téléphone\. 2 autres le liront/); assert.ok(!pg.includes('<b>frites')); assert.deepEqual(got.map(g => g.to.at(-1)).sort(), ['a', 'b']); assert.equal(got[0].body, 'Bonjour Zoé, <b>frites</b> offertes');
  assert.match(await send({ req }), /déjà parti/); assert.equal(got.length, 2); assert.equal(mail(d).length, 1); assert.deepEqual(mail(other), []);
  for (let i = 0; i < 6; i++) await send({ who: 'pick', ids: b.id, text: 'Message ' + i }); assert.equal(got.length, 8); assert.deepEqual(mail(b), [5, 4, 3, 2, 1].map(i => 'Message ' + i)); assert.equal(Nt.inboxOf(b.id, Date.now() + 8 * DAY).length, 0);
  const u = jar(); await u(`/r/${x.shop.slug}`, { form: { first: 'Léa', phone: '0639987111', consent: '1' } }); await send({ text: '<i>Coucou</i> {prénom}' }); const card = await (await u('/c')).text(); assert.match(card, /vous écrit/); assert.ok(card.includes('&lt;i&gt;Coucou') && !card.includes('<i>Coucou')); assert.equal((await (await u('/c/live')).json()).inbox[0].text, '<i>Coucou</i> Léa');
  await z('/owner/login', { form: { email: y.m.email, password: y.m.password } }); assert.ok(!(await (await z('/owner/message')).text()).includes('Coucou')); assert.match(await (await ad(`/owner/clients/${b.id}`)).text(), /message\?client=/);
  run("UPDATE shops SET access='off' WHERE id=?", x.shop.id); assert.equal((await ad('/owner/message', f())).status, 403);
});

test('Google review: everybody, later, once, no pressure', async () => {
  const P = await import('../src/push.js'), R = await import('../src/reviews.js'), x = setup(), ow = jar(), got = []; P.useSender(async (s, t) => { got.push(JSON.parse(t)); });
  await ow('/owner/login', { form: { email: x.m.email, password: x.m.password } }); const save = async (url, after = 2) => (await ow('/owner/avis', { form: { url, after } })).text(), shop = () => one('SELECT * FROM shops WHERE id=?', x.shop.id);
  for (const bad of ['https://evil.com/', 'javascript:alert(1)', 'https://google.com.evil.com/x', 'https://notgoogle.com', 'https://g.page@evil.com/']) assert.match(await save(bad), /Collez le lien/, bad);
  assert.match(await save('https://g.page/r/abc/review', 0), /entre 1 et 20/); assert.equal(shop().review_url, ''); assert.match(await save('g.page/r/abc/review'), /activée/); assert.equal(shop().review_url, 'https://g.page/r/abc/review');
  const u = jar(); await u(`/r/${x.shop.slug}`, { form: { first: 'Léa', phone: '0639987222' } }); const id = one("SELECT id FROM cards WHERE shop_id=? AND first='Léa'", x.shop.id).id, card = { id, get row() { return one('SELECT * FROM cards WHERE id=?', id); } }, c = async () => /Que pensez-vous/.test(await (await u('/c')).text());
  const day = new Date(); day.setUTCHours(11, 0, 0, 0); const noon = +day, stamp = at => core.act(shop(), x.user, { ticket: core.lookup(shop(), x.user, { code: card.row.code }, at).ticket, type: 'stamp', qty: 1, reqId: rid() }, at);
  stamp(Date.now() - 3 * DAY); assert.equal(await c(), false); const last = Date.now() - 3_600_000; stamp(last); assert.equal(R.dueFor(card, last + 3_600_000), false); assert.equal(R.dueFor(card, last + 3 * 3_600_000), true);
  run('UPDATE cards SET last_visit=? WHERE id=?', noon - 3 * 3_600_000, id); const { createECDH } = await import('node:crypto'), e = createECDH('prime256v1'); e.generateKeys(); P.addPush(card.row, { endpoint: 'https://web.push.apple.com/r', keys: { p256dh: e.getPublicKey('base64url'), auth: 'A'.repeat(22) } });
  await P.flush(noon); await P.flush(noon + 1); assert.equal(got.filter(g => /avis sur Google/.test(g.body)).length, 1);
  run('UPDATE cards SET last_visit=? WHERE id=?', Date.now() - 3 * 3_600_000, id); assert.equal(await c(), true); const go = await u('/c/avis'); assert.equal(go.status, 302); assert.equal(go.headers.get('location'), 'https://g.page/r/abc/review'); assert.equal(await c(), false);
  await u('/c/avis/non', { form: {} }); assert.equal(card.row.review_done, 'open'); assert.deepEqual({ ...R.reviewStats(shop()) }, { asked: 1, opened: 1 }); assert.match(await save(''), /arrêtée/);
});

test('wallet: signed Apple card, phone updates, Google card, cancelled card', async () => {
  const forge = (await import('node-forge')).default, W = await import('../src/wallet.js'), P = await import('../src/push.js'), { config } = await import('../src/config.js'), fs = await import('node:fs'), { execFileSync } = await import('node:child_process'), { generateKeyPairSync } = await import('node:crypto');
  const old = config.baseUrl; config.baseUrl = 'https://carte.example';
  try {
    const x = setup(), u = jar(), html = async () => (await u('/c')).text(); await u(`/r/${x.shop.slug}`, { form: { first: 'Léa', phone: '0639987333' } }); const id = one("SELECT id FROM cards WHERE shop_id=? AND first='Léa'", x.shop.id).id, row = () => one('SELECT * FROM cards WHERE id=?', id);
    assert.doesNotMatch(await html(), /toApple|toGoogle/); assert.equal((await u('/c/carte.pkpass')).status, 400); assert.equal((await jar()('/admin/wallet/demande', { form: {} })).status, 302);
    // a stand-in for Apple's certificate authority
    const pair = () => { const k = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }); return { pem: k.privateKey, key: forge.pki.privateKeyFromPem(k.privateKey), pub: forge.pki.publicKeyFromPem(k.publicKey) }; };
    const make = (subject, issuer, pub, key, days = 300, ca = false) => { const c = forge.pki.createCertificate(); c.publicKey = pub; c.serialNumber = '0' + (1 + Math.floor(Math.random() * 1e6)); c.validity.notBefore = new Date(Date.now() - 400 * DAY); c.validity.notAfter = new Date(Date.now() + days * DAY); c.setSubject(subject); c.setIssuer(issuer); if (ca) c.setExtensions([{ name: 'basicConstraints', cA: true }]); c.sign(key, forge.md.sha256.create()); return Buffer.from(forge.asn1.toDer(forge.pki.certificateToAsn1(c)).getBytes(), 'binary'); };
    const ca = pair(), CA = [{ name: 'commonName', value: 'Apple Worldwide Developer Relations Certification Authority' }], who = [{ type: '0.9.2342.19200300.100.1.1', value: 'pass.fr.test.carte' }, { name: 'commonName', value: 'Pass Type ID: pass.fr.test.carte' }, { name: 'organizationalUnitName', value: 'TEAM123456' }], wwdr = make(CA, CA, ca.pub, ca.key, 300, true);
    const csr = forge.pki.certificationRequestFromPem(W.appleRequest()); assert.equal(csr.verify(), true); assert.equal(W.appleRequest().length, W.appleRequest().length);
    no(() => W.addAppleFile(Buffer.from('nonsense')), /certificat Apple/); no(() => W.addAppleFile(make(who, CA, pair().pub, ca.key)), /demande créée ici/); no(() => W.addAppleFile(make(who, CA, csr.publicKey, ca.key, -1)), /expiré/);
    W.addAppleFile(make(who, CA, csr.publicKey, ca.key)); assert.equal(W.appleReady(), false); W.addAppleFile(wwdr); assert.equal(W.appleReady(), true); assert.match(await html(), /toApple/);
    const r = await u('/c/carte.pkpass'); assert.equal(r.headers.get('content-type'), 'application/vnd.apple.pkpass'); const dir = fs.mkdtempSync(path.join(tmpdir(), 'pass-')); const unpack = buf => { for (let i = 0; buf.readUInt32LE(i) === 0x04034b50;) { const s = buf.readUInt32LE(i + 18), k = buf.readUInt16LE(i + 26), at = i + 30 + k; fs.writeFileSync(`${dir}/${buf.subarray(i + 30, at)}`, buf.subarray(at, at + s)); i = at + s; } return JSON.parse(fs.readFileSync(`${dir}/pass.json`)); };
    const pass = unpack(Buffer.from(await r.arrayBuffer())); fs.writeFileSync(`${dir}/ca.pem`, forge.pki.certificateToPem(forge.pki.certificateFromAsn1(forge.asn1.fromDer(wwdr.toString('binary')))));
    if (process.platform !== 'win32') execFileSync('openssl', ['cms', '-verify', '-inform', 'DER', '-in', `${dir}/signature`, '-content', `${dir}/manifest.json`, '-CAfile', `${dir}/ca.pem`, '-purpose', 'any', '-binary', '-out', `${dir}/out`], { stdio: 'pipe' });
    for (const [n, h] of Object.entries(JSON.parse(fs.readFileSync(`${dir}/manifest.json`)))) assert.equal((await import('node:crypto')).createHash('sha1').update(fs.readFileSync(`${dir}/${n}`)).digest('hex'), h);
    assert.equal(pass.passTypeIdentifier, 'pass.fr.test.carte'); assert.equal(pass.teamIdentifier, 'TEAM123456'); assert.equal(pass.storeCard.headerFields[0].value, '1 sur 10');
    // the till reads it, and it keeps working after a stamp
    const qr = pass.barcodes[0].message, see = () => core.lookup(x.shop, x.user, { qr }), v = see(); assert.equal(v.first, 'Léa'); no(() => core.lookup(setup().shop, x.user, { qr }), /autre restaurant/);
    // the phone registers, then is told about the stamp
    const told = []; W.useNet({ apns: async t => { told.push(...t); return Object.fromEntries(t.map(k => [k, k.startsWith('dead') ? 410 : 200])); } });
    const base = '/wallet/v1/devices/dev1/registrations/pass.fr.test.carte', H = { authorization: `ApplePass ${pass.authenticationToken}` }, tok = 'ab'.repeat(32), call = (p, method, headers, b) => app.request(p, { method, headers: { ...headers, host: 'localhost', 'content-type': 'application/json' }, body: b && JSON.stringify(b) });
    assert.equal((await call(`${base}/${pass.serialNumber}`, 'POST', { authorization: 'ApplePass wrong' }, { pushToken: tok })).status, 401); assert.equal((await call(`${base}/${pass.serialNumber}`, 'POST', H, { pushToken: tok })).status, 201); assert.equal((await call(`${base}/${pass.serialNumber}`, 'POST', H, { pushToken: tok })).status, 200);
    const t0 = (await (await call(base, 'GET', {})).json()).lastUpdated; assert.equal((await call(`${base}?passesUpdatedSince=${t0}`, 'GET', {})).status, 204);
    core.act(x.shop, x.user, { ticket: v.ticket, type: 'stamp', qty: 2, reqId: rid() }); await W.sync(); assert.deepEqual(told, [tok]); assert.equal(see().stamps, 3);
    const ch = await (await call(`${base}?passesUpdatedSince=${t0}`, 'GET', {})).json(); assert.deepEqual(ch.serialNumbers, [pass.serialNumber]);
    const fresh = await call(`/wallet/v1/passes/pass.fr.test.carte/${pass.serialNumber}`, 'GET', H); assert.equal(unpack(Buffer.from(await fresh.arrayBuffer())).storeCard.headerFields[0].value, '3 sur 10'); assert.equal((await call(`/wallet/v1/passes/pass.fr.test.carte/${pass.serialNumber}`, 'GET', {})).status, 401);
    // the owner's message reaches the lock screen through the wallet
    const N = await import('../src/notices.js'); const n = await N.sendNotice(x.shop, { who: 'all', text: 'Bonjour {prénom}', req: 'wallet-notice-0123456789' }); assert.equal(n.sent, 1); assert.equal(told.length, 2); assert.equal(unpack(W.appleLatest(H.authorization, 'pass.fr.test.carte', pass.serialNumber).file).storeCard.backFields[0].value, 'Bonjour Léa');
    // Google
    const calls = []; let saved = false; W.useNet({ get: async (url, o) => { calls.push([o.method, url.replace(/.*\/v1\//, ''), url.includes('oauth') ? null : JSON.parse(o.body)]); const j = url.includes('oauth') ? { access_token: 't' } : { hasUsers: saved }; return { ok: true, status: 200, json: async () => j, text: async () => '' }; } });
    const gk = pair(); no(() => W.addGoogle({ file: Buffer.from('{}') }), /compte de service/); no(() => W.addGoogle({ issuer: 'abc' }), /chiffres/); W.addGoogle({ issuer: '3388000000012345678', file: Buffer.from(JSON.stringify({ type: 'service_account', client_email: 'a@b.iam', private_key: gk.pem })) });
    const link = (await u('/c/google')).headers.get('location'); assert.match(link, /^https:\/\/pay\.google\.com\/gp\/v\/save\//); assert.ok(link.length < 1800); assert.deepEqual(calls.map(z => z[1].split('/')[0]).slice(1), ['loyaltyClass', 'loyaltyObject']); assert.equal(calls[2][2].barcode.value, qr);
    saved = true; await W.sync(); assert.equal(one('SELECT google FROM wallets WHERE card_id=?', id).google, 2); calls.length = 0; await W.tell(id, 'Resto', 'Salut'); assert.equal(calls.at(-1)[2].message.messageType, 'TEXT_AND_NOTIFY');
    // no more messages, then a new phone: the old wallet card stops
    await u('/c/consent', { form: {} }); assert.equal(await W.tell(id, 'a', 'b'), false); assert.equal(one('SELECT COUNT(*) AS n FROM phones WHERE card_id=?', id).n, 0);
    core.finishRecovery(core.ownerRecovery(x.shop, one("SELECT * FROM users WHERE shop_id=? AND role='owner'", x.shop.id), id)); no(see, /n’est plus valable/); calls.length = 0; await W.sync(); assert.equal(calls.at(-1)[2].state, 'EXPIRED'); assert.equal(one('SELECT COUNT(*) AS n FROM wallet_gone').n, 0);
  } finally { config.baseUrl = old; W.useNet({ apns: async () => ({}), get: async () => { throw new Error('off'); } }); }
});

test('English: every screen, the choice is kept, customers get messages in their language', async () => {
  const I = await import('../src/i18n.js'), P = await import('../src/push.js'), { readFileSync, readdirSync } = await import('node:fs'), x = setup(), en = { 'accept-language': 'en-GB,en;q=0.9' }, got = []; P.useSender(async (s, t) => { got.push(JSON.parse(t)); });
  // the language: chosen, then the phone's, then French
  const g = (p, h = {}) => app.request(p, { headers: { host: 'localhost', ...h } }), text = async (p, h) => (await g(p, h)).text(), join = `/r/${x.shop.slug}`;
  assert.match(await text(join), /lang="fr"[\s\S]*Voir ma carte/); assert.match(await text(join, en), /lang="en"[\s\S]*See my card/); assert.match(await text(join, { 'accept-language': 'fr-FR,en' }), /Voir ma carte/); assert.match(await text(join, { ...en, cookie: 'lang=fr' }), /Voir ma carte/); assert.match(await text('/', en), /lang="en"[\s\S]*Your regulars disappear[\s\S]*€29/); assert.match(await text('/'), /lang="fr"[\s\S]*Vos habitués disparaissent[\s\S]*29 €/); assert.match(await text('/', en), /href="\/langue\/fr\?de=%2F"/);
  const sw = await g(`/langue/en?de=${encodeURIComponent('/owner/clients?g=lost')}`); assert.equal(sw.headers.get('location'), '/owner/clients?g=lost'); assert.match(sw.headers.get('set-cookie'), /lang=en/); for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', '/a\nb']) assert.equal((await g(`/langue/en?de=${encodeURIComponent(bad)}`)).headers.get('location'), '/', bad); assert.equal((await g('/langue/constructor')).status, 404);
  // what people typed is never translated
  run("UPDATE shops SET name='Clients', menu='Menu', gift='Analyse' WHERE id=?", x.shop.id); const u = jar(), o = jar(), a = jar(), s = jar(); for (const j of [u, o, a, s]) await j('/langue/en');
  await u(join, { form: { first: 'Annuler', phone: '0639987444', consent: '1' } }); const id = one("SELECT id FROM cards WHERE first='Annuler'").id, row = () => one('SELECT * FROM cards WHERE id=?', id); assert.equal(row().lang, 'en'); const card = await (await u('/c')).text(); assert.match(card, />Annuler</); assert.match(card, /See my stamps/); assert.match(card, />Clients</);
  // messages follow the customer, whatever the owner uses
  const { createECDH } = await import('node:crypto'), e = createECDH('prime256v1'); e.generateKeys(); P.addPush(row(), { endpoint: 'https://web.push.apple.com/en', keys: { p256dh: e.getPublicKey('base64url'), auth: 'A'.repeat(22) } }); await P.reward(row(), x.shop, 'une boisson'); assert.match(got.at(-1).body, /^Well done Annuler! You won une boisson\./); await u('/langue/fr'); await u('/c'); await P.reward(row(), x.shop, 'une boisson'); assert.match(got.at(-1).body, /^Bravo Annuler/); await u('/langue/en');
  // walk through everything and look for a sentence without English
  I.missing.clear(); await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); await a('/admin/login', { form: { password: 'admin-test' } }); await s(`/staff/${x.shop.slug}`); const pin = resetPin(x.shop.id, x.user.id).pin; await s(`/staff/${x.shop.slug}`, { form: { login: 'Ana', pin } });
  for (let i = 0; i < 12; i++) { const c = x.add(i % 2 === 0); x.stamp(c, Date.now() - (40 + i) * DAY, 3); x.stamp(c, Date.now() - (i % 3 ? 35 : 3) * DAY, 2); }
  const seen = async (j, p, opt) => { const r = await j(p, opt); assert.ok(r.status < 500, `${p} ${r.status}`); return r.text(); };
  for (const p of ['', '/analyse', '/analyse?j=84', '/clients', '/clients?g=lost', '/clients/nouveau', `/clients/${id}`, '/actions', '/message', '/notifications', '/notifications?cas=lost', '/anniversaires', '/offres', '/cadeaux', '/equipe', '/reglages', '/avis', '/affiche']) assert.match(await seen(o, `/owner${p}`), /lang="en"/, p);
  for (const p of ['/oui', '/anniversaires', '/anniversaires/demander', '/offres/1/arreter', '/annuler', '/message', '/notifications/away30', '/notifications/away30/auto', '/notifications/zzz', '/avis', '/clients/nouveau', `/clients/${id}`, `/clients/${id}/tampons`, `/clients/${id}/telephone`, `/clients/${id}/supprimer`, '/cadeaux', '/cadeaux/menu', '/equipe', '/equipe/nom', '/equipe/code', '/equipe/actif', '/equipe/supprimer', '/reglages', '/motdepasse']) await seen(o, `/owner${p}`, { form: p === '/oui' ? { gift: 'une boisson' } : {} });
  { const ask = { form: { gift: 'une boisson', sure: '1' } }, day = f => seen(u, '/c/anniversaire', f), B = await import('../src/birthday.js'); await seen(o, '/owner/anniversaires/demander', ask); await seen(o, '/owner/anniversaires/demander', ask); await seen(u, '/c'); await day({ json: { d: 31, m: 2 } }); const now = new Date(); await day({ json: { d: now.getDate(), m: now.getMonth() + 1 } }); await day({ json: { d: 1, m: 1 } }); await seen(u, '/c'); await seen(o, '/owner/anniversaires'); B.setDate(id, '01-01'); B.setDate(id, core.dayOf(Date.now()).slice(5)); await seen(u, '/c'); await seen(o, '/owner/anniversaires'); await seen(o, `/owner/clients/${id}`); }
  { const made = core.join(x.shop, { first: 'Neuf', phone: '0639987333' }, Date.now(), x.owner || { id: null }), k = core.firstLink(x.shop, x.user, made.id); await seen(o, `/owner/clients/${made.id}`); await seen(o, `/owner/clients/${made.id}/carte`); await seen(jar(), `/carte/x`); await seen(u, `/carte/${core.firstLink(x.shop, x.user, made.id)}`); }
  await seen(o, '/owner'); await seen(o, '/owner/offres'); run('INSERT INTO leads (shop,first,city,phone,at) VALUES (?,?,?,?,?)', 'Resto', 'Al', 'Lyon', '+33639980000', Date.now());
  for (const p of ['', '/restaurants', '/restaurants?k=urgent', '/restaurants/nouveau', `/restaurants/${x.shop.id}`, '/messages', '/demandes', '/wallet', '?p=mois', '?p=jour', '/restaurants?e=on', '/utilisation', '/utilisation?qui=client&p=jour', '/notifications', '/emails']) assert.match(await seen(a, `/admin${p}`), /lang="en"/, p);
  for (const p of ['/restaurants/nouveau', `/restaurants/${x.shop.id}`, `/restaurants/${x.shop.id}/paiement`, `/restaurants/${x.shop.id}/supprimer`, '/messages/envoye', '/wallet/apple', '/wallet/google']) await seen(a, `/admin${p}`, { form: {} });
  for (const p of ['/emails', '/emails/test']) await seen(a, `/admin${p}`, { form: {} }); for (const p of ['/oubli', '/oubli/x']) { await seen(u, `/owner${p}`); await seen(u, `/owner${p}`, { form: { email: 'a@b.co' } }); }
  await seen(s, '/staff'); for (const b of [{ qr: 'x' }, { code: '1' }, { code: row().code }]) await seen(s, '/staff/api/lookup', { json: b }); await seen(s, '/staff/api/act', { json: { reqId: 'english-1', ticket: 'x' } }); for (const p of ['/c', '/n/abc', `${join}/donnees`, '/caisse', '/rien']) await seen(u, p); await seen(u, '/n/abc', { form: {} });
  for (const to of ['hold', 'off', 'x']) { await seen(a, `/admin/restaurants/${x.shop.id}/etat`, { form: { to, from: 'list' } }); await seen(o, '/owner'); await seen(o, '/owner/oui', { form: {} }); await seen(u, '/c'); } run("UPDATE shops SET access='on' WHERE id=?", x.shop.id); await seen(a, `/admin/restaurants/${x.shop.id}`); await seen(a, `/admin/restaurants/${x.shop.id}/etat`, { form: { to: 'on' } });
  for (const p of ['/', '/mentions-legales', '/confidentialite']) assert.match(await seen(u, p), /lang="en"/, p); assert.match(await seen(u, '/contact', { form: {} }), /langue\/fr\?de=%2F"/); await seen(u, '/contact', { form: { shop: 'S', first: 'Bob', city: 'Lyon', phone: '0639987555' } }); await seen(u, '/contact', { form: { site: 'x' } });
  const own = new Set(['Bob', 'noindex', 'width=device-width,initial-scale=1', 'Annuler', 'une boisson', 'Analyse', 'Menu', 'Clients']); assert.deepEqual([...I.missing].filter(k => !own.has(k)), []);
  // the text written by the scripts
  const js = readFileSync('public/i18n.js', 'utf8'); for (const f of readdirSync('public').filter(z => z.endsWith('.js') && z !== 'i18n.js')) for (const [, k] of readFileSync(`public/${f}`, 'utf8').matchAll(/\btr\('([^']+)'/g)) assert.ok(js.includes(`'${k}': '`), `${f}: ${k}`);
});

test('home numbers: month, week, day', async () => {
  const st = await import('../src/analysis.js'), x = setup(), a = x.add(), b = x.add(), now = Date.UTC(2026, 11, 10, 11), n = (s, at = now) => { const r = st.count(x.shop, s, at); return [r.visits, r.menus, r.from]; }; // a Thursday
  x.stamp(a, Date.UTC(2026, 10, 30, 11), 3); x.stamp(a, Date.UTC(2026, 11, 1, 11), 2); x.stamp(b, Date.UTC(2026, 11, 6, 11)); x.stamp(b, Date.UTC(2026, 11, 7, 11)); x.stamp(a, now - DAY); x.stamp(a, now);
  assert.deepEqual(n('mois'), [2, 6, '2026-12-01']); assert.deepEqual(n('semaine'), [2, 3, '2026-12-07']); assert.deepEqual(n('jour'), [1, 1, '2026-12-10']);
  assert.deepEqual(n('semaine', Date.UTC(2026, 11, 6, 11)), [2, 6, '2026-11-30']); // a Sunday, and a week that starts in the month before
  const o = jar(); await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); const h = async p => (await o(p)).text();
  assert.match(await h('/owner'), /Ce mois-ci/); assert.match(await h('/owner?p=semaine'), /Cette semaine/); assert.match(await h('/owner'), /Cette semaine/); assert.match(await h('/owner?p=constructor'), /Cette semaine/); assert.match(await h('/owner?p=jour'), /<h2>Aujourd’hui/);
});

test('birthdays: ask, popup, date, gift, once a year, no cheating', async () => {
  const B = await import('../src/birthday.js'), P = await import('../src/push.js'), { createECDH } = await import('node:crypto'), x = setup(), o = jar(), z = jar(), got = [], at = (y, m, d, h = 11) => Date.UTC(y, m - 1, d, h); P.useSender(async (s, t) => { got.push(JSON.parse(t)); });
  const shop = () => one('SELECT * FROM shops WHERE id=?', x.shop.id), card = id => one('SELECT * FROM cards WHERE id=?', id), pages = async p => (await o(p)).text();
  await z(`/r/${x.shop.slug}`, { form: { first: 'Louise', phone: '0639987555' } }); const id = one("SELECT id FROM cards WHERE phone='+33639987555'").id, live = async () => (await z('/c/live')).json();
  const e = createECDH('prime256v1'); e.generateKeys(); P.addPush(card(id), { endpoint: 'https://web.push.apple.com/bday', keys: { p256dh: e.getPublicKey('base64url'), auth: 'A'.repeat(22) } });
  // nothing on the card before the owner starts
  assert.doesNotMatch(await (await z('/c')).text(), /id="bday"/); assert.equal((await live()).askBirthday, false); assert.equal((await z('/c/anniversaire', { json: { d: 1, m: 1 } })).status, 400);
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); assert.match(await pages('/owner/anniversaires'), /Demander à 1 client</);
  const ask = f => o('/owner/anniversaires/demander', { form: f }).then(r => r.text());
  assert.match(await ask({ gift: 'un dessert' }), /Confirmez/); assert.match(await ask({ gift: ' ', sure: '1' }), /nom du cadeau/); assert.equal(got.length, 0);
  assert.match(await ask({ gift: 'un dessert', sure: '1' }), /Demande faite à 1 client\. 1 notification sur son téléphone/); assert.match(got[0].body, /^Louise, quel jour .* vous offre un dessert ce jour-là/); assert.match(got[0].url, /^\/r\//);
  assert.match(await ask({ gift: 'un dessert', sure: '1' }), /déjà demandé/); assert.equal(got.length, 1);
  // the popup: later, then again after a new request
  assert.match(await (await z('/c')).text(), /id="bday"[^>]*data-ask="1"/); assert.equal((await live()).askBirthday, true); await z('/c/anniversaire/plus-tard', { json: {} }); assert.equal((await live()).askBirthday, false);
  await B.askAll(shop(), Date.now() + 8 * DAY); assert.equal((await live()).askBirthday, true); assert.equal(got.length, 2);
  for (const bad of [{ d: 31, m: 2 }, { d: 0, m: 1 }, { d: 1, m: 13 }, { d: '1.5', m: 1 }, {}, { d: 'x', m: 'y' }]) assert.equal((await z('/c/anniversaire', { json: bad })).status, 400, JSON.stringify(bad));
  assert.match((await (await z('/c/anniversaire', { json: { d: 14, m: 3 } })).json()).text, /C’est noté : 14 mars/); assert.equal(card(id).bday, '03-14'); assert.equal((await z('/c/anniversaire', { json: { d: 15, m: 3 } })).status, 400);
  assert.match(await pages(`/owner/clients/${id}`), /14 mars/);
  // the gift: 7 days, only if the date was given 7 days before
  run('UPDATE cards SET bday_at=? WHERE id=?', at(2027, 1, 5), id); const has = (y, m, d) => !!B.birthdayFor(card(id), shop(), at(y, m, d));
  assert.deepEqual([[2027, 3, 13], [2027, 3, 14], [2027, 3, 20], [2027, 3, 21]].map(a => has(...a)), [false, true, true, false]);
  run('UPDATE cards SET bday_at=? WHERE id=?', at(2027, 3, 8), id); assert.equal(has(2027, 3, 14), false); assert.equal(has(2028, 3, 14), true); run('UPDATE cards SET bday_at=? WHERE id=?', at(2027, 3, 7), id); assert.equal(has(2027, 3, 14), true);
  // the message leaves once, in the day
  const day = at(2027, 3, 14); await P.flush(at(2027, 3, 14, 2)); assert.equal(got.length, 2); await P.flush(day); await P.flush(day + 300_000); assert.equal(got.length, 3); assert.match(got[2].body, /Joyeux anniversaire Louise ! Votre cadeau : un dessert, avec un menu, jusqu’au 20 mars/);
  // the till
  const see = t => core.lookup(shop(), x.user, { code: card(id).code }, t), give = (v, t, r) => core.act(shop(), x.user, { ticket: v.ticket, type: 'birthday', reqId: r }, t);
  const v1 = see(day); assert.equal(v1.birthday, 'un dessert'); assert.equal(give(v1, day, 'birthday-1').birthday, null); assert.equal(give(v1, day, 'birthday-1').birthday, null); assert.throws(() => give(see(day), day, 'birthday-2'), /pas disponible/);
  const ev = one("SELECT * FROM events WHERE card_id=? AND type='gift'", id); assert.deepEqual([ev.mark, ev.note, one("SELECT COUNT(*) AS n FROM events WHERE card_id=? AND type='gift'", id).n], [0, 'un dessert', 1]); assert.match(await pages('/owner/actions'), /Cadeau d’anniversaire/);
  // changing the date does not give a second gift the same year, cancelling gives it back
  B.setDate(id, '04-02'); assert.equal(has(2027, 4, 2), false); assert.equal(has(2028, 4, 2), true); B.setDate(id, '03-14'); core.cancelEvent(shop(), ev.id); assert.equal(has(2027, 3, 14), true); assert.equal(card(id).given, 0);
  // entered by the owner: counts at once. End of year, and 29 February
  B.setDate(id, '12-30'); assert.deepEqual([[2026, 12, 29], [2026, 12, 30], [2027, 1, 5], [2027, 1, 6]].map(a => has(...a)), [false, true, true, false]);
  B.setDate(id, '02-29'); assert.deepEqual([[2027, 2, 28], [2027, 3, 6], [2028, 2, 28], [2028, 2, 29]].map(a => has(...a)), [true, true, false, true]); assert.equal(B.toTell(at(2027, 2, 28)).length, 1);
  // the owner's form keeps, changes and removes the date; the customer erases it; empty gift stops everything
  const save = f => o(`/owner/clients/${id}`, { form: { first: 'Louise', phone: '0639987555', ...f } }); await save({}); assert.equal(card(id).bday, '02-29'); await save({ d: '5', m: '6' }); assert.equal(card(id).bday, '06-05'); await save({ d: '5', m: '' }); assert.equal(card(id).bday, '06-05'); await save({ d: '', m: '' }); assert.equal(card(id).bday, null);
  B.setDate(id, '05-05'); await z('/c/anniversaire/effacer', { form: {} }); assert.equal(card(id).bday, null);
  B.setDate(id, '05-05'); await o('/owner/anniversaires', { form: { gift: '' } }); assert.equal(has(2027, 5, 5), false); assert.equal(B.toTell(at(2027, 5, 5)).length, 0);
  // another restaurant cannot touch it
  const y = setup(); await o('/owner/logout', { form: {} }); await o('/owner/login', { form: { email: y.m.email, password: y.m.password } }); assert.equal((await save({ d: '1', m: '1' })).status >= 400, true); assert.equal(card(id).bday, '05-05');
});

test('statistics: pages and buttons, totals only, owners and customers apart', async () => {
  const U = await import('../src/usage.js'), x = setup(), y = setup(), o = jar(), z = jar(), a = jar(), get = (who, kind, id = x.shop.id, span = 'jour') => Object.fromEntries(U.ranking(who, span, id)[kind].list.map(r => [r.name, r.n]));
  await o('/owner'); assert.deepEqual(get('owner', 'page'), {}); await o('/owner/login', { form: { email: x.m.email, password: x.m.password } });
  await o('/owner'); await o('/owner'); await o('/owner?p=jour'); await o('/owner/clients/nouveau'); await o('/owner/nothing'); await o('/owner/clients?q=zoe'); await o('/owner/cadeaux/menu', { form: { menu: '' } }); await o('/owner/cadeaux/menu', { form: { menu: 'Menu' } });
  assert.deepEqual(get('owner', 'page'), { Accueil: 2, 'Ajouter un client': 1 }); assert.deepEqual(get('owner', 'button'), { 'Chercher un client': 1, 'Filtre mois, semaine, jour': 1, 'Modifier un cadeau': 1 }); assert.deepEqual(get('owner', 'page', y.shop.id), {});
  await z(`/r/${x.shop.slug}`); await z(`/r/${x.shop.slug}`, { form: { first: 'Léo', phone: '0639987666' } }); await z('/c'); await z('/c/live'); await z(`/r/${x.shop.slug}`); // the last one only sends back to the card
  const tap = (j, key, from) => j('/u', { json: 0, headers: { referer: `http://localhost${from}` } }).then(() => app.request('http://localhost/u', { method: 'POST', body: key })); // without a session: nothing is counted
  await tap(z, 'flip', '/c'); assert.deepEqual(get('client', 'page'), { Inscription: 1, 'Ma carte': 1 }); assert.deepEqual(get('client', 'button'), { 'Créer ma carte': 1 });
  U.touch(x.shop.id, 'client', 'flip'); U.touch(x.shop.id, 'client', 'flip'); U.touch(x.shop.id, 'client', 'constructor'); U.touch(x.shop.id, 'client', 'call'); assert.deepEqual(get('client', 'button'), { 'Retourner la carte': 2, 'Créer ma carte': 1 }); assert.ok(U.ranking('client', 'jour', x.shop.id).button.never.includes('Donner un avis Google'));
  await z('/c/delete', { form: { sure: '1' } }); assert.equal(get('client', 'button')['Supprimer sa carte'], 1); // the card is gone, the total stays
  assert.deepEqual(all("SELECT name FROM pragma_table_info('usage')").map(k => k.name), ['day', 'shop_id', 'who', 'kind', 'name', 'n']); // nothing about people
  assert.equal((await a('/admin/utilisation')).status, 302); await a('/admin/login', { form: { password: 'admin-test' } }); const h = await (await a(`/admin/utilisation?qui=client&p=jour&r=${x.shop.id}`)).text(); assert.match(h, /1\. Retourner la carte<\/b> <em>2</); assert.equal((await a('/admin/utilisation?qui=constructor&p=x&r=abc')).status, 200);
});
test('super admin: owners and customers of all restaurants, by period', async () => {
  const A = await import('../src/admin.js'), day = Date.UTC(2031, 4, 14, 11), at = d => day - d * DAY, base = A.totals('', day), m = createShop({ name: 'Neuf', email: 'neuf@example.com', menu: 'Menu', gift: 'x' }, at(0)), shop = one('SELECT * FROM shops WHERE id=?', m.id);
  core.join(shop, { first: 'A', phone: '0639971001' }, at(0)); core.join(shop, { first: 'B', phone: '0639971002' }, at(1)); core.join(shop, { first: 'C', phone: '0639971003' }, at(5)); core.join(shop, { first: 'D', phone: '0639971004' }, at(40));
  const t = s => { const r = A.totals(s, day); return [r.owners, r.clients]; }; assert.deepEqual(t('jour'), [1, 1]); assert.deepEqual(t('semaine'), [1, 2]); assert.deepEqual(t('mois'), [1, 3]); assert.deepEqual(t('constructor'), [base.owners + 1, base.clients + 4]);
  core.join(shop, { first: 'E', phone: '0639971005' }, Date.UTC(2031, 4, 13, 22, 30)); assert.equal(t('jour')[1], 2); // 00:30 in Paris is already today
});

test('notification test page: says what is missing, tests one phone, explains a refusal', async () => {
  const P = await import('../src/push.js'), { createECDH } = await import('node:crypto'), x = setup(), a = jar(), c = x.add(), got = []; let fail = null; P.useSender(async (s, t) => { if (fail) throw Object.assign(new Error('x'), fail); got.push(JSON.parse(t)); });
  assert.equal((await a('/admin/notifications')).status, 302); await a('/admin/login', { form: { password: 'admin-test' } }); run('DELETE FROM pushes'); const page = async () => (await a('/admin/notifications')).text(), go = async id => { const r = await a('/admin/notifications/test', { form: { id } }); return [r.status, await r.text()]; };
  assert.match(await page(), /pas encore bonne[\s\S]*Téléphones prêts : 0/);
  const e = createECDH('prime256v1'); e.generateKeys(); P.addPush(core.cardByToken(c.token), { endpoint: 'https://fcm.googleapis.com/fcm/send/test-page', keys: { p256dh: e.getPublicKey('base64url'), auth: 'A'.repeat(22) } }); const id = one('SELECT id FROM pushes').id;
  const h = await page(); assert.match(h, /Téléphones prêts : 1/); assert.doesNotMatch(h, /test-page/); // the phone's address is never shown
  { const [s, t] = await go(id); assert.equal(s, 200); assert.match(t, /Envoyé\./); assert.match(got[0].body, /Test réussi/); }
  fail = { code: 'ENOTFOUND' }; assert.match((await go(id))[1], /Pas envoyé \(ENOTFOUND\)/); fail = { statusCode: 403 }; assert.match((await go(id))[1], /Refusé \(403\)/); fail = { statusCode: 410 }; assert.match((await go(id))[1], /n’accepte plus/); assert.equal(one('SELECT COUNT(*) AS n FROM pushes').n, 0); assert.match((await go(id))[1], /n’accepte plus/);
});

test('Home Screen icon: opens the same card where Safari’s cookies are missing', async () => {
  const x = setup(), y = setup(), safari = jar(), icon = jar(); await safari(`/r/${x.shop.slug}`, { form: { first: 'Inès', phone: '0639987444' } });
  const link = /rel="manifest" href="([^"]+)"/.exec(await (await safari('/c')).text())[1], m = await (await icon(link)).json(), k = m.start_url.split('?k=')[1]; assert.equal(m.id, `/r/${x.shop.slug}`);
  const token = one("SELECT token_hash FROM cards WHERE phone='+33639987444' AND shop_id=?", x.shop.id).token_hash; assert.ok(!m.start_url.includes(token));
  const r = await icon(m.start_url); assert.equal(r.status, 303); assert.equal(r.headers.get('location'), '/c'); assert.match(await (await icon('/c')).text(), /Inès/); assert.match(await (await safari('/c')).text(), /Inès/); assert.equal((await icon(m.start_url)).status, 302);
  // another restaurant, a changed key, an old key, a card moved to a new phone
  const bad = async u => { const j = jar(); assert.equal((await j(u)).status, 200, u); assert.equal((await j('/c')).status, 404); }; await bad(`/r/${y.shop.slug}?k=${k}`); await bad(`/r/${x.shop.slug}?k=${k.slice(0, -2)}AA`); await bad(`/r/${x.shop.slug}?k=x`);
  assert.equal(sec.unseal(sec.seal('abc', 1000)), 'abc'); assert.equal(sec.unseal(sec.seal('abc', 1000), Date.now() + 2000), null);
  const id = one("SELECT id FROM cards WHERE phone='+33639987444' AND shop_id=?", x.shop.id).id; core.finishRecovery(core.ownerRecovery(x.shop, x.user, id)); await bad(m.start_url);
  assert.equal((await (await icon(`/r/${x.shop.slug}/app.webmanifest`)).json()).start_url, `/r/${x.shop.slug}`);
});

test('card made by the owner: the customer scans and the card opens, no sign-up', async () => {
  sec.clearHits('i:local'); // many tests log in from the same address
  const x = setup(), y = setup(), o = jar(), z = jar(), text = async (j, p) => { const r = await j(p); return [r.status, await r.text()]; }; await o('/owner/login', { form: { email: x.m.email, password: x.m.password } });
  const r = await o('/owner/clients/nouveau', { form: { first: 'Rose', phone: '0639987222' } }), to = r.headers.get('location'), id = Number(to.split('/').at(-2)), card = () => one('SELECT * FROM cards WHERE id=?', id), state = async () => (await (await o(`${to}/etat`)).json()).open; assert.match(to, /^\/owner\/clients\/\d+\/carte$/);
  { const [s, h] = await text(o, to); assert.equal(s, 200); assert.match(h, /La carte de Rose est prête[\s\S]*<svg/); assert.match(h, /start-online\.cmd/); } assert.equal(await state(), false); assert.match((await text(o, `/owner/clients/${id}`))[1], /Montrer le QR code/); assert.equal(one("SELECT COUNT(*) AS n FROM events WHERE card_id=? AND type='recover'", id).n, 0);
  // each visit of the page makes a new code and closes the one before
  const old = core.firstLink(x.shop, x.user, id), k = core.firstLink(x.shop, x.user, id); assert.equal((await z(`/carte/${old}`)).status, 400);
  const [s, h] = await text(z, `/carte/${k}`); assert.equal(s, 200); assert.match(h, /open\.js/); assert.doesNotMatch(h, /name="phone"/); await jar()(`/carte/${k}`); assert.equal(await state(), false); // looking does not use it up
  const go = await z(`/carte/${k}`, { form: {} }); assert.deepEqual([go.status, go.headers.get('location')], [303, '/c']); assert.match((await text(z, '/c'))[1], /Rose/); assert.equal(await state(), true); assert.equal(card().stamps, 1);
  // same phone again: the card. Another phone: refused
  assert.equal((await z(`/carte/${k}`)).headers.get('location'), '/c'); const w = jar(); assert.equal((await w(`/carte/${k}`, { form: {} })).status, 303); assert.equal((await w('/c')).status, 404); assert.equal((await w(`/carte/${k}`)).status, 400);
  // once opened, only the normal way (old phone stops) is left
  assert.equal(core.firstLink(x.shop, x.user, id), null); assert.equal((await o(to)).headers.get('location'), `/owner/clients/${id}`); assert.doesNotMatch((await text(o, `/owner/clients/${id}`))[1], /Montrer le QR code/);
  // 10 minutes, own customers only
  const m = core.join(x.shop, { first: 'B', phone: '0639987223' }, T0, x.user), l = core.firstLink(x.shop, x.user, m.id, T0); assert.equal(core.linkWorks(l, T0 + 9 * MIN), true); assert.equal(core.linkWorks(l, T0 + 11 * MIN), false); no(() => core.firstLink(y.shop, y.user, m.id), /introuvable/); await o('/owner/logout', { form: {} }); assert.equal((await o(`/owner/clients/${m.id}/carte`)).status, 302);
});

test('owner cancels any stamp: till, corrections up and down, offers; search and older actions', async () => {
  sec.clearHits('i:local'); const x = setup(), y = setup(), o = jar(), at = Date.now(), c = x.add(), last = type => one('SELECT id FROM events WHERE card_id=? AND type=? ORDER BY id DESC', c.id, type).id, undo = id => core.cancelEvent(x.shop, id), fix = (way, qty) => core.adjustStamps(x.shop, x.user, c.id, { way, qty, note: 'Zut' }, at);
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); const post = async (id, to) => (await o('/owner/annuler', { form: { id, to } })).text(), page = async (q = '') => (await o('/owner/actions' + q)).text(), first = c.row.stamps;
  fix('add', 3); assert.equal(c.row.stamps, first + 3); const add = last('adjust'); assert.match(await page(), new RegExp(`Correction \\+3 pour[\\s\\S]*name="id" value="${add}"`));
  assert.match(await post(add, '/owner/actions?q=&n=100'), /Action annulée/); assert.equal(c.row.stamps, first); no(() => undo(add), /ne peut pas/); no(() => core.cancelEvent(y.shop, add), /ne peut pas/);
  fix('add', 4); fix('remove', 2); undo(last('adjust')); assert.equal(c.row.stamps, first + 4); // a removal comes back
  { const id = last('adjust'); run('UPDATE cards SET stamps=1 WHERE id=?', c.id); const up = one("SELECT id FROM events WHERE card_id=? AND type='adjust' AND qty=4", c.id).id; no(() => undo(up), /déjà servi/); assert.equal(c.row.stamps, 1); assert.ok(id); }
  run('UPDATE cards SET stamps=2 WHERE id=?', c.id); fix('remove', 1); run('UPDATE cards SET stamps=19 WHERE id=?', c.id); no(() => undo(last('adjust')), /menu offert/); run('UPDATE cards SET stamps=1 WHERE id=?', c.id);
  // an offer given by mistake can be used again
  const k = Number(run('INSERT INTO campaigns (shop_id,at,gift) VALUES (?,?,?)', x.shop.id, at - DAY, 'une boisson').lastInsertRowid); run('INSERT INTO targets (campaign_id,card_id,held) VALUES (?,?,0)', k, c.id); const v = core.lookup(x.shop, x.user, { code: c.row.code }, at); assert.equal(v.offer, 'une boisson');
  assert.equal(core.act(x.shop, x.user, { ticket: v.ticket, type: 'offer', reqId: rid() }, at).offer, null); undo(last('offer')); assert.equal(core.lookup(x.shop, x.user, { code: c.row.code }, at).offer, 'une boisson');
  // search, older actions, and both are kept after a cancel
  const d = core.join(x.shop, { first: 'Éloïse', phone: '0639987111' }, at), ins = (id, n) => { for (let i = 0; i < n; i++) run("INSERT INTO events (shop_id,card_id,user_id,type,qty,method,at,day) VALUES (?,?,?,'stamp',1,'qr',?,?)", x.shop.id, id, x.user.id, at + 1000 + i, core.dayOf(at)); }; run('UPDATE cards SET stamps=5 WHERE id=?', d.id); ins(d.id, 1); ins(c.id, 120);
  const n = h => (h.match(/name="id"/g) || []).length; assert.equal(n(await page()), 100); assert.match(await page(), /Voir plus d’actions/); assert.ok(n(await page('?n=200')) > 100); assert.doesNotMatch(await page('?n=200'), /Voir plus d’actions/); assert.equal((await o('/owner/actions?n=-5&q=%25')).status, 200);
  assert.equal(n(await page('?q=eloi')), 1); assert.equal(n(await page('?q=06 39 98 71 11')), 1); const h = await post(one("SELECT id FROM events WHERE card_id=? AND type='stamp'", d.id).id, '/owner/actions?q=eloi&n=100'); assert.match(h, /value="eloi"/); assert.equal(n(h), 0); assert.equal(one('SELECT stamps FROM cards WHERE id=?', d.id).stamps, 4);
});

test('phone numbers of all countries: rules, forms, one card per number', async () => {
  const C = await import('../src/countries.js'), n = C.normalPhone, { readFileSync } = await import('node:fs'); assert.equal(C.COUNTRIES.length, 245); assert.equal(new Set(C.COUNTRIES.map(c => c.cc)).size, 245);
  { const b = readFileSync('public/flags.png'); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [16 * 54, 16 * 36]); }
  for (const c of C.COUNTRIES) if (c.example) { const full = `+${c.dial}${c.example.replace(/\D/g, '')}`; assert.equal(n(c.example, c.cc), full, c.cc); assert.equal(n(full, 'FR'), full, c.cc); assert.equal(n(c.trunk + c.example, c.cc), full, `${c.cc} trunk`); const s = C.splitPhone(full, c.cc); assert.deepEqual([s.cc, s.rest], [c.cc, c.example]); assert.equal(n(s.rest, s.cc), full); }
  assert.deepEqual([n('20 123 456', 'TN'), n('+216 20 123 456', 'FR'), n('00216 20123456'), n('06 12 34 56 78', 'FR'), n('+33 (0)6 12 34 56 78', 'TN'), n('07400 123456', 'GB'), n('(201) 555-0123', 'US'), n('8 912 345 67 89', 'RU')], ['+21620123456', '+21620123456', '+21620123456', '+33612345678', '+33612345678', '+447400123456', '+12015550123', '+79123456789']);
  for (const [v, cc] of [['', 'TN'], ['123', 'TN'], ['201234567', 'TN'], ['0012', 'FR'], ['+999123456', 'FR'], ['00 00 00 00 00', 'FR'], ['abc', 'FR'], ['<b>', 'XX']]) assert.equal(n(v, cc), null, `${v} ${cc}`);
  assert.equal(C.splitPhone('+15062345678', 'CA').cc, 'CA'); assert.equal(C.splitPhone('+15062345678', 'FR').cc, 'US'); assert.deepEqual([C.phoneText('+33612345678'), C.phoneText('+21620123456'), C.phoneText('Paul 06'), C.phoneText(null)], ['06 12 34 56 78', '+216 20 123 456', 'Paul 06', '']);
  // customer, owner, super admin, home page
  sec.clearHits('i:local'); const x = setup(), z = jar(), o = jar(), a = jar(), html = async (j, p, f) => (await j(p, f && { form: f })).text(), card = p => one('SELECT * FROM cards WHERE shop_id=? AND phone=?', x.shop.id, p), url = `/r/${x.shop.slug}`;
  const h = await html(z, url); assert.equal((h.match(/data-dial=/g) || []).length, 245); assert.match(h, /value="FR"[^>]* selected>France \(\+33\)/); assert.match(h, /phone\.js/);
  const back = await html(z, url, { first: 'Aziz', phone: '20 12', phone_cc: 'TN' }); assert.match(back, /value="TN"[^>]* selected/); assert.match(back, /value="20 12"/); assert.equal((await z(url, { form: { first: 'Aziz', phone: '20 123 456', phone_cc: 'TN' } })).status, 303); const id = card('+21620123456').id;
  assert.match(await html(jar(), url, { first: 'Bis', phone: '+216 20123456', phone_cc: 'FR' }), /déjà une carte/);
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); const pg = await html(o, `/owner/clients/${id}`); assert.match(pg, /\+216 20 123 456/); assert.match(pg, /value="TN"[^>]* selected/); await o(`/owner/clients/${id}`, { form: { first: 'Aziz', phone: '20 123 456', phone_cc: 'TN' } }); assert.equal(card('+21620123456').id, id); await o(`/owner/clients/${id}`, { form: { first: 'Aziz', phone: '512 345 678', phone_cc: 'PL' } }); assert.equal(card('+48512345678').id, id);
  assert.equal(one('SELECT country FROM shops WHERE id=?', x.shop.id).country, 'FR'); const set = { name: x.shop.name, gift: 'x', color: x.shop.color, cooldown_min: 5, daily_limit: 100, absent_days: 30, price: '' }; await o('/owner/reglages', { form: { ...set, country: 'TN' } }); await o('/owner/reglages', { form: { ...set, country: 'ZZ' } }); assert.equal(one('SELECT country FROM shops WHERE id=?', x.shop.id).country, 'TN');
  assert.match(await html(jar(), url), /value="TN"[^>]* selected/); await o('/owner/clients/nouveau', { form: { first: 'Sami', phone: '21 123 456' } }); assert.ok(card('+21621123456')); assert.equal(core.lookup(one('SELECT * FROM shops WHERE id=?', x.shop.id), x.user, { code: '21 123 456' }).first, 'Sami');
  await a('/admin/login', { form: { password: 'admin-test' } }); const mk = f => html(a, '/admin/restaurants/nouveau', { name: 'Tunis Grill', email: 'tunis@example.com', menu: 'Menu', gift: 'x', fee: '29', trial: '30', country: 'TN', ...f }); assert.match(await mk({ contact: '12', contact_cc: 'TN' }), /Vérifiez le numéro/); await mk({ contact: '22 123 456', contact_cc: 'TN' });
  const t = one("SELECT * FROM shops WHERE name='Tunis Grill'"); assert.deepEqual([t.contact, t.country], ['+21622123456', 'TN']); run("UPDATE shops SET contact='Paul 06' WHERE id=?", t.id); const save = f => html(a, `/admin/restaurants/${t.id}`, { name: 'Tunis Grill', email: 'tunis@example.com', fee: '29', status: 'trial', country: 'TN', ...f }), now = () => one('SELECT contact FROM shops WHERE id=?', t.id).contact;
  await save({ contact: 'Paul 06', contact_cc: 'TN' }); assert.equal(now(), 'Paul 06'); await save({ contact: 'Paul 07', contact_cc: 'TN' }); assert.equal(now(), 'Paul 06'); await save({ contact: '', contact_cc: 'TN' }); assert.equal(now(), '');
  assert.match(await html(jar(), '/contact', { shop: 'S', first: 'F', city: 'Tunis', phone: '23 123 456', phone_cc: 'TN' }), /C’est noté/); assert.ok(one("SELECT 1 FROM leads WHERE phone='+21623123456'"));
});

test('official wallet buttons: from the zip, right language, right phone, nothing dangerous', async () => {
  sec.clearHits('i:local'); const W = await import('../src/wallet.js'), { zip, unzip } = await import('../src/zip.js'), { deflateRawSync, crc32 } = await import('node:zlib'), a = jar(), svg = t => Buffer.from(`<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><title>${t}</title></svg>`), see = (b, l) => W.badgeFile(b, l)?.toString();
  const send = async (j, brand, files) => { const f = new FormData(); f.append('brand', brand); for (const [n, d] of files) f.append('file', new Blob([d]), n); const q = new Request('http://localhost/admin/wallet/boutons', { method: 'POST', body: f }), body = Buffer.from(await q.arrayBuffer()); return j(body, q.headers.get('content-type')); };
  let ck = ''; const post = async (body, type) => { const r = await app.request('http://localhost/admin/wallet/boutons', { method: 'POST', headers: { host: 'localhost', cookie: ck, 'content-type': type }, body }); return [r.status, await r.text()]; };
  assert.equal((await send(post, 'google', [['x.svg', svg('x')]]))[0], 302); { const r = await app.request('http://localhost/admin/login', { method: 'POST', headers: { host: 'localhost', 'content-type': 'application/x-www-form-urlencoded' }, body: 'password=admin-test' }); ck = r.headers.getSetCookie()[0].split(';')[0]; }
  const g = zip({ 'svg/frCA_add_to_google_wallet_add-wallet-badge.svg': svg('ca'), 'svg/frFR_add_to_google_wallet_add-wallet-badge.svg': svg('g-fr'), 'svg/enUS_add_to_google_wallet_add-wallet-badge.svg': svg('g-en'), 'svg/enGB_add_to_google_wallet_add-wallet-badge.svg': svg('gb'), 'svg/ukUA_add_to_google_wallet_add-wallet-badge.svg': svg('ua'), '__MACOSX/svg/._frFR_x.svg': Buffer.from('x'), 'big.txt': Buffer.alloc(300_000) });
  { const [s, h] = await send(post, 'google', [['add-to-wallet-svg.zip', g]]); assert.equal(s, 200); assert.match(h, /Boutons Google ajoutés : français et anglais/); assert.match(h, /\/wallet\/bouton\/google-fr\.svg/); } assert.match(see('google', 'fr'), /g-fr/); assert.match(see('google', 'en'), /g-en/); assert.equal(see('apple', 'fr'), undefined);
  // Apple's names, and one language only
  assert.match((await send(post, 'apple', [['US-UK_Add_to_Apple_Wallet_RGB_101421.svg', svg('a-en')], ['FI_Add_to_Apple_Wallet_RGB.svg', svg('fi')]]))[1], /Bouton Apple ajouté : anglais seulement/); assert.match(see('apple', 'en'), /a-en/); assert.match((await send(post, 'apple', [['FR_Add_to_Apple_Wallet_RGB_101821.svg', svg('a-fr')]]))[1], /français seulement/);
  for (const [n, d] of [['fr_x.svg', Buffer.from('<svg onload="x()"></svg>')], ['fr_x.svg', Buffer.from('<svg><script>1</script></svg>')], ['fr_x.svg', Buffer.from('hello')], ['x.zip', Buffer.from('PK\x03\x04broken')], ['de_x.svg', svg('de')]]) assert.equal((await send(post, 'apple', [[n, d]]))[0], 400, n); assert.equal((await send(post, 'constructor', [['fr_x.svg', svg('x')]]))[0], 400); assert.match(see('apple', 'fr'), /a-fr/);
  { const r = await app.request('http://localhost/wallet/bouton/apple-fr.svg'); assert.equal(r.headers.get('content-type'), 'image/svg+xml'); assert.match(r.headers.get('content-security-policy'), /sandbox/); assert.equal((await app.request('http://localhost/wallet/bouton/apple-de.svg')).status, 404); }
  { const d = svg('packed'), z = deflateRawSync(d), n = Buffer.from('a.svg'), h = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(5, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc32(d), 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(5, 28); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 10); e.writeUInt32LE(35 + z.length, 16); assert.deepEqual(unzip(Buffer.concat([h, n, z, c, n, e]), () => true)['a.svg'], d); }
  // the customer's card, in both languages; a text button when there is no picture
  const V = await import('../src/views.js'), I = await import('../src/i18n.js'), x = setup(), c = x.add(), card = (l, badges) => I.withLang(l, () => String(V.cardPage(c.row, x.shop, null, '', { apple: true, google: true, badges, key: 'k' })));
  const fr = card('fr', W.badges()), en = card('en', W.badges()); assert.match(fr, /id="toApple" class="badge" href="\/c\/carte\.pkpass" hidden><img src="\/wallet\/bouton\/apple-fr\.svg[^>]*alt="Ajouter à Apple Wallet"/); assert.match(en, /google-en\.svg[^>]*alt="Add to Google Wallet"/); assert.match(card('fr', { apple: {}, google: {} }), /class="btn full dark" href="\/c\/google" hidden>Ajouter à Google Wallet/);
  // the Google account test says what is wrong
  const gk = (await import('node:crypto')).generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey; W.addGoogle({ issuer: '3388000000012345678', file: Buffer.from(JSON.stringify({ type: 'service_account', client_email: 'a@b.iam', private_key: gk })) });
  const net = (login, list) => W.useNet({ get: async url => { const s = url.includes('oauth') ? login : list; if (!s) throw new Error('down'); return { ok: s === 200, status: s, json: async () => ({ access_token: 't' }), text: async () => '' }; } }), bad = async re => assert.rejects(W.testGoogle(), re);
  net(200, 200); assert.match(await W.testGoogle(), /est prêt/); net(400, 200); await bad(/refuse cette clé/); net(200, 403); await bad(/pas le droit/); net(200, 404); await bad(/404/); net(0, 0); await bad(/ne répond pas/); net(200, 0); await bad(/ne répond pas/); W.useNet({ get: async () => { throw new Error('off'); } });
});

test('message: the names of the chosen customers come alone', async () => {
  sec.clearHits('i:local'); const N = await import('../src/notices.js'), I = await import('../src/i18n.js'), x = setup(), o = jar(), a = x.add('Aziz'), b = x.add('Emma'), c = x.add('Zoé'), box = id => N.inboxOf(id).map(m => m.text), send = f => N.sendNotice(x.shop, { who: 'pick', req: rid() + '-0123456789abcdef', ...f });
  await send({ ids: [String(a.id), String(b.id)], hello: '1', text: 'Ce soir, une boisson offerte !' }); assert.equal(box(a.id)[0], `Bonjour ${a.row.first} ! Ce soir, une boisson offerte !`); assert.equal(box(b.id)[0], `Bonjour ${b.row.first} ! Ce soir, une boisson offerte !`); assert.deepEqual(box(c.id), []);
  await send({ ids: String(a.id), text: 'Sans bonjour' }); assert.equal(box(a.id)[0], 'Sans bonjour'); await send({ ids: String(a.id), hello: '1', text: 'Coucou {prénom} !' }); assert.equal(box(a.id)[0], `Coucou ${a.row.first} !`); // never twice
  await send({ ids: String(a.id), hello: '1', text: 'x'.repeat(140) }); assert.equal(box(a.id)[0].length, 140 + `Bonjour ${a.row.first} ! `.length); await assert.rejects(send({ ids: String(a.id), hello: '1', text: 'x'.repeat(141) }), /140/); await assert.rejects(send({ ids: String(a.id), hello: '1', text: ' ' }), /Écrivez/);
  await I.withLang('en', () => send({ ids: String(c.id), hello: '1', text: 'Free drink' })); assert.equal(box(c.id)[0], `Hello ${c.row.first}! Free drink`);
  await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); const page = async (p, f) => (await o(p, f && { form: f })).text(), on = /name="hello" value="1" checked/; assert.match(await page('/owner/message'), /<span>Bonjour \(prénom\) ! Ce soir/); assert.match(await page('/owner/message'), on); assert.doesNotMatch(await page('/owner/message', { who: 'pick', text: 'Salut' }), on); assert.match(await page('/owner/message', { who: 'pick', text: 'Salut', hello: '1' }), on);
});

test('notifications page: each case finds its customers, sends once, and can send by itself', async () => {
  sec.clearHits('i:local'); const C = await import('../src/cases.js'), N = await import('../src/notices.js'), B = await import('../src/birthday.js'), I = await import('../src/i18n.js'), x = setup();
  const now = Date.parse('2026-06-17T12:00:00Z'), ago = d => now - d * DAY, set = (c, days, more = '') => run(`UPDATE cards SET created_at=?, last_visit=?${more} WHERE id=?`, ago(120), days == null ? null : ago(days), c.id);
  const visits = (c, list) => { for (const d of list) run("INSERT INTO events (shop_id,card_id,type,qty,day,at,req_id) VALUES (?,?,'stamp',1,?,?,?)", x.shop.id, c.id, core.dayOf(ago(d)), ago(d), rid()); set(c, Math.min(...list)); };
  const mk = (list, consent = true) => { const c = x.add(consent, ago(120)); if (list) visits(c, list); return c; };
  const w7 = mk([7, 20]), w14 = mk([14, 20]), a15 = mk([15, 40]), a29 = mk([29, 40]), a30 = mk([30, 60]), one1 = mk([5]), nev = mk(null), best = mk([1, 3, 5, 7, 9, 11, 13, 15]), refused = mk([7, 20], false), gift = mk([2, 4]), near = mk([3, 6]), bd = mk([1, 2]);
  run('UPDATE cards SET stamps=10 WHERE id=?', gift.id); run('UPDATE cards SET stamps=4 WHERE id=?', near.id); B.setDate(bd.id, '06-15'); B.setDate(best.id, '06-18');
  const ids = (k, t = now) => C.overview(x.shop, t).find(c => c.key === k).people.map(p => p.id).sort((a, b) => a - b);
  assert.deepEqual(ids('week'), [w7.id, w14.id]); assert.deepEqual(ids('away15'), [a15.id, a29.id]); assert.deepEqual(ids('away30'), [a30.id]); assert.deepEqual(ids('once'), [one1.id]); assert.deepEqual(ids('never'), [nev.id]); assert.deepEqual(ids('best'), [best.id]); assert.deepEqual(ids('ready'), [gift.id]); assert.deepEqual(ids('close'), [near.id]); assert.deepEqual(ids('birthday'), [bd.id]);
  assert.equal(C.overview(x.shop, now).find(c => c.key === 'week').refused, 1); assert.equal(C.toTell(x.shop, now), 11);
  // one touch: only real matches, each in their own language, never twice
  run("UPDATE cards SET lang='en' WHERE id=?", w14.id); const text = C.CASES.week.text, req = () => `${rid()}-0123456789abcdef`, box = c => N.inboxOf(c.id, now + 1).map(m => m.text);
  await C.sendCase(x.shop, 'week', { ids: [w7, w14, best, refused].map(c => String(c.id)), text, hello: '1', req: req() }, now);
  assert.match(box(w7)[0], /^Bonjour Zoé ! Ça fait une semaine/); assert.match(box(w14)[0], /^Hello Zoé! It has been a week/); assert.deepEqual([box(best), box(refused)], [[], []]); assert.deepEqual(ids('week'), []);
  await assert.rejects(C.sendCase(x.shop, 'week', { ids: String(w7.id), text, req: req() }, now), /au moins un client/); await assert.rejects(C.sendCase(x.shop, 'zzz', { ids: String(w7.id), text, req: req() }, now), /incorrecte/); await assert.rejects(C.sendCase(x.shop, 'constructor', { text, req: req() }, now), /incorrecte/);
  assert.deepEqual(ids('away15', now + 2 * DAY), [a15.id]); assert.ok(ids('away15', now + 3 * DAY).includes(w14.id)); // 3 quiet days
  // by itself: from 11:00 in Paris, once a day, own words kept
  C.setAuto(x.shop, 'away15', { on: '1', text: 'Reviens {prénom} !', hello: '1' }); C.setAuto(x.shop, 'ready', { on: '1', text: C.CASES.ready.text });
  assert.equal(await C.runAuto(Date.parse('2026-06-17T08:30:00Z')), 0); assert.equal(await C.runAuto(now), 3); assert.equal(await C.runAuto(now + 600_000), 0); assert.equal(box(a15)[0], 'Reviens Zoé !'); assert.equal(box(a15).length, 1); assert.match(box(gift)[0], /^Un cadeau vous attend/);
  C.setAuto(x.shop, 'away15', { on: '', text: 'Reviens {prénom} !' }); run("UPDATE shops SET access='hold' WHERE id=?", x.shop.id); assert.equal(await C.runAuto(now + 20 * DAY), 0); run("UPDATE shops SET access='on' WHERE id=?", x.shop.id);
  // the pages
  const o = jar(); await o('/owner/login', { form: { email: x.m.email, password: x.m.password } }); const page = async (p, f) => (await o(p, f && { form: f })).text();
  assert.match(await page('/owner'), /href="\/owner\/notifications"/); const p = await page('/owner/notifications'); assert.equal(p.match(/<details class="case"/g).length, 9); assert.match(p, /href="\/owner\/offres"/); assert.match(p, /Part tout seul/);
  assert.match(await page('/owner/notifications/never', { ids: String(nev.id), text: 'Salut', req: req() }), /Confirmez/); assert.match(await page('/owner/notifications/never', { ids: String(nev.id), text: 'Salut', req: req(), sure: '1' }), /Message envoyé à 1 client/);
  assert.match(await page('/owner/notifications/best/auto', { on: '1', text: 'Merci', hello: '1' }), /C’est activé/); assert.match(await page('/owner/message'), /Carte créée, jamais venus/);
  assert.equal((await jar()('/owner/notifications')).status, 302);
});

test('forgot password: one link, once, one hour, and the page never says who has an account', async () => {
  sec.clearHits('i:local'); sec.clearHits('f:local'); const M = await import('../src/mail.js'), F = await import('../src/forgot.js'), x = setup(), a = jar(), o = jar(), v = jar(), sent = [], tick = () => new Promise(r => setTimeout(r, 30));
  let answer = { ok: true, status: 201, text: async () => '' }; M.useNet(async (url, q) => { sent.push({ url, key: q.headers['api-key'], ...JSON.parse(q.body) }); if (answer === 'down') throw new Error('down'); return answer; });
  const ask = async email => { sec.clearHits('f:local'); const r = await v('/owner/oubli', { form: { email } }), h = await r.text(); await tick(); return h.replace(/v=\w+/g, ''); }, old = config.baseUrl; config.baseUrl = 'https://site.test';
  try {
    // emails not set up: the admin sees the request
    await a('/admin/login', { form: { password: 'admin-test' } }); assert.match(await (await v('/owner/login')).text(), /href="\/owner\/oubli"/); assert.match(await ask(x.m.email), /Votre conseiller/); assert.equal(sent.length, 0); assert.equal(F.stuck().find(s => s.id === x.shop.id)?.name, x.shop.name); assert.match(await (await a('/admin')).text(), /Mot de passe oublié/);
    assert.match(await (await a(`/admin/restaurants/${x.shop.id}/acces`, { form: { sure: '1' } })).text(), /Accès de/); assert.ok(!F.stuck().some(s => s.id === x.shop.id));
    // set up: the key is never shown again
    const key = 'xkeysib-' + 'k'.repeat(40), set = f => a('/admin/emails', { form: { key, from: 'me@example.com', to: 'boss@example.com', ...f } }).then(r => r.text()); assert.match(await set({ key: 'abc' }), /commence par/); assert.match(await set({ from: 'x' }), /Vérifiez/); const p = await set({}); assert.match(p, /Enregistré/); assert.ok(!p.includes('kkkk')); assert.match(await set({ key: '' }), /Enregistré/); assert.equal(M.settings().key, key);
    assert.match(await (await a('/admin/emails/test', { form: {} })).text(), /Envoyé à boss@example\.com/); assert.equal(sent.at(-1).url, 'https://api.brevo.com/v3/smtp/email'); answer = { ok: false, status: 401, text: async () => 'Key not found' }; assert.match(await (await a('/admin/emails/test', { form: {} })).text(), /refuse cette clé/); answer = 'down'; assert.match(await (await a('/admin/emails/test', { form: {} })).text(), /ne répond pas/); answer = { ok: true, status: 201, text: async () => '' };
    // same page for a known and an unknown email
    sent.length = 0; const known = await ask(x.m.email.toUpperCase()), unknown = await ask('nobody@example.com'); assert.equal(known, unknown); assert.equal(sent.length, 1); assert.equal(sent[0].to[0].email, x.m.email); const link = /https:\/\/site\.test(\/owner\/oubli\/[\w-]{32})/.exec(sent[0].textContent)[1]; assert.ok(sent[0].htmlContent.includes(link)); assert.ok(!all('SELECT token_hash FROM resets').some(r => link.includes(r.token_hash)));
    // the link
    await o('/owner/login', { form: { email: x.m.email, password: 'wrong' } }); const set2 = (l, f) => v(l, { form: { password: 'nouveau-mot-1', again: 'nouveau-mot-1', ...f } }); assert.equal((await v('/owner/oubli/' + 'a'.repeat(32))).status, 404); assert.equal((await v(link)).status, 200); assert.equal((await v(link)).status, 200); // opening it does not use it
    assert.match(await (await set2(link, { again: 'autre' })).text(), /différents/); assert.match(await (await set2(link, { password: 'court', again: 'court' })).text(), /10 caractères/); assert.match(await (await set2(link)).text(), /Mot de passe changé/); assert.equal((await set2(link)).status, 404);
    assert.equal((await o('/owner/login', { form: { email: x.m.email, password: 'nouveau-mot-1' } })).status, 303); assert.equal((await jar()('/owner/login', { form: { email: x.m.email, password: x.m.password } })).status, 401);
    // too old, too many, stopped restaurant
    sent.length = 0; for (let i = 0; i < 5; i++) await ask(x.m.email); assert.equal(sent.length, 3); const l2 = /\/owner\/oubli\/([\w-]{32})/.exec(sent[2].textContent)[1]; assert.ok(F.check(l2)); assert.ok(!F.check(l2, Date.now() + 61 * MIN)); run("UPDATE shops SET access='off' WHERE id=?", x.shop.id); assert.ok(!F.check(l2)); run('DELETE FROM resets'); await ask(x.m.email); assert.equal(sent.length, 3); run("UPDATE shops SET access='on' WHERE id=?", x.shop.id);
    // an address chosen by the visitor is never used in the link
    config.baseUrl = ''; await app.request('/owner/oubli', { method: 'POST', headers: { host: 'evil.test', origin: 'http://evil.test', 'content-type': 'application/x-www-form-urlencoded' }, body: 'email=' + encodeURIComponent(x.m.email) }); await tick(); assert.equal(sent.length, 3); config.baseUrl = 'https://site.test';
    // one alarm per hour
    assert.equal(await M.alarm('GET /x', new Error('boom'), 1e13), true); assert.equal(await M.alarm('GET /x', new Error('boom'), 1e13 + MIN), false); assert.equal(sent.at(-1).to[0].email, 'boss@example.com');
  } finally { config.baseUrl = old; M.useNet(async () => { throw new Error('off'); }); }
});
test('health page, icons, and no message without agreement', async () => {
  const x = setup(), N = await import('../src/notices.js'), yes = x.add(), no1 = x.add(false), g = p => app.request(p, { headers: { host: 'localhost' } }), r = await g('/sante'); assert.equal(r.status, 200); assert.equal(await r.text(), 'OK'); assert.ok(one('SELECT at FROM health').at > 0);
  for (const p of ['/public/logo/icon.svg', '/public/logo/apple-180.png', '/public/logo/favicon-32.png']) assert.equal((await g(p)).status, 200, p); assert.match(await (await g('/')).text(), /class="logo"[\s\S]*Habitué/); assert.match(await (await g('/owner/login')).text(), /apple-touch-icon/);
  assert.deepEqual(N.audience(x.shop).people.map(p => p.id), [yes.id]); assert.equal(N.audience(x.shop).refused, 1); assert.equal((await N.sendNotice(x.shop, { who: 'all', text: 'Salut', req: rid() + '-0123456789abcdef' })).total, 1); assert.deepEqual(N.inboxOf(no1.id), []); await assert.rejects(N.sendNotice(x.shop, { who: 'pick', ids: String(no1.id), text: 'Salut', req: rid() + '-0123456789abcdef' }), /au moins un/);
});
