// Customer list, live preview and number of customers, while the owner writes a message.
{
  const f = document.getElementById('notice');
  if (f) {
    const el = f.elements, N = JSON.parse(f.dataset.n), at = i => document.getElementById(i), rows = [...f.querySelectorAll('.pick li')], boxes = rows.map(r => r.querySelector('input'));
    const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    // The line "Bonjour [Aziz] [Emma] !" in front of the message. A touch on a name takes the customer away.
    const chip = (text, box) => { const e = document.createElement(box ? 'button' : 'span'); e.className = 'nameChip'; e.textContent = text; if (box) { e.type = 'button'; e.setAttribute('aria-label', tr('Enlever {0}', text)); e.addEventListener('click', () => { box.checked = false; draw(); }); } return e; };
    const hi = (show, pick, on) => {
      const line = at('hi'), [before, after] = line.dataset.hi.split(/\{[^}]+\}/); line.hidden = !show; if (!show) return;
      const list = pick ? on.slice(0, 5).map(b => chip(b.dataset.first, b)) : [chip(tr('le prénom'))]; if (pick && !on.length) list.push(chip('…')); if (on.length > 5 && pick) list.push(chip(`+${on.length - 5}`));
      line.replaceChildren(before, ...list, after);
    };
    // "Select all" works on the customers shown: after a search, only on those found.
    const every = f.querySelector('.every'), box = every.querySelector('input'), shown = () => boxes.filter((_, i) => !rows[i].hidden);
    const mark = () => { const s = shown(), n = s.filter(b => b.checked).length; every.hidden = !s.length; box.checked = n > 0 && n === s.length; box.indeterminate = n > 0 && n < s.length; every.querySelector('b').textContent = `${box.checked ? tr('Tout désélectionner') : tr('Tout sélectionner')} (${s.length})`; };
    box.addEventListener('input', () => { const on = box.checked; for (const b of shown()) b.checked = on; });
    const draw = () => {
      mark();
      const pick = el.who.value === 'pick', on = boxes.filter(b => b.checked), n = pick ? on.length : N[el.who.value];
      at('people').hidden = !pick;
      el.count.value = pick && n === 1 ? on[0].dataset.first : `${n} ${tr(plural(n) ? 'clients' : 'client')}`;
      at('send').textContent = !n ? (pick ? tr('Choisissez un client') : tr('Aucun client dans ce groupe')) : tr('Envoyer à {0}', el.count.value); at('send').disabled = !n;
      const names = pick ? on.map(b => b.dataset.first) : [], some = names[0] || 'Sarah', tag = /\{(pr[ée]nom|name)\}/gi, typed = el.text.value.trim(), hello = el.hello.checked && !typed.match(tag), fill = t => t.replace(tag, some);
      hi(hello, pick, on);
      at('pText').textContent = fill(`${hello ? `${at('hi').dataset.hi} ` : ''}${typed || tr('Votre message')}`);
      el.full.value = fill(`${hello ? `${at('hi').dataset.hi} ` : ''}${typed}`); at('each').hidden = n < 2 || !(hello || typed.match(tag));
      at('left').textContent = el.text.maxLength - el.text.value.length;
    };
    const find = at('find');
    find.addEventListener('input', () => { const q = plain(find.value.trim()), num = q.replace(/\D/g, '').replace(/^0+/, ''); let any = 0; for (const r of rows) { const ok = !q || plain(r.dataset.name).includes(q) || (num.length > 2 && r.dataset.num.includes(num)); r.hidden = !ok; any += ok; } at('none').hidden = any > 0; mark(); });
    find.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    at('ideas').hidden = false;
    at('ideas').addEventListener('click', e => {
      const b = e.target.closest('button'), t = el.text; if (!b) return;
      if (b.dataset.text) t.value = b.dataset.text; // a ready sentence, free to change
      t.focus(); draw();
    });
    f.addEventListener('input', draw); addEventListener('pageshow', draw); draw();
  }
}
