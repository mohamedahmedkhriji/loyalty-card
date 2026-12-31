// "Forgot password" for the owner. The link works once, for one hour.
import { all, one, run, tx } from './db.js';
import { UserError } from './core.js';
import { tr } from './i18n.js';
import * as mail from './mail.js';
import { hashSecret, newToken, sha } from './security.js';

const HOUR = 3_600_000;
// The answer on the screen is always the same: nobody learns which emails have an account.
export async function ask(email, link, now = Date.now()) {
  run('DELETE FROM resets WHERE at<?', now - 7 * 24 * HOUR);
  const u = one("SELECT u.*, s.name FROM users u JOIN shops s ON s.id=u.shop_id WHERE u.role='owner' AND u.active=1 AND u.login=? AND s.access<>'off'", email);
  if (!u || one('SELECT COUNT(*) AS n FROM resets WHERE user_id=? AND at>?', u.id, now - HOUR).n >= 3) return false;
  const t = newToken(), id = Number(run('INSERT INTO resets (token_hash,user_id,at) VALUES (?,?,?)', sha(t), u.id, now).lastInsertRowid);
  if (!link) return false; // no safe public address: the request stays visible on the admin page
  const r = await mail.send(u.login, tr`Nouveau mot de passe pour ${u.name}`, [tr`Vous avez demandé un nouveau mot de passe pour ${u.name}.`, tr('Touchez le bouton pour le choisir. Le lien marche une seule fois, pendant une heure.'), tr('Vous n’avez rien demandé ? Ne faites rien : votre mot de passe ne change pas.')], [tr('Choisir mon mot de passe'), `${link}/owner/oubli/${t}`]);
  if (r.ok) run('UPDATE resets SET sent=1 WHERE id=?', id);
  return r.ok;
}
export const check = (t, now = Date.now()) => one("SELECT r.id, r.user_id, u.login FROM resets r JOIN users u ON u.id=r.user_id JOIN shops s ON s.id=u.shop_id WHERE r.token_hash=? AND r.at>? AND u.active=1 AND s.access<>'off'", sha(String(t)), now - HOUR);
export function change(t, password, now = Date.now()) {
  password = String(password || ''); if (password.length < 10 || password.length > 100) throw new UserError(tr('Le mot de passe doit avoir au moins 10 caractères.'));
  const hash = hashSecret(password);
  return tx(() => {
    const r = check(t, now); if (!r) return null;
    run('UPDATE users SET pass_hash=? WHERE id=?', hash, r.user_id); run('DELETE FROM sessions WHERE user_id=?', r.user_id); run('DELETE FROM resets WHERE user_id=?', r.user_id);
    return r;
  });
}
// Requests whose email did not leave: the admin helps by hand. A new password removes them.
export const stuck = () => all('SELECT s.id, s.name, MAX(r.at) AS at FROM resets r JOIN users u ON u.id=r.user_id JOIN shops s ON s.id=u.shop_id WHERE r.sent=0 AND NOT EXISTS (SELECT 1 FROM resets z WHERE z.user_id=r.user_id AND z.sent=1 AND z.at>r.at) GROUP BY s.id ORDER BY at DESC');
