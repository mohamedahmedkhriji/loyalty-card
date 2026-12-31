// "Notifications" page: number of customers, live preview, and the text kept for the automatic sending.
for (const f of document.querySelectorAll('form.caseForm')) {
  const el = f.elements, boxes = [...f.querySelectorAll('[name=ids]')], auto = document.getElementById(f.dataset.auto), hi = f.dataset.hi, seen = f.querySelector('.seen'), go = f.querySelector('.go'), every = f.querySelector('.every'), all = every?.querySelector('input');
  all?.addEventListener('input', () => { for (const b of boxes) b.checked = all.checked; });
  const draw = () => {
    const on = boxes.filter(b => b.checked), first = on[0]?.dataset.first || 'Sarah', text = el.text.value.trim(), full = `${el.hello.checked ? `${hi} ` : ''}${text}`.replace(/\{(pr[ée]nom|name)\}/gi, first);
    if (every) { every.hidden = false; all.checked = on.length === boxes.length; all.indeterminate = on.length > 0 && !all.checked; every.querySelector('b').textContent = `${all.checked ? tr('Tout désélectionner') : tr('Tout sélectionner')} (${boxes.length})`; }
    seen.textContent = full || tr('Votre message');
    if (go) { el.count.value = on.length === 1 ? on[0].dataset.first : `${on.length} ${tr('clients')}`; el.full.value = full; go.disabled = !on.length; go.textContent = on.length ? tr('Envoyer à {0}', el.count.value) : tr('Choisissez un client'); }
    if (auto) { auto.elements.text.value = text; auto.elements.hello.value = el.hello.checked ? '1' : ''; }
  };
  f.addEventListener('input', draw); addEventListener('pageshow', draw); draw();
}
