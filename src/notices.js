// Messages written by the restaurant owner. Customers read them on their card, and on their lock screen if they turned notifications on. They cannot reply.
import { tr } from './i18n.js';
import { clients } from './analysis.js';
import { UserError, dayOf } from './core.js';
import { all, one, run, tx } from './db.js';
import { announce } from './push.js';

export const WHO = { pick: 'Je choisis les clients', all: 'Tous les clients', regular: 'Les habitués', cooling: 'Ceux qui s’éloignent', lost: 'Ceux qui ne viennent plus', new: 'Les nouveaux clients' };
export const MAX_TEXT = 140, SHOWN_DAYS = 7;
const NAME = /\{(pr[ée]nom|name)\}/i;
const fail = m => { throw new UserError(m); };

// Only customers who said yes: to the offers of the restaurant, or to its notifications on their phone.
export const agrees = c => !!(c.consent_at || c.push);
export function audience(shop, now = Date.now()) {
  const every = clients(shop, now), list = every.filter(agrees), n = { all: 0, regular: 0, cooling: 0, lost: 0, new: 0 };
  for (const c of list) { n.all++; n[c.group]++; }
  return { n, people: list, refused: every.length - list.length };
}
export const notices = shop => all('SELECT * FROM notices WHERE shop_id=? ORDER BY at DESC, id DESC LIMIT 30', shop.id);
export const inboxOf = (cardId, now = Date.now()) => all('SELECT text, at FROM inbox WHERE card_id=? AND at>? ORDER BY at DESC, id DESC LIMIT 5', cardId, now - SHOWN_DAYS * 86_400_000);

export async function sendNotice(shop, f, now = Date.now()) {
  const typed = String(f.text || '').trim().replace(/\s+/g, ' '), who = String(f.who), req = String(f.req || '');
  if (!typed) fail(tr('Écrivez votre message.'));
  if (typed.length > MAX_TEXT) fail(tr`${MAX_TEXT} caractères au maximum.`);
  if (!Object.hasOwn(WHO, who)) fail(tr('Choisissez les clients.'));
  if (!/^[\w-]{16,64}$/.test(req)) fail(tr('Rechargez la page et réessayez.'));
  if (one('SELECT 1 FROM notices WHERE req=?', req)) fail(tr('Ce message est déjà parti.'));
  const ids = new Set([f.ids || []].flat().map(Number)), list = clients(shop, now).filter(c => agrees(c) && (who === 'all' || (who === 'pick' ? ids.has(c.id) : c.group === who)));
  if (!list.length) fail(who === 'pick' ? tr('Choisissez au moins un client.') : tr('Il n’y a aucun client dans ce groupe.'));
  const names = who === 'pick' ? list.slice(0, 3).map(c => c.first).join(', ') + (list.length > 3 ? tr` et ${list.length - 3} de plus` : '') : null, text = compose(typed, f.hello);
  return deliver(shop, list, () => text, { text, who, names, req }, now);
}
// "Bonjour Aziz !" comes alone in front, with the name of each customer.
export const compose = (text, hello) => hello && !NAME.test(text) ? `${tr('Bonjour {prénom} !')} ${text}` : text;
// Puts the message on each card, then on the lock screens. textOf: the text for one customer, still with {prénom}. also: called for each customer in the same step.
export async function deliver(shop, list, textOf, { text, who, names = null, req }, now, also = () => {}) {
  if (!/^[\w-]{16,64}$/.test(req)) fail(tr('Rechargez la page et réessayez.'));
  if (one('SELECT 1 FROM notices WHERE req=?', req)) fail(tr('Ce message est déjà parti.'));
  const mine = new Map(list.map(c => [c.id, textOf(c).replace(/\{(pr[ée]nom|name)\}/gi, () => c.first)]));
  const id = tx(() => {
    const n = Number(run('INSERT INTO notices (shop_id,text,who,names,total,at,day,req) VALUES (?,?,?,?,?,?,?,?)', shop.id, text, who, names, list.length, now, dayOf(now), req).lastInsertRowid);
    for (const c of list) { run('INSERT INTO inbox (card_id,notice_id,text,at) VALUES (?,?,?,?)', c.id, n, mine.get(c.id), now); also(c); }
    return n;
  });
  const phones = list.filter(c => c.push);
  const next = async () => { for (let c; (c = phones.shift());) if (await announce(c, shop, mine.get(c.id), id)) run('UPDATE notices SET sent=sent+1 WHERE id=?', id); };
  const job = Promise.all(Array.from({ length: 15 }, next)).then(() => run('UPDATE notices SET done=1 WHERE id=?', id));
  job.catch(e => console.error(e));
  await Promise.race([job, new Promise(r => setTimeout(r, 8000).unref())]); // a long list finishes in the background
  return one('SELECT * FROM notices WHERE id=?', id);
}
