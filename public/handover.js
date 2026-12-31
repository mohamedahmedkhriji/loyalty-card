// Owner's page with the QR code of a new card: says when the customer has opened it.
{
  const wait = document.getElementById('wait'), done = document.getElementById('done'), start = Date.now();
  const look = async () => {
    try { const r = await fetch(wait.dataset.url); if (r.ok && (await r.json()).open) { wait.hidden = true; done.hidden = false; done.querySelector('a').focus(); return; } } catch { /* try again */ }
    if (Date.now() - start > 9 * 60_000) return location.reload(); // the code lives 10 minutes: show a new one
    setTimeout(look, 2000);
  };
  setTimeout(look, 2000);
}
