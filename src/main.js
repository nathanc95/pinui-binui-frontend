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

// The server sends each page with its text. It stays on screen until the app has its data, so that nothing
// jumps: replacing it with "Loading…" first moved the whole page, which Google counts against the site.
const page = document.getElementById('app');
// Not on the sign-in page: Google can only draw its button in a visible page.
if (page.childElementCount && !/\/login$/.test(location.pathname)) {
  const ready = document.createElement('div');
  ready.id = 'app';
  app.mount(ready);
  router.isReady().catch(() => {}).then(() => settled()).then(() => page.replaceWith(ready));
} else {
  app.mount(page);
}
