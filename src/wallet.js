// The loyalty card in Apple Wallet and Google Wallet.
// Apple: a signed file, then the phone asks this server for updates. Google: a card kept by Google, changed through its API.
import { tr, withLang } from './i18n.js';
import { createHash, createHmac, createSign, generateKeyPairSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import http2 from 'node:http2';
import path from 'node:path';
import forge from 'node-forge';
import { ROOT, config } from './config.js';
import { MENU_AT, UserError, lineOf } from './core.js';
import { all, one, run } from './db.js';
import { newToken, sign } from './security.js';
import { unzip, zip } from './zip.js';

const DIR = process.env.WALLET_DIR || path.join(path.dirname(config.dbFile === ':memory:' ? path.join(ROOT, 'data', 'x') : config.dbFile), 'wallet');
const F = { key: 'apple-key.pem', pass: 'apple-pass.cer', wwdr: 'apple-wwdr.cer', google: 'google.json', issuer: 'google-issuer.txt' };
const at = k => path.join(DIR, F[k]), has = k => existsSync(at(k));
const put = (k, data) => { mkdirSync(DIR, { recursive: true }); writeFileSync(at(k), data, { mode: 0o600 }); apple = google = undefined; };
const fail = m => { throw new UserError(m); };
export const online = () => config.baseUrl.startsWith('https://');

// ---- Files from Apple and Google (super admin page) ----
const readCert = buf => {
  try { return buf.includes('-----BEGIN') ? forge.pki.certificateFromPem(buf.toString()) : forge.pki.certificateFromAsn1(forge.asn1.fromDer(forge.util.createBuffer(buf.toString('binary')))); }
  catch { return null; }
};
const UID = '0.9.2342.19200300.100.1.1', field = (cert, q) => cert.subject.getField(q)?.value || '';

let apple, google; // undefined: not read yet, null: not ready
function loadApple() {
  if (apple !== undefined) return apple;
  if (!['key', 'pass', 'wwdr'].every(has)) return apple = null;
  const cert = readCert(readFileSync(at('pass'))), wwdr = readCert(readFileSync(at('wwdr'))), keyPem = readFileSync(at('key'), 'utf8');
  return apple = { cert, wwdr, keyPem, key: forge.pki.privateKeyFromPem(keyPem), certPem: forge.pki.certificateToPem(cert), type: field(cert, { type: UID }), team: field(cert, { name: 'organizationalUnitName' }), until: cert.validity.notAfter };
}
function loadGoogle() {
  if (google !== undefined) return google;
  if (!has('google') || !has('issuer')) return google = null;
  const j = JSON.parse(readFileSync(at('google'), 'utf8'));
  return google = { email: j.client_email, key: j.private_key, issuer: readFileSync(at('issuer'), 'utf8').trim() };
}
export const appleReady = () => { const a = loadApple(); return !!a && a.until > new Date(); };
export const googleReady = () => !!loadGoogle();
export const status = () => ({ online: online(), key: has('key'), pass: has('pass'), wwdr: has('wwdr'), type: loadApple()?.type, until: loadApple()?.until, appleReady: appleReady(), google: has('google'), issuer: has('issuer') ? readFileSync(at('issuer'), 'utf8') : '', email: loadGoogle()?.email, googleReady: googleReady(),
  count: one('SELECT COUNT(*) AS n FROM wallets w WHERE google=2 OR EXISTS (SELECT 1 FROM wallet_devices d WHERE d.card_id=w.card_id)').n });

// ---- Official buttons ----
// Apple and Google forbid home-made copies, so the admin adds their files (the .zip or the .svg). Only French and English are kept.
const BRANDS = { apple: 'Apple', google: 'Google' }, badgeAt = (b, l) => path.join(DIR, `bouton-${b}-${l}.svg`);
// How well a file name fits a language. Names look like "FR_Add_to_Apple_Wallet_RGB.svg" or "frFR_add_to_google_wallet_add-wallet-badge.svg".
const fits = {
  fr: n => /^fr[-_ ]?ca(?![a-z])/i.test(n) ? 1 : /^(fr|french|français)(?![a-z])|^fr[-_]?FR(?![a-z])/i.test(n) ? 3 : 0,
  en: n => /^(us|en[-_]?US)(?![a-z])/i.test(n) ? 3 : /^(en|english)(?![a-z])|^en[-_]?(GB|UK)(?![a-z])/i.test(n) ? 2 : /^en[-_]?[A-Z]{2}(?![a-z])/i.test(n) ? 1 : 0,
};
export function addBadges(brand, files) {
  if (!Object.hasOwn(BRANDS, brand)) fail(tr('Demande incorrecte.'));
  const svg = {};
  for (const { name, data } of files) {
    let all = { [name]: data }; if (data.readUInt32BE?.(0) === 0x504b0304) { try { all = unzip(data, n => /\.svg$/i.test(n) && !/__MACOSX|(^|\/)\._/.test(n)); } catch { all = null; } if (!all) fail(tr('Ce fichier .zip ne peut pas être lu.')); }
    for (const [n, d] of Object.entries(all)) { const t = d?.toString('utf8') || ''; if (/<svg[\s>]/i.test(t.slice(0, 4000)) && !/<script|<foreignObject|\son\w+\s*=|javascript:/i.test(t)) svg[n] = d; }
  }
  const got = [];
  for (const l of ['fr', 'en']) {
    const score = n => { const parts = n.split('/'), s = Math.max(...parts.map(fits[l])); return s && s * 10 - (/condensed|small|view|outline/i.test(n) ? 5 : 0) - (parts.at(-1).toLowerCase().includes(brand) ? 0 : 1); };
    const best = Object.keys(svg).map(n => [score(n), n]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].length - b[1].length)[0];
    if (best) { mkdirSync(DIR, { recursive: true }); writeFileSync(badgeAt(brand, l), svg[best[1]]); got.push(l); }
  }
  if (!got.length) fail(tr('Aucun bouton français ou anglais trouvé dans ce fichier. Ajoutez le fichier .zip officiel, format SVG.'));
  return got.length === 2 ? tr`Boutons ${BRANDS[brand]} ajoutés : français et anglais.` : tr`Bouton ${BRANDS[brand]} ajouté : ${got[0] === 'fr' ? tr('français') : tr('anglais')} seulement.`;
}
export const badges = () => Object.fromEntries(Object.keys(BRANDS).map(b => [b, Object.fromEntries(['fr', 'en'].filter(l => existsSync(badgeAt(b, l))).map(l => [l, Math.round(statSync(badgeAt(b, l)).mtimeMs).toString(36)]))]));
export const badgeFile = (b, l) => Object.hasOwn(BRANDS, b) && ['fr', 'en'].includes(l) && existsSync(badgeAt(b, l)) ? readFileSync(badgeAt(b, l)) : null;

