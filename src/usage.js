// Which pages and buttons are used, by restaurant owners and by customers. Only totals per day: never who, no cookie, no address.
import { dayOf } from './core.js';
import { startOf } from './analysis.js';
import { all, one, run } from './db.js';

export const WHO = { owner: 'Responsables', client: 'Clients' };
const ID = '\\d+';
// [path, page name]. The name is also the key in the database: changing it starts a new count.
const PAGES = {
  owner: [['/owner', 'Accueil'], ['/owner/analyse', 'Analyse'], ['/owner/clients', 'Clients'], [`/owner/clients/${ID}`, 'Fiche d’un client'], ['/owner/clients/nouveau', 'Ajouter un client'], [`/owner/clients/${ID}/carte`, 'QR code d’une nouvelle carte'], ['/owner/message', 'Écrire un message'], ['/owner/notifications', 'Notifications'], ['/owner/anniversaires', 'Anniversaires'], ['/owner/offres', 'Vos offres'], ['/owner/actions', 'Dernières actions'], ['/owner/cadeaux', 'Cadeaux de la carte'], ['/owner/equipe', 'Équipe'], ['/owner/avis', 'Avis Google'], ['/owner/affiche', 'Affiche du comptoir'], ['/owner/reglages', 'Réglages']],
  client: [['/c', 'Ma carte'], ['/r/[^/]+', 'Inscription'], ['/r/[^/]+/donnees', 'Vos données']],
};
// Buttons that send something to the server. [method, path, name, needed question in the address]
const SENT = {
  owner: [['POST', '/owner/oui', 'OUI : lancer l’offre'], ['POST', '/owner/annuler', 'Annuler une action'], ['POST', '/owner/clients/nouveau', 'Créer la carte d’un client'], ['POST', `/owner/clients/${ID}`, 'Enregistrer la fiche d’un client'], ['POST', `/owner/clients/${ID}/tampons`, 'Ajouter ou retirer des tampons'], ['POST', `/owner/clients/${ID}/telephone`, 'Mettre la carte sur un téléphone'], ['POST', `/owner/clients/${ID}/supprimer`, 'Supprimer un client'],
    ['GET', '/owner/clients', 'Chercher un client', 'q'], ['GET', '/owner/clients', 'Filtrer les clients', 'g'], ['GET', '/owner/clients.csv', 'Télécharger la liste des clients'], ['GET', '/owner', 'Filtre mois, semaine, jour', 'p'], ['GET', '/owner/analyse', 'Changer la période de l’analyse', 'j'],
    ['POST', '/owner/message', 'Envoyer un message'], ['POST', '/owner/notifications/[a-z0-9]+', 'Envoyer une notification prête'], ['POST', '/owner/notifications/[a-z0-9]+/auto', 'Régler l’envoi tout seul'], ['POST', '/owner/anniversaires/demander', 'Demander les anniversaires'], ['POST', '/owner/anniversaires', 'Changer le cadeau d’anniversaire'], ['POST', `/owner/offres/${ID}/arreter`, 'Arrêter une offre'], ['POST', '/owner/cadeaux', 'Ajouter un cadeau'], ['POST', '/owner/cadeaux/(menu|\\d+)', 'Modifier un cadeau'], ['POST', `/owner/cadeaux/${ID}/supprimer`, 'Supprimer un cadeau'],
    ['POST', '/owner/equipe', 'Ajouter un employé'], ['POST', '/owner/equipe/code', 'Nouveau code d’un employé'], ['POST', '/owner/equipe/(nom|actif|supprimer)', 'Modifier un employé'], ['POST', '/owner/avis', 'Enregistrer les avis Google'], ['POST', '/owner/reglages', 'Enregistrer les réglages'], ['POST', '/owner/motdepasse', 'Changer le mot de passe']],
  client: [['POST', '/r/[^/]+', 'Créer ma carte'], ['POST', '/c/anniversaire', 'Donner son anniversaire'], ['POST', '/c/anniversaire/plus-tard', 'Anniversaire : plus tard'], ['GET', '/c/avis', 'Donner un avis Google'], ['POST', '/c/avis/non', 'Avis Google : non merci'], ['GET', '/c/carte.pkpass', 'Ajouter à Apple Wallet'], ['GET', '/c/google', 'Ajouter à Google Wallet'], ['POST', '/c/push/stop', 'Arrêter les notifications'], ['POST', '/c/consent', 'Accepter ou refuser les offres'], ['POST', '/c/delete', 'Supprimer sa carte']],
};
// Buttons that stay on the page. public/usage.js sends the short key written in data-u.
const TOUCHED = {
  owner: { menu: 'Ouvrir « Gérer »', call: 'Appeler un client', print: 'Imprimer l’affiche', idea: 'Message tout prêt', size: 'Taille du texte' },
  client: { flip: 'Retourner la carte', notif: 'Recevoir les notifications', bday: 'Ajouter mon anniversaire', data: 'Mes données et mes offres' },
};
const re = p => new RegExp(`^${p}$`);
for (const who in PAGES) { PAGES[who] = PAGES[who].map(([p, t]) => [re(p), t]); SENT[who] = SENT[who].map(([m, p, t, q]) => [m, re(p), t, q]); }
const NAMES = who => ({ page: PAGES[who].map(x => x[1]), button: [...SENT[who].map(x => x[2]), ...Object.values(TOUCHED[who])] });

const add = (shopId, who, kind, name, now) => run('INSERT INTO usage (day,shop_id,who,kind,name,n) VALUES (?,?,?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1', dayOf(now), shopId, who, kind, name);
// Called after each successful request.
export const whoIs = path => path === '/owner' || path.startsWith('/owner/') ? 'owner' : path === '/c' || /^\/[cr]\//.test(path) ? 'client' : null;
export function record(shopId, who, method, path, query, now = Date.now()) {
  const hit = SENT[who].find(([m, p, , q]) => m === method && p.test(path) && (!q || query[q]));
  if (hit) add(shopId, who, 'button', hit[2], now);
  const page = method === 'GET' && !(hit && hit[3]) && PAGES[who].filter(([p]) => p.test(path)).at(-1); // a filter reloads the same page: one visit, not two
  if (page) add(shopId, who, 'page', page[1], now);
}
export function touch(shopId, who, key, now = Date.now()) { if (Object.hasOwn(TOUCHED[who], key)) add(shopId, who, 'button', TOUCHED[who][key], now); }

export function ranking(who, span, shopId = null, now = Date.now()) {
  run('DELETE FROM usage WHERE day<?', dayOf(now - 400 * 86_400_000));
  const from = startOf(span, now), names = NAMES(who), out = { from, first: one('SELECT MIN(day) AS d FROM usage').d };
  for (const kind of ['page', 'button']) {
    const list = all('SELECT name, SUM(n) AS n FROM usage WHERE who=? AND kind=? AND day>=? AND (? IS NULL OR shop_id=?) GROUP BY name ORDER BY n DESC, name', who, kind, from, shopId, shopId).filter(x => names[kind].includes(x.name));
    out[kind] = { list, total: list.reduce((a, x) => a + x.n, 0), never: names[kind].filter(t => !list.some(x => x.name === t)) };
  }
  return out;
}
