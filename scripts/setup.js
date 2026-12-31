import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { ROOT } from '../src/config.js';
import { hashSecret } from '../src/security.js';

const file = path.join(ROOT, '.env');
if (existsSync(file)) { console.log('Already set up (.env exists). Nothing changed.'); process.exit(0); }
const password = randomBytes(12).toString('base64url');
writeFileSync(file, `# Private file. Never share it or put it on GitHub.
SECRET=${randomBytes(32).toString('hex')}
ADMIN_HASH=${hashSecret(password)}
PORT=3000
# Public address used in the QR codes, for example https://my-name.example
BASE_URL=
# Set to 1 only when the site runs behind ngrok or another proxy you trust
TRUST_PROXY=0
`, { mode: 0o600 });
console.log(`\n  Setup done.\n\n  Your admin password:  ${password}\n\n  Write it down now. It is not shown again.\n`);
