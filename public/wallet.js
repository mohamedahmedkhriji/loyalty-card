// Shows the wallet button that fits this phone.
{
  const box = document.getElementById('wallet');
  if (box) {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const mine = box.querySelector(apple ? '#toApple' : '#toGoogle');
    if (mine) { mine.hidden = false; box.hidden = false; }
  }
}
