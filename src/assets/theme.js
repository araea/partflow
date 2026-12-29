// Applies saved appearance before the first paint so reopening never flashes the wrong theme.
(() => {
  'use strict';
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem('partflow-preferences')) || {}; } catch {}
  const mode = preferences.themeMode === 'light' || preferences.themeMode === 'dark'
    ? preferences.themeMode : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.dataset.palette = ['olive', 'mist', 'indigo', 'clay'].includes(preferences.theme) ? preferences.theme : 'olive';
  root.dataset.textsize = preferences.textSize === 'large' ? 'large' : 'standard';
  root.dataset.density = preferences.density === 'compact' ? 'compact' : 'comfortable';
})();
