// Counts the buttons that do not reload the page. Only the name of the button leaves the phone.
document.addEventListener('click', e => { const b = e.target.closest?.('a,button,summary')?.closest('[data-u]'); if (b) try { navigator.sendBeacon('/u', b.dataset.u); } catch { /* not important */ } }, true);