// The request Apple needs to make the certificate. The private key never leaves this PC.
export function appleRequest() {
  if (!has('key')) put('key', generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey);
  const key = forge.pki.privateKeyFromPem(readFileSync(at('key'), 'utf8')), csr = forge.pki.createCertificationRequest();
  csr.publicKey = forge.pki.setRsaPublicKey(key.n, key.e); csr.setSubject([{ name: 'commonName', value: 'Carte de fidelite' }]); csr.sign(key, forge.md.sha256.create());
  return forge.pki.certificationRequestToPem(csr);
}
export function addAppleFile(buf) {
  const cert = readCert(buf) || fail(tr('Ce fichier n’est pas un certificat Apple (.cer).'));
  if (/Worldwide Developer Relations/i.test(field(cert, { name: 'commonName' }))) { put('wwdr', buf); check(); return tr('Certificat intermédiaire Apple ajouté.'); }
  if (!field(cert, { type: UID }).startsWith('pass.')) fail(tr('Ce certificat n’est pas un « Pass Type ID Certificate ».'));
  if (!has('key')) fail(tr('Créez d’abord la demande de certificat ici, puis envoyez-la à Apple.'));
  if (!forge.pki.privateKeyFromPem(readFileSync(at('key'), 'utf8')).n.equals(cert.publicKey.n)) fail(tr('Ce certificat ne vient pas de la demande créée ici.'));
  if (cert.validity.notAfter < new Date()) fail(tr('Ce certificat a expiré.'));
  put('pass', buf); check(); return tr('Certificat de la carte ajouté.');
  function check() {
    if (!has('pass') || !has('wwdr')) return;
    let ok = false; try { ok = readCert(readFileSync(at('wwdr'))).verify(readCert(readFileSync(at('pass')))); } catch { /* not the right one */ }
    if (!ok) fail(tr('Les deux certificats Apple ne vont pas ensemble. Prenez le certificat intermédiaire G4.'));
  }
}
export function addGoogle({ file, issuer }) {
  if (issuer !== undefined && issuer !== '') { if (!/^\d{10,25}$/.test(String(issuer).trim())) fail(tr('L’Issuer ID contient seulement des chiffres.')); put('issuer', String(issuer).trim()); }
  if (file?.length) {
    let j; try { j = JSON.parse(file.toString()); createSign('RSA-SHA256').update('x').sign(j.private_key); } catch { fail(tr('Ce fichier n’est pas une clé de compte de service Google (.json).')); }
    if (j.type !== 'service_account' || !j.client_email) fail(tr('Ce fichier n’est pas une clé de compte de service Google (.json).'));
    put('google', file);
  }
}

