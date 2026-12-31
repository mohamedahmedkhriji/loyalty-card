// "Recevoir les notifications" on the customer's card.
{
  const el = i => document.getElementById(i), box = el('bell'), on = el('bellOn'), text = el('bellText'), off = el('bellOff');
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const bytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), KEY = bytes(box.dataset.key);
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const same = s => { const k = s.options?.applicationServerKey; if (!k) return true; const a = new Uint8Array(k); return a.length === KEY.length && a.every((x, i) => x === KEY[i]); };

  async function subscribe() {
    const reg = await navigator.serviceWorker.ready;
    let s = await reg.pushManager.getSubscription();
    if (s && !same(s)) { await s.unsubscribe(); s = null; }
    s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY });
    const r = await post('/c/push', s.toJSON());
    if (!r.ok) throw new Error('refused');
  }
  const active = yes => { off.hidden = !yes; if (yes) box.hidden = true; };
  // Never stay silent: say what is missing.
  const explain = why => { on.hidden = true; el('bellIos').hidden = true; box.hidden = false; text.textContent = why; };
  const blocked = () => { on.hidden = true; box.hidden = false; text.textContent = tr('Les notifications sont bloquées pour ce site. Vous pouvez les autoriser dans les réglages du téléphone.'); };

  async function start() {
    if (!window.isSecureContext) return explain(tr('Les notifications ne marchent pas avec cette adresse, car elle n’est pas sécurisée (https). Pour les tester, fermez la fenêtre noire sur le PC et lancez start-online.cmd.'));
    if (apple && !app && el('toApple')) return; // the Wallet button is easier
    if (apple && !app) { el('bellIos').hidden = false; on.hidden = true; box.hidden = false; return; }
    if (!can) return explain(apple ? tr('Votre iPhone doit être à jour pour recevoir les notifications (iOS 16.4 ou plus récent).') : tr('Ce navigateur ne reçoit pas les notifications. Ouvrez votre carte dans Chrome.'));
    await navigator.serviceWorker.register('/sw.js');
    if (Notification.permission === 'denied') return blocked();
    // Already on: tell the server again, in case the phone changed its address.
    if (Notification.permission === 'granted' && box.dataset.on) { active(true); return subscribe(); }
    box.hidden = false;
  }
  on.addEventListener('click', async () => {
    const p = await Notification.requestPermission();
    if (p === 'denied') return blocked();
    if (p !== 'granted') return;
    on.disabled = true;
    try {
      await subscribe();
      active(true); el('bellDone').hidden = false;
    } catch (e) { text.textContent = `${tr('L’activation n’a pas marché. Vérifiez votre connexion et réessayez.')} (${e.name}: ${e.message})`; }
    on.disabled = false;
  });
  el('bellStop').addEventListener('click', async () => {
    const r = await post('/c/push/stop', {}).catch(() => null);
    if (!r?.ok) { el('net').hidden = false; return; }
    location.reload(); // other cards on this phone keep their own notifications
  });
  start().catch(e => explain(`${tr('Les notifications ne marchent pas sur ce téléphone.')} (${e.name}: ${e.message})`));
}
