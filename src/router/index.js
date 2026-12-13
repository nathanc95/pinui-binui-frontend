import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import InvestmentsView from '@/views/InvestmentsView.vue';

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', redirect: '/investments' },
    { path: '/investments', name: 'investments', component: InvestmentsView },
    { path: '/investments/:id', name: 'deal', component: () => import('@/views/DealDetailView.vue'), props: true },
    { path: '/projects', name: 'projects', component: () => import('@/views/ProjectsView.vue') },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    { path: '/reset-password', name: 'reset', component: () => import('@/views/ResetPasswordView.vue') },
    { path: '/admin', name: 'admin', component: () => import('@/views/AdminDealsView.vue'), meta: { admin: true } },
    { path: '/admin/deals/new', name: 'admin-new', component: () => import('@/views/AdminDealFormView.vue'), meta: { admin: true } },
    { path: '/admin/deals/:id', name: 'admin-edit', component: () => import('@/views/AdminDealFormView.vue'), props: true, meta: { admin: true } },
    { path: '/admin/investors', name: 'admin-investors', component: () => import('@/views/AdminInvestorsView.vue'), meta: { admin: true } },
    { path: '/:rest(.*)*', redirect: '/investments' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.restore();
  // Convenience only: the API checks admin rights on every request.
  if (to.meta.admin && !auth.isSignedIn) return { name: 'login', query: { redirect: to.fullPath } };
  if (to.meta.admin && !auth.isAdmin) return { name: 'investments' };
  return true;
});
