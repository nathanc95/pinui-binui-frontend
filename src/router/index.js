import { createRouter, createWebHistory } from 'vue-router';
import { i18n } from '@/i18n';
import { pathIn } from '@/lib/language';
import { setTitle } from '@/lib/title';
import { countVisit } from '@/services/visits';
import { useAuthStore } from '@/stores/auth';
import ProjectsView from '@/views/ProjectsView.vue';

const { t, te, locale } = i18n.global;
// Every address below is relative to /fr for French. The server normally sent the visitor there already.
const address = pathIn(locale.value, location.pathname);
if (address !== location.pathname) history.replaceState(null, '', address + location.search + location.hash);

export const router = createRouter({
  history: createWebHistory(locale.value === 'fr' ? '/fr/' : '/'),
  // In the search, each criterion changes the address: the visitor must not be moved away from the form.
  scrollBehavior: (to, from, saved) => saved ?? (to.name === 'search' && from.name === 'search' ? false : { top: 0 }),
  routes: [
    { path: '/', redirect: '/projects' },
    { path: '/investments', name: 'investments', component: () => import('@/views/InvestmentsView.vue') },
    { path: '/investments/:id', name: 'deal', component: () => import('@/views/DealDetailView.vue'), props: true },
    { path: '/complexes/:id', name: 'complex', component: () => import('@/views/ComplexView.vue'), props: true },
    { path: '/projects', name: 'projects', component: ProjectsView },
    { path: '/cities', name: 'cities', component: () => import('@/views/CitiesView.vue') },
    { path: '/cities/:id', name: 'city', component: () => import('@/views/CityView.vue'), props: true },
    { path: '/blog', name: 'blog', component: () => import('@/views/BlogView.vue') },
    { path: '/blog/:id', name: 'article', component: () => import('@/views/ArticleView.vue'), props: true },
    { path: '/report', name: 'report', component: () => import('@/views/OwnPageView.vue'), props: { slug: 'report' } },
    { path: '/about', name: 'about', component: () => import('@/views/OwnPageView.vue'), props: { slug: 'about' } },
    { path: '/search', name: 'search', component: () => import('@/views/SearchView.vue') },
    { path: '/budget', name: 'budget', component: () => import('@/views/BudgetView.vue') },
    { path: '/costs', name: 'costs', component: () => import('@/views/CostsView.vue') },
    { path: '/alerts', name: 'alerts', component: () => import('@/views/AlertsView.vue') },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    { path: '/reset-password', name: 'reset', component: () => import('@/views/ResetPasswordView.vue') },
    { path: '/admin', name: 'admin', component: () => import('@/views/AdminDealsView.vue'), meta: { admin: true } },
    { path: '/admin/deals/new', name: 'admin-new', component: () => import('@/views/AdminDealFormView.vue'), meta: { admin: true } },
    { path: '/admin/deals/:id', name: 'admin-edit', component: () => import('@/views/AdminDealFormView.vue'), props: true, meta: { admin: true } },
    { path: '/admin/investors', name: 'admin-investors', component: () => import('@/views/AdminInvestorsView.vue'), meta: { admin: true } },
    { path: '/:rest(.*)*', redirect: '/projects' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.restore();
  // Convenience only: the API checks admin rights on every request.
  if (to.meta.admin && !auth.isSignedIn) return { name: 'login', query: { redirect: to.fullPath } };
  if (to.meta.admin && !auth.isAdmin) return { name: 'projects' };
  return true;
});

const COUNTED = ['projects', 'investments', 'deal', 'complex', 'cities', 'city', 'costs', 'budget', 'search', 'blog', 'article', 'report', 'about', 'alerts', 'login'];
let titled = document.documentElement.dataset.rendered === locale.value; // the server already named the first page
router.afterEach((to, from, failure) => {
  // A filter change stays on the same page.
  if (failure || (to.name === from.name && to.path === from.path)) return;
  if (!titled && te(`titles.${to.name}`) && !to.params.id) setTitle(t(`titles.${to.name}`));
  titled = false;
  if (COUNTED.includes(to.name) && !useAuthStore().isAdmin) countVisit(to, locale.value);
});
