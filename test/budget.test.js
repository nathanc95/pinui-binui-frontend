import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n, setLocale } from '@/i18n';
import { costsWithin, matchCities, maxPrice } from '@/lib/budget';
import BudgetView from '@/views/BudgetView.vue';

const cities = [{ key: 'haifa', en: 'Haifa', fr: 'Haïfa', total: 50 }, { key: 'lod', en: 'Lod', fr: 'Lod', total: 13 }, { key: 'yavne', en: 'Yavne', fr: 'Yavné', total: 15 }];
const guide = {
  from: '2026-07-01', to: '2026-09-30', sourceUrl: 'https://x.example', rooms: ['all', '1-2', '2.5-3', '3.5-4'],
  cities: { haifa: [[1_800_000, 9], [900_000, 9], [1_300_000, 9], [1_900_000, 9]], lod: [[1, 9], [null, 2], [1_700_000, 9], [null, 2]] },
};

describe('budget', () => {
  it('matches the reference amounts of the email', () => {
    // The same numbers are checked in pinui-binui-backend/test/budget.test.js.
    expect([
      { cashNis: 1_000_000, ltv: 0.5, monthlyNis: 0 }, { cashNis: 1_000_000, ltv: 0, monthlyNis: 0 },
      { cashNis: 1_000_000, ltv: 0.5, monthlyNis: 3000 }, { cashNis: 9_000_000, ltv: 0.5, monthlyNis: 0 },
    ].map(maxPrice)).toEqual([1_664_000, 908_000, 1_352_000, 14_696_000]);
  });

  it('separates what fits from what is just above, with the cash missing', () => {
    const input = { cashNis: 1_000_000, ltv: 0.5, monthlyNis: 0, minRooms: null };
    const { within, above } = matchCities(1_664_000, guide, input, cities);
    expect(within.map((c) => [c.key, c.rooms])).toEqual([['haifa', '2.5-3']]);
    expect(above.map((c) => [c.key, Math.round(c.missing)])).toEqual([['lod', Math.round(costsWithin(1_700_000, input).upfrontCash) - 1_000_000]]);
    expect(matchCities(1_664_000, guide, { ...input, minRooms: '3.5-4' }, cities).within).toEqual([]);
  });
});

describe('budget page', () => {
  let sent;
  beforeEach(() => {
    setLocale('en');
    localStorage.clear();
    sent = [];
    vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
      if (method === 'POST') sent.push(JSON.parse(body));
      const config = { fx: { nisPerUsd: 3, nisPerEur: 4 }, cities, cityPrices: guide };
      return new Response(JSON.stringify(method === 'POST' ? { success: true, emailed: true } : /cities$/.test(url) ? { items: cities } : config));
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  async function open(path) {
    const pinia = createPinia();
    setActivePinia(pinia);
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/budget', component: {} }] });
    await router.push(path);
    const view = mount(BudgetView, { global: { plugins: [pinia, i18n, router], stubs: { RouterLink: RouterLinkStub } } });
    await flushPromises();
    return view;
  }

  it('takes cash in euros, answers in shekels with euros and dollars beside, and sends shekels', async () => {
    const w = await open('/budget');
    expect(w.find('[data-test=within]').text()).toContain('Haifa');
    await w.findAll('select')[0].setValue('EUR');
    expect(w.find('[data-test=cash]').element.value).toBe('250000');
    expect(w.find('[data-test=max]').text()).toBe('₪1,664,000');
    expect(w.find('[data-test=max-converted]').text()).toBe('≈ €416,000 · $554,667');
    await w.find('[data-test=cash]').setValue('300000');
    await w.find('[data-test=monthly]').setValue('1000');
    await w.find('[data-test=rooms]').setValue('2.5-3');
    await w.find('input[type=email]').setValue('me@example.com');
    await w.findAll('form')[1].trigger('submit');
    await flushPromises();
    expect(sent).toEqual([{ email: 'me@example.com', cashNis: 1_200_000, ltvPercent: 50, monthlyNis: 4000, minRooms: '2.5-3', locale: 'en' }]);
    expect(w.text()).toContain('Result sent');
  });

  it('opens an emailed link and explains an amount that is too small', async () => {
    const w = await open('/budget?cash=2000000&ltv=0&rooms=3.5-4');
    expect(w.find('[data-test=max]').text()).toBe('₪1,817,000');
    expect(w.find('[data-test=monthly]').exists()).toBe(false);
    await w.find('[data-test=cash]').setValue('');
    expect(w.find('[role=alert]').text()).toContain('₪50,000');
    expect(w.find('[data-test=max]').exists()).toBe(false);
  });
});
