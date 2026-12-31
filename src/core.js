// All loyalty rules live here. Screens call these functions and never touch stamps directly.
import { pl, tr } from './i18n.js';
import { randomInt } from 'node:crypto';
import { one, all, run, tx } from './db.js';
import { normalPhone } from './countries.js';
export { normalPhone };
import { birthdayFor, readDate, setDate } from './birthday.js';
import { digits, newToken, sha, sign, unsign } from './security.js';

export const MENU_AT = 10, MAX_QTY = 3, RETURN_DAYS = 14;
const DAY = 86_400_000, TICKET_MS = 180_000;

// The website plugs the notifications in here.
export const on = { reward: () => {} };

export class UserError extends Error {}
const fail = m => { throw new UserError(m); };
const clean = (v, max) => String(v || '').trim().replace(/\s+/g, ' ').slice(0, max);

const dayFmt = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = t => dayFmt.format(t);

// ---- Gifts ----------------------------------------------------------------
// The free menu is always at stamp 10. The owner can place up to 2 gifts before it.
export const MAX_GIFTS = 2;
export const rewardsOf = shop => all('SELECT id, at, name FROM rewards WHERE shop_id=? ORDER BY at', shop.id);
// The sentence under the card.
export function lineOf(card, shop, gifts) {
  const ready = waiting(card, gifts)[0], next = gifts.find(r => r.at > card.stamps);
  return ready ? tr`Votre cadeau vous attend : ${ready.name}`
    : card.stamps >= MENU_AT ? tr`${shop.menu} offert ! Montrez votre carte.`
    : next ? tr`Encore ${next.at - card.stamps} pour ${next.name}`
    : tr`Encore ${MENU_AT - card.stamps} pour : ${shop.menu} offert`;
}
export const waiting = (card, rewards) => rewards.filter(r => card.stamps >= r.at && !(card.given & 1 << r.at));

function checkGift(shop, { at, name }, id = 0) {
  at = Number(at); name = clean(name, 40);
  if (!name) fail(tr('Entrez le nom du cadeau.'));
  if (!Number.isInteger(at) || at < 2 || at > 9) fail(tr('Choisissez un tampon entre 2 et 9.'));
  if (one('SELECT 1 FROM rewards WHERE shop_id=? AND at=? AND id<>?', shop.id, at, id)) fail(tr`Il y a déjà un cadeau au ${at}e tampon.`);
  return { at, name };
}
export function addGift(shop, form) {
  const g = checkGift(shop, form);
  if (rewardsOf(shop).length >= MAX_GIFTS) fail(tr`${MAX_GIFTS} cadeaux au maximum, en plus du menu offert.`);
  run('INSERT INTO rewards (shop_id,at,name) VALUES (?,?,?)', shop.id, g.at, g.name);
}
export function editGift(shop, id, form) {
  const old = one('SELECT * FROM rewards WHERE id=? AND shop_id=?', id, shop.id) || fail(tr('Cadeau introuvable.')), g = checkGift(shop, form, id);
  tx(() => {
    run('UPDATE rewards SET at=?, name=? WHERE id=?', g.at, g.name, id);
    // Someone who already had this gift does not get it again because it moved.
    if (g.at !== old.at) run('UPDATE cards SET given=(given & ~?) | ? WHERE shop_id=? AND given & ?', 1 << old.at, 1 << g.at, shop.id, 1 << old.at);
  });
}
export function deleteGift(shop, id) {
  if (!run('DELETE FROM rewards WHERE id=? AND shop_id=?', id, shop.id).changes) fail(tr('Cadeau introuvable.'));
}

