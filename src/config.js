import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(ROOT, '.env');
if (existsSync(envFile) && process.env.NODE_ENV !== 'test') process.loadEnvFile(envFile);

// Phone test mode: opens the site to devices on the same Wi-Fi, for tests only.
const lan = process.env.LAN === '1';

// Online test mode: a temporary https address, made by scripts/online.js.
const online = process.env.ONLINE === '1';

// On Railway (put-online.cmd): the address and the disk come from Railway itself.
const railway = !!process.env.RAILWAY_ENVIRONMENT_ID, disk = process.env.RAILWAY_VOLUME_MOUNT_PATH;

// On Vercel (tests only): the disk is read-only except /tmp, so cloud.js keeps the database in the Vercel storage.
const vercel = !!process.env.VERCEL, site = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;

export const config = {
  lan, online, railway, vercel,
  // Without its disk, every card would be lost at each update: the server refuses to start.
  noDisk: railway && !disk && !process.env.DB_FILE,
  lanUrl: '', // filled in at start, for example http://192.168.1.20:3000
  port: Number(process.env.PORT || 3000),
  secret: process.env.SECRET || '',
  adminHash: process.env.ADMIN_HASH || '',
  // Public address, used in the counter QR code. Example: https://my-name.example
  baseUrl: (lan ? '' : process.env.BASE_URL || (railway && process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : vercel && site ? `https://${site}` : '')).replace(/\/$/, ''),
  // Set to 1 only behind a proxy you trust (ngrok, Caddy...). Used for rate limits.
  trustProxy: !lan && (railway || vercel || process.env.TRUST_PROXY === '1'),
  dbFile: process.env.DB_FILE || (vercel ? '/tmp/loyalty/app.db' : disk && railway ? path.join(disk, 'app.db') : path.join(ROOT, 'data', 'app.db')),
};
