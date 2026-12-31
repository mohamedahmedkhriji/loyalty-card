// Numbers for the owner. A "visit" is one customer on one day, however many menus they bought.
import { pl, tr } from './i18n.js';
import { all, one } from './db.js';
import { dayOf } from './core.js';

const DAY = 86_400_000;
export const PERIODS = { 7: '7 jours', 30: '30 jours', 84: '12 semaines' };
export const SLOTS = ['Matin', 'Midi', 'Après-midi', 'Soir', 'Nuit'];
export const WEEK = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const shift = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
const weekday = day => (new Date(day).getUTCDay() + 6) % 7;
const hourFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' });
const slotOf = at => { const h = parseInt(hourFmt.format(at)); return h >= 6 && h < 11 ? 0 : h >= 11 && h < 15 ? 1 : h >= 15 && h < 18 ? 2 : h >= 18 && h < 23 ? 3 : 4; };

const VISIT = "FROM events WHERE shop_id=? AND type='stamp' AND cancelled_at IS NULL AND card_id IS NOT NULL";

// Every card is in exactly one group.
export function groupOf(card, shop, now = Date.now()) {
  if (card.visits < 2) return 'new';
  const away = now - card.last_visit;
  return away > shop.absent_days * DAY ? 'lost' : away > shop.absent_days * DAY / 2 ? 'cooling' : 'regular';
}
export function clients(shop, now = Date.now()) {
  return all(`SELECT c.*, (SELECT COUNT(DISTINCT day) FROM events e WHERE e.card_id=c.id AND e.type='stamp' AND e.cancelled_at IS NULL) AS visits, EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id) AS push
    FROM cards c WHERE c.shop_id=? ORDER BY COALESCE(c.last_visit,c.created_at) DESC`, shop.id).map(c => ({ ...c, group: groupOf(c, shop, now) }));
}

// The home page counts since the 1st of the month, since Monday, or today. A customer who came twice counts once.
export const SPANS = { mois: ['Mois', 'Ce mois-ci'], semaine: ['Semaine', 'Cette semaine'], jour: ['Jour', 'Aujourd’hui'] };
export const startOf = (span, now = Date.now()) => { const to = dayOf(now); return span === 'mois' ? `${to.slice(0, 8)}01` : span === 'semaine' ? shift(to, -weekday(to)) : to; };
export function count(shop, span, now = Date.now()) {
  const to = dayOf(now), from = startOf(span, now), d = [from, to], n = (sql, id, [a, b]) => one(sql, id, a, b).n;
  return {
    span, from,
    visits: n(`SELECT COUNT(DISTINCT card_id) AS n ${VISIT} AND day BETWEEN ? AND ?`, shop.id, d),
    menus: n("SELECT COALESCE(SUM(qty),0) AS n FROM events WHERE shop_id=? AND type='stamp' AND cancelled_at IS NULL AND day BETWEEN ? AND ?", shop.id, d),
    rewards: n("SELECT COUNT(*) AS n FROM events WHERE shop_id=? AND type IN ('gift','menu','offer') AND cancelled_at IS NULL AND day BETWEEN ? AND ?", shop.id, d),
    cards: n("SELECT COUNT(*) AS n FROM events WHERE shop_id=? AND type='welcome' AND day BETWEEN ? AND ?", shop.id, d),
  };
}

function totals(shop, from, until) {
  const v = one(`SELECT COUNT(DISTINCT card_id||day) AS visits, COUNT(DISTINCT card_id) AS people ${VISIT} AND day>=? AND at<=?`, shop.id, from, until);
  const back = one(`SELECT COUNT(DISTINCT e.card_id) AS n FROM events e WHERE e.shop_id=? AND e.type='stamp' AND e.cancelled_at IS NULL AND e.day>=? AND e.at<=?
    AND EXISTS (SELECT 1 FROM events p WHERE p.card_id=e.card_id AND p.type='stamp' AND p.cancelled_at IS NULL AND p.day<e.day)`, shop.id, from, until).n;
  const sum = t => one('SELECT COUNT(*) AS n, COALESCE(SUM(qty),0) AS q FROM events WHERE shop_id=? AND type=? AND cancelled_at IS NULL AND day>=? AND at<=?', shop.id, t, from, until);
  const manual = one(`SELECT COALESCE(SUM(qty),0) AS q ${VISIT} AND method='code' AND day>=? AND at<=?`, shop.id, from, until).q;
  return { ...v, back, cards: sum('welcome').n, menus: sum('stamp').q, gifts: sum('gift').n, free: sum('menu').n, offers: sum('offer').n, manual };
}

