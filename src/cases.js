// The owner's "Notifications" page. Each case finds its customers alone and has a ready message.
// The owner sends it with one touch, or switches it on: then it leaves by itself, once a day.
import { tr, withLang } from './i18n.js';
import { clients } from './analysis.js';
import { birthdayFor } from './birthday.js';
import { MENU_AT, UserError, dayOf, rewardsOf, waiting } from './core.js';
import { all, one, run } from './db.js';
import { agrees, compose, deliver } from './notices.js';
import { awake } from './push.js';

const DAY = 86_400_000, REST = 3, FROM = 11; // 3 quiet days between two cases for the same customer; automatic messages leave from 11:00, Paris time
const daysSince = (at, now) => Math.round((Date.parse(dayOf(now)) - Date.parse(dayOf(at))) / DAY);
const closeTo = (c, x) => { const next = [...x.gifts.map(g => g.at), MENU_AT].find(at => at > c.stamps); return next ? next - c.stamps : 99; };
const isReady = (c, x) => c.stamps >= MENU_AT || waiting(c, x.gifts).length > 0;
const inOffer = (c, x) => x.offered.has(c.id); // already in a running offer (the home page's OUI): do not write twice

// again: days before the same customer can get the same case again. test: (customer, { days since the last visit, gifts, shop, now, offered }).
export const CASES = {
  birthday: { title: 'Anniversaire', info: 'C’est leur anniversaire cette semaine', again: 300, text: 'Joyeux anniversaire de la part de toute l’équipe !',
    test: (c, x) => { if (!c.bday || c.bday_told > x.now - 300 * DAY) return false; const y = x.today.slice(0, 4); return [y, y - 1].some(k => { const d = Date.parse(`${k}-${c.bday}`) || Date.parse(`${k}-02-28`), n = Math.round((Date.parse(x.today) - d) / DAY); return n >= 0 && n < 7; }) || !!birthdayFor(c, x.shop, x.now); } },
  ready: { title: 'Un cadeau les attend', info: 'Ils ont gagné un cadeau et ne l’ont pas encore pris', again: 14, text: 'Un cadeau vous attend ! Montrez votre carte à votre prochain passage.', test: (c, x) => x.days >= 1 && isReady(c, x) },
  close: { title: 'Presque au cadeau', info: 'Il leur manque 1 ou 2 tampons', again: 14, text: 'Encore un petit effort : votre prochain cadeau est tout près !', test: (c, x) => x.days >= 2 && !isReady(c, x) && closeTo(c, x) <= 2 },
  week: { title: 'Pas venus depuis 1 semaine', info: 'Dernière visite il y a 7 à 14 jours', again: 7, text: 'Ça fait une semaine ! On vous garde une place, à très vite.', test: (c, x) => c.visits > 1 && x.days >= 7 && x.days < 15 },
  away15: { title: 'Pas venus depuis 15 jours', info: 'Dernière visite il y a 15 à 29 jours', again: 15, text: 'Ça fait un moment ! Passez nous voir, vos tampons vous attendent.', test: (c, x) => c.visits > 1 && x.days >= 15 && x.days < 30 && !inOffer(c, x) },
  away30: { title: 'Pas venus depuis 1 mois ou plus', info: 'Dernière visite il y a 30 jours ou plus', again: 30, text: 'Vous nous manquez ! Votre carte est toujours là, revenez nous voir.', test: (c, x) => c.visits > 0 && x.days >= 30 && !inOffer(c, x) },
  once: { title: 'Venus une seule fois', info: 'Une seule visite, il y a 3 à 29 jours', again: 30, text: 'Merci pour votre première visite ! Revenez ajouter un tampon à votre carte.', test: (c, x) => c.visits === 1 && x.days >= 3 && x.days < 30 },
  never: { title: 'Carte créée, jamais venus', info: 'Carte créée il y a 3 jours ou plus, aucun passage en caisse', again: 30, text: 'Votre carte est prête, avec un premier tampon offert. On vous attend !', test: (c, x) => c.visits === 0 && x.days >= 3 },
  best: { title: 'Vos meilleurs clients', info: '8 visites ou plus, venus ces 30 derniers jours', again: 30, text: 'Merci pour votre fidélité ! C’est un plaisir de vous voir si souvent.', test: (c, x) => c.visits >= 8 && x.days < 30 },
};
export const isCase = k => Object.hasOwn(CASES, k || '');
export const caseOf = who => { const k = String(who).replace(/^case:/, ''); return who !== k && isCase(k) ? CASES[k] : null; };

