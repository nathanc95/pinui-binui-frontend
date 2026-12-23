import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { i18n, setLocale } from '@/i18n';
import OwnPageView from '@/views/OwnPageView.vue';

const version = (title) => ({
  title, description: 'About', intro: 'Intro', sections: [{ heading: 'Part', paragraphs: ['Text'], bullets: [] }],
  tables: [{ caption: 'Cities', columns: ['City'], rows: [['Haifa']] }],
  chart: { caption: 'Permits', note: 'Share', rows: [{ label: 'Haifa', value: 200, text: '200', note: '20%' }, { label: 'Lod', value: 50, text: '50', note: '5%' }] },
  actions: [{ href: '/report.csv', label: 'Download', download: true }, { href: '/about', label: 'Who we are' }],
});
const page = { slug: 'report', updatedAt: '2026-12-23T07:00:00Z', en: version('Report'), fr: version('Rapport'), sources: [{ url: 'https://data.gov.il/', en: 'Data', fr: 'Données' }] };

afterEach(() => vi.unstubAllGlobals());

it('shows the report with its chart, and downloads the file without going through the app', async () => {
  setLocale('fr');
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ page })));
  const w = mount(OwnPageView, { props: { slug: 'report' }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } });
  await flushPromises();
  expect(w.find('h1').text()).toBe('Rapport');
  expect(document.title).toContain('Rapport');
  expect(w.findAll('figure [style]').map((b) => b.attributes('style'))).toEqual([expect.stringContaining('100%'), expect.stringContaining('25%')]);
  expect(w.find('a[download]').attributes('href')).toBe('/report.csv');
  expect(w.findAllComponents(RouterLinkStub).map((l) => l.props('to'))).toEqual(['/about']);
  expect(w.find('caption').text()).toBe('Cities');
});
