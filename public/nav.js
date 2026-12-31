// The poster's print button.
{ const b = document.getElementById('print'); if (b) { b.hidden = false; b.addEventListener('click', () => print()); } }
// The owner's floating bar: slides to the left on scroll, and opens "Gérer" with the mouse, a touch or the keyboard.
{
  const bar = document.getElementById('bar'), more = document.getElementById('more'), head = more.querySelector('summary'), links = [...more.querySelectorAll('.panel a')];
  const slide = () => bar.classList.toggle('moved', scrollY > 5);
  addEventListener('scroll', slide, { passive: true }); slide();
  requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('ready'))); // no movement while the page opens

  // Mouse: open on hover. A short wait lets the pointer cross the gap to the cards.
  const mouse = matchMedia('(hover: hover) and (pointer: fine)'); let t, byHover = false;
  more.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || !mouse.matches) return; clearTimeout(t); if (!more.open) { more.open = true; byHover = true; } });
  more.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && mouse.matches) t = setTimeout(() => { more.open = false; }, 180); });
  head.addEventListener('click', e => { if (byHover && more.open) e.preventDefault(); byHover = false; }); // opened by hover: the first click must not close it

  document.addEventListener('pointerdown', e => { if (!more.contains(e.target)) more.open = false; });
  more.addEventListener('focusout', e => { if (e.relatedTarget && !more.contains(e.relatedTarget)) more.open = false; });
  more.addEventListener('keydown', e => {
    if (e.key === 'Escape' && more.open) { more.open = false; head.focus(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); more.open = true;
    const i = links.indexOf(document.activeElement), n = links.length;
    links[e.key === 'ArrowDown' ? (i + 1) % n : (Math.max(i, 0) - 1 + n) % n].focus();
  });
  addEventListener('pageshow', () => { more.open = false; });
}