// ---- One wallet card per customer ----
export const codeOf = (card, serial) => sign(['W1', card.shop_id, card.id, serial]);
function walletOf(card, now) {
  run('INSERT OR IGNORE INTO wallets (card_id,serial,created_at,updated_at) VALUES (?,?,?,?)', card.id, newToken(), now, now);
  run('UPDATE wallets SET silent=0 WHERE card_id=?', card.id);
  return one('SELECT * FROM wallets WHERE card_id=?', card.id);
}
const giftsOf = shop => all('SELECT id, at, name FROM rewards WHERE shop_id=? ORDER BY at', shop.id);
const count = card => tr`${Math.min(card.stamps, MENU_AT)} sur ${MENU_AT}`;
const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')})`;
const rules = shop => [...giftsOf(shop).map(g => tr`${g.at} tampons : ${g.name}`), tr`${MENU_AT} tampons : ${shop.menu} offert`].join('\n');

// ---- Apple ----
const images = new Map();
const image = name => { if (!images.has(name)) images.set(name, readFileSync(path.join(ROOT, 'public', 'wallet', name))); return images.get(name); };
const passToken = serial => createHmac('sha256', config.secret).update(`apple-pass:${serial}`).digest('base64url');

export function applePass(card, shop, now = Date.now()) {
  const w = walletOf(card, now); return { file: buildPass(card, shop, w), at: w.updated_at };
}
const buildPass = (card, shop, w) => withLang(card.lang, () => passIn(card, shop, w));
function passIn(card, shop, w) {
  const a = loadApple() || fail(tr('Apple Wallet n’est pas encore activé.')), n = Math.min(card.stamps, MENU_AT);
  const json = {
    formatVersion: 1, passTypeIdentifier: a.type, teamIdentifier: a.team, serialNumber: w.serial, organizationName: shop.name, description: tr`Carte de fidélité ${shop.name}`, logoText: shop.name,
    backgroundColor: rgb(shop.color), foregroundColor: 'rgb(255,255,255)', labelColor: 'rgb(255,228,196)', sharingProhibited: true,
    webServiceURL: `${config.baseUrl}/wallet/`, authenticationToken: passToken(w.serial),
    barcodes: [{ format: 'PKBarcodeFormatQR', message: codeOf(card, w.serial), messageEncoding: 'iso-8859-1', altText: `${card.code.slice(0, 3)} ${card.code.slice(3)}` }],
    storeCard: {
      headerFields: [{ key: 'stamps', label: tr('TAMPONS'), value: count(card), changeMessage: tr('Votre carte : %@') }],
      secondaryFields: [{ key: 'next', label: tr('PROCHAIN CADEAU'), value: lineOf(card, shop, giftsOf(shop)) }],
      auxiliaryFields: [{ key: 'name', label: tr('CARTE DE'), value: card.first }],
      backFields: [{ key: 'note', label: tr`Message de ${shop.name}`, value: w.note || tr('Aucun message.'), changeMessage: '%@' }, { key: 'rules', label: tr('Vos cadeaux'), value: rules(shop) }, { key: 'data', label: tr('Vos données'), value: `${config.baseUrl}/r/${shop.slug}/donnees` }],
    },
  };
  const files = { 'pass.json': Buffer.from(JSON.stringify(json)) }, c = shop.color.slice(1);
  for (const [x, px] of [['', 29], ['@2x', 58], ['@3x', 87]]) files[`icon${x}.png`] = image(existsSync(path.join(ROOT, 'public', 'wallet', `icon-${c}-${px}.png`)) ? `icon-${c}-${px}.png` : `icon-9c1c12-${px}.png`);
  for (const x of ['@2x', '@3x']) { files[`logo${x}.png`] = image(`logo${x}.png`); files[`strip${x}.png`] = image(`strip-${n}${x}.png`); }
  files['manifest.json'] = Buffer.from(JSON.stringify(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, createHash('sha1').update(v).digest('hex')]))));
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(files['manifest.json'].toString('binary'));
  p7.addCertificate(a.cert); p7.addCertificate(a.wwdr);
  p7.addSigner({ key: a.key, certificate: a.cert, digestAlgorithm: forge.pki.oids.sha256, authenticatedAttributes: [{ type: forge.pki.oids.contentType, value: forge.pki.oids.data }, { type: forge.pki.oids.messageDigest }, { type: forge.pki.oids.signingTime, value: new Date() }] });
  p7.sign({ detached: true });
  files.signature = Buffer.from(forge.asn1.toDer(p7.toAsn1()).getBytes(), 'binary');
  return zip(files);
}

