// People who ask to be called back from the home page.
import { tr } from './i18n.js';
import { all, one, run } from './db.js';
import { UserError, normalPhone } from './core.js';
const text = (v, max) => String(v || '').trim().replace(/\s+/g, ' ').slice(0, max);
export const STAGES = { new: 'À appeler', called: 'Appelé', won: 'Client', lost: 'Pas intéressé' };
export function addLead(f, now = Date.now()) {
  const shop = text(f.shop, 40), first = text(f.first, 30), city = text(f.city, 60), phone = normalPhone(f.phone, f.phone_cc);
  if (!shop || !first || !city) throw new UserError(tr('Remplissez le restaurant, votre prénom et la ville.'));
  if (!phone) throw new UserError(tr('Vérifiez le numéro de téléphone.'));
  // Asking twice does not create two lines.
  const old = one("SELECT id FROM leads WHERE phone=? AND stage='new'", phone);
  if (old) run('UPDATE leads SET shop=?, first=?, city=? WHERE id=?', shop, first, city, old.id);
  else run('INSERT INTO leads (shop,first,city,phone,at) VALUES (?,?,?,?,?)', shop, first, city, phone, now);
  return first;
}
export const leads = () => all("SELECT * FROM leads ORDER BY stage<>'new', at DESC LIMIT 200");
export const lead = id => one('SELECT * FROM leads WHERE id=?', id);
export const newLeads = () => one("SELECT COUNT(*) AS n FROM leads WHERE stage='new'").n;
export function editLead(id, f) {
  if (!Object.hasOwn(STAGES, f.stage || '')) throw new UserError(tr('Choisissez une étape.'));
  if (!run('UPDATE leads SET stage=?, note=? WHERE id=?', f.stage, String(f.note || '').trim().slice(0, 300), id).changes) throw new UserError(tr('Demande introuvable.'));
}
export const deleteLead = id => run('DELETE FROM leads WHERE id=?', id);
