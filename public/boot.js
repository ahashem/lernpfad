// Runs before first paint, so the page does not flash in the wrong skin.
try {
  if (localStorage.getItem('lp.skin') === 'heft') document.documentElement.dataset.skin = 'heft';
} catch (e) {
  /* storage is blocked: the default skin is fine */
}
