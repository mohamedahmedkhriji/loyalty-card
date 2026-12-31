// Invitation to leave a Google review. Google's rules: ask everybody, offer nothing, never only the happy customers.
import { tr } from './i18n.js';
import { UserError } from './core.js';
import { one, run } from './db.js';

const HOUR = 3_600_000, HOSTS = /^((www|maps|search|local)\.)?google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$|^g\.page$|^(maps\.app\.)?goo\.gl$|^share\.google$/;
export function saveReview(shop, f) {
  const text = String(f.url || '').trim(), after = Number(f.after); let url = '';
  if (!Number.isInteger(after) || after < 1 || after > 20) throw new UserError(tr('Choisissez entre 1 et 20 visites.'));
  if (text) {
    let u; try { u = new URL(/^https?:/i.test(text) ? text : `https://${text}`); } catch { /* refused below */ }
    if (!u || u.username || u.port || text.length > 500 || !HOSTS.test(u.hostname)) throw new UserError(tr('Collez le lien d’avis donné par Google (il commence souvent par https://g.page/r/…).'));
    u.protocol = 'https:'; url = u.href;
  }
  run('UPDATE shops SET review_url=?, review_after=? WHERE id=?', url, after, shop.id);
}
const VISITS = "(SELECT COUNT(DISTINCT day) FROM events e WHERE e.card_id=c.id AND e.type='stamp' AND e.cancelled_at IS NULL)";
// 2 hours after the visit, so nobody is asked in front of the counter.
export const DUE = `s.review_url<>'' AND c.review_done IS NULL AND c.last_visit<=? AND ${VISITS}>=s.review_after`;
export const dueFor = (card, now = Date.now()) => !!one(`SELECT 1 FROM cards c JOIN shops s ON s.id=c.shop_id WHERE c.id=? AND ${DUE}`, card.id, now - 2 * HOUR);
export const asked = (cardId, now = Date.now()) => run('UPDATE cards SET review_asked_at=? WHERE id=? AND review_asked_at IS NULL', now, cardId);
export const answered = (cardId, how) => run('UPDATE cards SET review_done=? WHERE id=? AND review_done IS NOT ?', how, cardId, 'open');
export const reviewStats = shop => one("SELECT COALESCE(SUM(review_asked_at IS NOT NULL),0) AS asked, COALESCE(SUM(review_done='open'),0) AS opened FROM cards WHERE shop_id=?", shop.id);
