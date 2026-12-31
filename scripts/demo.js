// Adds one example restaurant with 90 invented customers and 6 months of visits, so every screen has something to show.
import { config } from '../src/config.js';
if (config.railway) { console.error('Not on the online site: it must never hold demo customers or demo passwords.'); process.exit(1); }
if (config.secret.length < 32) { console.error('Run first:  npm run setup'); process.exit(1); }
const { one, run, tx } = await import('../src/db.js');
const { createShop, addStaff } = await import('../src/shops.js');
const { join, dayOf } = await import('../src/core.js');
if (one("SELECT 1 FROM shops WHERE slug='restaurant-grill'")) { console.log('The demo restaurant already exists. Nothing changed.'); process.exit(0); }
const DAY = 86_400_000, HOUR = 3_600_000, now = Date.now();
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const made = createShop({ name: 'Restaurant Grill', email: 'demo@example.com', menu: 'Menu Grill', gift: 'une boisson' }, now - 180 * DAY);
const shop = one('SELECT * FROM shops WHERE id=?', made.id), staff = [addStaff(shop.id, 'Inès'), addStaff(shop.id, 'Yanis')];
run('UPDATE shops SET price_cents=1250 WHERE id=?', shop.id);
const names = 'Sarah Karim Julie Mehdi Emma Lucas Nadia Hugo Lina Paul Yasmine Théo Chloé Adam Manon Samir Léa Nabil Camille Rayan Zoé Malik Alice Idris Clara Walid Louise Bilal Jeanne Omar'.split(' ');
const midnight = Date.parse(dayOf(now)); // Paris is 1 or 2 hours ahead of this; close enough for examples
// Friday and Saturday evenings are busy, Tuesday is quiet.
const LIKE = [.6, .35, .7, .75, 1.3, 1.5, .8];
const time = ago => { const d = midnight - ago * DAY, wd = (new Date(d).getUTCDay() + 6) % 7; return { wd, at: d + ((rnd() < (wd >= 4 ? .3 : .55) ? 11 + rnd() * 2.500 : 18 + rnd() * 3)) * HOUR }; };
const people = [];
for (let i = 0; i < 90; i++) {
  // Five kinds of customers: contacted by an offer, lost, drifting away, regular, and one visit only
  const kind = i < 12 ? 'offer' : i < 24 ? 'lost' : i < 32 ? 'cooling' : i < 70 ? 'regular' : 'new';
  const start = kind === 'offer' ? 120 + rnd() * 50 : kind === 'new' ? rnd() * 80 : 60 + rnd() * 110;
  const stop = kind === 'offer' ? 75 + rnd() * 10 : kind === 'lost' ? 34 + rnd() * 22 : kind === 'cooling' ? 17 + rnd() * 10 : 0;
  const { id } = join(shop, { first: names[i % 30], phone: '063998' + String(i + 100).padStart(4, '0'), consent: i % 7 !== 6 }, now - Math.floor(start + 1) * DAY);
  let days = [];
  if (kind === 'new') { if (rnd() < .8) days = [Math.floor(start)]; }
  else for (let d = Math.floor(start); d >= stop; d -= 1) { const { wd } = time(d); if (rnd() < LIKE[wd] * (kind === 'regular' ? .13 : .11)) days.push(d); }
  if (kind !== 'new' && days.length < 2) days = [Math.floor(stop) + 12, Math.ceil(stop) + 1];
  if (kind === 'regular' && days.at(-1) > 13) days.push(1 + Math.floor(rnd() * 11));
  if (kind === 'offer' && i < 4) days.push(37 - i, 20 - i, 6 - i);
  people.push({ id, i, kind, days });
}
const returns = {};
tx(() => {
  for (const p of people) {
    let stamps = 1, given = 0, seen = null;
    for (const d of p.days) {
      const { at } = time(d); if (at > now) continue;
      const who = pick(staff).id, qty = rnd() < .8 ? 1 : 2, ev = (type, n, t, m = 'qr', mark = null) => Number(run('INSERT INTO events (shop_id,card_id,user_id,type,qty,method,at,day,mark) VALUES (?,?,?,?,?,?,?,?,?)', shop.id, p.id, who, type, n, m, t, dayOf(t), mark).lastInsertRowid);
      const id = ev('stamp', qty, at, rnd() < .07 ? 'code' : 'qr'); stamps += qty; seen = at;
      if (p.kind === 'offer' && p.i < 4 && d === 37 - p.i) returns[p.id] = id;
      if (stamps >= 5 && !given) { ev('gift', 1, at + 60_000, 'qr', 5); given = 32; }
      if (stamps >= 10) { ev('menu', 1, at + 120_000, 'qr', 32); stamps -= 10; given = 0; }
    }
    run('UPDATE cards SET stamps=?, given=?, last_visit=? WHERE id=?', stamps, given, seen, p.id);
  }
  const at = now - 40 * DAY, k = Number(run('INSERT INTO campaigns (shop_id,gift,at) VALUES (?,?,?)', shop.id, shop.gift, at).lastInsertRowid);
  for (const p of people.filter(x => x.kind === 'offer' && x.i % 7 !== 6)) { const held = p.i >= 10; run('INSERT INTO targets (campaign_id,card_id,held,sent_at,returned_event) VALUES (?,?,?,?,?)', k, p.id, held ? 1 : 0, held ? null : at + HOUR, returns[p.id] ?? null); }
});
// Two more restaurants, so the admin page shows different situations.
run("UPDATE shops SET city='Lyon', status='active', paid_until=? WHERE id=?", dayOf(now + 12 * DAY), shop.id);
run("INSERT INTO payments (shop_id,day,cents,months,before_until,before_status) VALUES (?,?,2900,1,NULL,'trial')", shop.id, dayOf(now - 18 * DAY));
const momo = createShop({ name: 'Chez Momo', email: 'momo@example.com', menu: 'Menu Kebab', gift: 'un dessert', city: 'Lyon', trial: 30 }, now - 26 * DAY), who = addStaff(momo.id, 'Sami');
createShop({ name: 'Burger du Parc', email: 'parc@example.com', menu: 'Menu Burger', gift: 'une boisson', city: 'Villeurbanne', trial: 30 }, now - 4 * DAY);
for (let i = 0; i < 12; i++) {
  const m = one('SELECT * FROM shops WHERE id=?', momo.id), { id } = join(m, { first: names[i + 4], phone: '063998' + String(i + 300).padStart(4, '0'), consent: true }, now - (24 - i) * DAY), at = now - (4 + i) * DAY;
  run("INSERT INTO events (shop_id,card_id,user_id,type,qty,method,at,day) VALUES (?,?,?,'stamp',1,'qr',?,?)", m.id, id, who.id, at, dayOf(at));
  run('UPDATE cards SET stamps=2, last_visit=? WHERE id=?', at, id);
}
console.log(`
  Demo restaurant ready (invented customers).

  Customer page:  /r/${made.slug}
  Till:           /staff/${made.slug}
${staff.map(s => `                  name: ${s.login}   code: ${s.pin}`).join('\n')}
  Owner page:     /owner                  email: ${made.email}   password: ${made.password}

  Write these down now. They are not shown again.
`);
