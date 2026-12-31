// Your own business: restaurants, subscriptions and what needs attention.
import { pl, tr } from './i18n.js';
import { randomBytes } from 'node:crypto';
import { all, one, run, tx } from './db.js';
import { UserError, dayOf, silence } from './core.js';
import { hashSecret } from './security.js';
import { isCountry } from './countries.js';
import { contactOf } from './shops.js';
import { SPANS, shift, startOf } from './analysis.js';

const DAY = 86_400_000, QUIET_DAYS = 3;
const fail = m => { throw new UserError(m); };
const text = (v, max) => String(v || '').trim().replace(/\s+/g, ' ').slice(0, max);
export const STATUS = { trial: 'Essai', active: 'Abonné' };
// The switch: on = everything works; hold = the owner can only look, the till is closed; off = everything is closed. Cards and stamps are always kept.
export const ACCESS = { on: 'Actif', hold: 'En attente', off: 'Arrêté' };
export function setAccess(id, to) {
  if (!Object.hasOwn(ACCESS, to || '')) fail(tr('Choisissez un état.'));
  run('UPDATE shops SET access=? WHERE id=?', to, shop(id).id);
}
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
export function cents(v, max = 100_000) {
  const s = String(v ?? '').replace(/[\s€]/g, '').replace(',', '.'), n = Math.round(Number(s) * 100);
  return s && n >= 0 && n <= max ? n : fail(tr('Vérifiez le montant, par exemple 29 ou 29,90.'));
}
export function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

const LIST = `SELECT s.*, u.login AS email, (SELECT COUNT(*) FROM cards WHERE shop_id=s.id) AS cards,
  (SELECT COALESCE(SUM(qty),0) FROM events WHERE shop_id=s.id AND type='stamp' AND cancelled_at IS NULL AND at>?) AS week,
  (SELECT COALESCE(SUM(qty),0) FROM events WHERE shop_id=s.id AND type='stamp' AND cancelled_at IS NULL AND at>? AND at<=?) AS before,
  (SELECT MAX(at) FROM events WHERE shop_id=s.id AND type='stamp') AS last
  FROM shops s LEFT JOIN users u ON u.shop_id=s.id AND u.role='owner'`;
// What is wrong, most urgent first. Restaurants on hold or off are left alone.
export function worries(s, now = Date.now()) {
  const list = [], today = dayOf(now), left = d => Math.round((Date.parse(d) - Date.parse(today)) / DAY);
  if (s.access !== 'on') return list;
  if (s.status === 'active' && (!s.paid_until || s.paid_until < today)) list.push(s.paid_until ? tr`Paiement en retard de ${-left(s.paid_until)} jour${left(s.paid_until) < -1 ? 's' : ''}` : tr('Aucun paiement enregistré'));
  if (s.last && now - s.last >= QUIET_DAYS * DAY) list.push(tr`Aucun scan depuis ${Math.floor((now - s.last) / DAY)} jours`);
  if (!s.last && now - s.created_at >= 2 * DAY) list.push(tr('N’a jamais scanné'));
  if (s.status === 'trial' && s.trial_end) { const n = left(s.trial_end); if (n < 0) list.push(tr('Essai terminé')); else if (n <= 5) list.push(n ? tr`Essai fini dans ${n} jour${pl(n) ? 's' : ''}` : tr('Essai fini aujourd’hui')); }
  return list;
}
const dress = now => s => ({ ...s, worries: worries(s, now) });
export const shopList = (now = Date.now()) => all(`${LIST} ORDER BY s.name COLLATE NOCASE`, now - 7 * DAY, now - 14 * DAY, now - 7 * DAY).map(dress(now));
export function shop(id, now = Date.now()) {
  const s = one(`${LIST} WHERE s.id=?`, now - 7 * DAY, now - 14 * DAY, now - 7 * DAY, id) || fail(tr('Restaurant introuvable.'));
  return { ...dress(now)(s), payments: all('SELECT * FROM payments WHERE shop_id=? ORDER BY id DESC', id) };
}

