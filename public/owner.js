// Shows the number of a bar on hover, touch or keyboard focus.
const tip = document.getElementById('tip');
function show(e) {
  const b = e.target.closest?.('.col'); if (!b) { tip.hidden = true; return; }
  tip.textContent = b.dataset.tip; tip.hidden = false;
  const r = b.getBoundingClientRect(), t = b.querySelector('i').getBoundingClientRect(), z = tip.currentCSSZoom || 1, w = tip.offsetWidth * z, h = tip.offsetHeight * z; // z: bigger text chosen by the owner
  tip.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) / z}px,${Math.max(8, t.top - h - 8) / z}px)`;
}
if (tip) for (const x of ['pointerover', 'focusin', 'click']) document.addEventListener(x, show);
if (tip) addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
