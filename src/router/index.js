import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import ProjectsView from '@/views/ProjectsView.vue';

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', redirect: '/projects' },
    { path: '/investments', name: 'investments', component: () => import('@/views/InvestmentsView.vue') },
    { path: '/investments/:id', name: 'deal', component: () => import('@/views/DealDetailView.vue'), props: true },
    { path: '/complexes/:id', name: 'complex', component: () => import('@/views/ComplexView.vue'), props: true },
    { path: '/projects', name: 'projects', component: ProjectsView },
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