// The phone calls these addresses by itself (rules fixed by Apple).
const same = (x, y) => { const a = Buffer.from(String(x)), b = Buffer.from(y); return a.length === b.length && timingSafeEqual(a, b); };
const allowed = (header, type, serial) => type === loadApple()?.type && same(header || '', `ApplePass ${passToken(serial)}`) && one('SELECT * FROM wallets WHERE serial=?', serial);
export function appleRegister(header, type, serial, device, token) {
  const w = allowed(header, type, serial); if (!w) return 401;
  if (!/^[0-9a-f]{32,200}$/i.test(String(token)) || device.length > 100) return 400;
  const old = one('SELECT 1 FROM wallet_devices WHERE device=? AND card_id=?', device, w.card_id);
  run('INSERT INTO wallet_devices VALUES (?,?,?) ON CONFLICT (device,card_id) DO UPDATE SET token=excluded.token', device, w.card_id, token);
  run('DELETE FROM wallet_devices WHERE card_id=? AND rowid NOT IN (SELECT rowid FROM wallet_devices WHERE card_id=? ORDER BY rowid DESC LIMIT 5)', w.card_id, w.card_id);
  return old ? 200 : 201;
}
export function appleForget(header, type, serial, device) {
  const w = allowed(header, type, serial); if (!w) return 401;
  run('DELETE FROM wallet_devices WHERE device=? AND card_id=?', device, w.card_id); return 200;
}
export function appleChanged(device, type, since) {
  if (type !== loadApple()?.type) return null;
  const list = all('SELECT w.serial, w.updated_at FROM wallets w JOIN wallet_devices d ON d.card_id=w.card_id WHERE d.device=? AND w.updated_at>?', device, Number(since) || 0);
  return list.length ? { serialNumbers: list.map(x => x.serial), lastUpdated: String(Math.max(...list.map(x => x.updated_at))) } : null;
}
export function appleLatest(header, type, serial) {
  const w = allowed(header, type, serial); if (!w) return null;
  const card = one('SELECT * FROM cards WHERE id=?', w.card_id);
  return { file: buildPass(card, one('SELECT * FROM shops WHERE id=?', card.shop_id), w), at: w.updated_at };
}

// Tells iPhones that a card changed. They then come and take the new one.
let apns = tokens => new Promise(done => {
  const a = loadApple(), out = {}, s = http2.connect('https://api.push.apple.com', { key: a.keyPem, cert: a.certPem }); let left = tokens.length;
  const end = () => { clearTimeout(t); s.close(); done(out); }, t = setTimeout(() => { s.destroy(); done(out); }, 15_000);
  s.on('error', e => { console.error('Apple Wallet:', e.code || e.message); clearTimeout(t); done(out); });
  for (const token of tokens) {
    const q = s.request({ ':method': 'POST', ':path': `/3/device/${token}`, 'apns-topic': a.type }); let code = 0;
    q.on('response', h => { code = h[':status']; }); q.on('error', () => {}); q.on('close', () => { out[token] = code; if (!--left) end(); }); q.resume(); q.end('{}');
  }
});

