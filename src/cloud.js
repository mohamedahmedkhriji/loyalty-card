// Vercel only, for tests with friends. Vercel keeps nothing on its disk, so the database file is copied
// to a private Vercel Blob store after each change, and read back when the site wakes up.
// Two copies of the site never overwrite each other: a save is refused if the stored file is newer.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import * as blob from '@vercel/blob';
import { config } from './config.js';

const FILE = `${process.env.VERCEL_ENV || 'development'}/app.db`, EVERY = 60_000;
const ready = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
let store = blob, etag, checked = 0, base, app, starting, queue = Promise.resolve();
export const useStore = x => { store = x; }; // tests

const oneByOne = job => { const r = queue.then(job); queue = r.catch(() => {}); return r; };

// The stored file when it is newer than ours. null: nothing new, or nothing stored yet.
// The version comes from head(): the one given with the content is written differently, and put() refuses it.
// It is asked first, so if the file changes in between, our next save is refused instead of erasing the change.
async function read() {
  let now; try { now = (await store.head(FILE)).etag; } catch (e) { if (e instanceof blob.BlobNotFoundError) return null; throw e; }
  checked = Date.now(); if (now === etag) return null;
  const r = await store.get(FILE, { access: 'private', useCache: false }); if (!r?.stream) throw new Error('The stored database could not be read');
  const bytes = Buffer.from(await new Response(r.stream).arrayBuffer());
  etag = now; return bytes;
}
async function save() {
  const r = await store.put(FILE, base.dump(), { access: 'private', contentType: 'application/octet-stream', ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }) });
  etag = r.etag; checked = Date.now();
}
function secrets() {
  const get = k => base.one('SELECT v FROM cloud WHERE k=?', k)?.v;
  config.secret = get('secret'); config.adminHash = get('admin');
}
async function refresh() { const bytes = await read(); if (bytes) { base.reload(bytes); secrets(); } }

async function start() {
  if (!ready()) throw new Error('No storage: connect a private Blob store to this project, then deploy again.');
  const dir = path.dirname(config.dbFile); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const old = await read(); if (old) writeFileSync(config.dbFile, old);
  base = await import('./db.js');
  let logins = '';
  if (!old) {
    const { hashSecret } = await import('./security.js'), { createShop, addStaff } = await import('./shops.js');
    const admin = randomBytes(12).toString('base64url');
    base.db.exec('CREATE TABLE cloud (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    base.run('INSERT INTO cloud VALUES (?,?),(?,?)', 'secret', randomBytes(32).toString('hex'), 'admin', hashSecret(admin));
    const s = createShop({ name: 'Restaurant Grill', email: 'demo@example.com', menu: 'Menu Grill', gift: 'une boisson' }), t = addStaff(s.id, 'Test');
    logins = `TEST LOGINS, shown once. Write them down.\nTill   /staff/${s.slug}   name: ${t.login}   code: ${t.pin}\nOwner  /owner   email: ${s.email}   password: ${s.password}\nAdmin  /admin   password: ${admin}`;
    // Another copy of the site may have started at the same moment: then its file wins.
    try { await save(); } catch (e) { const other = await read(); if (!other) throw e; base.reload(other); logins = ''; }
  }
  secrets();
  ({ app } = await import('./app.js'));
  if (logins) console.log(logins);
}

const SORRY = 'Réessayez dans un instant. / Please try again in a moment.';
export async function handle(request, env) {
  // A failed start is tried again at the next visit.
  try { await (starting ??= start()); } catch (e) { starting = undefined; console.error(e); return new Response(SORRY, { status: 503 }); }
  const { method } = request, { pathname } = new URL(request.url);
  if (method === 'GET' || method === 'HEAD' || pathname === '/u') {
    if (Date.now() - checked > EVERY) { checked = Date.now(); await oneByOne(refresh).catch(e => console.error(e)); }
    return app.fetch(request, env);
  }
  // Changes go one at a time: read the latest file, change it, store it, and only then answer.
  return oneByOne(async () => {
    const count = () => base.one('SELECT total_changes() n').n;
    try {
      await refresh(); const before = count(), answer = await app.fetch(request, env);
      if (count() !== before) await save();
      return answer;
    } catch (e) {
      // Not stored: go back to the stored file, so nobody sees a stamp that does not exist.
      console.error(e); etag = undefined; await refresh().catch(x => console.error(x));
      const json = pathname.includes('/api/');
      return new Response(json ? JSON.stringify({ error: SORRY }) : SORRY, { status: 503, headers: { 'Content-Type': json ? 'application/json' : 'text/plain; charset=utf-8' } });
    }
  });
}
