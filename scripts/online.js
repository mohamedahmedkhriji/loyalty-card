// Gives the site a temporary https address, to test notifications on a real phone.
// The QR code is shown only after the address really answers.
import { spawn } from 'node:child_process';
import { Resolver, lookup } from 'node:dns/promises';
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), env = path.join(root, '.env'), logFile = path.join(root, 'data', 'online.log');
if (!existsSync(env)) { console.error('Run first:  npm run setup'); process.exit(1); }
process.loadEnvFile(env);
mkdirSync(path.dirname(logFile), { recursive: true }); writeFileSync(logFile, '');
const note = t => { try { appendFileSync(logFile, `${new Date().toISOString()} ${t}\n`); } catch { /* the log is only a help */ } };
const local = `http://localhost:${process.env.PORT || 3000}`, wait = ms => new Promise(r => setTimeout(r, ms));
let tunnel, running = false;
const end = text => { note(text); console.error(`\n  ${text}\n`); running = false; tunnel?.kill(); process.exit(1); };
process.on('exit', () => tunnel?.kill()); process.on('SIGINT', () => process.exit(0));

// Is the address known? Asked over https, because some internet providers answer "does not exist" to normal questions.
const askSafe = async host => {
  for (const url of [`https://1.1.1.1/dns-query?name=${host}&type=A`, `https://dns.google/resolve?name=${host}&type=A`]) {
    try { const j = await (await fetch(url, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(5000) })).json(), ip = j.Answer?.find(a => a.type === 1)?.data; note(`safe name: ${ip || `status ${j.Status}`}`); if (ip) return ip; } catch (e) { note(`safe name: ${e.cause?.code || e.name}`); }
  }
  return null;
};
const dns = new Resolver({ timeout: 3000, tries: 1 }); dns.setServers(['1.1.1.1', '8.8.8.8']);
const askPlain = async host => { try { return (await dns.resolve4(host))[0]; } catch (e) { note(`name: ${e.code}`); return null; } };
const status = (host, ip) => new Promise((ok, no) => {
  const o = { host, path: '/', timeout: 6000, lookup: (_, x, cb) => x?.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4) };
  const q = https.get(o, r => { r.resume(); ok(r.statusCode); }); q.on('timeout', () => q.destroy(new Error('timeout'))); q.on('error', no);
});
// '' when the address answers. Sets "hidden" when only this internet connection hides the name.
let hidden = false;
async function answers(host, alive) {
  let last = 'name not found';
  for (let i = 0; i < 14 && alive(); i++) {
    await wait(3000);
    const ip = await askSafe(host) || await askPlain(host); if (!ip) continue;
    // 502 is fine: the service reached this PC, and the site itself starts just after. 530 means no connection yet.
    try { const s = await status(host, ip); last = `answer: ${s}`; note(last); if (s !== 530 && s !== 404) { hidden = !await lookup(host).then(() => true, () => false); note(`this connection knows the name: ${!hidden}`); return ''; } } catch (e) { last = `connection: ${e.code || e.message}`; note(last); }
  }
  return last;
}

// Another black window still open would answer in place of this one, without notifications.
const busy = host => new Promise(ok => { const s = net.connect({ port: Number(process.env.PORT || 3000), host }); s.setTimeout(1500, () => { s.destroy(); ok(false); }); s.on('connect', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); });
if (await busy('127.0.0.1') || await busy('::1')) end('Another black window of this app is still open. Close it, then start again.');

// Two free services give a temporary https address. The second one uses the ssh tool that is already in Windows.
const WAYS = {
  cloudflare: { cmd: 'cloudflared', args: ['tunnel', '--no-autoupdate', '--url', local], address: /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/, ready: /Registered tunnel connection/, missing: 'cloudflared was not found' },
  'localhost.run': { cmd: 'ssh', args: ['-T', '-o', 'StrictHostKeyChecking=accept-new', '-o', 'ServerAliveInterval=30', '-o', 'ExitOnForwardFailure=yes', '-o', 'BatchMode=yes', '-R', `80:127.0.0.1:${process.env.PORT || 3000}`, 'nokey@localhost.run'], address: /https:\/\/[a-z0-9-]+\.lhr\.[a-z]+/, ready: /tunneled with tls/, missing: 'ssh was not found' },
};
function open(name) {
  const way = WAYS[name];
  return new Promise(done => {
    let log = '', address = '', found = false, alive = true;
    const mine = tunnel = spawn(way.cmd, way.args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }), late = setTimeout(() => done({ why: `${name} did not answer` }), 40_000);
    mine.on('error', () => { alive = false; clearTimeout(late); done({ why: way.missing }); });
    mine.on('exit', () => { alive = false; clearTimeout(late); if (running && mine === tunnel) end('The online address stopped. Close this window and start again.'); done({ why: `${name} stopped` }); });
    const read = async d => {
      note(String(d).trimEnd()); if (found) return;
      log += d; address ||= way.address.exec(log)?.[0] || ''; if (!address || !way.ready.test(log)) return;
      found = true; clearTimeout(late); console.log('  Address received. Checking that phones can open it (up to 1 minute). Please do not close this window...');
      const why = await answers(new URL(address).host, () => alive); done(why ? { why } : { address });
    };
    mine.stdout.on('data', read); mine.stderr.on('data', read);
  });
}

let r;
for (const name of Object.keys(WAYS)) {
  console.log(name === 'cloudflare' ? '\n  Asking Cloudflare for a temporary address...' : `\n  It did not work. Trying a second free service, ${name}...`); note(`--- ${name}`);
  r = await open(name); if (r.address) break;
  note(`failed: ${r.why}`); tunnel.kill();
}
if (!r.address) end(`The online address does not work from this connection (${r.why}).\n  Try this: connect the PC to your phone's mobile hotspot, turn off any VPN, and start again.`);
running = true; note(`ready ${r.address}`);
Object.assign(process.env, { ONLINE: '1', HIDDEN: hidden ? '1' : '', LAN: '', BASE_URL: r.address, TRUST_PROXY: '1' });
await import('../src/server.js');
console.log(`  ONLINE TEST MODE - the address was checked and works\n  Start here:    ${local}/phone\n  On the phone:  ${r.address}\n${hidden ? '\n  IMPORTANT: your internet provider hides this address on this Wi-Fi.\n  On the phone, turn Wi-Fi OFF and use mobile data.\n\n' : ''}  Anyone with this address can open the site while this window is open. The admin page stays on this PC.\n`);
if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', `${local}/phone`], { stdio: 'ignore', windowsHide: true });
