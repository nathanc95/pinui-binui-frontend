import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import ProjectContact from '@/components/ProjectContact.vue';
import { i18n, setLocale } from '@/i18n';
import { tokenStorage } from '@/services/api';
import { useAuthStore } from '@/stores/auth';

const project = { complexId: '4286', complexName: 'סלע-ביתר', city: 'חדרה', stage: 'execution' };
let calls;

async function show(user) {
  const pinia = createPinia();
  setActivePinia(pinia);
  if (user) tokenStorage.set('token');
  useAuthStore().user = user;
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/projects', name: 'projects', component: { render: () => null } }, { path: '/login', name: 'login', component: { render: () => null } }],
  });
  await router.push('/projects');
  return mount(ProjectContact, { props: { project }, global: { plugins: [pinia, i18n, router] } });
}

beforeEach(() => {
  setLocale('fr');
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    calls.push([method, String(url).replace(/^.*\/api/, ''), body && JSON.parse(body)]);
    return new Response(JSON.stringify({ success: true, alreadyRequested: false }), { status: 201 });
  }));
});
afterEach(() => {
  tokenStorage.clear();
  vi.unstubAllGlobals();
});

describe('contact about a project', () => {
  it('sends visitors to sign in, then back to this project with the form open', async () => {
    const w = await show(null);
    const link = w.find('a');
    expect(link.text()).toContain('Me contacter sur ce projet');
    expect(decodeURIComponent(link.attributes('href'))).toContain('redirect=/projects?complex=4286&stage=execution&contact=1');
  });

  it('records the request for a signed-in investor', async () => {
    const w = await show({ email: 'inv@example.com', name: 'Inv' });
    await w.find('button').trigger('click');
    await w.find('textarea').setValue('Qui est le promoteur ?');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(calls).toEqual([['POST', '/investments/projects/4286/contact', { phone: '', message: 'Qui est le promoteur ?', shareWithDeveloper: false, locale: 'fr' }]]);
    expect(w.text()).toContain('Demande reçue');
  });
});
