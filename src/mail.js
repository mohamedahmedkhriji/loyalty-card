// Emails through Brevo, over https: most small hosting plans block the classic way (SMTP).
// The key stays in a private file next to the database, never on a page.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { brand } from './brand.js';
import { config, ROOT } from './config.js';
import { UserError } from './core.js';
import { tr } from './i18n.js';

const FILE = process.env.MAIL_FILE || path.join(config.dbFile === ':memory:' ? path.join(ROOT, 'data') : path.dirname(config.dbFile), 'mail.json');
const isMail = t => /^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(t) && t.length <= 100;
let saved, net = fetch;
export const useNet = f => { net = f; };
export const settings = () => saved ??= existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
export const ready = () => !!(settings().key && settings().from);

export function save(f) {
  const old = settings(), key = String(f.key || '').trim() || old.key, from = String(f.from || '').trim().toLowerCase(), to = String(f.to || '').trim().toLowerCase();
  if (!key) throw new UserError(tr('Collez la clé API de Brevo.'));
  if (!/^xkeysib-[\w-]{20,200}$/.test(key)) throw new UserError(tr('Cette clé n’est pas une clé API de Brevo. Elle commence par « xkeysib- ».'));
  if (!isMail(from) || !isMail(to)) throw new UserError(tr('Vérifiez l’email.'));
  mkdirSync(path.dirname(FILE), { recursive: true }); writeFileSync(FILE, JSON.stringify({ key, from, to }), { mode: 0o600 }); saved = { key, from, to };
}

const safe = t => String(t).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
// lines: simple sentences. button: [text, address].
export async function send(to, subject, lines, button) {
  if (!ready()) return { ok: false, why: tr('Les emails ne sont pas encore réglés.') };
  const s = settings(), text = [...lines, ...(button ? [`${button[0]} : ${button[1]}`] : []), brand.name].join('\n\n');
  const htmlContent = `<div style="font:17px/1.5 Arial,sans-serif;color:#1d1815;max-width:480px;margin:auto;padding:24px"><p style="font-size:22px;font-weight:bold;color:#9c1c12">${safe(brand.name)}</p>${lines.map(l => `<p>${safe(l)}</p>`).join('')}${button ? `<p style="margin:28px 0"><a href="${safe(button[1])}" style="background:#9c1c12;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:12px;display:inline-block">${safe(button[0])}</a></p><p style="font-size:13px;color:#665c55">${safe(button[1])}</p>` : ''}</div>`;
  try {
    const r = await net('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': s.key, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: brand.name, email: s.from }, to: [{ email: to }], subject, textContent: text, htmlContent }), signal: AbortSignal.timeout(12_000) });
    if (r.ok) return { ok: true };
    const said = (await r.text().catch(() => '')).slice(0, 300); console.error('Brevo', r.status, said);
    return { ok: false, why: r.status === 401 ? (/ip/i.test(said) ? tr('Brevo bloque l’adresse de votre serveur. Dans Brevo, ouvrez la sécurité du compte et autorisez les nouvelles adresses IP.') : tr('Brevo refuse cette clé. Créez une nouvelle clé API et collez-la ici.')) : /sender/i.test(said) ? tr('Brevo ne connaît pas cet expéditeur. Ajoutez-le et confirmez-le dans Brevo, puis réessayez.') : tr`Brevo a répondu : erreur ${r.status}.` };
  } catch { return { ok: false, why: tr('Brevo ne répond pas. Vérifiez la connexion et réessayez.') }; }
}

// One email per hour at most, whatever happens.
let last = 0;
export async function alarm(where, error, now = Date.now()) {
  if (!ready() || now - last < 3_600_000) return false;
  last = now; return (await send(settings().to, `${brand.name} : erreur sur le site`, [`Une page a rencontré un problème : ${where}`, `Message : ${String(error?.message || error).slice(0, 200)}`, 'Le site marche peut-être encore. Regardez les journaux du serveur. Prochaine alerte dans une heure au plus tôt.'])).ok;
}
