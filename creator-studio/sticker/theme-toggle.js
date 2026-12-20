// Light / dark switch for every Cutline page.
// Loaded as a plain script in <head> so the saved choice is applied before the
// first paint (no light flash on a dark visit). The choice is kept in
// localStorage under "cutline-theme" ("light" or "dark") and follows the
// visitor between pages, tabs and visits. With nothing saved the page uses the
// designed light sticker theme.
(function () {
  var KEY = 'cutline-theme';
  var root = document.documentElement;

  function saved() {
    try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch (error) { return 'light'; }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i++) paint(buttons[i], theme);
  }

  function paint(button, theme) {
    var dark = theme === 'dark';
    button.setAttribute('aria-pressed', dark ? 'true' : 'false');
    button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    button.querySelector('.theme-toggle-icon').textContent = dark ? '☀' : '☾';
    button.querySelector('.theme-toggle-text').textContent = dark ? 'Light' : 'Dark';
  }

  function makeButton() {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('aria-label', 'Dark mode');
    button.innerHTML = '<span class="theme-toggle-icon" aria-hidden="true"></span><span class="theme-toggle-text" aria-hidden="true"></span>';
    button.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch (error) {}
      apply(next);
    });
    paint(button, root.dataset.theme);
    return button;
  }

  // Where the switch goes on each page: the studio/merge/creators top bar, the
  // welcome page's nav, and the sample Reel page's nav.
  function mount() {
    var spots = [
      ['.topbar', null],
      ['#rain-experience nav #btn-right', 'prepend'],
      ['.sample > nav', null]
    ];
    for (var i = 0; i < spots.length; i++) {
      var host = document.querySelector(spots[i][0]);
      if (!host || host.querySelector('.theme-toggle')) continue;
      if (spots[i][1] === 'prepend') host.prepend(makeButton());
      else host.appendChild(makeButton());
    }
  }

  apply(saved());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  // Another tab switched: follow it.
  window.addEventListener('storage', function (event) { if (event.key === KEY) apply(saved()); });
})();
