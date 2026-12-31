// Puts the site online on Railway, for tests with friends. Started by put-online.cmd.
// First time: creates the project, the disk, the address and your admin password. After that: sends your changes.
// Every finished step is kept in data/railway.json, so after a problem you just start it again. No password is kept there.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { hashSecret } from '../src/security.js';

const root = path.resolve(import.meta.dirname, '..'), tool = path.join(root, '.railway-tool'), bin = path.join(tool, 'node_modules', '@railway', 'cli', 'bin', 'railway.js'), file = path.join(root, 'data', 'railway.json');
const NAME = 'loyalty-test', APP = 'app', PORT = 8080, windows = process.platform === 'win32';
const state = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const save = more => { Object.assign(state, more); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(state, null, 2)); };
const say = t => console.log(`\n  ${t}`);
const stop = t => { console.error(`\n  STOPPED: ${t}\n\n  Your PC and your data are safe. Fix this, then start put-online.cmd again: it continues from here.\n  If you do not understand it, send a picture of this window (without your password).\n`); process.exit(1); };
// read: gives the answer back as text. Otherwise the tool talks to you directly in this window.
function railway(args, { read = false, quiet = false } = {}) {
  const command = process.env.RAILWAY_BIN ? [process.env.RAILWAY_BIN] : [bin];
  const r = spawnSync(process.execPath, [...command, ...args], { cwd: root, encoding: 'utf8', stdio: read ? ['inherit', 'pipe', quiet ? 'ignore' : 'inherit'] : 'inherit' });
  return { ok: r.status === 0, text: r.stdout || '' };
}
const must = (args, why, o) => { const r = railway(args, o); if (!r.ok) stop(why); return r.text; };

function newPassword() {
  const password = randomBytes(12).toString('base64url');
  must(['variable', 'set', `ADMIN_HASH=${hashSecret(password)}`, '--service', APP, '--skip-deploys'], 'The admin password could not be saved on Railway.');
  save({ password: true });
  console.log(`\n  ------------------------------------------------------------\n   YOUR ADMIN PASSWORD FOR THE ONLINE SITE:   ${password}\n   Write it down now. It is not shown again.\n  ------------------------------------------------------------`);
}

if (!process.env.RAILWAY_BIN && !existsSync(bin)) {
  say('Installing the Railway tool (only the first time)...');
  mkdirSync(tool, { recursive: true }); writeFileSync(path.join(tool, 'package.json'), '{"private":true}');
  if (spawnSync('npm', ['install', '@railway/cli@5', '--no-audit', '--no-fund'], { cwd: tool, stdio: 'inherit', shell: windows }).status !== 0 || !existsSync(bin)) stop('The Railway tool could not be installed. Check your internet connection.');
}
if (!railway(['whoami'], { read: true, quiet: true }).ok) {
  say('Your browser opens now. Create a free Railway account, or sign in.\n  Choose "GitHub" if you have a GitHub account: Railway then checks your account faster.');
  must(['login'], 'You are not signed in to Railway.');
}
if (state.done) {
  console.log(`\n  Your site is online:  ${state.url}\n\n   1  Send my changes to the online site\n   2  Send my changes and make a new admin password`);
  const ask = readline.createInterface({ input: process.stdin, output: process.stdout }), answer = (await ask.question('\n  Type 1 or 2, then Enter: ')).trim(); ask.close();
  if (!['1', '2'].includes(answer)) { say('Nothing was changed.'); process.exit(0); }
  if (answer === '2') newPassword();
}
if (!state.project) { say('1/5  Creating the project...'); must(['init', '--name', NAME], 'The project could not be created.'); save({ project: true }); }
// The secret is new: the online site shares nothing with the one on this PC.
if (!state.service) { say('2/5  Creating the site...'); must(['add', '--service', APP, '--variables', `SECRET=${randomBytes(32).toString('hex')}`, '--variables', `PORT=${PORT}`, '--json'], 'The site could not be created.', { read: true }); save({ service: true }); }
if (!state.disk) { say('3/5  Adding the disk that keeps the cards...'); must(['volume', 'add', '--mount-path', '/data', '--json'], 'The disk could not be added.', { read: true }); save({ disk: true }); }
if (!state.url) {
  say('4/5  Creating the address...');
  const host = /[\w-]+(?:\.[\w-]+)*\.up\.railway\.app/.exec(must(['domain', '--service', APP, '--port', String(PORT), '--json'], 'The address could not be created.', { read: true }))?.[0];
  if (!host) stop('Railway did not give an address.'); save({ url: `https://${host}` });
}
if (!state.password) newPassword();
say(`${state.done ? '' : '5/5  '}Sending the site to Railway. This takes a few minutes...`);
must(['up', '--service', APP, '--ci'], 'The site could not be sent. The reason is in the lines above.');

say('Waiting for the site to answer...');
const until = Date.now() + Number(process.env.WAIT_MS || 240_000); let up = false;
while (!up && Date.now() < until) { try { up = (await fetch(`${state.url}/sw.js`, { signal: AbortSignal.timeout(8000) })).ok; } catch { /* not ready */ } if (!up) await new Promise(r => setTimeout(r, 3000)); }
if (!up) stop(`The site was sent but does not answer yet. Try ${state.url} in a few minutes. If it stays closed, open https://railway.com/dashboard and look at the logs of "${APP}".`);
save({ done: true });
console.log(`
  ONLINE!

  Home page:   ${state.url}
  Admin:       ${state.url}/admin

  Next:
   1. Open the admin page and sign in with the password above.
   2. Create a restaurant. Write down its login: it is shown once.
   3. Sign in at ${state.url}/owner
   4. Open "Affiche du comptoir": your friends scan this QR code.
   5. In the admin page, open "Emails et alertes": password emails, and an alert if the site stops.

  Changed something on the PC? Start put-online.cmd again and choose 1.
`);