// Owners, customers, stamps and gifts of all restaurants, in total or since a date.
export function totals(span, now = Date.now()) {
  const from = Object.hasOwn(SPANS, span) ? startOf(span, now) : null, n = (sql, ...a) => one(sql, ...a).n, day = from || '0000', ms = from ? parisMidnight(from) : 0;
  return { from,
    owners: n("SELECT COUNT(*) AS n FROM users u JOIN shops s ON s.id=u.shop_id WHERE u.role='owner' AND s.created_at>=?", ms), clients: n('SELECT COUNT(*) AS n FROM cards WHERE created_at>=?', ms),
    stamps: n("SELECT COALESCE(SUM(qty),0) AS n FROM events WHERE type='stamp' AND cancelled_at IS NULL AND day>=?", day), gifts: n("SELECT COUNT(*) AS n FROM events WHERE type IN ('gift','menu','offer') AND cancelled_at IS NULL AND day>=?", day) };
}
// The moment a day starts in Paris (UTC+1 or UTC+2).
const parisMidnight = d => { const t = Date.parse(d); return [2, 1].map(h => t - h * 3_600_000).find(x => dayOf(x) === d && dayOf(x - 1) !== d) ?? t; };
export function overview(now = Date.now()) {
  const list = shopList(now), n = k => list.filter(s => s.status === k && s.access === 'on').length, st = k => list.filter(s => s.access === k).length, end = dayOf(now), first = shift(end, -83);
  const per = new Map(all("SELECT day, COUNT(DISTINCT card_id) AS n FROM events WHERE type='stamp' AND cancelled_at IS NULL AND card_id IS NOT NULL AND day>=? GROUP BY day", first).map(r => [r.day, r.n]));
  const bars = Array.from({ length: 12 }, (_, i) => { let k = 0; for (let j = 0; j < 7; j++) k += per.get(shift(first, i * 7 + j)) || 0; return { from: shift(first, i * 7), to: shift(first, i * 7 + 6), n: k }; });
  return {
    list, bars, trial: n('trial'), active: n('active'), on: st('on'), hold: st('hold'), off: st('off'),
    monthly: list.filter(s => s.status === 'active' && s.access === 'on').reduce((a, s) => a + s.fee_cents, 0),
    received: one('SELECT COALESCE(SUM(cents),0) AS n FROM payments WHERE day>=?', `${end.slice(0, 8)}01`).n,
    cards: list.reduce((a, s) => a + s.cards, 0), urgent: list.filter(s => s.worries.length),
  };
}

