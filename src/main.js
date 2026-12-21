import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import './assets/main.css';
import { i18n } from './i18n';
import { router } from './router';
import { setSessionExpiredHandler, settled } from './services/api';
import { useAuthStore } from './stores/auth';

const app = createApp(App).use(createPinia()).use(i18n);
setSessionExpiredHandler(() => useAuthStore().signOut());
app.use(router);

// index.html holds only the styles of the server's text; the full stylesheet is preloaded (build/firstPaintCss.js).
// It is applied here, without blocking the first paint, and the app waits for it so it never shows unstyled.
function loadStyles() {
  const preload = document.querySelector('link[rel="preload"][as="style"]');
  if (!preload) return Promise.resolve(); // `npm run dev`: Vite adds the styles itself
  const sheet = document.createElement('link');
  Object.assign(sheet, { rel: 'stylesheet', crossOrigin: preload.crossOrigin, href: preload.href });
  const loaded = new Promise((resolve) => { sheet.onload = resolve; sheet.onerror = resolve; });
  document.head.append(sheet);
  return loaded;
}
const styles = loadStyles();

// The server sends each page with its text. It stays on screen until the app has its data, so that nothing
// jumps: replacing it with "Loading…" first moved the whole page, which Google counts against the site.
const page = document.getElementById('app');
// Not on the sign-in page: Google can only draw its button in a visible page.
if (page.childElementCount && !/\/login$/.test(location.pathname)) {
  const ready = document.createElement('div');
  ready.id = 'app';
  app.mount(ready);
  router.isReady().catch(() => {}).then(() => Promise.all([settled(), styles])).then(() => page.replaceWith(ready));
} else {
  styles.then(() => app.mount(page));
}
