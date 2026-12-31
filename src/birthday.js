// Birthdays: the owner asks for the date, the customer gives a day and a month (never the year), and a gift waits on the card for 7 days.
import { dates, tr, withLang } from './i18n.js';
import { UserError, dayOf } from './core.js';
import { all, one, run } from './db.js';
import { askBirthday } from './push.js';

const DAY = 86_400_000, YEARLY = 300 * DAY;
export const LASTS = 7;      // the gift can be used for 7 days, from the birthday
export const BEFORE = 7;     // a date given by the customer counts only if it was given 7 days before: nobody can type "today" to win
export const ASK_AGAIN = 7;  // days before the same customer can be asked again

const two = n => String(n).padStart(2, '0'), leap = y => new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1;
const move = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
const text = dates({ day: 'numeric', month: 'long' }), month = dates({ month: 'long' });
export const bdayText = b => text.format(Date.parse(`2028-${b}T12:00:00Z`)); // 2028 has a 29 February
export const months = () => Array.from({ length: 12 }, (_, i) => month.format(Date.UTC(2028, i, 15)));

// '' when both boxes are empty, 'MM-DD' when the date exists.
export function readDate({ d, m }) {
  if (!d && !m) return '';
  const x = Number(d), y = Number(m), t = new Date(Date.UTC(2028, y - 1, x));
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 1 || y < 1 || y > 12 || t.getUTCDate() !== x) throw new UserError(tr('Choisissez un jour et un mois.'));
  return `${two(y)}-${two(x)}`;
}
const inYear = (b, y) => `${y}-${b === '02-29' && !leap(y) ? '02-28' : b}`;
// The birthday that is open today, or null.
function open(card, now) {
  if (!card.bday || card.bday_used > now - YEARLY) return null;
  const today = dayOf(now), y = Number(today.slice(0, 4)), known = dayOf(card.bday_at || 0);
  for (const start of [inYear(card.bday, y), inYear(card.bday, y - 1)]) if (start <= today && today < move(start, LASTS)) return known <= move(start, -BEFORE) ? { start, until: move(start, LASTS - 1) } : null;
  return null;
}
export const birthdayFor = (card, shop, now = Date.now()) => { const o = shop.bday_gift && open(card, now); return o ? { name: shop.bday_gift, until: o.until } : null; };
// The next birthday, and whether its gift will be there.
export function nextBirthday(card, now = Date.now()) {
  const today = dayOf(now), y = Number(today.slice(0, 4)), a = inYear(card.bday, y), day = a >= today ? a : inYear(card.bday, y + 1);
  return { day, counts: dayOf(card.bday_at || 0) <= move(day, -BEFORE) && !(card.bday_used > Date.parse(day) - YEARLY) };
}

// ---- Customer ----
export function giveDate(card, f, now = Date.now()) {
  const b = readDate(f); if (!b) throw new UserError(tr('Choisissez un jour et un mois.'));
  if (card.bday) throw new UserError(tr('Votre date est déjà enregistrée.'));
  run('UPDATE cards SET bday=?, bday_at=? WHERE id=?', b, now, card.id);
  return nextBirthday({ ...card, bday: b, bday_at: now }, now);
}
export const later = card => run('UPDATE cards SET bday_later=1 WHERE id=?', card.id);
export const forget = card => run('UPDATE cards SET bday=NULL, bday_at=NULL, bday_later=1 WHERE id=?', card.id);
export const mustAsk = (card, shop) => !!(shop.bday_gift && !card.bday && card.bday_asked && !card.bday_later);

// ---- Owner ----
// The owner knows the customer: this date counts at once.
export function setDate(cardId, b) { run('UPDATE cards SET bday=?, bday_at=0, bday_told=NULL WHERE id=? AND bday IS NOT ?', b || null, cardId, b || null); }
export function saveGift(shop, f) { const g = String(f.gift || '').trim().replace(/\s+/g, ' ').slice(0, 40); run('UPDATE shops SET bday_gift=? WHERE id=?', g, shop.id); return g; }
const WITHOUT = 'FROM cards WHERE shop_id=? AND bday IS NULL', FREE = `${WITHOUT} AND (bday_asked IS NULL OR bday_asked<?)`;
export function overview(shop, now = Date.now()) {
  const n = (sql, ...a) => one(`SELECT COUNT(*) AS n ${sql}`, shop.id, ...a).n;
  const list = all('SELECT * FROM cards WHERE shop_id=? AND bday IS NOT NULL', shop.id), today = dayOf(now), end = move(today, 30);
  return {
    known: list.length, without: n(WITHOUT), free: n(FREE, now - ASK_AGAIN * DAY),
    now: list.filter(c => birthdayFor(c, shop, now)),
    soon: list.map(c => ({ ...c, next: nextBirthday(c, now) })).filter(c => c.next.day > today && c.next.day <= end).sort((a, b) => a.next.day < b.next.day ? -1 : 1),
  };
}
export async function askAll(shop, now = Date.now()) {
  if (!shop.bday_gift) throw new UserError(tr('Entrez le nom du cadeau.'));
  const list = all(`SELECT * ${FREE}`, shop.id, now - ASK_AGAIN * DAY), r = { total: list.length, sent: 0, done: false };
  if (!list.length) throw new UserError(tr('Vous avez déjà demandé à tous vos clients cette semaine.'));
  run(`UPDATE cards SET bday_asked=?, bday_later=NULL WHERE id IN (SELECT id ${FREE})`, now, shop.id, now - ASK_AGAIN * DAY);
  const next = async () => { for (let c; (c = list.shift());) if (await askBirthday(c, shop)) r.sent++; };
  const job = Promise.all(Array.from({ length: 15 }, next)).then(() => { r.done = true; });
  job.catch(e => console.error(e));
  await Promise.race([job, new Promise(x => setTimeout(x, 8000).unref())]); // a long list finishes in the background
  return r;
}

// ---- The day itself ----
// Customers whose gift is open and who were not told yet.
export function toTell(now = Date.now()) {
  const days = Array.from({ length: LASTS }, (_, i) => move(dayOf(now), -i).slice(5)); if (days.includes('02-28')) days.push('02-29');
  return all(`SELECT c.*, s.name AS s_name, s.slug, s.color, s.bday_gift FROM cards c JOIN shops s ON s.id=c.shop_id WHERE s.bday_gift<>'' AND s.access='on' AND (c.bday_told IS NULL OR c.bday_told<?)
    AND c.bday IN (${days.map(() => '?').join(',')}) AND EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id)`, now - YEARLY, ...days)
    .map(c => ({ card: c, shop: { name: c.s_name, slug: c.slug, color: c.color }, gift: birthdayFor(c, c, now) })).filter(x => x.gift);
}
