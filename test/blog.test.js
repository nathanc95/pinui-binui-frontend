import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { i18n, setLocale } from '@/i18n';
import ArticleView from '@/views/ArticleView.vue';

const version = (title) => ({
  title, description: 'About', intro: 'Intro', sections: [{ heading: 'Part', paragraphs: ['Text'], bullets: ['<b>One</b>'] }],
  tables: [{ caption: 'Prices', columns: ['Rooms'], rows: [['3']] }],
});
const article = {
  slug: 'haifa', kind: 'city', city: 'haifa', automatic: true, updatedAt: '2026-12-16T07:00:00Z',
  en: version('Guide to Haifa'), fr: version('Guide de Haïfa'), sources: [{ url: 'https://data.gov.il/', en: 'Data', fr: 'Données' }],
};

afterEach(() => vi.unstubAllGlobals());

it('shows an article in the language of the page, says it is automatic and never runs its text as HTML', async () => {
  setLocale('fr');
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ article, related: [{ ...article, slug: 'netanya' }] })));
  const w = mount(ArticleView, { props: { id: 'haifa' }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } });
  await flushPromises();
  expect(w.find('h1').text()).toBe('Guide de Haïfa');
  expect(document.title).toContain('Guide de Haïfa');
  expect(w.text()).toContain('rédigé automatiquement par IA');
  expect(w.find('article li').text()).toBe('<b>One</b>');
  expect(w.find('caption').text()).toBe('Prices');
  const targets = w.findAllComponents(RouterLinkStub).map((l) => l.props('to'));
  expect(targets).toContainEqual({ name: 'city', params: { id: 'haifa' } });
  expect(targets).toContainEqual({ name: 'article', params: { id: 'netanya' } });
});
