// One confirmation window for every form that has data-confirm.
{
  const box = document.createElement('dialog');
  box.className = 'ask-box'; box.setAttribute('aria-labelledby', 'ask-t'); box.setAttribute('aria-describedby', 'ask-p');
  box.innerHTML = '<h2 id="ask-t"></h2><p id="ask-p"></p><div class="row2"><button type="button" class="alt" autofocus></button><button type="button"></button></div>';
  document.body.append(box);
  const [no, yes] = box.querySelectorAll('button'); no.textContent = tr('Retour');
  let form;
  const fill = t => (t || '').replace(/\{(\w+)\}/g, (_, k) => form.elements[k]?.value.trim() || '');
  document.addEventListener('submit', e => {
    const f = e.target;
    if (!f.dataset.confirm || f.dataset.ok) return;
    e.preventDefault(); form = f;
    box.querySelector('h2').textContent = fill(f.dataset.confirm); box.querySelector('p').textContent = fill(f.dataset.text);
    yes.textContent = f.dataset.yes || tr('Confirmer'); yes.className = f.dataset.safe ? 'go' : 'danger full-red'; yes.disabled = false;
    box.showModal();
  });
  yes.addEventListener('click', () => {
    yes.disabled = true; form.dataset.ok = '1';
    if (!form.elements.sure) { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'sure'; i.value = '1'; form.append(i); }
    form.requestSubmit();
  });
  no.addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => form?.querySelector('button:not([type=button])')?.focus());
  // Coming back with the browser's Back button: ask again.
  addEventListener('pageshow', () => { document.querySelectorAll('form[data-ok]').forEach(f => delete f.dataset.ok); if (box.open) box.close(); });
}