function find(shop, now, only = Object.keys(CASES)) {
  const x = { shop, now, today: dayOf(now), gifts: rewardsOf(shop), offered: new Set(all('SELECT t.card_id AS id FROM targets t JOIN campaigns k ON k.id=t.campaign_id WHERE k.shop_id=? AND k.at>?', shop.id, now - 14 * DAY).map(t => t.id)) };
  const told = new Map(), last = new Map();
  for (const r of all('SELECT s.card_id AS id, s.kind, s.at FROM case_sent s JOIN cards c ON c.id=s.card_id WHERE c.shop_id=?', shop.id)) { told.set(`${r.id} ${r.kind}`, r.at); last.set(r.id, Math.max(last.get(r.id) || 0, r.at)); }
  const list = clients(shop, now), out = {};
  for (const k of only) {
    const match = list.filter(c => CASES[k].test(c, { ...x, days: daysSince(c.last_visit || c.created_at, now) })), all = match.filter(agrees); // never those who refused messages
    out[k] = { refused: match.length - all.length, people: all.filter(c => !(told.get(`${c.id} ${k}`) > now - CASES[k].again * DAY) && !(last.get(c.id) > now - REST * DAY)), total: all.length };
  }
  return out;
}
export function overview(shop, now = Date.now()) {
  const found = find(shop, now), saved = new Map(all('SELECT * FROM shop_cases WHERE shop_id=?', shop.id).map(r => [r.kind, r]));
  return Object.keys(CASES).map(k => ({ key: k, ...CASES[k], ...found[k], done: found[k].total - found[k].people.length, auto: !!saved.get(k)?.auto, text: saved.get(k)?.text || tr(CASES[k].text), hello: saved.get(k)?.hello ?? 1, alone: k === 'birthday' && !!shop.bday_gift }));
}
export const toTell = (shop, now = Date.now()) => new Set(Object.values(find(shop, now)).flatMap(c => c.people.map(p => p.id))).size;

// A message that was not changed goes out in the language of each customer.
const isReadyText = (kind, text) => ['fr', 'en'].some(l => withLang(l, () => tr(CASES[kind].text)) === text);
const send = (shop, kind, people, { text, hello, req }, now) => {
  const ready = isReadyText(kind, text), one = c => ready ? withLang(c.lang, () => compose(tr(CASES[kind].text), hello)) : compose(text, hello);
  return deliver(shop, people, c => one(c), { text: compose(text, hello), who: `case:${kind}`, req }, now, c => run('INSERT INTO case_sent (card_id,kind,at) VALUES (?,?,?) ON CONFLICT (card_id,kind) DO UPDATE SET at=excluded.at', c.id, kind, now));
};
const clean = t => String(t || '').trim().replace(/\s+/g, ' ');
function check(kind, f) {
  if (!isCase(kind)) throw new UserError(tr('Demande incorrecte.'));
  const text = clean(f.text); if (!text) throw new UserError(tr('Écrivez votre message.')); if (text.length > 140) throw new UserError(tr`${140} caractères au maximum.`);
  return { text, hello: f.hello ? 1 : 0 };
}
export async function sendCase(shop, kind, f, now = Date.now()) {
  const m = check(kind, f), ids = new Set([f.ids || []].flat().map(Number)), people = find(shop, now, [kind])[kind].people.filter(c => ids.has(c.id)); // the list is made again here: only real matches get it
  if (!people.length) throw new UserError(tr('Choisissez au moins un client.'));
  return send(shop, kind, people, { ...m, req: String(f.req || '') }, now);
}
export function setAuto(shop, kind, f) {
  const m = check(kind, f), on = f.on === '1' ? 1 : 0;
  run('INSERT INTO shop_cases (shop_id,kind,auto,text,hello) VALUES (?,?,?,?,?) ON CONFLICT (shop_id,kind) DO UPDATE SET auto=excluded.auto, text=excluded.text, hello=excluded.hello', shop.id, kind, on, isReadyText(kind, m.text) ? null : m.text, m.hello);
  return on;
}
// Called every 5 minutes. Each case leaves once a day at most.
const hour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' });
let busy = null;
export const runAuto = (now = Date.now()) => busy ??= work(now).finally(() => { busy = null; });
async function work(now) {
  if (!awake(now) || Number(hour.format(now)) < FROM) return 0;
  const today = dayOf(now), order = Object.keys(CASES); let sent = 0;
  const rows = all("SELECT k.* FROM shop_cases k JOIN shops s ON s.id=k.shop_id WHERE k.auto=1 AND s.access='on' AND (k.last_day IS NULL OR k.last_day<>?)", today).filter(r => isCase(r.kind)).sort((a, b) => a.shop_id - b.shop_id || order.indexOf(a.kind) - order.indexOf(b.kind));
  for (const r of rows) {
    if (!run('UPDATE shop_cases SET last_day=? WHERE shop_id=? AND kind=? AND (last_day IS NULL OR last_day<>?)', today, r.shop_id, r.kind, today).changes) continue;
    const shop = one('SELECT * FROM shops WHERE id=?', r.shop_id); if (r.kind === 'birthday' && shop.bday_gift) continue; // the birthday gift already has its own message
    const people = find(shop, now, [r.kind])[r.kind].people; if (!people.length) continue;
    try { await send(shop, r.kind, people, { text: r.text || CASES[r.kind].text, hello: r.hello, req: `auto-${r.shop_id}-${r.kind}-${today}` }, now); sent += people.length; } catch (e) { console.error(e); }
  }
  return sent;
}
