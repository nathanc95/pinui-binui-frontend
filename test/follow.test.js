import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import FollowBox from '@/components/FollowBox.vue';
import { i18n, setLocale } from '@/i18n';
import AlertsView from '@/views/AlertsView.vue';

const project = { complexId: '4286', complexName: 'סלע', complexNameLatin: 'Sela', cityKey: 'hadera', cityName: { en: 'Hadera', fr: 'Hadera' } };
let calls;
let reply;

async function show(component, props, path = '/alerts') {
  const pinia = createPinia();
  setActivePinia(pinia);
  const page = { template: '<div/>' };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [['/alerts', 'alerts'], ['/projects', 'projects'], ['/complexes/:id', 'complex'], ['/investments', 'investments']]
      .map(([route, name]) => ({ path: route, name, component: page })),
  });
  await router.push(path);
  const view = mount(component, { props, global: { plugins: [pinia, i18n, router] } });
  await flushPromises();
  return view;
}

beforeEach(() => {
  setLocale('en');
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, { body }) => {
    const path = String(url).replace(/^.*\/api\/investments/, '');
    calls.push([path, body && JSON.parse(body)]);
    const [status, data] = reply(path);
    return new Response(JSON.stringify(data), { status });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it('follows the project, or its whole city', async () => {
  reply = () => [201, { success: true, emailed: true }];
  const w = await show(FollowBox, { project });
  await w.find('input[type=email]').setValue('me@example.com');
  await w.find('form').trigger('submit');
  await flushPromises();
  expect(w.text()).toContain('Check your inbox');
  await w.find('button').trigger('click');
  await w.find('input[value=city]').setValue(true);
  await w.find('form').trigger('submit');
  await flushPromises();
  const sent = calls.filter(([path]) => path === '/follow').map(([, body]) => body);
  expect(sent).toEqual([
    { email: 'me@example.com', locale: 'en', complexId: '4286' }, { email: 'me@example.com', locale: 'en', city: 'hadera' },
  ]);
});

it('confirms only on a click, then stops alerts', async () => {
  const data = { email: 'me@example.com', confirmed: false, follows: [{ key: 'project:4286', project }] };
  reply = (path) => [200, { '/alerts': data, '/alerts/confirm': { ...data, confirmed: true }, '/alerts/stop': { email: null, confirmed: false, follows: [] } }[path]];
  const w = await show(AlertsView, {}, '/alerts#abc.def');
  expect(calls).toEqual([['/alerts', { code: 'abc.def' }]]);
  await w.findAll('button').find((b) => b.text().startsWith('Yes')).trigger('click');
  await flushPromises();
  expect(w.text()).toContain('Alerts are on for me@example.com');
  await w.findAll('button').find((b) => b.text() === 'Stop').trigger('click');
  await flushPromises();
  expect(calls.at(-1)).toEqual(['/alerts/stop', { code: 'abc.def', key: 'project:4286' }]);
  expect(w.text()).toContain('no more alerts');
});

it('explains a link that no longer works', async () => {
  reply = () => [404, { code: 'LINK_EXPIRED' }];
  expect((await show(AlertsView, {}, '/alerts#x')).text()).toContain('no longer valid');
});
