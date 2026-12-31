import { tr } from './i18n.js';
import { isCountry, normalPhone } from './countries.js';
import { randomBytes } from 'node:crypto';
import { one, run, tx } from './db.js';
import { digits, hashSecret } from './security.js';
import { UserError, dayOf } from './core.js';

const text = (v, max) => String(v || '').trim().replace(/\s+/g, ' ').slice(0, max);

// The owner's phone is not required, but it must be a real number. An old free text is kept as it is.
export function contactOf(v, cc, old = '') { const t = text(v, 40); if (!t || t === old) return t; return normalPhone(t, cc) || (() => { throw new UserError(tr('Vérifiez le numéro de téléphone.')); })(); }
export function createShop({ name, email, menu, gift, city, contact, contact_cc, country, trial = 30, fee = 2900 }, now = Date.now()) {
  trial = Number(trial);
  if (!Number.isInteger(trial) || trial < 0 || trial > 180) throw new UserError(tr('Choisissez entre 0 et 180 jours d’essai.'));
  name = text(name, 40); email = text(email, 100).toLowerCase(); menu = text(menu, 40); gift = text(gift, 40);
  if (!name || !menu || !gift) throw new UserError(tr('Remplissez tous les champs.'));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new UserError(tr('Vérifiez l’email.'));
  country = isCountry(country) ? country : 'FR'; contact = contactOf(contact, contact_cc || country);
  const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'restaurant';
  const password = randomBytes(9).toString('base64url');
  return tx(() => {
    if (one("SELECT 1 FROM users WHERE role='owner' AND login=?", email)) throw new UserError(tr('Cet email a déjà un compte.'));
    let slug = base; for (let i = 2; one('SELECT 1 FROM shops WHERE slug=?', slug); i++) slug = `${base}-${i}`;
    const id = Number(run('INSERT INTO shops (slug,name,menu,gift,created_at,city,contact,trial_end,fee_cents,country) VALUES (?,?,?,?,?,?,?,?,?,?)', slug, name, menu, gift, now, text(city, 60), contact, dayOf(now + trial * 86_400_000), fee, country).lastInsertRowid);
    run('INSERT INTO rewards (shop_id,at,name) VALUES (?,5,?)', id, gift);
    run("INSERT INTO users (shop_id,role,login,pass_hash) VALUES (?,'owner',?,?)", id, email, hashSecret(password));
    return { id, slug, name, email, password };
  });
}
export function addStaff(shopId, login) {
  login = text(login, 30);
  if (!login) throw new UserError(tr('Entrez un prénom.'));
  if (one("SELECT 1 FROM users WHERE shop_id=? AND role='staff' AND login=?", shopId, login)) throw new UserError(tr('Ce prénom existe déjà. Ajoutez une initiale.'));
  const pin = digits(6);
  const id = Number(run("INSERT INTO users (shop_id,role,login,pass_hash) VALUES (?,'staff',?,?)", shopId, login, hashSecret(pin)).lastInsertRowid);
  return { id, login, pin };
}
const staffUser = (shopId, id) => { const u = one("SELECT * FROM users WHERE id=? AND shop_id=? AND role='staff'", id, shopId); if (!u) throw new UserError(tr('Employé introuvable.')); return u; };
export function renameStaff(shopId, id, login) {
  const u = staffUser(shopId, id); login = text(login, 30);
  if (!login) throw new UserError(tr('Entrez un prénom.'));
  if (one("SELECT 1 FROM users WHERE shop_id=? AND role='staff' AND login=? AND id<>?", shopId, login, u.id)) throw new UserError(tr('Ce prénom existe déjà. Ajoutez une initiale.'));
  run('UPDATE users SET login=? WHERE id=?', login, u.id);
}
export const deleteStaff = (shopId, id) => { run('DELETE FROM users WHERE id=?', staffUser(shopId, id).id); };
export function resetPin(shopId, id) {
  const u = staffUser(shopId, id);
  const pin = digits(6);
  run('UPDATE users SET pass_hash=? WHERE id=?', hashSecret(pin), id);
  run('DELETE FROM sessions WHERE user_id=?', id);
  return { login: u.login, pin };
}
export function toggleStaff(shopId, id) {
  run("UPDATE users SET active=1-active WHERE id=? AND shop_id=? AND role='staff'", id, shopId);
  run('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE id=? AND shop_id=? AND active=0)', id, shopId);
}
