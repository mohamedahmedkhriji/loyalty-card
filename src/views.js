import { dates, html, lang, money, pl, place, raw, switcher, tr } from './i18n.js';
import QRCode from 'qrcode';
import { PERIODS, SLOTS, SPANS, WEEK, change } from './analysis.js';
import { CUP, GIFT, ICONS, burger } from './burger.js';
import { ASK_AGAIN, BEFORE, LASTS, bdayText, birthdayFor, months, mustAsk } from './birthday.js';
import { caseOf } from './cases.js';
import { brand } from './brand.js';
import { agrees, MAX_TEXT, SHOWN_DAYS, WHO, inboxOf } from './notices.js';
import { askBody, awake, iconOf } from './push.js';
import { ACCESS } from './admin.js';
import { countries, phoneText, splitPhone } from './countries.js';
import { CAN_CANCEL, MAX_GIFTS, MENU_AT, RETURN_DAYS, lineOf, rewardsOf } from './core.js';

export const COLORS = { '#9c1c12': 'Rouge braise', '#a8420a': 'Orange brûlé', '#1c5a3c': 'Vert bouteille', '#17457a': 'Bleu', '#5b2148': 'Aubergine', '#38302b': 'Charbon' };
export const qrSvg = async text => raw((await QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' })).replace('<svg', '<svg aria-hidden="true"'));

export const when = dates({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const dateOnly = dates({ day: 'numeric', month: 'long' });
const shortDay = dates({ day: 'numeric', month: 'numeric' });
const HOURS = ['6 h–11 h', '11 h–15 h', '15 h–18 h', '18 h–23 h', '23 h–6 h'];
export const VERSION = Date.now().toString(36); // new at each start, so phones never keep an old design
const s = n => pl(n) ? 's' : '';

// Country (flag and dialing code) and number. public/phone.js turns the plain list into the one with flags and a search.
export const countryOptions = cc => countries().map(c => html`<option value="${c.cc}" data-i="${c.i}" data-dial="${c.dial}" data-ex="${c.example}" data-name="${c.name}" data-also="${c.name === c.en ? c.fr : c.en}" data-own="${c.own === c.name ? '' : c.own}" ${c.main ? raw('data-main="1"') : ''} ${c.cc === cc ? raw('selected') : ''}>${c.name} (+${c.dial})</option>`);
export const phoneField = (value, cc, { name = 'phone', label = tr('Téléphone'), need = true, auto = 'off', chosen = '' } = {}) => {
  const p = chosen && !/^\+/.test(value || '') ? { cc: chosen, rest: value || '' } : splitPhone(value, cc);
  return html`<div class="tel" data-find="${tr('Chercher un pays')}" data-none="${tr('Aucun pays trouvé.')}"><div><label for="${name}_cc">Pays</label><select id="${name}_cc" name="${name}_cc" autocomplete="off">${countryOptions(p.cc)}</select></div><div><label for="${name}_n">${label}</label><input id="${name}_n" name="${name}" ${need ? raw('required') : ''} type="tel" inputmode="tel" maxlength="${need ? 20 : 40}" autocomplete="${auto}" value="${p.rest}"></div></div>`;
};

// Our own icon in the browser tab. apple: also on the Home Screen, except for a customer's card, which has the restaurant's icon.
export const icons = apple => html`<link rel="icon" href="/public/logo/icon.svg" type="image/svg+xml"><link rel="icon" href="/public/logo/favicon-32.png" sizes="32x32">${apple ? html`<link rel="apple-touch-icon" href="/public/logo/apple-180.png">` : ''}`;
export const logo = (size = 36) => html`<span class="logo"><img src="/public/logo/icon.svg" alt="" width="${size}" height="${size}"><b>${brand.name}</b></span>`;

export const page = (title, body, { color = '#9c1c12', cls = '', scripts = [], own = '', head = '' } = {}) => html`<!DOCTYPE html>
<html lang="${own || lang()}" style="--brand:${color}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title}</title>
<link rel="stylesheet" href="/public/style.css?v=${VERSION}">${icons(!head)}${head}</head>
<body class="${cls}">${cls.startsWith('owner') || own ? '' : switcher()}${body}${(scripts.length ? ['/public/i18n.js', ...scripts] : []).map(x => html`<script src="${x}?v=${VERSION}" defer></script>`)}</body></html>`;

export const error = m => m ? html`<p class="err" role="alert">${m}</p>` : '';
export const message = (title, text, back = '') => page(title, html`<main class="narrow"><h1>${title}</h1><p>${text}</p>${back ? html`<a class="goback" href="${back}">Retour à l’accueil</a>` : ''}</main>`);

// The popup (public/confirm.js) replaces the checkbox. Without JavaScript the checkbox is still there.
export const sure = html`<noscript><label class="check"><input type="checkbox" name="sure" value="1" required><span>Je confirme.</span></label></noscript>`;

// ---- Customer ----
// Lets the card sit on the Home Screen with its own icon (needed for notifications on iPhone).
// On iPhone the icon shares nothing with Safari, so the address of the icon carries the card (key).
const home = (shop, key = '') => html`<link rel="manifest" href="/r/${shop.slug}/app.webmanifest${key ? `?k=${key}` : ''}"><link rel="apple-touch-icon" href="${iconOf(shop.color)}"><meta name="apple-mobile-web-app-title" content="${shop.name}"><meta name="theme-color" content="${shop.color}">`;
export const joinPage = (shop, { err, first = '', phone = '', phone_cc = '' } = {}) => page(tr`Carte ${shop.name}`, html`<main class="narrow">
<h1>Votre carte ${shop.name}</h1><p>Un tampon offert tout de suite. ${rewardsOf(shop).map(r => tr`Au ${r.at}e : ${r.name}. `)}Au ${MENU_AT}e : ${shop.menu} offert.</p>
${error(err)}<form method="post"><label>Prénom<input name="first" required maxlength="30" autocomplete="given-name" value="${first}"></label>
${phoneField(phone, shop.country, { auto: 'tel', chosen: phone_cc })}
<label class="check"><input type="checkbox" name="consent" value="1"><span>J’accepte de recevoir les offres de ${shop.name} par message (facultatif).</span></label>
<button class="go">Voir ma carte</button></form>
<p class="small"><a href="/r/${shop.slug}/donnees">Vos données</a></p></main>`, { color: shop.color, head: home(shop), scripts: ['/public/phone.js'] });

// Day and month, never the year.
const dayMonth = (b, need) => html`<div class="two"><label>Jour<select name="d" ${need ? raw('required') : ''}><option value="">–</option>${Array.from({ length: 31 }, (_, i) => html`<option value="${i + 1}" ${b && +b.slice(3) === i + 1 ? raw('selected') : ''}>${i + 1}</option>`)}</select></label><label>Mois<select name="m" ${need ? raw('required') : ''}><option value="">–</option>${months().map((t, i) => html`<option value="${i + 1}" ${b && +b.slice(0, 2) === i + 1 ? raw('selected') : ''}>${t}</option>`)}</select></label></div>`;
// Everything on the card that can change while the page is open.
export const cardState = (card, shop, offer, gifts = rewardsOf(shop)) => {
  return {
  stamps: card.stamps, given: card.given,
  inbox: inboxOf(card.id).map(m => ({ text: m.text, when: when.format(m.at) })),
  line: lineOf(card, shop, gifts),
  birthday: (b => b ? tr`${b.name}, avec un menu, jusqu’au ${dayText(b.until)}` : '')(birthdayFor(card, shop)), askBirthday: mustAsk(card, shop),
  offer: offer ? tr`${offer.gift}, avec un menu, jusqu’au ${dateOnly.format(offer.at + RETURN_DAYS * 86_400_000)}` : '',
  };
};
// The official picture from Apple or Google in the language of the page. A plain text button until the admin has added the pictures.
const ADD_TO = { apple: 'Ajouter à Apple Wallet', google: 'Ajouter à Google Wallet' };
export const badge = (brand, badges, l = lang()) => { const k = badges?.[brand]?.[l] ? l : badges?.[brand]?.fr ? 'fr' : badges?.[brand]?.en ? 'en' : ''; return k ? html`<img src="/wallet/bouton/${brand}-${k}.svg?v=${badges[brand][k]}" alt="${tr(ADD_TO[brand])}" height="56">` : ''; };
const walletButton = (brand, id, href, badges) => { const b = badge(brand, badges); return html`<a id="${id}" class="${b ? 'badge' : 'btn full dark'}" href="${href}" hidden>${b || tr(ADD_TO[brand])}</a>`; };
export const cardPage = (card, shop, offer, qr, bell) => {
  const gifts = rewardsOf(shop), spot = at => { const g = gifts.find(r => r.at === at); return g && /boisson|soda|caf|thé|jus|eau/i.test(g.name) ? CUP : g || at === MENU_AT ? GIFT : at; }, st = cardState(card, shop, offer, gifts), n = Math.min(card.stamps, MENU_AT);
  return page(tr`Carte ${shop.name}`, html`<main class="phone mycard" data-code="${card.code}" data-stamps="${card.stamps}" data-given="${st.given}" data-gifts="${JSON.stringify(gifts.map(({ at, name }) => ({ at, name })))}" data-menu="${shop.menu}">
${shop.access === 'on' ? '' : html`<p class="err">La carte de fidélité est en pause pour le moment. Vos tampons sont gardés.</p>`}<p id="offer" class="offer" ${st.offer ? '' : raw('hidden')}><b>Offre pour vous</b><span>${st.offer}</span></p>
<p id="party" class="offer" ${st.birthday ? '' : raw('hidden')}><b>Joyeux anniversaire !</b><span>${st.birthday}</span></p>
<section id="inbox" class="offer inbox" aria-live="polite" data-seen="${JSON.stringify(st.inbox)}" ${st.inbox.length ? '' : raw('hidden')}><b>${shop.name} vous écrit</b><ul>${st.inbox.map(m => html`<li>${m.text}<small>${m.when}</small></li>`)}</ul></section>
<button id="flip" data-u="flip" class="flip" type="button" aria-label="Retourner la carte"><span class="turn">
<span class="face front"><svg class="blob" viewBox="0 0 360 270" preserveAspectRatio="none" aria-hidden="true"><path d="M150 0c-14 46 26 66 12 112s-62 62-42 104 72 30 84 54h156V0z"/></svg>
<span class="info"><span class="shop ${shop.name.length > 18 ? 'long' : ''}">${shop.name}</span><span class="first">${card.first}</span><span class="count"><b id="num">${n}</b> sur ${MENU_AT}</span></span>${burger(n)}
<span class="tip">Voir mes tampons</span></span>
<span class="face back"><span class="title">Mes tampons</span><span class="spots">${ICONS.map((ic, i) => html`<span class="spot ${i < n ? 'on' : ''}"><span class="empty">${spot(i + 1)}</span><span class="ink">${ic}</span></span>`)}</span>
<span class="legend">${gifts.map(r => html`<span>${r.at} : ${r.name}</span>`)}<span>${MENU_AT} : ${shop.menu} offert</span></span><span class="tip">Voir mon burger</span></span>
</span></button>
<p id="say" class="say" role="status">${st.line}</p>
<section class="show"><div class="qr" id="qr">${qr}</div><p>Montrez ce code en caisse<br>ou donnez le numéro <b>${card.code.slice(0, 3)} ${card.code.slice(3)}</b></p></section>
${bell.apple || bell.google ? html`<section id="wallet" class="bell" hidden><h2>Toujours dans votre téléphone</h2><p>Votre carte et les messages de ${shop.name}, sans application à installer.</p>
${bell.apple ? html`${walletButton("apple", "toApple", "/c/carte.pkpass", bell.badges)}` : ''}${bell.google ? html`${walletButton("google", "toGoogle", "/c/google", bell.badges)}` : ''}</section>` : ''}
${bell.review ? html`<section class="bell"><h2>Que pensez-vous de ${shop.name} ?</h2><p>Donnez votre avis sur Google, en bien ou en mal. Il aide le restaurant et les autres clients.</p><div class="row2"><a class="btn" href="/c/avis" target="_blank" rel="noopener">Donner mon avis</a><form method="post" action="/c/avis/non"><button class="alt">Non merci</button></form></div></section>` : ''}
${shop.bday_gift && !card.bday ? html`<section class="bell"><h2>Votre anniversaire</h2><p>Donnez votre date : ${shop.name} vous offre ${shop.bday_gift} ce jour-là.</p><button id="bdayOpen" data-u="bday" class="alt" type="button">Ajouter mon anniversaire</button></section>
<dialog id="bday" class="ask-box" aria-labelledby="bdayT" data-ask="${st.askBirthday ? 1 : ''}"><form method="post" action="/c/anniversaire"><h2 id="bdayT">Quel jour est votre anniversaire ?</h2><p>${shop.name} vous offre ${shop.bday_gift} ce jour-là.</p>${dayMonth('', true)}<p id="bdayErr" class="err" role="alert" hidden></p><button class="go">Enregistrer</button><button id="bdayLater" class="alt" type="button">Plus tard</button><p class="small">Seulement le jour et le mois. Vous pouvez effacer cette date quand vous voulez.</p></form>
<div id="bdayEnd" hidden><h2>Merci ${card.first} !</h2><p id="bdayThanks"></p><button id="bdayOk" class="go" type="button">D’accord</button></div></dialog>` : ''}
<section id="bell" class="bell" data-key="${bell.key}" data-on="${bell.on ? 1 : ''}" hidden><h2>Vos cadeaux sur votre écran</h2>
<div class="notif" aria-hidden="true"><img src="${iconOf(shop.color)}" alt="" width="40" height="40"><span><b>${shop.name}</b>Bravo ${card.first} ! Vous avez gagné ${gifts[0]?.name || shop.menu}.</span><small>maintenant</small></div>
<p id="bellText">${shop.name} vous prévient quand un cadeau vous attend et vous envoie ses offres. Vous arrêtez quand vous voulez.</p>
<ol id="bellIos" class="steps" hidden><li>Dans Safari, touchez Partager (dans le menu ••• sur les iPhone récents).</li><li>Choisissez « Sur l’écran d’accueil ».</li><li>Ouvrez la carte avec sa nouvelle icône, puis activez les notifications.</li></ol>
<button id="bellOn" data-u="notif" class="go" type="button">Recevoir les notifications</button></section>
<p id="bellDone" class="good" role="status" hidden>C’est activé. Une première notification arrive.</p>
<p id="net" class="err" hidden>Pas de connexion. Donnez votre numéro de carte en caisse.</p>
<details><summary data-u="data">Mes données et mes offres</summary>
${card.bday ? html`<form method="post" action="/c/anniversaire/effacer"><p>Votre anniversaire : ${bdayText(card.bday)}.</p><button class="alt">Effacer cette date</button></form>` : ''}
<div id="bellOff" hidden><p>Les notifications sont activées.</p><button id="bellStop" class="alt" type="button">Arrêter les notifications</button></div>
<form method="post" action="/c/consent"><input type="hidden" name="on" value="${card.consent_at ? '' : '1'}"><p>${card.consent_at ? tr('Vous recevez les offres par message.') : tr('Vous ne recevez pas d’offres par message.')}</p><button class="alt">${card.consent_at ? tr('Ne plus recevoir d’offres') : tr('Recevoir les offres')}</button></form>
<form method="post" action="/c/delete" data-confirm="Supprimer votre carte ?" data-text="Vos tampons, vos cadeaux et votre numéro seront effacés. C’est définitif." data-yes="Supprimer">${sure}<button class="alt">Supprimer ma carte</button></form></details></main>`,
  { color: shop.color, head: home(shop, bell.install), scripts: ['/public/usage.js', '/public/confirm.js', '/public/card.js', '/public/birthday.js', '/public/bell.js', '/public/wallet.js'] });
};
export const firstOpenPage = () => page(tr('Votre carte'), html`<main class="narrow"><h1>Votre carte s’ouvre…</h1><form method="post"><button class="go">Ouvrir ma carte</button></form></main>`, { scripts: ['/public/open.js'] });
export const recoverPage = () => page(tr('Retrouver ma carte'), html`<main class="narrow"><h1>Mettre la carte sur ce téléphone</h1><p>Elle ne marchera plus sur l’ancien téléphone.</p><form method="post"><button class="go">Mettre ma carte ici</button></form></main>`);
export const dataPage = shop => page(tr('Vos données'), html`<main class="narrow"><h1>Vos données</h1>
<p>${shop.name} garde votre prénom, votre numéro de téléphone et vos passages pour gérer votre carte. Les offres par message sont envoyées seulement si vous les acceptez.</p>
<p>Si vous donnez votre anniversaire, ${shop.name} garde seulement le jour et le mois, pour vous offrir un cadeau. Vous pouvez effacer cette date depuis votre carte.</p>
<p>Si vous activez les notifications, ${shop.name} garde aussi l’adresse technique de votre téléphone chez Apple, Google, Microsoft ou Mozilla, qui les transmettent. Elle est effacée quand vous les arrêtez.</p>
<p>Si vous ajoutez la carte à Apple Wallet ou Google Wallet, Apple ou Google transmet ses mises à jour. Google reçoit aussi votre prénom, votre numéro de carte et vos tampons. Si vous supprimez votre carte ici, retirez-la aussi de Wallet.</p>
<p>On compte aussi les pages ouvertes et les boutons touchés, seulement en total, sans savoir qui.</p>
<p>Depuis votre carte, vous pouvez arrêter les offres ou supprimer la carte à tout moment.</p>
<p class="small">Texte provisoire : à compléter avec un juriste avant l’ouverture au public.</p></main>`, { color: shop.color });

// ---- Logins ----
export const link = (href, text) => html`<p><a href="${href}">${text}</a></p>`;
export const loginPage = ({ title, fields, err, note, color, ours, button = tr('Se connecter'), text, more }) => page(title, html`<main class="narrow">${ours ? logo(44) : ''}<h1>${title}</h1>${error(err)}${good(note)}${text ? html`<p>${text}</p>` : ''}<form method="post">
${fields.map(f => html`<label>${f.label}<input name="${f.name}" type="${f.type || 'text'}" required ${f.min ? raw(`minlength="${f.min}"`) : ''} maxlength="100" autocomplete="${f.auto || 'off'}" ${f.num ? raw('inputmode="numeric"') : ''}></label>`)}
<button class="go">${button}</button></form>${more || ''}</main>`, { color });

// ---- Staff ----
export const staffPage = (shop, user) => page(tr`Caisse ${shop.name}`, html`<main class="phone" id="till"><header class="row"><div><h1>Caisse</h1><b class="whoami">${user.login}</b></div>${logout('staff', tr`${user.login}, il faudra votre code pour revenir à la caisse.`)}</header>
<div id="scan"><div class="cam"><video id="video" playsinline muted></video><button id="camera" class="go">Ouvrir la caméra</button></div>
<form id="manual"><label>Numéro de carte ou téléphone<input id="code" inputmode="tel" autocomplete="off" maxlength="20" required></label><button class="alt">Chercher</button></form></div>
<div id="result" aria-live="assertive"></div></main>`, { color: shop.color, scripts: ['/lib/jsQR.js', '/public/confirm.js', '/public/scan.js'] });

// ---- Owner ----
const TYPES = { welcome: 'Nouvelle carte', stamp: 'Tampon', gift: 'Cadeau donné', menu: 'Menu offert', offer: 'Offre utilisée', recover: 'Nouveau téléphone', adjust: 'Correction' };
export const line = d => raw(`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`);
const NAV = [['/owner', 'Accueil'], ['/owner/analyse', 'Analyse'], ['/owner/clients', 'Clients']];
// The cards inside "Gérer".
const MORE = [
  ['/owner/notifications', 'Notifications', line('<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>')],
  ['/owner/message', 'Écrire un message', line('<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>')],
  ['/owner/anniversaires', 'Anniversaires', line('<path d="M4 20h16M5 20v-7a2 2 0 012-2h10a2 2 0 012 2v7M5 15.500c1.500 1.300 3 1.300 4.700 0 1.500 1.300 3 1.300 4.600 0 1.600 1.300 3.200 1.300 4.700 0M12 11V7.500M12 4.500v.01"/>')],
  ['/owner/cadeaux', 'Cadeaux de la carte', line('<path d="M4 9h16v4H4zM6 13h12v7H6zM12 9v11M12 9c-4 0-5-5-2.500-5C11.500 4 12 7 12 9zM12 9c4 0 5-5 2.500-5C12.500 4 12 7 12 9z"/>')],
  ['/owner/equipe', 'Équipe', line('<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2 .8 3 2.700 3 5.500"/>')],
  ['/owner/avis', 'Avis Google', line('<path d="M12 4l2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>')],
  ['/owner/affiche', 'Affiche du comptoir', line('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M18 18h2v2"/>')],
  ['/owner/reglages', 'Réglages', line('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>')]];
const pic = h => MORE.find(([x]) => x === h)[2];
const ADD = line('<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 3-6 6-6 1.500 0 3 .4 4 1.200M18 13v7M14.500 16.500h7"/>'), LIST = line('<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>'), UNDO = line('<path d="M9 7L4 12l5 5M4 12h11a5 5 0 015 5"/>');
// A big button with a picture and one line that says what it does.
const tile = (href, icon, title, text) => html`<a class="tile" href="${href}"><span class="pic">${icon}</span><span><b>${title}</b><small>${text}</small></span></a>`;
// Text size of the owner pages: kept in a cookie, like the language.
const textSize = () => { const big = place().big, to = encodeURIComponent(place().back || '/owner'); return html`<nav class="size" data-u="size" aria-label="Taille du texte"><span>Taille du texte</span><a href="/texte/normal?de=${to}" ${big ? '' : raw('aria-current="true"')} aria-label="Texte normal">A</a><a class="up" href="/texte/grand?de=${to}" ${big ? raw('aria-current="true"') : ''} aria-label="Texte plus grand">A+</a></nav>`; };
const tabs = (shop, on, body, o = {}) => {
  const here = (place().back || on).split('?')[0], now = x => x ? raw('aria-current="page"') : '', card = MORE.find(([h]) => here.startsWith(h))?.[0], main = card ? '' : on;
  return page(shop.name, html`<header class="bar" id="bar"><a class="home" href="/owner" aria-label="${shop.name}"><img src="${iconOf(shop.color)}" alt="" width="32" height="32"><b>${shop.name}</b></a>
<nav aria-label="Menu">${NAV.map(([h, t]) => html`<a href="${h}" ${now(h === main)}>${tr(t)}</a>`)}<details id="more"><summary data-u="menu" ${now(!!card)}>Gérer</summary><div class="panel"><ul>${MORE.map(([h, t, i]) => html`<li><a href="${h}" ${now(h === card)}><span class="pic">${i}</span>${tr(t)}</a></li>`)}</ul>${textSize()}${switcher()}</div></details></nav>${switcher()}</header><main class="wide own">${shop.access === 'hold' ? html`<div class="hold" role="status"><b>Compte en attente</b><p>Vous pouvez tout regarder, mais rien changer. La caisse est fermée. Contactez votre conseiller pour réactiver le compte.</p></div>` : ''}${body}</main>`,
  { color: shop.color, cls: `owner boss${place().big ? ' big' : ''}${shop.access === 'hold' ? ' frozen' : ''}`, scripts: ['/public/nav.js', '/public/phone.js', '/public/usage.js', '/public/confirm.js', ...(o.scripts || [])] });
};
// Log out, always with a question first.
export const logout = (kind, text) => html`<form method="post" action="/${kind}/logout" class="outForm" data-confirm="Se déconnecter ?" data-text="${text}" data-yes="Se déconnecter"><button class="out"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></svg><span>Se déconnecter</span></button></form>`;
export const good = m => m ? html`<p class="good" role="status">${m}</p>` : '';
export const many = (n, one, more = one + 's') => `${n} ${pl(n) ? more : one}`;
export const euro = cents => money(cents, 0);
export const dayText = d => dateOnly.format(Date.parse(d) + 43_200_000);

const actions = (list, to, single) => list.length ? html`<ul class="log">${list.map(e => html`<li class="${e.cancelled_at ? 'off' : ''}"><span>${single ? '' : e.card_id ? html`<a href="/owner/clients/${e.card_id}">${e.first}</a> · ` : `${tr('Carte supprimée')} · `}${tr(e.type === 'gift' && e.mark === 0 ? 'Cadeau d’anniversaire' : TYPES[e.type])}${e.type === 'adjust' ? ` ${e.qty > 0 ? '+' : '−'}${Math.abs(e.qty)}` : e.qty > 1 ? ` ×${e.qty}` : ''}${e.note ? ` : ${e.note}` : ''}<small>${when.format(e.at)}${e.login ? ` · ${e.role === 'owner' ? tr('Responsable') : e.login}` : ''}${e.method === 'code' ? tr(' · sans scan') : e.method === 'wallet' ? tr(' · Wallet') : ''}${e.cancelled_at ? tr(' · annulé') : ''}</small></span>${!e.cancelled_at && e.card_id && CAN_CANCEL.includes(e.type) ? html`<form method="post" action="/owner/annuler" data-confirm="Annuler cette action ?" data-text="${tr(e.type === 'gift' && e.mark === 0 ? 'Cadeau d’anniversaire' : TYPES[e.type])}${e.type === 'adjust' ? ` ${e.qty > 0 ? '+' : '−'}${Math.abs(e.qty)}` : e.qty > 1 ? ` ×${e.qty}` : ''} pour ${e.first}, ${when.format(e.at)}. La carte du client sera corrigée." data-yes="Oui, annuler"><input type="hidden" name="id" value="${e.id}"><input type="hidden" name="to" value="${to}"><button class="alt">Annuler</button></form>` : ''}</li>`)}</ul>` : html`<p class="soft">Rien pour l’instant.</p>`;

export const ownerHome = (shop, { w, today, alerts, last, steps, sample, unsent, tell }, note, err) => tabs(shop, '/owner', html`${error(err)}${good(note)}
${alerts.map(a => html`<p class="err">${a.text.replace(/^(.*) a atteint la limite de tampons du jour\.$/, (_, n) => tr`${n} a atteint la limite de tampons du jour.`)} <a href="/owner/equipe">Voir l’équipe</a></p>`)}
${steps.some(x => !x.done) ? html`<section class="box"><h1>Pour bien démarrer</h1><ol class="steps">${steps.map(x => html`<li class="${x.done ? 'ok' : ''}">${x.done ? x.text : html`<a href="${x.href}">${x.text}</a>`}</li>`)}</ol></section>`
  : w.open && w.reach ? html`<section class="ask"><h1><span class="huge">${w.absent}</span> ${pl(w.absent) ? tr('habitués ne sont') : tr('habitué n’est')} pas ${pl(w.absent) ? tr('venus') : tr('venu')} depuis ${shop.absent_days} jours</h1>
<p>On leur offre ${shop.gift} pour les faire revenir ? ${w.reach < w.absent ? tr`${w.reach} sur ${w.absent} acceptent vos messages.` : ''}</p><form method="post" action="/owner/oui" data-confirm="Offrir {gift} ?" data-text="L’offre part pour ${many(w.reach, tr('client'))} qui ${pl(w.reach) ? tr('acceptent') : tr('accepte')} vos messages.${w.reach >= 5 ? tr(' Environ un sur cinq ne recevra rien, pour mesurer le vrai résultat.') : ''}" data-yes="Oui, lancer" data-safe="1"><button class="yes">OUI</button>
<details><summary>Changer le cadeau ou lire le message</summary><label>Cadeau pour cette fois<input name="gift" required maxlength="40" value="${shop.gift}"></label><p class="soft">Exemple : ${sample}</p></details></form></section>`
  : html`<section class="ask calm"><h1>Rien à faire cette semaine</h1><p>${!w.open ? html`Votre offre est lancée depuis le ${dateOnly.format(w.last.at)}. ${unsent ? tr`${many(unsent, tr('message'))} à envoyer encore.` : ''} Prochaine question le ${dateOnly.format(w.last.at + 7 * 86_400_000)}.`
    : w.absent ? tr`${many(w.absent, tr('habitué absent'), tr('habitués absents'))}, mais aucun à contacter : ils n’acceptent pas les messages ou ont reçu une offre ce mois-ci.` : tr('Tous vos habitués sont venus récemment.')}</p></section>`}
<section><h2>Que voulez-vous faire ?</h2><div class="tiles">${tile('/owner/clients/nouveau', ADD, tr('Ajouter un client'), tr('Créer sa carte pour lui'))}${tile('/owner/clients', LIST, tr('Trouver un client'), tr('Voir ses tampons, les corriger'))}${tile('/owner/message', pic('/owner/message'), tr('Écrire un message'), tr('À un client ou à tous'))}${tile('/owner/anniversaires', pic('/owner/anniversaires'), tr('Demander les anniversaires'), tr('Et offrir un cadeau ce jour-là'))}${tile('/owner/actions', UNDO, tr('Annuler une erreur'), tr('Un tampon donné par erreur'))}${tile('/owner/notifications', pic('/owner/notifications'), tr('Notifications'), tell ? tr`${many(tell, tr('client'))} à prévenir` : tr('Prévenir les bons clients'))}</div></section>
<section id="chiffres"><div class="row"><h2>${tr(SPANS[today.span][1])}</h2><nav class="seg" aria-label="Période">${Object.entries(SPANS).map(([k, [t]]) => html`<a href="/owner?p=${k}#chiffres" ${k === today.span ? raw('aria-current="true"') : ''}>${tr(t)}</a>`)}</nav></div>${today.span === 'jour' ? '' : html`<p class="soft">Depuis le ${dayText(today.from)}</p>`}<div class="nums"><div><b>${today.visits}</b>${pl(today.visits) ? tr('clients venus') : tr('client venu')}</div><div><b>${today.menus}</b>${pl(today.menus) ? tr('menus tamponnés') : tr('menu tamponné')}</div><div><b>${today.cards}</b>${pl(today.cards) ? tr('nouvelles cartes') : tr('nouvelle carte')}</div><div><b>${today.rewards}</b>${pl(today.rewards) ? tr('cadeaux donnés') : tr('cadeau donné')}</div></div>
<a class="btn full" href="/owner/analyse">Voir l’analyse complète</a></section>
<section><div class="row"><h2>Dernières actions</h2><a class="btn" href="/owner/actions">Tout voir</a></div>${actions(last, '/owner')}</section>`);
export const actionsPage = (shop, { list, more, find, size }, note, err) => tabs(shop, '/owner', html`<a class="goback" href="/owner">Retour à l’accueil</a><h1>Dernières actions</h1><p class="soft">Une erreur ? Touchez « Annuler » : la carte du client est corrigée tout de suite.</p>${error(err)}${good(note)}
<form class="find" method="get" action="/owner/actions"><label>Prénom, téléphone ou numéro de carte<input name="q" type="search" value="${find}" maxlength="40"></label><button class="alt">Chercher</button></form>${find ? html`<p><a href="/owner/actions">Voir toutes les actions</a></p>` : ''}
${actions(list, `/owner/actions?${new URLSearchParams({ q: find, n: size })}`)}${more ? html`<a class="btn full" href="/owner/actions?${new URLSearchParams({ q: find, n: size + 100 })}">Voir plus d’actions</a>` : ''}`);

// ---- Analysis ----
export const GROUPS = {
  regular: ['Habitués', 'Venus au moins 2 jours, et récemment'],
  cooling: ['Viennent moins', 'Des habitués qu’on voit moins'],
  lost: ['Ne viennent plus', 'Des habitués absents depuis longtemps'],
  new: ['Pas encore habitués', 'Une seule visite, ou aucune'],
};
// Green with an up arrow: better than before. Red with a down arrow: less good. The sign and the words say it too.
const pill = (d, text) => html`<span class="pill ${d > 0 ? 'up' : d < 0 ? 'down' : ''}"><i aria-hidden="true">${d > 0 ? '▲' : d < 0 ? '▼' : '='}</i>${text}</span>`;
const PC = () => lang() === 'en' ? '%' : ' %';
const signed = (n, unit = '') => `${n > 0 ? '+' : '−'}${Math.abs(n)}${unit}`;
// Under 10 before, a percentage says nothing: show the difference. Under 3 %, nothing really changed: grey.
const delta = (a, p, key) => {
  if (!p) return html`<small>Pas encore de comparaison</small>`;
  const c = change(a[key], p[key]), d = c === null ? a[key] - p[key] : c;
  return html`${pill(c !== null && Math.abs(c) < 3 ? 0 : d, d === 0 ? tr('Comme avant') : signed(d, c === null ? '' : PC()))}<small>Avant : ${p[key]}</small>`;
};
export const niceMax = n => { if (n <= 4) return 4; const p = 10 ** Math.floor(Math.log10(n)); return [1, 1.2, 1.6, 2, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= n && k % 2 === 0) || Math.ceil(n / 2) * 2; };

// Bars with an axis, a number on hover or touch, and the same numbers as a table.
// more.average draws a line; more.peak writes the number on the highest bar.
export const barChart = (bars, label, every, more = {}) => {
  const top = Math.max(...bars.map(b => b.n)), max = niceMax(top), avg = bars.reduce((x, b) => x + b.n, 0) / bars.length, best = more.peak && top ? bars.findIndex(b => b.n === top) : -1;
  return html`${more.average && avg ? html`<p class="avgKey">Moyenne ${avg >= 10 ? Math.round(avg) : new Intl.NumberFormat(lang(), { maximumFractionDigits: 1 }).format(avg)}</p>` : ''}<div class="chart" style="--n:${bars.length}"><div class="axis" aria-hidden="true"><span>${max}</span><span>${max / 2}</span><span>0</span></div><div class="plot">${more.average && avg ? html`<span class="avg" aria-hidden="true" style="bottom:${avg / max * 100}%"></span>` : ''}${bars.map((b, i) => html`<button type="button" class="col" data-tip="${label(b)} : ${many(b.n, tr('passage'))}" aria-label="${label(b)} : ${many(b.n, tr('passage'))}"><i ${i === best ? raw(`data-top="${b.n}"`) : ''} style="height:${b.n / max * 100}%;--i:${i}"></i></button>`)}</div>
<div class="xs" aria-hidden="true">${bars.map((b, i) => html`<span>${(bars.length - 1 - i) % every === 0 ? shortDay.format(Date.parse(b.from) + 43_200_000) : ''}</span>`)}</div></div>
<div id="tip" role="status" hidden></div><details><summary>Voir les chiffres</summary><table><thead><tr><th>Date</th><th>Passages</th></tr></thead><tbody>${bars.map(b => html`<tr><td>${label(b)}</td><td>${b.n}</td></tr>`)}</tbody></table></details>`;
};

const SHOW = { visits: line('<path d="M4 19h16M7 19v-6M12 19V6M17 19v-9"/>'), people: line('<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2 .8 3 2.700 3 5.500"/>'), back: line('<path d="M12 20s-8-4.800-8-10.500A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.500C20 15.200 12 20 12 20z"/>'), cards: line('<path d="M3 7h18v11H3zM3 11h18M7 15h4"/>'), menus: line('<path d="M5 10a7 5 0 0114 0zM4 14h16M6 18h12"/>'), gift: line('<path d="M4 9h16v4H4zM6 13h12v7H6zM12 9v11M12 9c-4 0-5-5-2.500-5C11.500 4 12 7 12 9zM12 9c4 0 5-5 2.500-5C12.500 4 12 7 12 9z"/>') };
const TONES = { good: ['✓', 'Bonne nouvelle'], bad: ['!', 'À surveiller'], info: ['★', 'À savoir'] };
const kpi = (icon, label, value, extra) => html`<div class="kpi"><span class="pic">${icon}</span><span class="what">${label}</span><b>${value}</b>${extra}</div>`;
export const analysisPage = (shop, a, r) => {
  const hot = Math.max(1, ...a.heat.flat()), shown = SLOTS.map((_, i) => a.heat.some(row => row[i]));
  const all = Object.values(a.groups).reduce((x, y) => x + y, 0), rate = (x, n) => n ? Math.round(x / n * 100) : 0;
  const label = b => a.step === 1 ? dayText(b.from) : tr`Du ${dayText(b.from)} au ${dayText(b.to)}`;
  const every = a.bars.length > 14 ? 7 : a.bars.length > 7 ? 3 : 1, { cur, prev } = a;
  const up = prev ? change(cur.visits, prev.visits) ?? null : null, mood = up === null ? '' : up >= 5 ? 'up' : up <= -5 ? 'down' : 'flat';
  const now = rate(cur.back, cur.people), points = prev && prev.people >= 10 && cur.people >= 10 ? now - rate(prev.back, prev.people) : null;
  return tabs(shop, '/owner/analyse', html`<div class="stats"><div class="row"><h1>Analyse</h1><nav class="seg" aria-label="Période">${Object.entries(PERIODS).map(([d, t]) => html`<a href="/owner/analyse?j=${d}" ${+d === a.days ? raw('aria-current="true"') : ''}>${tr(t)}</a>`)}</nav></div>
${!cur.visits && !a.groups.regular ? html`<section class="ask calm"><h2>Vos chiffres arrivent bientôt</h2><p>L’analyse se remplit toute seule dès les premiers scans en caisse.</p></section>` : html`
<section class="hero ${mood}"><h2>${mood === 'up' ? tr('Bravo, ça monte !') : mood === 'down' ? tr('Un peu plus calme qu’avant') : mood === 'flat' ? tr('C’est stable') : tr('Voici vos passages')}</h2><div class="heroTop"><p class="count"><b>${cur.visits}</b> ${pl(cur.visits) ? tr('passages') : tr('passage')}</p>${prev ? html`<div class="versus">${delta(cur, prev, 'visits')}</div>` : ''}</div>
<h3>${a.step === 1 ? tr('Passages par jour') : tr('Passages par semaine')}</h3>${barChart(a.bars, label, every, { average: true, peak: true })}</section>
<div class="kpis">${kpi(SHOW.people, tr('Clients différents'), cur.people, delta(cur, prev, 'people'))}
${kpi(SHOW.back, tr('Étaient déjà venus'), `${now}${PC()}`, html`${points === null ? '' : pill(Math.abs(points) < 3 ? 0 : points, points ? tr`${signed(points)} point${Math.abs(points) > 1 ? 's' : ''}` : tr('Comme avant'))}<small>${cur.back} sur ${cur.people}</small>`)}
${kpi(SHOW.cards, tr('Nouvelles cartes'), cur.cards, delta(cur, prev, 'cards'))}
${kpi(SHOW.menus, tr('Menus avec la carte'), cur.menus, delta(cur, prev, 'menus'))}</div>
${a.notes.length ? html`<section><h2>À retenir</h2><ul class="news">${a.notes.map(n => html`<li class="t-${n.tone}"><i aria-hidden="true">${TONES[n.tone][0]}</i><span><b>${tr(TONES[n.tone][1])}</b>${n.text}${n.link ? html` <a href="${n.link}">${n.label}</a>` : ''}</span></li>`)}</ul></section>` : ''}
<section class="card"><h2>Où en sont vos clients ?</h2><p class="soft">${many(all, tr('carte'))} au total, situation d’aujourd’hui.</p>${all ? html`<div class="stack" aria-hidden="true">${Object.keys(GROUPS).map(k => a.groups[k] ? html`<i class="g-${k}" style="flex-grow:${a.groups[k]}"></i>` : '')}</div>` : ''}<div class="kinds">${Object.entries(GROUPS).map(([k, [t, d]]) => html`<a href="/owner/clients?g=${k}"><i class="g-${k}" aria-hidden="true"></i><span><b>${tr(t)}</b><small>${tr(d)}</small></span><em>${a.groups[k]}</em></a>`)}</div></section>
<section class="card"><h2>Est-ce que la carte rapporte ?</h2>${shop.price_cents ? html`<div class="money"><b>${euro(cur.menus * shop.price_cents)}</b><span>de ventes avec la carte, environ</span>${prev ? pill((d => d !== null && Math.abs(d) < 3 ? 0 : d ?? cur.menus - prev.menus)(change(cur.menus, prev.menus)), (d => d === 0 ? tr('Comme avant') : d === null ? `${signed(cur.menus - prev.menus)} ${tr('menus')}` : signed(d, PC()))(change(cur.menus, prev.menus) ?? (cur.menus === prev.menus ? 0 : null))) : ''}</div>` : ''}
<div class="given"><p><span class="pic">${SHOW.menus}</span><span><b>${cur.free}</b> ${pl(cur.free) ? tr('menus offerts') : tr('menu offert')}</span></p><p><span class="pic">${SHOW.gift}</span><span><b>${cur.gifts}</b> ${pl(cur.gifts) ? tr('petits cadeaux') : tr('petit cadeau')}</span></p></div>
<p class="soft">${shop.price_cents ? tr`Calcul : ${cur.menus} menus × ${money(shop.price_cents, 2)}. Une partie de ces clients serait venue sans la carte.` : html`<a href="/owner/reglages">Indiquez le prix moyen d’un menu</a> pour voir le montant des ventes.`}</p></section>
<section class="card"><h2>Quand viennent-ils ?</h2><p class="soft">Passages des ${a.span / 7} dernières semaines. Plus la case est foncée, plus il y a de monde.</p>
<div class="scroll"><table class="heat"><thead><tr><th>Jour</th>${SLOTS.map((x, i) => shown[i] ? html`<th>${tr(x)}<small>${tr(HOURS[i])}</small></th>` : '')}</tr></thead><tbody>${a.heat.map((row, d) => html`<tr><th scope="row">${tr(WEEK[d])[0].toUpperCase() + tr(WEEK[d]).slice(1)}</th>${row.map((n, i) => shown[i] ? html`<td class="h${n ? Math.ceil(n / hot * 4) : 0}">${n}</td>` : '')}</tr>`)}</tbody></table></div></section>
<section class="card"><h2>Est-ce que vos offres font revenir ?</h2>${r.n ? html`<p class="soft">Toutes vos offres depuis le début. Retour compté dans les ${RETURN_DAYS} jours.</p><div class="bars"><div><span><b>Avec un message</b> <em>${rate(r.back, r.n)} %</em><small>${r.back} revenu${s(r.back)} sur ${r.n}</small></span><i><u style="width:${rate(r.back, r.n)}%"></u></i></div>${r.hn ? html`<div class="grey"><span><b>Sans message</b> <em>${rate(r.hback, r.hn)} %</em><small>${r.hback} revenu${s(r.hback)} sur ${r.hn}</small></span><i><u style="width:${rate(r.hback, r.hn)}%"></u></i></div>` : ''}</div>
<p>${r.extra === null ? tr('C’est encore trop tôt pour conclure : il faut au moins 10 clients sans message pour comparer.') : tr`Environ ${many(r.extra, tr('client revenu'), tr('clients revenus'))} grâce à vos messages${shop.price_cents && r.extra ? tr`, soit au moins ${euro(r.extra * shop.price_cents)} de ventes en plus` : ''}.`}</p>` : html`<p class="soft">Aucune offre envoyée pour l’instant. Répondez OUI sur l’accueil quand on vous le propose.</p>`}</section>`}</div>`, { scripts: ['/public/owner.js'] });
};

export const clientsPage = (shop, { list, total, find, g, counts, note }) => tabs(shop, '/owner/clients', html`<div class="row"><h1>Clients</h1><a class="btn" href="/owner/clients/nouveau">Ajouter un client</a></div>${good(note)}<form class="find" method="get"><label>Prénom, téléphone ou numéro de carte<input name="q" type="search" value="${find}" maxlength="40"></label><button class="alt">Chercher</button></form>
<nav class="chips" aria-label="Groupes"><a href="/owner/clients" ${!g ? raw('aria-current="true"') : ''}>Tous <b>${Object.values(counts).reduce((x, y) => x + y, 0)}</b></a>${Object.entries(GROUPS).map(([k, [t]]) => html`<a href="/owner/clients?g=${k}" ${g === k ? raw('aria-current="true"') : ''}>${tr(t)} <b>${counts[k]}</b></a>`)}</nav>
${g ? html`<p class="soft">${tr(GROUPS[g][1])}.</p>` : ''}${list.length ? html`<ul class="people">${list.map(c => html`<li><a href="/owner/clients/${c.id}"><span><b>${c.first}</b><small>${c.last_visit ? tr`Venu le ${dateOnly.format(c.last_visit)} · ${many(c.visits, tr('visite'))}` : tr('Pas encore venu')}</small></span><span class="st">${c.stamps}<small>tampon${s(c.stamps)}</small></span></a></li>`)}</ul>` : html`<p>Aucun client ici.</p>`}
${total > list.length ? html`<p class="soft">Les ${list.length} plus récents sur ${total}. Utilisez la recherche pour trouver les autres.</p>` : ''}<a class="btn full" href="/owner/clients.csv">Télécharger toute la liste (Excel)</a>`);
export const clientPage = (shop, c, list, note, err) => tabs(shop, '/owner/clients', html`<a class="goback" href="/owner/clients">Retour aux clients</a><h1>${c.first}</h1>${error(err)}${good(note)}
${c.opened_at ? '' : html`<section class="ask calm"><h2>Carte pas encore ouverte</h2><p>${c.first} n’a pas encore sa carte sur son téléphone.</p><a class="btn full dark" href="/owner/clients/${c.id}/carte">Montrer le QR code</a></section>`}
<div class="nums"><div><b>${c.stamps}</b>tampon${s(c.stamps)}</div><div><b>${c.visits}</b>visite${s(c.visits)}</div></div>
<div><p class="kv"><span>Groupe</span><b>${tr(GROUPS[c.group][0])}</b></p><p class="kv"><span>Téléphone</span><b>${phoneText(c.phone)}</b></p><p class="kv"><span>Numéro de carte</span><b>${c.code}</b></p><p class="kv"><span>Client depuis</span><b>${dateOnly.format(c.created_at)}</b></p>${c.bday ? html`<p class="kv"><span>Anniversaire</span><b>${bdayText(c.bday)}</b></p>` : ''}<p class="kv"><span>Accepte les offres</span><b>${c.consent_at ? tr('Oui') : tr('Non')}</b></p><p class="kv"><span>Notifications sur son téléphone</span><b>${c.push ? tr('Activées') : tr('Non')}</b></p></div>
<div class="row2">${agrees(c) ? html`<a class="btn" href="/owner/message?client=${c.id}">Écrire à ${c.first}</a>` : html`<p class="soft">${c.first} n’a pas accepté les messages.</p>`}<a class="btn" data-u="call" href="tel:${c.phone}">Appeler</a></div>
<section><h2>Que voulez-vous faire ?</h2><div class="manage"><details><summary>${shop.bday_gift ? tr('Modifier le prénom, le téléphone ou l’anniversaire') : tr('Modifier le prénom ou le téléphone')}</summary><form method="post">${fields(c, shop)}<button class="go">Enregistrer</button></form></details>
<details><summary>Ajouter ou retirer des tampons</summary><form method="post" action="/owner/clients/${c.id}/tampons"><div class="two"><label>Action<select name="way"><option value="add">Ajouter</option><option value="remove">Retirer</option></select></label><label>Nombre<input name="qty" type="number" min="1" max="9" value="1" required></label></div><label>Raison<input name="note" required maxlength="80" placeholder="Oubli en caisse"></label><button class="go">Corriger</button></form></details>
${c.opened_at ? html`<form method="post" action="/owner/clients/${c.id}/telephone" data-confirm="Mettre la carte sur un téléphone ?" data-text="Le client scannera un code. Sa carte ne marchera plus sur son ancien téléphone." data-yes="Afficher le code" data-safe="1"><button class="rowbtn">Mettre la carte sur un téléphone</button></form>` : ''}
<form method="post" action="/owner/clients/${c.id}/supprimer" data-confirm="Supprimer ${c.first} ?" data-text="Sa carte, ${many(c.stamps, tr('tampon'))} et son numéro seront effacés. C’est définitif." data-yes="Supprimer">${sure}<button class="rowbtn red">Supprimer ce client</button></form></div></section>
<section><h2>Historique</h2>${actions(list, `/owner/clients/${c.id}`, true)}</section>`);

const fields = (x, shop) => html`<label>Prénom<input name="first" required maxlength="30" autocomplete="off" value="${x.first || ''}"></label>${phoneField(x.phone, shop.country, { chosen: x.phone_cc })}
${shop.bday_gift || x.bday ? html`<fieldset><legend>Anniversaire (facultatif)</legend>${dayMonth(x.bday || '')}</fieldset>` : ''}
<label class="check"><input type="checkbox" name="consent" value="1" ${x.consent_at || x.consent ? raw('checked') : ''}><span>Le client a dit oui pour recevoir les offres de ${shop.name} par message. Ne cochez pas sans son accord.</span></label>`;
export const newClientPage = (shop, x = {}, err) => tabs(shop, '/owner/clients', html`<a class="goback" href="/owner/clients">Retour aux clients</a><h1>Ajouter un client</h1><p class="soft">Utile pour quelqu’un qui n’arrive pas à scanner. Il reçoit son premier tampon.</p>${error(err)}<form method="post" class="box">${fields(x, shop)}<button class="go">Créer la carte</button></form>`);
export const newCardPage = (shop, c, qr, onlyPc) => tabs(shop, '/owner/clients', html`<h1>La carte de ${c.first} est prête</h1>
<div id="wait" class="handover" data-url="/owner/clients/${c.id}/carte/etat">${onlyPc ? html`<p class="err">Test : un téléphone ne peut pas ouvrir cette adresse. Fermez la fenêtre noire et lancez start-online.cmd.</p>` : ''}<p class="lead">${c.first} scanne ce code avec l’appareil photo de son téléphone. Sa carte s’ouvre toute seule, sans inscription.</p><div class="qr big">${qr}</div><p class="soft" role="status">En attente du scan…</p><a class="btn full" href="/owner/clients/${c.id}">Plus tard</a><p class="soft">Vous pourrez montrer ce code plus tard, depuis la fiche de ${c.first}.</p></div>
<div id="done" class="handover" role="status" hidden><p class="good">C’est fait ! ${c.first} a sa carte sur son téléphone.</p><a class="btn full dark" href="/owner/clients/nouveau">Ajouter un autre client</a><a class="btn full" href="/owner/clients/${c.id}">Voir la fiche de ${c.first}</a></div>`, { scripts: ['/public/handover.js'] });
export const phoneCardPage = (shop, c, qr) => tabs(shop, '/owner/clients', html`<a class="goback" href="/owner/clients/${c.id}">Retour à ${c.first}</a><h1>Mettre la carte sur le téléphone</h1><p>${c.first} scanne ce code avec l’appareil photo. Il marche une seule fois, pendant 10 minutes.</p><div class="qr big">${qr}</div>`);
export const noticePage = (shop, { n, people, refused, list, req, night, note, err, f }) => {
  const who = Object.hasOwn(WHO, f.who || '') ? f.who : 'pick', ids = new Set([f.ids || []].flat().map(Number));
  return tabs(shop, '/owner', html`<a class="goback" href="/owner">Retour à l’accueil</a><h1>Écrire à vos clients</h1>${error(err)}${good(note)}${refused ? html`<p class="soft">Non comptés : ${many(refused, tr('client'))} sans accord pour les messages.</p>` : ''}
${n.all ? html`<form method="post" action="/owner/message" id="notice" class="box" data-n="${JSON.stringify(n)}" data-confirm="Envoyer à {count} ?" data-text="« {full} »${night ? tr(' Il est tard : les téléphones peuvent sonner.') : ''}" data-yes="Envoyer" data-safe="1"><input type="hidden" name="req" value="${req}">
<label>1. À qui ?<select name="who">${Object.entries(WHO).map(([k, t]) => html`<option value="${k}" ${k === who ? raw('selected') : ''}>${tr(t)}${k === 'pick' ? '' : ` (${n[k]})`}</option>`)}</select></label>
<div id="people"><label>Chercher<input id="find" type="search" placeholder="Prénom ou téléphone" maxlength="40" autocomplete="off"></label>
<label class="every" hidden><input type="checkbox"><b>Tout sélectionner</b></label>
<ul class="pick" aria-label="Clients">${[...people].sort((a, b) => ids.has(b.id) - ids.has(a.id)).map(c => html`<li data-name="${c.first}" data-num="${c.phone} ${c.code}"><label><input type="checkbox" name="ids" value="${c.id}" data-first="${c.first}" ${ids.has(c.id) ? raw('checked') : ''}><span><b>${c.first}</b><small>${phoneText(c.phone)}${c.push ? tr(' · notifications activées') : ''}</small></span></label></li>`)}</ul><p id="none" class="soft" hidden>Aucun client trouvé.</p></div>
<div class="field"><label for="msg">2. Votre message</label><div class="write"><div id="hi" class="hi" data-hi="${tr('Bonjour {prénom} !')}" data-more="${tr('Chaque client lit son propre prénom.')}" hidden></div><textarea id="msg" name="text" rows="3" maxlength="${MAX_TEXT}" required placeholder="Ce soir, une boisson offerte avec chaque menu !">${f.text || ''}</textarea></div></div>
<label class="check hello"><input type="checkbox" name="hello" value="1" ${f.text === undefined || f.hello ? raw('checked') : ''}><span>Dire bonjour avec le prénom de chaque client</span></label>
<p class="soft">Encore <span id="left">${MAX_TEXT}</span> caractères.</p>
<div id="ideas" data-u="idea" class="ideas" hidden><button type="button" class="alt" data-text="Ce soir, une boisson offerte avec chaque menu !">Boisson offerte</button><button type="button" class="alt" data-text="Nouveau au menu cette semaine : venez goûter !">Nouveau plat</button><button type="button" class="alt" data-text="Nous serons fermés demain. À très vite !">Fermeture</button></div>
<h2>3. Le client verra ceci</h2>
<div class="notif" aria-label="Aperçu"><img src="${iconOf(shop.color)}" alt="" width="40" height="40"><span><b>${shop.name}</b><span id="pText">Votre message</span></span><small>maintenant</small></div>
<p id="each" class="soft" hidden>Chaque client lit son propre prénom.</p>
<output name="count" hidden>ces clients</output><output name="full" hidden></output>${sure}<button id="send" class="go">Envoyer</button></form>
<p class="soft">Le message reste ${SHOWN_DAYS} jours sur la carte du client. Il arrive aussi en notification s’il les a activées. Le client peut lire, mais pas répondre.</p>`
  : html`<section class="ask calm"><h2>Aucun client pour l’instant</h2><p>Vos clients apparaissent ici quand ils ont une carte et acceptent vos messages.</p></section>`}
${list.length ? html`<section><h2>Messages envoyés</h2><ul class="log">${list.map(x => html`<li><span>${x.text.replace(/\{(pr[ée]nom|name)\}/gi, tr('(prénom)'))}<small>${x.names || tr(caseOf(x.who)?.title || WHO[x.who] || '') || tr('Un seul client')} · ${when.format(x.at)} · ${many(x.total, tr('client'))}, ${many(x.sent, tr('notification'))}</small></span></li>`)}</ul></section>` : ''}`, { scripts: ['/public/notice.js'] });
};
// One drop-down per case: who, the ready message, and "send by itself".
export const casesPage = (shop, { list, req, open, night, note, err, f }) => tabs(shop, '/owner', html`<a class="goback" href="/owner">Retour à l’accueil</a><h1>Notifications</h1><p class="soft">Choisissez un cas. Les bons clients sont déjà trouvés et le message est prêt.</p>${error(err)}${good(note)}
<div class="cases">${list.map(k => { const n = k.people.length, mine = open === k.key && f, text = mine ? f.text || '' : k.text, hello = mine ? f.hello : k.hello, ids = mine && f.ids ? new Set([f.ids].flat().map(Number)) : null, ready = k.people.filter(c => c.push).length; return html`<details class="case" id="${k.key}" ${open === k.key ? raw('open') : ''}><summary><span class="num ${n ? '' : 'zero'}">${n}</span><span class="t"><b>${tr(k.title)}</b><small>${tr(k.info)}</small>${k.auto && !k.alone || k.alone ? html`<em class="tag a-on">Part tout seul</em>` : ''}</span></summary>
<form method="post" action="/owner/notifications/${k.key}" class="caseForm" data-auto="auto-${k.key}" data-hi="${tr('Bonjour {prénom} !')}" data-confirm="Envoyer à {count} ?" data-text="« {full} »${night ? tr(' Il est tard : les téléphones peuvent sonner.') : ''}" data-yes="Envoyer" data-safe="1"><input type="hidden" name="req" value="${req}-${k.key}">
${n ? html`<fieldset><legend>${many(n, tr('client'))}</legend><label class="every" hidden><input type="checkbox"><b>Tout sélectionner</b></label><div class="tapNames">${k.people.map(c => html`<label><input type="checkbox" name="ids" value="${c.id}" data-first="${c.first}" ${!ids || ids.has(c.id) ? raw('checked') : ''}><span>${c.first}</span></label>`)}</div><p class="soft">Touchez un prénom pour l’enlever. Notifications activées : ${ready} sur ${n}. Les autres liront le message sur leur carte.</p></fieldset>`
    : html`<p>${k.done ? tr('Tous ces clients ont déjà reçu un message.') : tr('Personne pour l’instant.')}</p>`}${k.refused ? html`<p class="soft">Non comptés : ${many(k.refused, tr('client'))} sans accord pour les messages.</p>` : ''}${k.key === 'birthday' ? html`<p><a href="/owner/anniversaires">${shop.bday_gift ? tr('Le cadeau d’anniversaire part déjà tout seul. Voir les anniversaires') : tr('Demander leur date d’anniversaire aux clients')}</a></p>` : ''}
<label>Message<textarea name="text" rows="3" maxlength="${MAX_TEXT}" required>${text}</textarea></label><label class="check hello"><input type="checkbox" name="hello" value="1" ${hello ? raw('checked') : ''}><span>Dire bonjour avec le prénom de chaque client</span></label>
<div class="notif" aria-label="Aperçu"><img src="${iconOf(shop.color)}" alt="" width="40" height="40"><span><b>${shop.name}</b><span class="seen">${text}</span></span><small>maintenant</small></div>
${n ? html`<output name="count" hidden>${many(n, tr('client'))}</output><output name="full" hidden>${text}</output>${sure}<button class="go">Envoyer à ${many(n, tr('client'))}</button>` : ''}</form>
${k.alone ? '' : html`<form method="post" action="/owner/notifications/${k.key}/auto" id="auto-${k.key}" class="auto" data-confirm="${k.auto ? '' : tr('Envoyer ce message tout seul ?')}" data-text="${tr('Chaque jour à partir de 11 h, heure de Paris, les clients trouvés reçoivent ce message. Vous pouvez arrêter quand vous voulez.')}" data-yes="Oui, activer" data-safe="1"><input type="hidden" name="text" value="${k.text}"><input type="hidden" name="hello" value="${k.hello ? 1 : ''}"><input type="hidden" name="on" value="${k.auto ? '' : 1}"><span><b>Envoyer tout seul</b><small>${k.auto ? tr`Activé. Le même client ne le reçoit pas avant ${k.again} jours.` : tr('Chaque jour, sans rien toucher')}</small></span><button class="switch ${k.auto ? 'on' : ''}" aria-label="${k.auto ? tr('Arrêter l’envoi tout seul') : tr('Activer l’envoi tout seul')}"><i></i></button>${k.auto ? html`<button class="alt" name="on" value="1">Garder ce message pour les prochains envois</button>` : ''}</form>`}</details>`; })}</div>
<div class="row2"><a class="btn" href="/owner/message">Écrire un autre message</a><a class="btn" href="/owner/offres">Voir vos offres</a></div>
<p class="soft">Pour ne pas déranger, un client reçoit au plus un message de cette page tous les 3 jours.</p>`, { scripts: ['/public/cases.js'] });
export const birthdayPage = (shop, b, note, err) => {
  const gift = shop.bday_gift || shop.gift, on = !!shop.bday_gift, people = many(b.free, tr('client'));
  const card = (c, day) => html`<li><a href="/owner/clients/${c.id}"><span><b>${c.first}</b><small>${day}</small></span></a></li>`;
  return tabs(shop, '/owner', html`<a class="goback" href="/owner">Retour à l’accueil</a><h1>Anniversaires</h1>${error(err)}${good(note)}
${on ? html`<div class="nums"><div><b>${b.known}</b>${pl(b.known) ? tr('dates connues') : tr('date connue')}</div><div><b>${b.without}</b>${pl(b.without) ? tr('clients sans date') : tr('client sans date')}</div></div>` : ''}
${b.free ? html`<form method="post" action="/owner/anniversaires/demander" class="box" data-confirm="Demander à ${people} ?" data-text="Cadeau le jour de l’anniversaire : {gift}.${awake() ? '' : tr(' Il est tard : les téléphones peuvent sonner.')}" data-yes="Oui, demander" data-safe="1"><h2>Demander leur date aux clients</h2>${on ? html`<input type="hidden" name="gift" value="${gift}">` : html`<label>Quel cadeau leur offrir ce jour-là ?<input name="gift" required maxlength="40" value="${gift}"></label>`}
<p>Le client reçoit ceci, puis il choisit son jour et son mois sur sa carte :</p><div class="notif" aria-label="Aperçu"><img src="${iconOf(shop.color)}" alt="" width="40" height="40"><span><b>${shop.name}</b><span>${askBody('Sarah', shop.name, gift)}</span></span><small>maintenant</small></div>${sure}<button class="go">Demander à ${people}</button></form>`
  : b.without ? html`<section class="ask calm"><h2>C’est demandé</h2><p>${tr`${many(b.without, tr('client'))} ${pl(b.without) ? tr('n’ont') : tr('n’a')} pas encore répondu. Vous pourrez redemander ${ASK_AGAIN} jours après la dernière demande.`}</p></section>`
  : b.known ? html`<section class="ask calm"><h2>Vous avez toutes les dates</h2><p>Les nouveaux clients peuvent aussi donner leur date sur leur carte.</p></section>` : html`<section class="ask calm"><h2>Aucun client pour l’instant</h2><p>Vos clients apparaissent ici dès qu’ils créent leur carte.</p></section>`}
${on ? html`<form method="post" action="/owner/anniversaires" class="box"><h2>Cadeau d’anniversaire</h2><label>Cadeau<small>Offert avec un menu. Laissez vide pour arrêter.</small><input name="gift" maxlength="40" value="${gift}"></label><button class="alt">Enregistrer</button></form>` : ''}
${b.now.length ? html`<section><h2>Cadeau à donner maintenant</h2><ul class="people">${b.now.map(c => card(c, tr`Anniversaire le ${bdayText(c.bday)}`))}</ul></section>` : ''}
${b.soon.length ? html`<section><h2>Dans les 30 prochains jours</h2><ul class="people">${b.soon.map(c => card(c, `${dayText(c.next.day)}${c.next.counts ? '' : tr(' · date donnée trop tard, cadeau l’an prochain')}`))}</ul></section>` : ''}
<section class="box"><h2>Comment ça marche ?</h2><ol class="steps"><li>Le client donne son jour et son mois, une seule fois.</li><li>Le jour de son anniversaire, il reçoit un message et le cadeau apparaît sur sa carte.</li><li>En caisse, touchez « Anniversaire : donner ». Le cadeau reste ${LASTS} jours, une fois par an.</li></ol><p class="soft">Contre la triche, la date doit être donnée au moins ${BEFORE} jours avant. Pour un client que vous connaissez, entrez-la vous-même dans sa fiche : elle compte tout de suite.</p></section>`);
};
export const offersPage = (shop, list, w, note, err) => tabs(shop, '/owner', html`<a class="goback" href="/owner">Retour à l’accueil</a><h1>Vos offres</h1>${error(err)}${good(note)}${w.open && w.reach ? html`<a class="btn full" href="/owner">Lancer l’offre de la semaine</a>` : ''}
${list.length ? html`<ul class="people">${list.map(k => html`<li class="offre"><p><b>${k.gift}</b><small>Lancée le ${dateOnly.format(k.at)}</small></p><p class="kv"><span>Messages envoyés</span><b>${k.sent} sur ${k.total}</b></p><p class="kv"><span>Clients revenus</span><b>${k.back}</b></p><p class="kv"><span>Cadeaux utilisés</span><b>${k.used}</b></p>
${k.left && k.at > Date.now() - RETURN_DAYS * 86_400_000 ? html`<form method="post" action="/owner/offres/${k.id}/arreter" data-confirm="${k.sent || k.used ? tr('Arrêter l’envoi ?') : tr('Supprimer cette offre ?')}" data-text="${k.sent || k.used ? tr`${many(k.left, tr('message'))} ne ${pl(k.left) ? tr('partiront') : tr('partira')} pas. Les clients déjà contactés gardent leur offre.` : tr('Aucun message n’est parti. L’offre disparaîtra des cartes.')}" data-yes="${k.sent || k.used ? tr('Arrêter') : tr('Supprimer')}">${sure}<button class="danger">${k.sent || k.used ? tr('Arrêter l’envoi') : tr('Supprimer cette offre')}</button></form>` : ''}</li>`)}</ul>` : html`<p class="soft">Aucune offre pour l’instant.</p>`}`);
export const giftsPage = (shop, list, note, err) => tabs(shop, '/owner/reglages', html`<a class="goback" href="/owner/reglages">Retour aux réglages</a><h1>Cadeaux de la carte</h1><p class="soft">${MAX_GIFTS} petits cadeaux au maximum, puis le grand au ${MENU_AT}e tampon.</p>${error(err)}${good(note)}
${list.map(r => html`<section class="box"><form method="post" action="/owner/cadeaux/${r.id}" class="gform"><label>Tampon<input name="at" type="number" min="2" max="9" required value="${r.at}"></label><label>Cadeau<input name="name" required maxlength="40" value="${r.name}"></label><button class="alt">Enregistrer</button></form>
<form method="post" action="/owner/cadeaux/${r.id}/supprimer" data-confirm="Supprimer ${r.name} ?" data-text="Ce cadeau disparaîtra de toutes les cartes. Les clients qui l’attendent ne le recevront plus." data-yes="Supprimer">${sure}<button class="danger">Supprimer ce cadeau</button></form></section>`)}
<section class="box"><form method="post" action="/owner/cadeaux/menu" class="gform"><label>Tampon<input value="${MENU_AT}" disabled></label><label>Grand cadeau : menu offert<input name="menu" required maxlength="40" value="${shop.menu}"></label><button class="alt">Enregistrer</button></form></section>
${list.length < MAX_GIFTS ? html`<section><h2>Ajouter un cadeau</h2><form method="post" action="/owner/cadeaux" class="gform"><label>Tampon<input name="at" type="number" min="2" max="9" required placeholder="3"></label><label>Cadeau<input name="name" required maxlength="40" placeholder="un dessert"></label><button class="go">Ajouter</button></form></section>` : ''}`);

export const teamPage = (shop, staff, { created, note, err, url, qr }) => tabs(shop, '/owner/equipe', html`<h1>Équipe</h1>${error(err)}${good(note)}
${created ? html`<div class="good" role="status"><p>Code de ${created.login} :</p><p class="huge">${created.pin}</p><p>Notez-le maintenant. Il ne sera plus affiché.</p></div>` : ''}
<section class="box"><h2>Ouvrir la caisse</h2><p>1. Scannez ce code avec le téléphone de l’employé.</p><div class="qr">${qr}</div><p>2. L’employé entre son prénom et son code.</p><p class="soft">Ou tapez cette adresse :</p><p class="url">${url}</p><a class="btn full" href="/staff/${shop.slug}">Ouvrir la caisse sur cet appareil</a></section>
<ul class="people">${staff.map(u => html`<li class="${u.active ? '' : 'off'}"><details><summary><span><b>${u.login}</b><small>${u.active ? tr`${many(u.today, tr('tampon'))} aujourd’hui · ${u.week} en 7 jours${u.manual ? tr` · ${u.manual} sans scan` : ''}` : tr('Accès bloqué')}</small></span></summary><form class="find" method="post" action="/owner/equipe/nom"><input type="hidden" name="id" value="${u.id}"><label>Prénom<input name="login" required maxlength="30" autocomplete="off" value="${u.login}"></label><button class="alt">Renommer</button></form><div class="row2"><form method="post" action="/owner/equipe/code" data-confirm="Donner un nouveau code à ${u.login} ?" data-text="L’ancien code ne marchera plus et ${u.login} devra se reconnecter." data-yes="Nouveau code" data-safe="1"><input type="hidden" name="id" value="${u.id}"><button class="alt">Donner un nouveau code</button></form><form method="post" action="/owner/equipe/actif" ${u.active ? html`data-confirm="Bloquer l’accès de ${u.login} ?" data-text="${u.login} ne pourra plus ajouter de tampons. Vous pourrez réactiver l’accès plus tard." data-yes="Bloquer"` : ''}><input type="hidden" name="id" value="${u.id}"><button class="alt">${u.active ? tr('Bloquer l’accès') : tr('Réactiver')}</button></form></div><form method="post" action="/owner/equipe/supprimer" data-confirm="Supprimer ${u.login} ?" data-text="Ses tampons restent dans l’historique, mais sans son nom. Pour garder son nom, bloquez plutôt l’accès." data-yes="Supprimer"><input type="hidden" name="id" value="${u.id}">${sure}<button class="danger">Supprimer</button></form></details></li>`)}</ul>
<p class="soft">« Sans scan » : tampons ajoutés en tapant le numéro de carte. Beaucoup de tampons sans scan méritent une question.</p>
<section><h2>Ajouter un employé</h2><form class="find" method="post" action="/owner/equipe"><label>Prénom<input name="login" required maxlength="30" autocomplete="off"></label><button class="go">Ajouter</button></form></section>`);

export const settingsPage = (shop, { note, err }) => tabs(shop, '/owner/reglages', html`<div class="row"><h1>Réglages</h1><p>Votre compte : <span class="tag a-${shop.access}">${tr(ACCESS[shop.access])}</span></p></div>${error(err)}${good(note)}
<div class="tiles">${tile('/owner/cadeaux', pic('/owner/cadeaux'), tr('Cadeaux de la carte'), tr('Ce que les clients gagnent'))}${tile('/owner/affiche', pic('/owner/affiche'), tr('Affiche du comptoir'), tr('Le code à poser au comptoir'))}${tile('/owner/avis', pic('/owner/avis'), tr('Avis Google'), tr('Inviter les clients à donner un avis'))}</div>
<section class="box">${textSize()}</section>
<form method="post"><section class="box"><h2>Votre carte</h2><label>Nom du restaurant<input name="name" required maxlength="40" value="${shop.name}"></label>
<label>Cadeau proposé pour faire revenir un absent<input name="gift" required maxlength="40" value="${shop.gift}"></label>
<label>Pays du restaurant<small>Le premier choix pour les numéros de téléphone</small><select name="country">${countries().map(c => html`<option value="${c.cc}" ${c.cc === shop.country ? raw('selected') : ''}>${c.name} (+${c.dial})</option>`)}</select></label>
<fieldset><legend>Couleur</legend><div class="sw">${Object.entries(COLORS).map(([v, t]) => html`<label style="--c:${v}"><input type="radio" name="color" value="${v}" ${v === shop.color ? raw('checked') : ''}><span>${tr(t)}</span></label>`)}</div></fieldset></section>
<section class="box"><h2>Pour l’analyse</h2><label>Prix moyen d’un menu, en euros (facultatif)<small>Pour voir vos ventes avec la carte</small><input name="price" inputmode="decimal" maxlength="7" placeholder="12,50" value="${shop.price_cents ? (shop.price_cents / 100).toFixed(2).replace('.', ',') : ''}"></label><label>Un client est absent après combien de jours ?<small>Nous vous proposons alors de le faire revenir</small><input name="absent_days" type="number" min="7" max="180" required value="${shop.absent_days}"></label></section>
<section class="box"><h2>Contre la triche</h2><label>Minutes à attendre entre deux tampons<small>Un client ne peut pas être tamponné deux fois de suite</small><input name="cooldown_min" type="number" min="1" max="1440" required value="${shop.cooldown_min}"></label>
<label>Tampons par employé et par jour, au maximum<small>Au-delà, la caisse refuse et vous êtes prévenu</small><input name="daily_limit" type="number" min="1" max="2000" required value="${shop.daily_limit}"></label></section><button class="go">Enregistrer</button></form>
<details><summary>Changer le mot de passe</summary><form method="post" action="/owner/motdepasse"><label>Mot de passe actuel<input name="old" type="password" required autocomplete="current-password"></label><label>Nouveau mot de passe (10 caractères ou plus)<input name="new" type="password" minlength="10" maxlength="100" required autocomplete="new-password"></label><button class="alt">Changer</button></form></details>
${logout('owner', tr('Il faudra votre e-mail et votre mot de passe pour revenir.'))}`);

export const reviewPage = (shop, st, note, err, f = { url: shop.review_url, after: shop.review_after }) => tabs(shop, '/owner/reglages', html`<a class="goback" href="/owner/reglages">Retour aux réglages</a><h1>Avis Google</h1>${error(err)}${good(note)}
<p>Après quelques visites, la carte invite le client à donner son avis sur Google. Une seule fois, 2 heures après son passage.</p>
${st.asked ? html`<div class="nums"><div><b>${st.asked}</b>${pl(st.asked) ? tr('clients invités') : tr('client invité')}</div><div><b>${st.opened}</b>${pl(st.opened) ? tr('ont ouvert Google') : tr('a ouvert Google')}</div></div>` : ''}
<form method="post" class="box"><label>Lien pour laisser un avis<input name="url" type="text" inputmode="url" maxlength="500" placeholder="https://g.page/r/…/review" value="${f.url || ''}"></label>
<label>Inviter après combien de visites ?<input name="after" type="number" min="1" max="20" required value="${f.after}"></label><button class="go">Enregistrer</button></form>
${shop.review_url ? html`<p><a href="${shop.review_url}" target="_blank" rel="noopener">Tester le lien</a>. Videz le lien pour arrêter les invitations.</p>` : ''}
<details ${shop.review_url ? '' : raw('open')}><summary>Où trouver le lien ?</summary><ol class="steps"><li>Sur Google, ouvrez la fiche de votre restaurant avec votre compte.</li><li>Touchez « Lire les avis », puis « Obtenir plus d’avis ».</li><li>Copiez le lien et collez-le ici.</li></ol></details>
<p class="soft">Règles de Google : n’offrez rien contre un avis, et ne demandez pas seulement aux clients contents. C’est pourquoi l’invitation part à tous les clients, sans cadeau.</p>`);

export const posterPage = (shop, qr, url, local) => tabs(shop, '/owner/reglages', html`<a class="goback noprint" href="/owner/reglages">Retour aux réglages</a>${local ? html`<p class="err noprint">Adresse de test : elle marche seulement chez vous. Réglez BASE_URL avant d’imprimer.</p>` : ''}<h1 class="noprint">Affiche du comptoir</h1><p class="noprint">Imprimez-la et posez-la sur le comptoir. Les clients scannent le code pour créer leur carte.</p><button id="print" data-u="print" class="go noprint" type="button" hidden>Imprimer l’affiche</button>
<section class="poster"><h1>${shop.name}</h1><p>Scannez et recevez votre premier tampon</p><div class="qr">${qr}</div><p>${rewardsOf(shop).map(r => html`Au ${r.at}e : <b>${r.name}</b><br>`)}Au ${MENU_AT}e : <b>${shop.menu} offert</b></p><small>${url}</small></section>`);

// ---- Phone test mode ----
export const phonePage = (shops, online, number) => page('Phone test', html`<main class="wide"><h1>Test with your phone</h1>
<p>${online ? 'Scan the code with the phone’s camera. Any connection works, Wi-Fi or mobile data.' + (process.env.HIDDEN ? ' But this Wi-Fi hides the address: turn Wi-Fi OFF on the phone and use mobile data.' : '') : html`Connect your phone to the <b>same Wi-Fi</b> as this PC, then scan the code with the phone’s camera. Notifications do not work in this mode: use <b>start-online.cmd</b> for them.`}</p>
${online ? html`<section class="ask calm"><h2>Try the notifications</h2><ol><li>Phone: scan the code below and create a new card, with this test number: <b>${number}</b></li><li>Android: touch “Get notifications” (« Recevoir les notifications ») and accept. iPhone: follow the 3 steps on the card, open it from its new icon, then touch the button.</li><li>PC: open the test page, touch “Send a test” (« Envoyer un test ») and lock the phone. The notification appears on the lock screen.</li></ol><a class="btn full" target="_blank" href="/admin/notifications">Open the notification test page</a><p>This address is temporary and changes at each start. Then you need a new card on the phone. Do not print it and do not use it for real customers.</p></section>` : ''}
${shops.length ? '' : html`<p class="err">There is no restaurant yet. Close the black window, run <b>npm run demo</b>, then start again.</p>`}
${shops.map(s => html`<section class="ask"><h2>${s.name}</h2><div class="qr">${s.qr}</div><p>Or type this on the phone: <b>${s.url}</b></p>
<div class="row"><a class="btn" target="_blank" href="/staff/${s.slug}">Open the till on this PC</a><a class="btn" target="_blank" href="/owner">Open the owner page</a><a class="btn" target="_blank" href="/admin">Open your admin page</a></div></section>`)}
<section><h2>Try this</h2><ol><li>Phone: scan the code and create your card.</li><li>PC: open the till, log in as the employee, and open the camera.</li><li>Hold the phone’s card in front of the PC webcam, then add a stamp.</li><li>Watch the stamp appear on the phone within 3 seconds.</li><li>PC: open the owner page and press OUI (YES).</li></ol><p>No webcam? Type the 6-digit card number shown on the phone.</p></section>
${online ? '' : html`<section><h2>The phone does not open the page?</h2><ul><li>If Windows asks about Node.js, allow it on <b>private networks</b>.</li><li>In Windows Wi-Fi settings, set your home network to <b>Private</b>.</li><li>Turn off mobile data and any VPN, and avoid guest Wi-Fi.</li></ul></section>`}</main>`, { own: 'en' });
