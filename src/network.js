import { createSocket } from 'node:dgram';
import { networkInterfaces } from 'node:os';

const isPrivate = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const VIRTUAL = /vethernet|wsl|virtualbox|vmware|docker|hyper-v|tailscale|zerotier|vpn|tun|tap/i;

export function addresses(list = networkInterfaces()) {
  const all = Object.entries(list).flatMap(([name, a]) => a.filter(x => x.family === 'IPv4' && !x.internal && isPrivate(x.address)).map(x => ({ name, ip: x.address })));
  const score = x => (VIRTUAL.test(x.name) ? 10 : 0) + (/wi-?fi|wlan|wireless|sans fil/i.test(x.name) ? 0 : 1);
  return all.sort((a, b) => score(a) - score(b));
}
// Asks the system which address it uses to go out. Nothing is sent.
const route = () => new Promise(done => {
  const s = createSocket('udp4'), end = ip => { try { s.close(); } catch {} done(ip); };
  s.on('error', () => end(null));
  s.connect(53, '1.1.1.1', () => end(s.address().address));
});
export async function lanAddresses() {
  // LAN_IP in .env forces one address, if the wrong one is picked.
  if (process.env.LAN_IP) return [{ name: 'LAN_IP', ip: process.env.LAN_IP }];
  const list = addresses(), out = await route(), i = list.findIndex(x => x.ip === out && !VIRTUAL.test(x.name));
  if (i > 0) list.unshift(...list.splice(i, 1));
  return list;
}
