const $ = i => document.getElementById(i), root = document.querySelector('.mycard'), flip = $('flip'), say = $('say');
const layers = [...document.querySelectorAll('.lay')], spots = [...document.querySelectorAll('.spot')];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, ms));
const NAMES = [ // translated when shown
  'Le pain est posé', 'La sauce est dedans', 'La salade est dedans', 'La tomate est dedans', 'Le steak est dedans', 'Le fromage est dedans', 'Les oignons sont dedans', 'Les cornichons sont dedans', 'Les poivrons sont dedans', 'Burger complet'];
const COLORS = ['#efae57', '#6da544', '#e2553d', '#ffc83d', '#f08a24', '#b07bc0'];
const { menu, code } = root.dataset, GIFTS = JSON.parse(root.dataset.gifts), KEY = 'seen:' + code;
let now = { stamps: +root.dataset.stamps, given: +root.dataset.given, line: say.textContent }, playing = false, touched = 0;

const remember = n => { try { localStorage.setItem(KEY, n); } catch {} };
const seen = () => { try { return Math.min(+localStorage.getItem(KEY) || 0, now.stamps); } catch { return now.stamps; } };

function turn(back) {
  flip.classList.toggle('turned', back);
  flip.querySelector('.front').setAttribute('aria-hidden', back); flip.querySelector('.back').setAttribute('aria-hidden', !back);
}
flip.addEventListener('click', () => { touched = Date.now(); turn(!flip.classList.contains('turned')); });

async function speak(text, joy) {
  if (say.textContent === text) return say.classList.toggle('joy', !!joy);
  say.classList.add('swap'); await wait(180);
  say.textContent = text; say.classList.toggle('joy', !!joy); say.classList.remove('swap');
}
function paint(n) {
  n = Math.min(n, 10);
  layers.forEach((l, i) => l.classList.toggle('off', i >= n)); spots.forEach((s, i) => s.classList.toggle('on', i < n)); $('num').textContent = n;
}
// Small pieces that rise and settle softly. No flashes.
function confetti(el, many) {
  if (calm.matches || !el.animate) return;
  const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  for (let i = 0; i < (many ? 46 : 16); i++) {
    const e = document.createElement('span'), w = 7 + Math.random() * 7, a = Math.random() * Math.PI * 2, d = (many ? 90 : 45) + Math.random() * (many ? 130 : 45), dx = Math.cos(a) * d, dy = Math.sin(a) * d - (many ? 60 : 25), r = Math.random() * 300 - 150;
    e.className = 'bit'; e.style.cssText = `width:${w}px;height:${w * (i % 3 ? .6 : 1)}px;background:${COLORS[i % COLORS.length]};border-radius:${i % 3 ? '60% 20%' : '50%'}`;
    document.body.append(e);
    e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x + dx * .8}px,${y + dy}px) rotate(${r * .6}deg)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${x + dx}px,${y + dy + 120}px) rotate(${r}deg)`, opacity: 0 }],
      { duration: (many ? 2100 : 1300) + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' }).finished.finally(() => e.remove());
  }
}
async function celebrate(from, to) {
  playing = true; from = Math.min(from, 10); to = Math.min(to, 10);
  paint(from);
  if (calm.matches) { paint(to); await speak(joyText(from, to), true); await wait(2500); await speak(now.line); remember(now.stamps); playing = false; return; }
  await wait(250); turn(true); await wait(700);
  for (let i = from; i < to; i++) {
    const ink = spots[i].querySelector('.ink'), end = getComputedStyle(ink).transform;
    spots[i].classList.add('on');
    ink.animate([{ transform: `${end} scale(1.7)`, opacity: 0 }, { transform: `${end} scale(.92)`, opacity: 1, offset: .62 }, { transform: end, opacity: 1 }], { duration: 430, easing: 'cubic-bezier(.3,.7,.3,1)' });
    navigator.vibrate?.(25);
    setTimeout(() => confetti(spots[i]), 240);
    await wait(340);
  }
  speak(joyText(from, to), true);
  const t = touched; await wait(1300);
  if (t === touched) { turn(false); await wait(620); }
  for (let i = from; i < to; i++) {
    const l = layers[i]; l.classList.remove('off'); $('num').textContent = i + 1;
    l.animate([{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .55, easing: 'ease-out' }, { transform: 'scale(1.05,.8)', offset: .7 }, { transform: 'scale(.99,1.05)', offset: .85 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'ease-in' });
    await wait(260);
  }
  const big = won(from, to).length || to === 10;
  await wait(300);
  if (big) { confetti(document.querySelector('.burger'), true); navigator.vibrate?.([40, 60, 40]); }
  await wait(big ? 2600 : 1400);
  await speak(now.line); paint(now.stamps); remember(now.stamps); playing = false;
}
const won = (from, to) => GIFTS.filter(g => from < g.at && to >= g.at);
const joyText = (from, to) => to === 10 && from < 10 ? tr('Burger complet ! {0} offert', menu) : won(from, to).length ? tr('Bravo ! Vous gagnez {0}', won(from, to).map(g => g.name).join(tr(' et '))) : to - from > 1 ? tr('{0} ingrédients de plus !', to - from) : from === 0 ? tr('Bienvenue ! Le pain est posé') : to > from ? tr('{0} !', tr(NAMES[to - 1])) : tr('Tampon ajouté !');

function update(s) {
  const old = now; now = s;
  const party = $('party'); party.hidden = !s.birthday; party.querySelector('span').textContent = s.birthday;
  document.dispatchEvent(new CustomEvent('card', { detail: s }));
  const box = $('offer'); box.hidden = !s.offer; box.querySelector('span').textContent = s.offer;
  const mail = $('inbox'), fresh = JSON.stringify(s.inbox);
  if (mail.dataset.seen !== fresh) {
    mail.dataset.seen = fresh; mail.hidden = !s.inbox.length;
    mail.querySelector('ul').replaceChildren(...s.inbox.map(m => { const li = document.createElement('li'), d = document.createElement('small'); d.textContent = m.when; li.append(m.text, d); return li; }));
  }
  if (playing) return;
  if (s.stamps > old.stamps) return celebrate(old.stamps, s.stamps);
  if (s.stamps !== old.stamps || s.given !== old.given) {
    paint(s.stamps); remember(s.stamps);
    if (old.stamps - s.stamps === 10 || s.given > old.given) { playing = true; turn(false); speak(tr('Bon appétit !'), true).then(() => wait(2800)).then(() => speak(now.line)).then(() => { playing = false; }); return; }
  }
  speak(s.line);
}
async function live() {
  if (document.hidden) return;
  try {
    const r = await fetch('/c/live');
    if (r.status === 404) return location.reload();
    if (!r.ok) throw 0;
    const s = await r.json(), qr = $('qr');
    if (qr.dataset.s !== s.qr) { qr.dataset.s = s.qr; qr.innerHTML = s.qr; }
    update(s); $('net').hidden = true;
  } catch { $('net').hidden = false; }
}
turn(false);
if (now.stamps > seen()) celebrate(seen(), now.stamps); else remember(now.stamps);
setInterval(live, 3000);
document.addEventListener('visibilitychange', live);
