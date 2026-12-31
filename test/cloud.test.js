// The Vercel version, with a pretend storage: cards survive a restart, and two copies of the site do not erase each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

Object.assign(process.env, { NODE_ENV: 'test', VERCEL: '1', VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'site.test', BLOB_READ_WRITE_TOKEN: 'pretend' });
let bytes = null, version = 0, down = false;
const store = {
  head: async () => { if (!bytes) throw new Error('not found'); return { etag: `"${version}"` }; },
  // As on Vercel, the version given with the content cannot be used to save.
  get: async (_, o) => { assert.equal(o.access, 'private'); return { statusCode: 200, stream: new Blob([bytes]).stream(), blob: { etag: `W/"${version}"` } }; },
  put: async (_, b, o) => { assert.equal(o.access, 'private'); if (down) throw new Error('storage down'); if (bytes && o.ifMatch !== `"${version}"`) throw new Error('conflict'); bytes = Buffer.from(b); return { etag: `"${++version}"` }; },
};
// Each copy has its own modules and its own folder, like two Vercel machines.
const copies = [];
async function copy() {
  const { spawn } = await import('node:child_process');
  const p = spawn(process.execPath, ['--input-type=module', '-e', `
    import { BlobNotFoundError } from '@vercel/blob';
    import { handle, useStore } from ${JSON.stringify(new URL('../src/cloud.js', import.meta.url).href)};
    let n = 0; const wait = new Map(), ask = (op, ...a) => new Promise((ok, no) => { wait.set(++n, [ok, no]); process.send({ store: op, id: n, a }); });
    useStore({
      head: f => ask('head', f).catch(e => { throw e.message === 'not found' ? new BlobNotFoundError() : e; }),
      get: async (f, o) => { const r = await ask('get', f, o); return r && { ...r, stream: r.body && new Blob([Buffer.from(r.body, 'base64')]).stream() }; },
      put: (f, b, o) => ask('put', f, b.toString('base64'), o) });
    process.on('message', async m => {
      if (m.answer) { const [ok, no] = wait.get(m.answer); return m.error ? no(new Error(m.error)) : ok(m.value); }
      const r = await handle(new Request('https://site.test' + m.url, m.init), {});
      process.send({ page: m.page, status: r.status, cookies: r.headers.getSetCookie(), text: await r.text() });
    });`], { env: { ...process.env, DB_FILE: path.join(mkdtempSync(path.join(tmpdir(), 'cloud-')), 'db', 'app.db') }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  let out = '', n = 0; const pages = new Map(); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('message', async m => {
    if (m.page) return pages.get(m.page)(m);
    try {
      let value = m.store !== 'put' ? await store[m.store](...m.a) : await store.put(m.a[0], Buffer.from(m.a[1], 'base64'), m.a[2]);
      if (value?.stream) value = { statusCode: 200, blob: value.blob, body: Buffer.from(await new Response(value.stream).arrayBuffer()).toString('base64') };
      p.send({ answer: m.id, value });
    } catch (e) { p.send({ answer: m.id, error: e.message }); }
  });
  copies.push(p);
  const page = (url, init) => new Promise(ok => { pages.set(++n, ok); p.send({ page: n, url, init }); });
  const post = (url, data, cookie = '') => page(url, { method: 'POST', body: new URLSearchParams(data).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded', cookie } });
  return { page, post, out: () => out, stop: () => p.kill() };
}
test.after(() => copies.forEach(p => p.kill()));

const admin = (c, password) => c.post('/admin/login', { password });
test('Vercel: logins once, data kept after a restart, no overwriting between copies', async () => {
  const a = await copy();
  assert.equal((await a.page('/')).status, 200);
  const password = /Admin .* password: (\S+)/.exec(a.out())[1];
  const first = await admin(a, password); assert.equal(first.status, 303, first.text.slice(0, 300));
  const cookie = first.cookies.find(x => x.startsWith('s_admin')).split(';')[0]; assert.match(first.cookies.join(), /Secure/);

  // A second copy knows the same secrets and the session made by the first, and shows no login.
  const b = await copy();
  assert.equal((await b.page('/admin', { headers: { cookie } })).status, 200);
  assert.doesNotMatch(b.out(), /TEST LOGINS/);

  // Each copy adds a card. The third one must find both.
  const join = (c, first, phone) => c.post('/r/restaurant-grill', { first, phone, phone_cc: 'FR', consent: '1', ok: '1' });
  const ja = await join(a, 'Awa', '0639980001'), jb = await join(b, 'Bilal', '0639980002');
  assert.equal(ja.status, 303, ja.text.replace(/<[^>]+>/g, ' ').slice(0, 600)); assert.equal(jb.status, 303);
  a.stop(); b.stop();
  const c = await copy(), card = r => r.cookies.map(x => x.split(';')[0]).join('; ');
  assert.match((await c.page('/c', { headers: { cookie: card(ja) } })).text, /Awa/);
  assert.match((await c.page('/c', { headers: { cookie: card(jb) } })).text, /Bilal/);

  // The storage refuses: the visitor is told, and nothing half-saved stays.
  down = true; assert.equal((await join(c, 'Chloé', '0639980003')).status, 503);
  down = false; assert.equal((await join(c, 'Chloé', '0639980003')).status, 303);
});
