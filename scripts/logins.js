// New logins for the admin page and the demo restaurant. Real restaurants are not touched.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { config, ROOT } from '../src/config.js';
import { hashSecret } from '../src/security.js';

if (config.railway) { console.error('Not on the online site: it must never hold demo customers or demo passwords.'); process.exit(1); }
const file = path.join(ROOT, '.env');
if (!existsSync(file) || config.secret.length < 32) { console.error('Run first:  npm run setup'); process.exit(1); }
const { one, run } = await import('../src/db.js');
const { addStaff, resetPin } = await import('../src/shops.js');
const pass = () => randomBytes(9).toString('base64url');

const admin = pass(), env = readFileSync(file, 'utf8'), line = `ADMIN_HASH=${hashSecret(admin)}`;
writeFileSync(file, /^ADMIN_HASH=.*$/m.test(env) ? env.replace(/^ADMIN_HASH=.*$/m, () => line) : `${env.trimEnd()}\n${line}\n`);
run("DELETE FROM sessions WHERE kind='admin'");
console.log(`\n  YOUR NEW LOGINS - write them down, they are not shown again\n\n  1. Admin (you)        http://localhost:${config.port}/admin\n     Password: ${admin}`);

const owner = one("SELECT u.*, s.slug FROM users u JOIN shops s ON s.id=u.shop_id WHERE u.role='owner' AND u.login='demo@example.com'");
if (owner) {
  const pw = pass();
  run('UPDATE users SET pass_hash=? WHERE id=?', hashSecret(pw), owner.id);
  run('DELETE FROM sessions WHERE user_id=?', owner.id);
  const s = one("SELECT id FROM users WHERE shop_id=? AND role='staff' AND active=1 ORDER BY id LIMIT 1", owner.shop_id);
  const till = s ? resetPin(owner.shop_id, s.id) : addStaff(owner.shop_id, 'Caisse');
  console.log(`\n  2. Restaurant owner   http://localhost:${config.port}/owner\n     Email:    demo@example.com\n     Password: ${pw}\n\n  3. Employee (till)    http://localhost:${config.port}/staff/${owner.slug}\n     Name:     ${till.login}\n     Code:     ${till.pin}`);
} else console.log('\n  No demo restaurant yet. Create one with:  npm run demo');
console.log('\n  Customers have no password: they scan the QR code.\n  If the site is open now, close its window and start it again.\n');