// ---- Customers -------------------------------------------------------------
export function join(shop, { first, phone, phone_cc, consent, d, m }, now = Date.now(), owner = null) {
  const name = clean(first, 30);
  const tel = normalPhone(phone, phone_cc || shop.country);
  if (!name) fail(owner ? tr('Entrez le prénom.') : tr('Entrez votre prénom.'));
  if (!tel) fail(tr('Vérifiez le numéro de téléphone.'));
  const bday = owner ? readDate({ d, m }) : '';
  return tx(() => {
    if (one('SELECT 1 FROM cards WHERE shop_id=? AND phone=?', shop.id, tel))
      fail(owner ? tr('Ce numéro a déjà une carte.') : tr('Ce numéro a déjà une carte. Demandez en caisse de la remettre sur ce téléphone.'));
    let code; do code = digits(6); while (one('SELECT 1 FROM cards WHERE shop_id=? AND code=?', shop.id, code));
    const token = newToken();
    const id = Number(run('INSERT INTO cards (shop_id,code,token_hash,first,phone,consent_at,stamps,created_at,opened_at) VALUES (?,?,?,?,?,?,1,?,?)',
      shop.id, code, sha(token), name, tel, consent ? now : null, now, owner ? null : now).lastInsertRowid);
    if (bday) setDate(id, bday);
    log(shop.id, id, owner?.id ?? null, 'welcome', 1, 'web', now);
    return { id, token };
  });
}
export const cardByToken = token => one('SELECT * FROM cards WHERE token_hash=?', sha(String(token)));

export function offerFor(cardId, now = Date.now()) {
  return one(`SELECT t.id, c.gift, c.at FROM targets t JOIN campaigns c ON c.id=t.campaign_id
    WHERE t.card_id=? AND t.held=0 AND t.used_at IS NULL AND c.at>? ORDER BY c.at DESC LIMIT 1`, cardId, now - RETURN_DAYS * DAY);
}

// The code on the card stays the same until the till scans it or types the card's number. Each code works once, then the card shows a new one.
export const qrText = card => sign(['F2', card.shop_id, card.id, card.qr]);

