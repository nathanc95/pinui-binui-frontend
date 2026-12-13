import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import './assets/main.css';
import { i18n } from './i18n';
import { router } from './router';
import { setSessionExpiredHandler } from './services/api';
import { useAuthStore } from './stores/auth';

const app = createApp(App).use(createPinia()).use(i18n);
setSessionExpiredHandler(() => useAuthStore().signOut());
app.use(router).mount('#app');
