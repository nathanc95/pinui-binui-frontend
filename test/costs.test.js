import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import ProjectName from '@/components/ProjectName.vue';
import { i18n, setLocale } from '@/i18n';
import { computeAcquisition } from '@/lib/investorCalculator';
import CostsView from '@/views/CostsView.vue';

const config = {
  fx: { nisPerUsd: 3, nisPerEur: 4, asOf: '2026-12-03' },
  cities: [{ key: 'haifa', en: 'Haifa', fr: 'Haïfa' }, { key: 'lod', en: 'Lod', fr: 'Lod' }],
  cityPrices: {
    from: '2026-07-01', to: '2026-09-30', provisional: true, sourceUrl: 'https://x.example',
    rooms: ['all', '1-2', '2.5-3'], cities: { haifa: [[1_810_200, 559], [null, 4], [1_309_400, 208]] },
  },
};
let sent;
let answer;

async function open(path) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const page = { template: '<div/>' };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/costs', name: 'costs', component: page }, { path: '/investments', name: 'investments', component: page }],
  });
  await router.push(path);
  const view = mount(CostsView, { global: { plugins: [pinia, i18n, router] } });
  await flushPromises();
  return view;
}
const digits = (w) => w.find('[data-test=total]').text().split('≈')[0].replace(/\D/g, '');

beforeEach(() => {
  setLocale('en');
  sent = [];
  answer = { success: true, emailed: true };
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    if (method === 'POST') sent.push(JSON.parse(body));
    return new Response(JSON.stringify(method === 'POST' ? answer : config));
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe('cost page', () => {
  it('matches the reference amounts of the emailed estimate', () => {
    // The same numbers are checked in pinui-binui-backend/test/estimate.test.js.
    const a = computeAcquisition({ priceNis: 1_810_200, ltv: 0.5, planningAliyah: true });
    expect([a.purchaseTax, a.legalFees + a.legalVat, a.upfrontCash, a.monthlyPayment, a.potentialAliyahSaving].map(Math.round))
      .toEqual([144_816, 37_381, 1_087_297, 5558, 144_816]);
    expect(Math.round(computeAcquisition({ priceNis: 7_055_070, ltv: 0 }).purchaseTax)).toBe(584_406);
  });

  it('starts from the city average, follows the rooms and emails the figures', async () => {
    const w = await open('/costs?city=haifa');
    expect(digits(w)).toBe('1087297');
    expect(w.find('[data-test=total] [data-test=converted]').text()).toBe('≈ €271,824 · $362,432'); // 4 and 3 NIS
    const rooms = w.findAll('select')[1];
    expect(rooms.findAll('option')[1].attributes('disabled')).toBeDefined(); // too few sales to publish
    await rooms.setValue('2.5-3');
    expect(w.find('input[type=number]').element.value).toBe('1309400');

    await w.find('input[type=email]').setValue('me@example.com');
    await w.findAll('form')[1].trigger('submit');
    await flushPromises();
    expect(sent).toEqual([{ email: 'me@example.com', city: 'haifa', priceNis: 1_309_400, ltvPercent: 50, planningAliyah: false, locale: 'en' }]);
    expect(w.text()).toContain('Estimate sent');
  });

  it('opens the figures of an emailed link and says when the email did not leave', async () => {
    answer.emailed = false;
    const w = await open('/costs?city=haifa&price=1000000&ltv=0&aliyah=1');
    expect(digits(w)).toBe('1100650'); // price, 8% tax, 1.75% fees and VAT
    await w.find('input[type=email]').setValue('me@example.com');
    await w.findAll('form')[1].trigger('submit');
    await flushPromises();
    expect(w.text()).toContain('could not be sent');
    await w.find('input[type=number]').setValue('');
    expect(w.find('button[type=submit]').attributes('disabled')).toBeDefined();
  });
});

describe('project name', () => {
  it('puts the Latin spelling first and falls back to the Hebrew name', () => {
    const text = (project) => mount(ProjectName, { props: { project } }).text();
    expect(text({ complexName: 'הרצל', complexNameLatin: 'Herzl' })).toMatch(/^Herzl\s*הרצל$/);
    expect(text({ complexName: 'הרצל', complexNameLatin: null })).toBe('הרצל');
  });
});
