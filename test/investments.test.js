import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n, setLocale } from '@/i18n';
import InvestmentsView from '@/views/InvestmentsView.vue';

const complex = (id) => ({
  complexId: id, complexName: `C${id}`, cityKey: 'haifa', cityName: { en: 'Haifa', fr: 'Haïfa' }, statutoryStatus: 'approved_taba',
  existingUnits: 50, proposedUnits: 250, multiplier: 5, tier: 'B', totalScore: 68, flags: [],
  estimatedYearsToKeys: { min: 5, max: 8, openEnded: false, label: '5–8' },
});
const deal = {
  opportunityId: 'd1', cityName: { en: 'Haifa', fr: 'Haïfa' }, status: 'active', tier: 'B', totalScore: 60, flags: [], price: { nis: 1_200_000 },
  multiplier: 4, permitPercent: 0, estimatedYearsToKeys: { min: 5, max: 8, openEnded: false, label: '5–8' },
};
const cityPrices = {
  from: '2026-04-01', to: '2026-06-30', provisional: true, sourceUrl: 'https://www.cbs.gov.il/x.pdf',
  rooms: ['all', '2.5-3', '5.5-6'], cities: { haifa: [[1_816_400, 618], [1_306_700, 231], [null, 4]] },
};
let listings;
let urls;

beforeEach(() => {
  setLocale('en');
  listings = [];
  urls = [];
  vi.stubGlobal('fetch', vi.fn(async (input) => {
    const url = new URL(input, 'http://local');
    urls.push(url);
    const body = {
      '/api/investments/config': { fx: { nisPerUsd: 3, nisPerEur: 4 }, cities: [{ key: 'haifa', en: 'Haifa', fr: 'Haïfa' }, { key: 'lod', en: 'Lod', fr: 'Lod' }], cityPrices },
      '/api/investments/opportunities': { items: listings, total: listings.length },
      '/api/investments/complexes': { items: [complex(url.searchParams.get('offset') ? '2' : '1')], total: 2, tierCounts: { B: 2 } },
    }[url.pathname];
    return new Response(JSON.stringify(body));
  }));
});
afterEach(() => vi.unstubAllGlobals());

async function show(path = '/investments') {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:rest(.*)*', component: InvestmentsView }] });
  await router.push(path);
  const w = mount(InvestmentsView, { global: { plugins: [pinia, i18n, router], stubs: { RouterLink: { template: '<a><slot /></a>' } } } });
  await flushPromises();
  return w;
}

describe('deals page', () => {
  it('shows official planned projects, a page at a time, and no price when nothing is for sale', async () => {
    const w = await show();
    expect(w.text()).toContain('C1');
    expect(w.text()).not.toContain('Maximum price');
    expect(w.text()).not.toContain('Apartments for sale');
    await w.findAll('button').find((b) => b.text() === 'Show more').trigger('click');
    await flushPromises();
    expect(urls.at(-1).searchParams.get('offset')).toBe('1');
    expect(w.findAll('article')).toHaveLength(2);
    expect(w.findAll('button').some((b) => b.text() === 'Show more')).toBe(false);
  });

  it('opens on the city of a link from another page', async () => {
    await show('/investments?city=haifa');
    expect(urls.find((u) => u.pathname === '/api/investments/complexes').searchParams.get('city')).toBe('haifa');
  });

  it('sends the filters to the server', async () => {
    const w = await show();
    await w.find('input[value=B]').setValue(true);
    await flushPromises();
    expect(urls.findLast((u) => u.pathname.endsWith('/complexes')).searchParams.get('tier')).toBe('B');
  });

  it('adds the official price averages of the chosen city, where there are any', async () => {
    const w = await show();
    expect(w.text()).not.toContain('Average prices');
    await w.find('select').setValue('haifa');
    await flushPromises();
    expect(w.text()).toContain('Average prices in Haifa');
    expect(w.text()).toMatch(/April\s–\sJune 2026/);
    expect(w.findAll('tbody tr').map((r) => r.text())).toEqual(['All apartments₪1,816,400≈ €454,100 · $605,467618', '2.5–3₪1,306,700≈ €326,675 · $435,567231', '5.5–6–4']);
    expect(w.text()).toContain('not the price of an apartment in a given project');
    await w.find('select').setValue('lod');
    await flushPromises();
    expect(w.text()).not.toContain('Average prices');
  });

  it('puts apartments for sale first, with the price filter, when there are some', async () => {
    listings = [deal];
    const w = await show();
    expect(w.text()).toContain('Maximum price');
    expect(w.text().indexOf('Apartments for sale')).toBeLessThan(w.text().indexOf('C1'));
  });
});
