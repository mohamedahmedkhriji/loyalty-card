{
const $ = i => document.getElementById(i), hero = document.querySelector('.try'), flip = $('flip'), say = $('say');
const layers = [...flip.querySelectorAll('.lay')], spots = [...flip.querySelectorAll('.spot')], calm = matchMedia('(prefers-reduced-motion: reduce)');
const WHAT = [tr('Le pain'), tr('La sauce'), tr('La salade'), tr('La tomate'), tr('Le steak'), tr('Le fromage'), tr('Les oignons'), tr('Les cornichons'), tr('Les poivrons'), tr('Le chapeau')];
const TINT = ['#efae57', '#6da544', '#e2553d', '#ffc83d', '#f08a24', '#b07bc0'];
let n = 3;
flip.addEventListener('click', () => flip.classList.toggle('turned'));
const paint = () => { layers.forEach((l, i) => l.classList.toggle('off', i >= n)); spots.forEach((s, i) => s.classList.toggle('on', i < n)); $('num').textContent = n; };
function bits(el, many) {
  if (calm.matches || !el.animate) return;
  const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  for (let i = 0; i < many; i++) {
    const e = document.createElement('span'), w = 7 + Math.random() * 7, a = Math.random() * 6.3, d = 50 + Math.random() * 110, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 50, r = Math.random() * 300 - 150;
    e.className = 'bit'; e.style.cssText = `width:${w}px;height:${w * (i % 3 ? .6 : 1)}px;background:${TINT[i % 6]};border-radius:${i % 3 ? '60% 20%' : '50%'}`; document.body.append(e);
    e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x + dx * .8}px,${y + dy}px) rotate(${r * .6}deg)`, opacity: 1, offset: .35 }, { transform: `translate(${x + dx}px,${y + dy + 120}px) rotate(${r}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' }).finished.finally(() => e.remove());
  }
}
$('stamp').addEventListener('click', () => {
  if (n === 10) { n = 1; paint(); say.className = 'say'; say.textContent = tr('Une nouvelle carte commence.'); $('stamp').textContent = tr('Ajouter un tampon'); return; }
  n++; paint(); const back = flip.classList.contains('turned'), l = layers[n - 1], ink = spots[n - 1].querySelector('.ink');
  if (!calm.matches && l.animate) {
    if (back) ink.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .6 }, { transform: getComputedStyle(ink).transform, opacity: 1 }], { duration: 430 });
    else l.animate([{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .55 }, { transform: 'scale(1.05,.8)', offset: .72 }, { transform: 'none' }], { duration: 560, easing: 'ease-in' });
  }
  const win = n === 5 || n === 10; setTimeout(() => bits(flip, win ? 40 : 12), 260);
  say.className = 'say' + (win ? ' joy' : ''); say.textContent = n === 5 ? tr('Bravo ! Une boisson offerte') : n === 10 ? tr('Burger complet ! Menu offert') : tr('{0}. Encore {1} pour {2}.', WHAT[n - 1], (n < 5 ? 5 : 10) - n, n < 5 ? tr('une boisson') : tr('un menu offert'));
  if (n === 10) $('stamp').textContent = tr('Recommencer une carte');
});
$('mine').addEventListener('input', e => {
  const t = e.target.value.trim() || 'Restaurant Grill';
  $('shop').textContent = t; $('shop').classList.toggle('long', t.length > 18); document.querySelector('.who2').textContent = t;
  if ($('fShop')) $('fShop').value = e.target.value.trim();
});
$('oui').addEventListener('click', () => { $('oui').hidden = true; document.querySelector('.after').hidden = false; bits($('talk'), 26); });
// The small burger gains one ingredient at a time while reading.
const bar = $('follow'), mini = [...bar.querySelectorAll('.lay')], label = $('layer'), end = $('contact');
let last = 0;
const read = () => {
  const total = end.offsetTop - innerHeight * .6, k = Math.max(1, Math.min(10, 1 + Math.floor(scrollY / total * 9.5)));
  if (k !== last) { last = k; mini.forEach((l, i) => l.classList.toggle('off', i >= k)); label.textContent = k === 1 ? tr('Descendez, le burger se construit') : k === 10 ? tr('Burger complet !') : tr('{0}, c’est fait', WHAT[k - 1]); }
  bar.classList.toggle('away', scrollY < 260 || end.getBoundingClientRect().top < innerHeight * .75);
};
addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read();
}