// ---- Google ----
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const jwt = (g, body) => { const t = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(body)}`; return `${t}.${createSign('RSA-SHA256').update(t).sign(g.key).toString('base64url')}`; };
let get = (url, o) => fetch(url, { ...o, signal: AbortSignal.timeout(10_000) }), pass = null;
export const useNet = n => { if (n.apns) apns = n.apns; if (n.get) get = n.get; pass = null; }; // for the tests
async function bearer(g) {
  if (pass && pass.until > Date.now() && pass.email === g.email) return pass.token;
  const t = Math.floor(Date.now() / 1000), url = 'https://oauth2.googleapis.com/token';
  const r = await get(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt(g, { iss: g.email, scope: 'https://www.googleapis.com/auth/wallet_object.issuer', aud: url, iat: t, exp: t + 3600 }) }) });
  if (!r.ok) throw new Error(`Google sign-in ${r.status}`);
  const j = await r.json(); pass = { token: j.access_token, email: g.email, until: Date.now() + 50 * 60_000 }; return pass.token;
}
async function api(g, method, what, body) {
  const r = await get(`https://walletobjects.googleapis.com/walletobjects/v1/${what}`, { method, headers: { Authorization: `Bearer ${await bearer(g)}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw Object.assign(new Error(`Google Wallet ${method} ${what.split('/')[0]} ${r.status}: ${(await r.text()).slice(0, 300)}`), { status: r.status });
  return r.json();
}
const upsert = async (g, kind, body) => { try { return await api(g, 'POST', kind, body); } catch (e) { if (e.status !== 409) throw e; return api(g, 'PATCH', `${kind}/${body.id}`, body); } };
const classOf = (g, shop) => ({ id: `${g.issuer}.shop_${shop.id}`, issuerName: shop.name, programName: tr`Carte ${shop.name}`, reviewStatus: 'UNDER_REVIEW', hexBackgroundColor: shop.color, countryCode: 'FR',
  programLogo: { sourceUri: { uri: `${config.baseUrl}/public/icons/${shop.color.slice(1)}-512.png` }, contentDescription: { defaultValue: { language: 'fr', value: shop.name } } } });
const objectOf = (g, card, shop, w) => withLang(card.lang, () => ({ id: `${g.issuer}.${w.serial}`, classId: `${g.issuer}.shop_${shop.id}`, state: 'ACTIVE', accountId: card.code, accountName: card.first, loyaltyPoints: { label: tr('Tampons'), balance: { string: count(card) } },
  barcode: { type: 'QR_CODE', value: codeOf(card, w.serial), alternateText: card.code },
  textModulesData: [{ id: 'next', header: tr('Prochain cadeau'), body: lineOf(card, shop, giftsOf(shop)) }, { id: 'rules', header: tr('Vos cadeaux'), body: rules(shop) }] }));

// Asks Google now, so a mistake is seen here and not on a customer's phone.
export async function testGoogle() {
  const g = loadGoogle() || fail(tr('Google Wallet n’est pas encore activé.'));
  pass = null; try { await bearer(g); } catch (e) { console.error(e.message); fail(/^Google sign-in/.test(e.message) ? tr('Google refuse cette clé. Créez une nouvelle clé JSON pour le compte de service.') : tr('Google ne répond pas. Vérifiez la connexion internet de ce PC.')); }
  const r = await get(`https://walletobjects.googleapis.com/walletobjects/v1/loyaltyClass?issuerId=${g.issuer}&maxResults=1`, { method: 'GET', headers: { Authorization: `Bearer ${await bearer(g)}` } }).catch(() => fail(tr('Google ne répond pas. Vérifiez la connexion internet de ce PC.')));
  if (!r.ok) { console.error(`Google Wallet test ${r.status}: ${(await r.text()).slice(0, 300)}`); fail(r.status === 403 ? tr('Google a reconnu la clé, mais pas le droit. Activez « Google Wallet API » et ajoutez l’email du compte de service dans la console Wallet.') : tr`Google a répondu ${r.status}. Vérifiez l’Issuer ID.`); }
  return tr('Google Wallet est prêt : la clé et l’Issuer ID marchent.');
}
export async function googleLink(card, shop, now = Date.now()) {
  const g = loadGoogle() || fail(tr('Google Wallet n’est pas encore activé.')), w = walletOf(card, now), body = objectOf(g, card, shop, w);
  try { await upsert(g, 'loyaltyClass', classOf(g, shop)); await upsert(g, 'loyaltyObject', body); }
  catch (e) { console.error(e.message); fail(tr('Google Wallet ne répond pas. Réessayez dans un instant.')); }
  run('UPDATE wallets SET google=MAX(google,1), dirty=1, created_at=? WHERE card_id=?', now, card.id); // the next check sees whether it was really saved
  return `https://pay.google.com/gp/v/save/${jwt(g, { iss: g.email, aud: 'google', typ: 'savetowallet', iat: Math.floor(now / 1000), origins: [config.baseUrl], payload: { loyaltyObjects: [{ id: body.id, classId: body.classId }] } })}`;
}