// ---- Staff -----------------------------------------------------------------
function log(shop, card, user, type, qty, method, at, { req = null, mark = null, note = null } = {}) {
  return Number(run('INSERT INTO events (shop_id,card_id,user_id,type,qty,method,at,day,req_id,mark,note) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    shop, card, user, type, qty, method, at, dayOf(at), req, mark, note).lastInsertRowid);
}
const lastStamp = id => one("SELECT MAX(at) AS at FROM events WHERE card_id=? AND type='stamp' AND cancelled_at IS NULL", id).at;

function staffView(card, user, shop, method, now) {
  const last = lastStamp(card.id), wait = last ? last + shop.cooldown_min * 60_000 - now : 0;
  const offer = offerFor(card.id, now);
  return {
    first: card.first, code: card.code, stamps: card.stamps,
    waitMin: wait > 0 ? Math.ceil(wait / 60_000) : 0,
    gifts: waiting(card, rewardsOf(shop)).map(r => ({ at: r.at, name: r.name })),
    menu: card.stamps >= MENU_AT ? shop.menu : null,
    offer: offer ? offer.gift : null,
    birthday: birthdayFor(card, shop, now)?.name || null,
    ticket: sign(['T1', card.id, card.nonce, user.id, method, now + TICKET_MS]),
  };
}

export function lookup(shop, user, { qr, code }, now = Date.now()) {
  let card, method = 'qr';
  if (qr) {
    const p = unsign(qr);
    if (!p || !['F2', 'W1'].includes(p[0])) fail(tr('Ce code n’est pas une carte de fidélité.'));
    if (Number(p[1]) !== shop.id) fail(tr('Cette carte vient d’un autre restaurant.'));
    card = one('SELECT * FROM cards WHERE id=? AND shop_id=?', Number(p[2]), shop.id);
    if (!card) fail(tr('Carte introuvable.'));
    if (p[0] === 'W1') { // card in Apple or Google Wallet: its code stays the same, so it can be cancelled by its serial number
      method = 'wallet';
      if (!one('SELECT 1 FROM wallets WHERE card_id=? AND serial=?', card.id, p[3])) fail(tr('Cette carte Wallet n’est plus valable. Demandez au client de l’ajouter à nouveau.'));
      return staffView(card, user, shop, method, now);
    }
    // Counted in the same step, so two tills can never use the same code.
    if (!run('UPDATE cards SET qr=qr+1 WHERE id=? AND qr=?', card.id, Number(p[3])).changes) fail(tr('Code déjà utilisé. Demandez au client de rouvrir sa carte.'));
  } else {
    method = 'code';
    const text = String(code || '').replace(/\s/g, '');
    const tel = /^\d{6}$/.test(text) ? null : normalPhone(text, shop.country);
    card = tel ? one('SELECT * FROM cards WHERE shop_id=? AND phone=?', shop.id, tel)
               : one('SELECT * FROM cards WHERE shop_id=? AND code=?', shop.id, text);
    if (!card) fail(tr('Aucune carte avec ce numéro.'));
    run('UPDATE cards SET qr=qr+1 WHERE id=?', card.id); // a typed number also gives the card a new code
  }
  return staffView(card, user, shop, method, now);
}

function openTicket(shop, user, ticket, now) {
  const p = unsign(ticket);
  if (!p || p[0] !== 'T1' || Number(p[3]) !== user.id || Number(p[5]) < now) fail(tr('Trop de temps a passé. Scannez la carte à nouveau.'));
  const card = one('SELECT * FROM cards WHERE id=? AND shop_id=?', Number(p[1]), shop.id);
  if (!card || card.nonce !== Number(p[2])) fail(tr('La carte a changé. Scannez-la à nouveau.'));
  return { card, method: p[4] };
}

export function act(shop, user, { ticket, type, qty, at, reqId }, now = Date.now()) {
  if (!/^[\w-]{8,64}$/.test(String(reqId || ''))) fail(tr('Demande incorrecte.'));
  const req = `${user.id}:${reqId}`;
  let won = null;
  try {
    const view = tx(() => {
      // Same request sent twice (bad network): give the first answer again.
      const seen = one('SELECT card_id, method FROM events WHERE req_id=?', req);
      if (seen) {
        const c = one('SELECT * FROM cards WHERE id=?', seen.card_id);
        return c ? staffView(c, user, shop, seen.method, now) : fail(tr('Carte supprimée.'));
      }
      const { card, method } = openTicket(shop, user, ticket, now);
      let n = 1, extra = {};
      const open = waiting(card, rewardsOf(shop));
      if (type === 'stamp') {
        n = Number(qty);
        if (!Number.isInteger(n) || n < 1 || n > MAX_QTY) fail(tr('Choisissez 1, 2 ou 3 menus.'));
        const last = lastStamp(card.id);
        if (last && now - last < shop.cooldown_min * 60_000) fail(tr('Carte déjà tamponnée il y a peu de temps.'));
        const used = one("SELECT COALESCE(SUM(qty),0) AS n FROM events WHERE user_id=? AND type='stamp' AND day=? AND cancelled_at IS NULL", user.id, dayOf(now)).n;
        if (used + n > shop.daily_limit) throw Object.assign(new UserError(tr('Limite du jour atteinte. Prévenez le responsable.')), { alert: `${user.login} a atteint la limite de tampons du jour.` });
        run('UPDATE cards SET stamps=stamps+?, last_visit=?, nonce=nonce+1 WHERE id=?', n, now, card.id);
        const has = card.stamps + n, g = rewardsOf(shop).filter(r => card.stamps < r.at && has >= r.at && !(card.given & 1 << r.at)).at(-1);
        if (card.stamps < MENU_AT && has >= MENU_AT) won = [card, shop.menu, true]; else if (g) won = [card, g.name, false];
      } else if (type === 'gift') {
        const g = open.find(r => r.at === Number(at)) || fail(tr('Ce cadeau n’est pas disponible.'));
        run('UPDATE cards SET given=given|?, nonce=nonce+1 WHERE id=?', 1 << g.at, card.id);
        extra = { mark: g.at, note: g.name };
      } else if (type === 'menu') {
        if (card.stamps < MENU_AT) fail(tr('Le menu offert n’est pas encore disponible.'));
        if (open.length) fail(tr`Donnez d’abord le cadeau : ${open[0].name}.`);
        extra = { mark: card.given };
        run('UPDATE cards SET stamps=stamps-?, given=0, nonce=nonce+1 WHERE id=?', MENU_AT, card.id);
      } else if (type === 'offer') {
        const o = offerFor(card.id, now) || fail(tr('Cette offre n’est plus disponible.'));
        run('UPDATE targets SET used_at=? WHERE id=?', now, o.id);
        run('UPDATE cards SET nonce=nonce+1 WHERE id=?', card.id);
      } else if (type === 'birthday') {
        const b = birthdayFor(card, shop, now) || fail(tr('Ce cadeau n’est pas disponible.'));
        run('UPDATE cards SET bday_used=?, nonce=nonce+1 WHERE id=?', now, card.id);
        extra = { mark: 0, note: b.name }; type = 'gift'; // a gift at stamp 0 is the birthday gift
      } else fail(tr('Demande incorrecte.'));
      const ev = log(shop.id, card.id, user.id, type, n, method, now, { req, ...extra });
      if (type === 'stamp') run(`UPDATE targets SET returned_event=? WHERE card_id=? AND returned_event IS NULL
        AND campaign_id IN (SELECT id FROM campaigns WHERE at>? AND at<=?)`, ev, card.id, now - RETURN_DAYS * DAY, now);
      return staffView(one('SELECT * FROM cards WHERE id=?', card.id), user, shop, method, now);
    });
    if (won) on.reward(won[0], shop, won[1], won[2]);
    return view;
  } catch (e) {
    if (e.alert) run('INSERT OR IGNORE INTO alerts (shop_id,text,day,at) VALUES (?,?,?,?)', shop.id, e.alert, dayOf(now), now);
    throw e;
  }
}

// New phone: staff show a one-time link. The old phone stops working once it is used.
export function startRecovery(shop, user, ticket, now = Date.now()) {
  const { card, method } = openTicket(shop, user, ticket, now);
  return recoveryLink(shop, user, card, method, now);
}
export const ownerRecovery = (shop, owner, id, now = Date.now()) => recoveryLink(shop, owner, ownCard(shop, id), 'owner', now);
// A card made by the owner and never opened: the first phone that scans gets it.
export function firstLink(shop, owner, id, now = Date.now()) { const c = ownCard(shop, id); return c.opened_at ? null : recoveryLink(shop, owner, c, 'first', now); }
export const linkWorks = (token, now = Date.now()) => !!one('SELECT 1 FROM recoveries WHERE token_hash=? AND expires_at>?', sha(String(token)), now);
function recoveryLink(shop, user, card, method, now) {
  const token = newToken();
  tx(() => {
    run('DELETE FROM recoveries WHERE card_id=? OR expires_at<?', card.id, now);
    run('INSERT INTO recoveries VALUES (?,?,?)', sha(token), card.id, now + 10 * 60_000);
    if (method !== 'first') log(shop.id, card.id, user.id, 'recover', 1, method, now);
  });
  return token;
}
export function finishRecovery(token, now = Date.now()) {
  return tx(() => {
    const r = one('SELECT * FROM recoveries WHERE token_hash=? AND expires_at>?', sha(String(token)), now);
    if (!r) fail(tr('Ce lien a expiré. Demandez-en un nouveau en caisse.'));
    const fresh = newToken();
    run('DELETE FROM recoveries WHERE card_id=?', r.card_id);
    run('DELETE FROM pushes WHERE card_id=?', r.card_id); // the old phone gets nothing more
    run('DELETE FROM wallets WHERE card_id=?', r.card_id); // and its wallet card stops working
    run('UPDATE cards SET token_hash=?, nonce=nonce+1, qr=qr+1, opened_at=COALESCE(opened_at,?) WHERE id=?', sha(fresh), now, r.card_id);
    return { token: fresh, shopId: one('SELECT shop_id FROM cards WHERE id=?', r.card_id).shop_id };
  });
}

// ---- Owner -----------------------------------------------------------------
export const CAN_CANCEL = ['stamp', 'adjust', 'gift', 'menu', 'offer'];
export function cancelEvent(shop, id, now = Date.now()) {
  tx(() => {
    const e = one('SELECT * FROM events WHERE id=? AND shop_id=? AND cancelled_at IS NULL', id, shop.id);
    if (!e || !e.card_id || !CAN_CANCEL.includes(e.type)) fail(tr('Cette action ne peut pas être annulée.'));
    const c = one('SELECT * FROM cards WHERE id=?', e.card_id);
    if (e.type === 'stamp') {
      if (c.stamps < e.qty) fail(tr('Ces tampons ont déjà servi pour une récompense.'));
      run('UPDATE cards SET stamps=stamps-?, nonce=nonce+1 WHERE id=?', e.qty, c.id);
      run('UPDATE targets SET returned_event=NULL WHERE returned_event=?', e.id);
    } else if (e.type === 'adjust') { // a correction made by the owner: + or -
      if (c.stamps - e.qty < 0) fail(tr('Ces tampons ont déjà servi pour une récompense.'));
      if (c.stamps - e.qty > 19) fail(tr('Donnez d’abord le menu offert.'));
      run('UPDATE cards SET stamps=stamps-?, nonce=nonce+1 WHERE id=?', e.qty, c.id);
    } else if (e.type === 'offer') {
      if (!run('UPDATE targets SET used_at=NULL WHERE card_id=? AND used_at=?', c.id, e.at).changes) fail(tr('Cette action ne peut pas être annulée.'));
      run('UPDATE cards SET nonce=nonce+1 WHERE id=?', c.id);
    } else {
      const later = one("SELECT 1 FROM events WHERE card_id=? AND id>? AND type IN ('gift','menu') AND cancelled_at IS NULL", c.id, e.id);
      if (later) fail(tr('Annulez d’abord la récompense la plus récente.'));
      if (e.type === 'gift' && e.mark === 0) run('UPDATE cards SET bday_used=NULL, nonce=nonce+1 WHERE id=?', c.id);
      else if (e.type === 'gift') run('UPDATE cards SET given=given & ~?, nonce=nonce+1 WHERE id=?', 1 << e.mark, c.id);
      else run('UPDATE cards SET stamps=stamps+?, given=?, nonce=nonce+1 WHERE id=?', MENU_AT, e.mark, c.id);
    }
    run('UPDATE events SET cancelled_at=? WHERE id=?', now, e.id);
    run('UPDATE cards SET last_visit=? WHERE id=?', lastStamp(c.id), c.id);
  });
}

// The customer wants no more messages, on any phone.
export function silence(cardId) {
  run('DELETE FROM pushes WHERE card_id=?', cardId);
  run('UPDATE wallets SET silent=1 WHERE card_id=?', cardId);
}
const ownCard = (shop, id) => one('SELECT * FROM cards WHERE id=? AND shop_id=?', id, shop.id) || fail(tr('Client introuvable.'));
export function editCard(shop, id, { first, phone, phone_cc, consent, d, m }, now = Date.now()) {
  const c = ownCard(shop, id), bday = d === undefined ? c.bday : readDate({ d, m }), name = clean(first, 30), tel = normalPhone(phone, phone_cc || shop.country);
  if (!name) fail(tr('Entrez le prénom.'));
  if (!tel) fail(tr('Vérifiez le numéro de téléphone.'));
  if (one('SELECT 1 FROM cards WHERE shop_id=? AND phone=? AND id<>?', shop.id, tel, c.id)) fail(tr('Ce numéro appartient déjà à une autre carte.'));
  run('UPDATE cards SET first=?, phone=?, consent_at=? WHERE id=?', name, tel, consent ? c.consent_at || now : null, c.id);
  if ((bday || null) !== c.bday) setDate(c.id, bday);
  if (c.consent_at && !consent) silence(c.id);
}
// A correction by the owner. It is not a visit, and it always leaves a trace.
export function adjustStamps(shop, owner, id, { qty, way, note }, now = Date.now()) {
  const n = Number(qty), why = clean(note, 80);
  if (!Number.isInteger(n) || n < 1 || n > 9) fail(tr('Choisissez entre 1 et 9 tampons.'));
  if (way !== 'add' && way !== 'remove') fail(tr('Choisissez ajouter ou retirer.'));
  if (!why) fail(tr('Indiquez la raison.'));
  tx(() => {
    const c = ownCard(shop, id), d = way === 'add' ? n : -n;
    if (c.stamps + d < 0) fail(tr`Cette carte a seulement ${c.stamps} tampon${pl(c.stamps) ? 's' : ''}.`);
    if (c.stamps + d > 19) fail(tr('Donnez d’abord le menu offert.'));
    run('UPDATE cards SET stamps=stamps+?, nonce=nonce+1 WHERE id=?', d, c.id);
    log(shop.id, c.id, owner.id, 'adjust', d, 'owner', now, { note: why });
  });
}
export const deleteCard = (shop, id) => { run('DELETE FROM cards WHERE id=?', ownCard(shop, id).id); };

export const campaignsOf = shop => all(`SELECT k.*, COALESCE(SUM(t.held=0),0) AS total, COALESCE(SUM(t.sent_at IS NOT NULL),0) AS sent,
  COALESCE(SUM(t.held=0 AND t.sent_at IS NOT NULL AND t.returned_event IS NOT NULL),0) AS back, COALESCE(SUM(t.used_at IS NOT NULL),0) AS used,
  COALESCE(SUM(t.held=0 AND t.sent_at IS NULL AND t.used_at IS NULL),0) AS left
  FROM campaigns k LEFT JOIN targets t ON t.campaign_id=k.id WHERE k.shop_id=? GROUP BY k.id ORDER BY k.at DESC LIMIT 60`, shop.id);
// Nothing sent yet: the offer disappears and the question comes back. Otherwise only the unsent part stops.
export function stopCampaign(shop, id) {
  return tx(() => {
    const k = campaignsOf(shop).find(x => x.id === id) || fail(tr('Offre introuvable.'));
    if (!k.sent && !k.used) { run('DELETE FROM campaigns WHERE id=?', k.id); return tr('Offre supprimée. Vous pouvez en lancer une autre.'); }
    if (!k.left) fail(tr('Tous les messages sont déjà partis.'));
    run('DELETE FROM targets WHERE campaign_id=? AND held=0 AND sent_at IS NULL AND used_at IS NULL', k.id);
    return tr('Envoi arrêté. Les clients déjà contactés gardent leur offre.');
  });
}

export const offerText = (shop, first, gift, url) => tr`${shop.name} : bonjour ${first}, ça fait longtemps ! Avec votre prochain menu, on vous offre ${gift}. Votre carte : ${url}/r/${shop.slug} . Répondez STOP pour ne plus recevoir d’offres.`;

// A regular = came on at least 2 different days.
const REGULAR = "(SELECT COUNT(DISTINCT day) FROM events e WHERE e.card_id=c.id AND e.type='stamp' AND e.cancelled_at IS NULL)>=2";
export const absents = (shop, now = Date.now()) =>
  all(`SELECT c.*, EXISTS (SELECT 1 FROM phones p WHERE p.card_id=c.id) AS push FROM cards c WHERE c.shop_id=? AND c.last_visit<? AND ${REGULAR} ORDER BY c.last_visit DESC`, shop.id, now - shop.absent_days * DAY);

function reachable(shop, now) {
  return absents(shop, now).filter(c => (c.consent_at || c.push) &&
    !one('SELECT 1 FROM targets t JOIN campaigns k ON k.id=t.campaign_id WHERE t.card_id=? AND k.at>?', c.id, now - 30 * DAY));
}
export function weekly(shop, now = Date.now()) {
  const last = one('SELECT * FROM campaigns WHERE shop_id=? ORDER BY at DESC LIMIT 1', shop.id);
  return { absent: absents(shop, now).length, reach: reachable(shop, now).length, last, open: !last || now - last.at >= 7 * DAY };
}
export function sayYes(shop, now = Date.now(), present = shop.gift) {
  const gift = clean(present, 40) || shop.gift;
  return tx(() => {
    if (!weekly(shop, now).open) fail(tr('L’offre de cette semaine est déjà partie.'));
    const list = reachable(shop, now);
    if (!list.length) fail(tr('Aucun client à contacter cette semaine.'));
    for (let i = list.length - 1; i > 0; i--) { const j = randomInt(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
    // One in five gets no message, so the real effect can be measured.
    const held = list.length >= 5 ? Math.round(list.length / 5) : 0;
    const id = Number(run('INSERT INTO campaigns (shop_id,gift,at) VALUES (?,?,?)', shop.id, gift, now).lastInsertRowid);
    list.forEach((c, i) => run('INSERT INTO targets (campaign_id,card_id,held) VALUES (?,?,?)', id, c.id, i < held ? 1 : 0));
    return { sent: list.length - held, held, push: list.slice(held).filter(c => c.push).length };
  });
}
export function results(shop) {
  const r = one(`SELECT COALESCE(SUM(held=0),0) AS n, COALESCE(SUM(held=0 AND returned_event IS NOT NULL),0) AS back,
    COALESCE(SUM(held=1),0) AS hn, COALESCE(SUM(held=1 AND returned_event IS NOT NULL),0) AS hback
    FROM targets t JOIN campaigns k ON k.id=t.campaign_id WHERE k.shop_id=? AND (t.held=1 OR t.sent_at IS NOT NULL)`, shop.id);
  r.extra = r.hn >= 10 ? Math.max(0, Math.round(r.back - r.n * r.hback / r.hn)) : null;
  return r;
}
export const staffWork = (shop, now = Date.now()) => all(`SELECT u.*, COALESCE(SUM(CASE WHEN e.day=? THEN e.qty END),0) AS today, COALESCE(SUM(e.qty),0) AS week,
  COALESCE(SUM(CASE WHEN e.method='code' THEN e.qty END),0) AS manual
  FROM users u LEFT JOIN events e ON e.user_id=u.id AND e.type='stamp' AND e.cancelled_at IS NULL AND e.at>?
  WHERE u.shop_id=? AND u.role='staff' GROUP BY u.id ORDER BY u.active DESC, u.login`, dayOf(now), now - 7 * DAY, shop.id);
export const alerts = (shop, now = Date.now()) => all('SELECT text, at FROM alerts WHERE shop_id=? AND at>? ORDER BY at DESC LIMIT 3', shop.id, now - 2 * DAY);
// ids: only these cards (null = all).
export const history = (shop, limit, cardId = null, ids = null) => all(`SELECT e.*, c.first, u.login, u.role FROM events e LEFT JOIN cards c ON c.id=e.card_id LEFT JOIN users u ON u.id=e.user_id
  WHERE e.shop_id=? AND (? IS NULL OR e.card_id=?) AND (? IS NULL OR e.card_id IN (SELECT value FROM json_each(?))) ORDER BY e.at DESC, e.id DESC LIMIT ?`, shop.id, cardId, cardId, ids && JSON.stringify(ids), ids && JSON.stringify(ids), limit);
