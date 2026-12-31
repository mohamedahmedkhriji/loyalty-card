const $ = i => document.getElementById(i), video = $('video'), out = $('result');
const stamps = n => `${n} ${tr(plural(n) ? 'tampons' : 'tampon')}`;
let stream, busy = false, card, qty = 1;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

async function send(path, data) {
  let r;
  try { r = await fetch('/staff/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); }
  catch { throw Object.assign(new Error(tr('Pas de connexion. Réessayez.')), { net: true }); }
  const j = await r.json().catch(() => ({ error: tr('Réessayez dans un instant.') }));
  if (r.status === 401) location.href = '/staff';
  if (!r.ok) throw new Error(j.error);
  return j;
}
function ready() { busy = false; card = null; out.replaceChildren(); $('scan').hidden = false; $('code').value = ''; scrollTo(0, 0); }
function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; $('camera').hidden = false; }
function trouble(e) { $('scan').hidden = true; const d = el('div', 'warn'); d.append(el('h2', '', e.message)); out.replaceChildren(d, btn(tr('Scanner une autre carte'), 'go', ready)); }
async function find(data) {
  if (busy) return; busy = true;
  try { card = await send('lookup', data); qty = 1; show(); } catch (e) { trouble(e); }
}
async function doIt(type, done, at) {
  out.querySelectorAll('button').forEach(b => b.disabled = true);
  const data = { ticket: card.ticket, type, qty, at, reqId: Date.now().toString(36) + Math.random().toString(36).slice(2, 12) };
  for (let i = 0; ; i++) {
    try { card = await send('act', data); return show(done); }
    // The request id is the same each time, so a retry can never add two stamps.
    catch (e) { if (!e.net || i === 2) return trouble(e); await new Promise(r => setTimeout(r, 800)); }
  }
}
function show(done) {
  $('scan').hidden = true;
  const parts = [];
  if (done) { const d = el('div', 'done'); d.append(el('h2', '', tr('C’est fait')), el('p', '', `${done} · ${card.first}, ${stamps(card.stamps)}`)); parts.push(d); }
  else parts.push(el('h2', 'who', card.first), el('p', 'small', `${tr('Carte {0}', card.code)} · ${stamps(card.stamps)}`));
  if (!done && card.waitMin) { const d = el('div', 'warn'); d.append(el('h2', '', tr('Carte déjà tamponnée')), el('p', '', tr('Prochain tampon possible dans {0} min.', card.waitMin))); parts.push(d); }
  if (!card.waitMin) {
    const g = el('div', 'three'), add = btn('', 'go', () => doIt('stamp', `+${qty}`)), label = () => { add.textContent = tr('Ajouter {0}', stamps(qty)); [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === qty)); };
    for (const n of [1, 2, 3]) g.append(btn(n, '', () => { qty = n; label(); }));
    label(); parts.push(el('p', 'q', tr('Combien de menus ?')), g, add);
  }
  if (card.offer) parts.push(btn(tr('Offre : donner {0}', card.offer), 'gift', () => doIt('offer', tr('Offre donnée'))));
  if (card.birthday) parts.push(btn(tr('Anniversaire : donner {0}', card.birthday), 'gift', () => doIt('birthday', tr('Cadeau d’anniversaire donné'))));
  for (const g of card.gifts) parts.push(btn(tr('Cadeau : donner {0}', g.name), 'gift', () => doIt('gift', tr('Cadeau donné'), g.at)));
  if (card.menu && !card.gifts.length) parts.push(btn(tr('Offrir : {0}', card.menu), 'gift', () => doIt('menu', tr('Menu offert'))));
  parts.push(btn(tr('Carte suivante'), done ? 'go' : 'alt', ready));
  if (!done) parts.push(btn(tr('Mettre la carte sur un nouveau téléphone'), 'link', recover));
  out.replaceChildren(...parts);
}
async function recover() {
  try {
    const { svg } = await send('recover', { ticket: card.ticket }), box = el('div', 'qr big');
    box.append(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement);
    out.replaceChildren(el('h2', '', tr('Le client scanne ce code')), el('p', '', tr('Vérifiez d’abord que la carte est bien la sienne : demandez son prénom et son numéro. Valable 10 minutes.')), box, btn(tr('Terminé'), 'go', ready));
  } catch (e) { trouble(e); }
}
$('manual').addEventListener('submit', e => { e.preventDefault(); find({ code: $('code').value }); });
$('camera').addEventListener('click', async () => {
  if (!navigator.mediaDevices) return alertCam(tr('La caméra demande une adresse en https. Tapez le numéro de la carte.'));
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = stream; await video.play(); $('camera').hidden = true; tick();
  } catch { alertCam(tr('La caméra est bloquée. Autorisez-la dans le navigateur, ou tapez le numéro.')); }
});
function alertCam(t) { let p = $('camErr'); if (!p) { p = el('p', 'err'); p.id = 'camErr'; $('manual').before(p); } p.textContent = t; }
const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
function tick() {
  if (!stream) return;
  if (!busy && !document.hidden && video.videoWidth) {
    const k = Math.min(1, 640 / video.videoWidth); cv.width = video.videoWidth * k; cv.height = video.videoHeight * k;
    cx.drawImage(video, 0, 0, cv.width, cv.height);
    const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
    if (r?.data) find({ qr: r.data });
  }
  setTimeout(tick, 120);
}
addEventListener('pagehide', stopCam);
