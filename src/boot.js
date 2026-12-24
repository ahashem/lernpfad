// Runs before first paint, so the page does not flash in the wrong skin or show the wrong start.
try {
  if (localStorage.getItem('lp.skin') === 'heft') document.documentElement.dataset.skin = 'heft';
  // Only a new family on the plain address sees the start page that is written into index.html.
  if (!localStorage.getItem('lp.activeProfile') && /^#?\/?$/.test(location.hash))
    document.documentElement.dataset.new = '';
} catch {
  /* storage is blocked: the default skin is fine */
}
