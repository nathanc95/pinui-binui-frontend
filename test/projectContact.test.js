import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  return mount(ProjectContact, { props: { project }, global: { plugins: [pinia, i18n] } });
}

beforeEach(() => {
  setLocale('fr');
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    calls.push([method, String(url).replace(/^.*\/api/, ''), body && JSON.parse(body)]);
    return new Response(JSON.stringify({ success: true }), { status: 201 });
  }));
});
afterEach(() => {
  tokenStorage.clear();
  vi.unstubAllGlobals();
});

describe('contact about a project', () => {
  it('needs only an email, without signing in', async () => {
    const w = await show(null);
    expect(w.find('a').exists()).toBe(false);
    expect(w.findAll('input').map((i) => [i.attributes('type'), 'required' in i.attributes()])).toEqual([['email', true], ['tel', false]]);
    await w.find('input[type=email]').setValue('inv@example.com');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(calls).toEqual([['POST', '/investments/projects/4286/contact', { email: 'inv@example.com', phone: '', locale: 'fr' }]]);
    expect(w.text()).toContain('Demande reçue');
  });

  it('fills in the email of a signed-in investor', async () => {
    const w = await show({ email: 'inv@example.com', name: 'Inv' });
    expect(w.find('input[type=email]').element.value).toBe('inv@example.com');
  });
});
