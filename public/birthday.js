// The small birthday window on the customer's card. It opens alone when the restaurant asks, or with the button.
{
  const box = document.getElementById('bday'), form = box?.querySelector('form');
  // The restaurant just started birthdays while this page was open.
  if (!box) document.addEventListener('card', e => { if (e.detail.askBirthday && !playing) location.reload(); });
  if (box) {
    const say = document.getElementById('bdayErr'), end = document.getElementById('bdayEnd'), go = form.querySelector('.go');
    const show = () => { if (!box.open) box.showModal(); };
    document.getElementById('bdayOpen').addEventListener('click', show);
    // Never on top of a stamp animation.
    let asked = box.dataset.ask === '1';
    const tryShow = () => { if (!asked || box.open || document.hidden) return; if (playing) return setTimeout(tryShow, 700); asked = false; show(); };
    setTimeout(tryShow, 600); document.addEventListener('visibilitychange', tryShow);
    document.addEventListener('card', e => { if (e.detail.askBirthday && !box.dataset.done) { asked = true; tryShow(); } });
    const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const later = () => { box.dataset.done = '1'; post('/c/anniversaire/plus-tard').catch(() => {}); };
    box.addEventListener('close', () => { if (end.hidden) later(); else location.reload(); }); // also the phone's Back button
    document.getElementById('bdayLater').addEventListener('click', () => box.close());
    document.getElementById('bdayOk').addEventListener('click', () => box.close());
    form.addEventListener('submit', async e => {
      e.preventDefault(); go.disabled = true; say.hidden = true;
      try {
        const r = await post('/c/anniversaire', { d: form.d.value, m: form.m.value }), j = await r.json();
        if (!r.ok) throw new Error(j.error);
        document.getElementById('bdayThanks').textContent = j.text; form.hidden = true; end.hidden = false; document.getElementById('bdayOk').focus();
      } catch (x) { say.textContent = x instanceof TypeError ? tr('Pas de connexion. Réessayez.') : x.message; say.hidden = false; }
      go.disabled = false;
    });
  }
}
