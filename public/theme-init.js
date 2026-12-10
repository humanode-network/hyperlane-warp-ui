(() => {
  // The embed page takes its theme from its ?mode= param, light unless "dark", as it takes its
  // colours (src/styles/embedTheme.ts); the site serves it as /embed and /embed.html
  if (/^\/embed(\.html)?\/?$/.test(window.location.pathname)) {
    const mode = new URLSearchParams(window.location.search).get('mode');
    document.documentElement.dataset.themeMode = mode === 'dark' ? 'dark' : 'light';
    return;
  }

  let storedTheme = null;
  try {
    // Must match UI_THEME_STORAGE_KEY in src/consts/app.ts.
    // This script runs before TS modules load, so keep this literal in sync manually.
    storedTheme = window.localStorage.getItem('warp-ui-theme');
  } catch {
    // Ignore read errors (e.g. privacy mode) and fall back to the default theme.
  }

  // The default, until the visitor switches it; the system's setting is not followed. Must match
  // DEFAULT_UI_THEME_MODE in src/consts/app.ts.
  const themeMode = storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : 'dark';
  document.documentElement.dataset.themeMode = themeMode;
})();