export function analysis(shop, days, now = Date.now()) {
  const end = dayOf(now), first = shift(end, 1 - days), age = Math.round((Date.parse(end) - Date.parse(dayOf(shop.created_at))) / DAY) + 1;
  const cur = totals(shop, first, now);
  // Same number of days just before, stopped at the same hour, so today is compared fairly.
  const prev = age >= days * 2 ? totals(shop, shift(first, -days), now - days * DAY) : null;

  const per = new Map(all(`SELECT day, COUNT(DISTINCT card_id) AS n ${VISIT} AND day>=? GROUP BY day`, shop.id, first).map(r => [r.day, r.n]));
  const step = days > 30 ? 7 : 1, bars = [];
  for (let i = 0; i < days; i += step) {
    let n = 0; for (let j = 0; j < step; j++) n += per.get(shift(first, i + j)) || 0;
    bars.push({ from: shift(first, i), to: shift(first, i + step - 1), n });
  }

  // Full weeks only, so every weekday is counted the same number of times.
  const span = days === 84 ? 84 : 28, heat = WEEK.map(() => SLOTS.map(() => 0));
  for (const r of all(`SELECT day, MIN(at) AS at ${VISIT} AND day>=? GROUP BY card_id, day`, shop.id, shift(end, 1 - span))) heat[weekday(r.day)][slotOf(r.at)]++;

  const groups = { regular: 0, cooling: 0, lost: 0, new: 0 };
  for (const c of clients(shop, now)) groups[c.group]++;
  const out = { days, age, cur, prev, bars, step, heat, span, groups };
  return { ...out, notes: notes(out) };
}

export const change = (a, b) => b >= 10 ? Math.round((a - b) / b * 100) : null;

// Up to 4 plain sentences: good news first, then a fact, then what to watch. Each one needs enough data to be fair.
function notes({ cur, prev, heat, groups, age, span }) {
  const list = [], total = heat.flat().reduce((a, b) => a + b, 0), more = prev ? cur.cards - prev.cards : 0;
  if (cur.people >= 10 && cur.back / cur.people >= .6) list.push({ tone: 'good', text: tr`Vos clients reviennent : ${Math.round(cur.back / cur.people * 100)} % étaient déjà venus.` });
  if (more >= 2) list.push({ tone: 'good', text: tr`${cur.cards} nouvelles cartes : ${more} de plus qu’avant.` });
  const cooling = groups.cooling && { tone: 'bad', text: tr`${groups.cooling} habitué${pl(groups.cooling) ? tr('s s’éloignent') : tr(' s’éloigne')}. Un mot gentil en caisse peut suffire.`, link: '/owner/clients?g=cooling', label: tr('Voir qui') };
  if (total >= 40 && age >= span) {
    const cells = [];
    heat.forEach((row, d) => { if (row.some(Boolean)) row.forEach((n, s) => { if (heat.reduce((a, r) => a + r[s], 0) >= total * .12) cells.push({ n, name: `${tr(WEEK[d])} ${tr(SLOTS[s]).toLowerCase()}` }); }); });
    cells.sort((a, b) => a.n - b.n);
    if (cells.length > 2 && cells[0].n < cells.at(-1).n) list.push({ tone: 'info', text: tr`Votre moment le plus fort est le ${cells.at(-1).name}. Le plus calme est le ${cells[0].name}.` });
  }
  if (cooling) list.push(cooling);
  if (cur.manual >= 10 && cur.manual / cur.menus >= .2) list.push({ tone: 'bad', text: tr`${Math.round(cur.manual / cur.menus * 100)} % des tampons sont ajoutés sans scanner la carte. Parlez-en à votre équipe.`, link: '/owner/equipe', label: tr('Voir l’équipe') });
  return list.slice(-4);
}
