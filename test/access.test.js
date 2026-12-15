import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n, setLocale } from '@/i18n';
import { tokenStorage } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import DealDetailView from '@/views/DealDetailView.vue';

const preview = {
  opportunityId: 'd1', city: 'haifa', cityName: { en: 'Haifa', fr: 'Haïfa' }, status: 'active', listingType: 'official_complex', tier: 'B',
  totalScore: 68, estimatedYearsToKeys: { min: 5, max: 8, openEnded: false, label: '5–8' }, price: { nis: 1_500_000, usd: 480_000, eur: 375_000 },
  multiplier: 4.2, permitPercent: 0, flags: [],
};
const pillar = (max) => ({ points: 1, max });
const dossier = {
  ...preview, neighborhood: 'Hadar', askingPriceNis: 1_500_000, rooms: 3, currentSqm: 60, expectedAddedSqm: 12, currentMonthlyRentNis: 3500,
  gush: '10811', helka: '55', buildingYear: 1965, dueDiligenceNotes: { en: 'Note', fr: 'Remarque' }, complex: null,
  breakdown: { statutory: pillar(35), permits: pillar(25), multiplier: pillar(20), track: pillar(10), friction: pillar(10), stagnationPenalty: { points: 0 } },
};
const project = {
  complexId: '4001', complexName: 'ערבי נחל', city: 'חיפה', cityKey: 'haifa', cityName: { en: 'Haifa', fr: 'Haïfa' }, stage: 'execution',
  existingUnits: 126, proposedUnits: 530, mavatUrl: 'https://mavat.iplan.gov.il/SV4/1/1/310', mapUrl: null,
};
const config = { fx: { nisPerUsd: 3.125, nisPerEur: 4, asOf: '2026-12-03' }, waiverVersion: 'v1', priceCapNis: 1_500_000, cities: [] };

let calls;
let wrapper;

async function open(user) {
  const pinia = createPinia();
  setActivePinia(pinia);
  if (user) tokenStorage.set('token');
  useAuthStore().user = user;
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/investments/:id?', name: 'investments', component: { render: () => null } }, { path: '/login', name: 'login', component: { render: () => null } }, { path: '/projects', name: 'projects', component: { render: () => null } }],
  });
  wrapper = mount(DealDetailView, { props: { id: 'd1' }, global: { plugins: [pinia, i18n, router] }, attachTo: document.body });
  await flushPromises();
  return wrapper;
}

beforeEach(() => {
  setLocale('en');
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    const path = String(url).replace(/^.*\/api/, '').replace(/\?.*$/, '');
    calls.push([method, path, body && JSON.parse(body)]);
    const answers = {
      '/investments/config': config,
      '/investments/opportunities/d1/preview': preview,
      '/investments/opportunities/d1': dossier,
      '/investments/waiver': { waiverVersion: 'v1', acceptedAt: 'now' },
      '/investments/projects': { items: [project], total: 1, counts: { execution: 1, post_permit: 0 } },
    };
    return new Response(JSON.stringify(answers[path]));
  }));
});
afterEach(() => {
  wrapper.unmount();
  tokenStorage.clear();
  vi.unstubAllGlobals();
});

const requested = (path) => calls.some(([, p]) => p === path);
const member = { email: 'a@b.c', isMember: true, isAdmin: false, hasAcceptedRiskWaiver: false };

describe('deal access', () => {
  it('asks visitors to sign in and never requests the dossier', async () => {
    const w = await open(null);
    expect(w.text()).toContain('Sign in to open the full dossier');
    expect(requested('/investments/opportunities/d1')).toBe(false);
  });

  it('blocks a member until all three risks are ticked, then records the waiver and opens the dossier', async () => {
    const w = await open(member);
    expect(requested('/investments/opportunities/d1')).toBe(false);
    const boxes = w.findAll('dialog input[type=checkbox]');
    const submit = w.find('dialog button[type=submit]');
    expect(boxes).toHaveLength(3);
    expect(boxes.some((b) => b.element.checked)).toBe(false);

    await boxes[0].setValue(true);
    await boxes[1].setValue(true);
    expect(submit.element.disabled).toBe(true);
    await w.find('dialog form').trigger('submit');
    expect(requested('/investments/waiver')).toBe(false);

    await boxes[2].setValue(true);
    expect(submit.element.disabled).toBe(false);
    await w.find('dialog form').trigger('submit');
    await flushPromises();
    expect(calls.find(([, p]) => p === '/investments/waiver')).toEqual(['POST', '/investments/waiver', {
      waiverVersion: 'v1', locale: 'en', acknowledgements: { illiquidHighRisk: true, timelinesSlip: true, noAdvice: true },
    }]);
    expect(w.find('dialog').exists()).toBe(false);
    expect(w.text()).toContain('10811');
    expect(w.find('[data-test=upfront]').text()).toBe('₪900,975≈ €225,244 · $288,312');
  });

  it('offers non-members an access request instead of the dossier', async () => {
    const w = await open({ ...member, isMember: false, hasAcceptedRiskWaiver: true });
    expect(w.text()).toContain('Membership required');
    expect(requested('/investments/opportunities/d1')).toBe(false);
  });

  it('switches the whole dossier to French', async () => {
    const w = await open({ ...member, hasAcceptedRiskWaiver: true });
    setLocale('fr');
    await flushPromises();
    expect(w.text()).toContain('Remarque');
    expect(w.text()).toContain("Taxe d'acquisition");
  });
});

describe('real projects on the deal page', () => {
  it('shows real projects in the same city to everyone, linked to the projects map', async () => {
    const w = await open(null);
    expect(calls.some(([, path]) => path === '/investments/projects')).toBe(true);
    const link = w.find('a[href*="/projects?complex=4001"]');
    expect(link.exists()).toBe(true);
    expect(link.text()).toContain('ערבי נחל');
  });
});
