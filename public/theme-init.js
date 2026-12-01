/*
 * Sets the colour theme before the first paint so the page never flashes the
 * wrong one: the saved choice if there is one, otherwise the system setting.
 * It is a separate file so the Content-Security-Policy needs no inline script.
 */
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('ratepulse-theme');
  } catch (error) {
    theme = null;
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