export function editShop(id, f) {
  const s = shop(id), name = text(f.name, 40), email = text(f.email, 100).toLowerCase(), fee = cents(f.fee);
  if (!name) fail(tr('Entrez le nom du restaurant.'));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(tr('Vérifiez l’email.'));
  if (!Object.hasOwn(STATUS, f.status || '')) fail(tr('Choisissez une situation.'));
  if (f.trial_end && !isDay(f.trial_end)) fail(tr('Vérifiez la date de fin d’essai.'));
  if (one("SELECT 1 FROM users WHERE role='owner' AND login=? AND shop_id<>?", email, id)) fail(tr('Cet email a déjà un compte.'));
  tx(() => {
    run('UPDATE shops SET name=?,city=?,contact=?,memo=?,fee_cents=?,status=?,trial_end=?,country=? WHERE id=?', name, text(f.city, 60), contactOf(f.contact, f.contact_cc || s.country, s.contact || ''), String(f.memo || '').trim().slice(0, 500), fee, f.status, f.trial_end || null, isCountry(f.country) ? f.country : s.country, id);
    run("UPDATE users SET login=? WHERE shop_id=? AND role='owner'", email, id);
  });
}
export function addPayment(id, f, now = Date.now()) {
  const s = shop(id, now), amount = cents(f.amount, 1_000_000), months = Number(f.months), today = dayOf(now), day = f.day || today;
  if (!amount) fail(tr('Entrez un montant.'));
  if (!Number.isInteger(months) || months < 1 || months > 24) fail(tr('Choisissez entre 1 et 24 mois.'));
  if (!isDay(day) || day > today) fail(tr('Vérifiez la date du paiement.'));
  // Paid time starts after the time already paid, or after the free trial.
  const from = [day, s.paid_until, s.status === 'trial' ? s.trial_end : null].filter(Boolean).sort().at(-1), until = addMonths(from, months);
  tx(() => {
    run('INSERT INTO payments (shop_id,day,cents,months,before_until,before_status) VALUES (?,?,?,?,?,?)', id, day, amount, months, s.paid_until, s.status);
    run("UPDATE shops SET paid_until=?, status='active' WHERE id=?", until, id);
  });
  return until;
}
export function undoPayment(id) {
  const p = one('SELECT * FROM payments WHERE shop_id=? ORDER BY id DESC LIMIT 1', id) || fail(tr('Aucun paiement à supprimer.'));
  tx(() => { run('UPDATE shops SET paid_until=?, status=? WHERE id=?', p.before_until, p.before_status, id); run('DELETE FROM payments WHERE id=?', p.id); });
}
export function newOwnerPassword(id) {
  const u = one("SELECT * FROM users WHERE shop_id=? AND role='owner'", id) || fail(tr('Responsable introuvable.')), password = randomBytes(9).toString('base64url');
  run('UPDATE users SET pass_hash=? WHERE id=?', hashSecret(password), u.id); run('DELETE FROM resets WHERE user_id=?', u.id);
  run('DELETE FROM sessions WHERE user_id=?', u.id);
  return { name: shop(id).name, email: u.login, password };
}
export function deleteShop(id, typed) {
  const s = shop(id);
  if (text(typed, 40).toLowerCase() !== s.name.toLowerCase()) fail(tr('Le nom écrit ne correspond pas. Rien n’a été supprimé.'));
  run('DELETE FROM shops WHERE id=?', id);
  return s.name;
}

// ---- Messages after an owner's OUI ----
const FROM = `FROM targets t JOIN campaigns k ON k.id=t.campaign_id JOIN cards c ON c.id=t.card_id JOIN shops s ON s.id=k.shop_id WHERE t.held=0 AND s.access='on'`;
const WAIT = `${FROM} AND t.sent_at IS NULL AND t.used_at IS NULL AND t.returned_event IS NULL AND c.consent_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id) AND k.at>?`; // phones with notifications are served by push.js
export const queueCount = after => one(`SELECT COUNT(*) AS n ${WAIT}`, after).n;
export const queue = after => all(`SELECT t.id, c.first, c.lang, c.phone, s.name AS shop, s.slug, k.gift ${WAIT} ORDER BY k.at, t.id LIMIT 100`, after);
export const sentLately = after => all(`SELECT t.id, t.sent_at, t.via, t.returned_event, t.used_at, c.first, s.name AS shop ${FROM} AND t.sent_at>? ORDER BY t.sent_at DESC LIMIT 30`, after);
export const markSent = (id, now = Date.now()) => run('UPDATE targets SET sent_at=? WHERE id=? AND held=0 AND sent_at IS NULL', now, id);
export function unmarkSent(id) {
  if (!run('UPDATE targets SET sent_at=NULL WHERE id=? AND sent_at IS NOT NULL AND via IS NULL AND returned_event IS NULL AND used_at IS NULL', id).changes) fail(tr('Cet envoi reste marqué : le client est déjà revenu ou a reçu une notification.'));
}
export function stopMessages(id) {
  run('UPDATE cards SET consent_at=NULL WHERE id=(SELECT card_id FROM targets WHERE id=?)', id);
  const t = one('SELECT card_id FROM targets WHERE id=?', id); if (t) silence(t.card_id);
}
