// Country list with flags in front of every phone number. Without scripts, the plain list of the browser stays.
{
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const flag = i => { const f = make('i', 'flag'); f.setAttribute('aria-hidden', 'true'); f.style.setProperty('--x', i % 16); f.style.setProperty('--y', Math.floor(i / 16)); return f; };
  for (const box of document.querySelectorAll('.tel')) {
    const select = box.querySelector('select'), input = box.querySelector('input'), label = box.querySelector('label'), options = [...select.options], id = select.id;
    const button = make('button', 'ccBtn'); button.type = 'button'; button.id = `${id}_b`; button.setAttribute('aria-haspopup', 'listbox'); button.setAttribute('aria-expanded', 'false');
    label.id = `${id}_l`; label.htmlFor = button.id; button.setAttribute('aria-labelledby', `${label.id} ${button.id}`); select.hidden = true; select.after(button);
    let panel, search, list, none, rows = [], at = -1;
    const now = () => select.selectedOptions[0], paint = () => { const o = now(); button.replaceChildren(flag(o.dataset.i), make('b', '', `${o.value} +${o.dataset.dial}`)); input.placeholder = o.dataset.ex; };
    const pick = o => { select.value = o.value; paint(); };
    const mark = i => { rows[at]?.classList.remove('on'); at = i; const r = rows[at]; if (!r) return search.removeAttribute('aria-activedescendant'); r.classList.add('on'); search.setAttribute('aria-activedescendant', r.id); r.scrollIntoView({ block: 'nearest' }); };
    const fill = () => {
      const q = plain(search.value.trim()).replace(/^(\+|00)/, ''), shown = options.filter(o => !q || o.dataset.dial.startsWith(q) || o.value.toLowerCase() === q || plain(o.dataset.name).split(/[\s-]+/).some(w => w.startsWith(q)) || plain(o.dataset.name).includes(q) || plain(o.dataset.own).includes(q) || plain(o.dataset.also).startsWith(q));
      if (q) shown.sort((a, b) => (b.value.toLowerCase() === q) - (a.value.toLowerCase() === q) || (b.dataset.dial === q) - (a.dataset.dial === q) || (b.dataset.dial === q && !!b.dataset.main) - (a.dataset.dial === q && !!a.dataset.main) || plain(b.dataset.name).startsWith(q) - plain(a.dataset.name).startsWith(q));
      rows = shown.map((o, i) => {
        const li = make('li'), name = make('span', 'who'), mine = o === now(); li.id = `${id}_${o.value}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', mine);
        name.append(make('b', '', o.dataset.name)); if (o.dataset.own) { const s = make('small', '', o.dataset.own); s.dir = 'auto'; name.append(s); }
        li.append(flag(o.dataset.i), name, make('span', 'dial', `+${o.dataset.dial}`)); if (mine) li.append(make('i', 'tick', '✓'));
        li.addEventListener('click', () => { pick(o); close(); input.focus(); }); li.addEventListener('pointermove', () => { if (at !== i) { rows[at]?.classList.remove('on'); at = i; li.classList.add('on'); } }); return li;
      });
      list.replaceChildren(...rows); none.hidden = rows.length > 0; at = -1; mark(q ? 0 : Math.max(0, shown.indexOf(now())));
    };
    const outside = e => { if (!box.contains(e.target)) close(); };
    const close = () => { if (!panel || panel.hidden) return; panel.hidden = true; button.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside); };
    const open = () => {
      if (!panel) {
        panel = make('div', 'ccPanel'); search = make('input'); search.type = 'search'; search.autocomplete = 'off'; search.placeholder = box.dataset.find; search.setAttribute('aria-label', box.dataset.find); search.setAttribute('role', 'combobox'); search.setAttribute('aria-expanded', 'true'); search.setAttribute('aria-controls', `${id}_list`);
        list = make('ul'); list.id = `${id}_list`; list.setAttribute('role', 'listbox'); list.setAttribute('aria-labelledby', label.id); none = make('p', 'soft', box.dataset.none); none.setAttribute('role', 'status'); panel.append(search, list, none); box.append(panel);
        search.addEventListener('input', fill);
        search.addEventListener('keydown', e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) mark((at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); }
          else if (e.key === 'Enter') { e.preventDefault(); rows[at]?.click(); } else if (e.key === 'Escape') { e.preventDefault(); close(); button.focus(); } else if (e.key === 'Tab') close();
        });
      }
      panel.hidden = false; button.setAttribute('aria-expanded', 'true'); search.value = ''; fill(); search.focus({ preventScroll: true }); panel.scrollIntoView({ block: 'nearest' }); mark(at); document.addEventListener('pointerdown', outside);
    };
    button.addEventListener('click', () => panel && !panel.hidden ? close() : open());
    // A full number pasted or filled by the phone (+216…) chooses the country.
    const whole = () => {
      const t = input.value.replace(/[^\d+]/g, ''), d = t.startsWith('+') ? t.slice(1) : t.startsWith('00') ? t.slice(2) : ''; if (d.length < 7) return;
      for (let k = 3; k > 0; k--) { const all = options.filter(o => o.dataset.dial === d.slice(0, k)), o = all.includes(now()) ? now() : all.find(x => x.dataset.main) || all[0]; if (o) { pick(o); input.value = d.slice(k); return; } }
    };
    for (const e of ['input', 'change']) input.addEventListener(e, whole);
    input.addEventListener('blur', () => { const n = input.value.replace(/\D/g, ''), ex = now().dataset.ex; if (n.length === ex.replace(/\D/g, '').length && n[0] !== '0') { let i = 0; input.value = ex.replace(/\d/g, () => n[i++]); } });
    paint();
  }
}