// ---- Keeping the cards up to date ----
// The database marks a wallet card as "dirty" when its stamps, gifts, name or colour change (see db.js).
async function pushApple(cardId) {
  const list = all('SELECT token FROM wallet_devices WHERE card_id=?', cardId).map(d => d.token);
  if (!list.length || !appleReady()) return false;
  const out = await apns(list);
  for (const t of list) if (out[t] === 410) run('DELETE FROM wallet_devices WHERE token=?', t);
  return list.some(t => out[t] === 200);
}
let busy = null, again = false;
export function sync(now = Date.now()) {
  if (busy) { again = true; return busy; }
  return busy = work(now).finally(() => { busy = null; if (again) { again = false; sync(); } });
}
async function work(now) {
  const g = loadGoogle();
  if (!g && !appleReady()) return;
  if (g) for (const x of all('SELECT serial FROM wallet_gone LIMIT 200')) {
    try { await api(g, 'PATCH', `loyaltyObject/${g.issuer}.${x.serial}`, { state: 'EXPIRED', accountName: '-', accountId: '-', textModulesData: [] }); } catch (e) { if (e.status !== 404) { console.error(e.message); continue; } }
    run('DELETE FROM wallet_gone WHERE serial=?', x.serial);
  }
  const list = all('SELECT * FROM wallets WHERE dirty=1 ORDER BY updated_at LIMIT 2000');
  const next = async () => {
    for (let w; (w = list.shift());) {
      run('UPDATE wallets SET dirty=0 WHERE card_id=?', w.card_id);
      const card = one('SELECT * FROM cards WHERE id=?', w.card_id); if (!card) continue;
      const shop = one('SELECT * FROM shops WHERE id=?', card.shop_id); let retry = false;
      if (g && w.google) try {
        const o = await api(g, 'PATCH', `loyaltyObject/${g.issuer}.${w.serial}`, objectOf(g, card, shop, w));
        if (o.hasUsers) run('UPDATE wallets SET google=2 WHERE card_id=?', card.id); else if (w.google === 1 && now - w.created_at < DAY) retry = true;
      } catch (e) { console.error(e.message); retry = true; }
      if (all('SELECT 1 FROM wallet_devices WHERE card_id=?', card.id).length && !await pushApple(card.id)) retry = !!one('SELECT 1 FROM wallet_devices WHERE card_id=?', card.id);
      if (retry) run('UPDATE wallets SET dirty=1 WHERE card_id=?', card.id);
    }
  };
  await Promise.all(Array.from({ length: 10 }, next));
}
const DAY = 86_400_000;

// A message on the lock screen through the wallet. True when Apple or Google accepted it.
export async function tell(cardId, title, text, now = Date.now()) {
  const w = one('SELECT * FROM wallets WHERE card_id=? AND silent=0', cardId); if (!w) return false;
  run('UPDATE wallets SET note=?, updated_at=MAX(updated_at+1,?) WHERE card_id=?', text, now, cardId);
  let ok = await pushApple(cardId); const g = loadGoogle();
  if (g && w.google === 2) try { await api(g, 'POST', `loyaltyObject/${g.issuer}.${w.serial}/addMessage`, { message: { id: `m${now}`, header: title, body: text, messageType: 'TEXT_AND_NOTIFY' } }); ok = true; } catch (e) { console.error(e.message); }
  return ok;
}
