import { serve } from '@hono/node-server';
import { config } from './config.js';
import { lanAddresses } from './network.js';

if (config.secret.length < 32 || !config.adminHash) {
  console.error('\n  The project is not set up yet. Run:  npm run setup\n');
  process.exit(1);
}
if (config.noDisk) { console.error('\n  No disk on Railway: add a volume with the path /data, then deploy again.\n'); process.exit(1); }
const { app } = await import('./app.js');
const { flush } = await import('./push.js');
const { runAuto } = await import('./cases.js');
const { sync } = await import('./wallet.js');

let phone = '';
if (config.lan) {
  const list = await lanAddresses();
  if (!list.length) { console.error('\n  No Wi-Fi or network address found. Connect this PC to your Wi-Fi, then try again.\n'); process.exit(1); }
  config.lanUrl = `http://${list[0].ip}:${config.port}`;
  phone = `
  PHONE TEST MODE: devices on your Wi-Fi can open this site.
  Start here:  http://localhost:${config.port}/phone
  On the phone: ${config.lanUrl}${list.length > 1 ? `\n  If it does not open, try: ${list.slice(1).map(x => `http://${x.ip}:${config.port}`).join('  or  ')}` : ''}
`;
}
// Without phone mode, only this PC can open the site (a tunnel such as ngrok still works).
const server = serve({ fetch: app.fetch, port: config.port, hostname: config.lan || config.railway ? '0.0.0.0' : process.env.HOST || 'localhost' }, () => console.log(config.railway ? `Loyalty card is running: ${config.baseUrl || 'no address yet'}` : `${phone}
  Loyalty card is running
  Owner page:  http://localhost:${config.port}/owner
  Your page:   http://localhost:${config.port}/admin
  Stop with Ctrl + C
`));
// Offers waiting for the morning, or for a phone that did not answer.
const sendWaiting = () => flush().then(() => runAuto()).then(() => sync()).catch(e => console.error(e));
sendWaiting(); setInterval(sendWaiting, 5 * 60_000).unref();
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `\n  Port ${config.port} is already used. Close the other loyalty card window first.\n` : e); process.exit(1); });
