import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { i18n, setLocale } from '@/i18n';
import { activeCriteria, criteriaFrom, removeCriterion, toQuery } from '@/lib/search';
import SearchFollowUp from '@/components/SearchFollowUp.vue';
import SearchView from '@/views/SearchView.vue';

const cities = [
  { key: 'tel_aviv', en: 'Tel Aviv', fr: 'Tel-Aviv', total: 9 }, { key: 'haifa', en: 'Haifa', fr: 'Haïfa', total: 5 },
  { key: 'beersheba', en: 'Be\'er-Sheva', fr: 'Beer-Sheva', total: 2 }, { key: 'or_yehuda', en: 'Or Yehuda', fr: 'Or Yehuda', total: 0 },
];
const listing = (n, over = {}) => ({
  listingId: `anglo_saxon:${n}`, source: 'anglo_saxon', url: `https://agency.example/${n}`, type: 'apartment', priceNis: 2_000_000, pricePerSqmNis: 20_000,
  rooms: 3.5, sqm: 100, floor: 0, floors: 8, features: ['parking', 'safe_room'], cityKey: 'haifa', cityName: { en: 'Haifa', fr: 'Haïfa' },
  address: 'Herzl Street', updatedAt: '2026-12-10', checkedAt: '2026-12-17T08:00:00Z', ...over,
});

describe('criteria in the address', () => {
  it('reads and writes them, leaving out what is not set or not known', () => {
    const query = { cities: 'haifa,lod', maxPrice: '2500000', minFloor: '0', features: 'safe_room,parking', sort: 'price' };
    expect(toQuery(criteriaFrom(query))).toEqual(query);
    expect(toQuery(criteriaFrom({ features: 'pool', types: 'castle', minRooms: 'abc', maxFloor: '-2', sort: 'luck' }))).toEqual({});
  });

  it('removes one criterion at a time', () => {
    const criteria = criteriaFrom({ cities: 'haifa', minPrice: '1', maxPrice: '2', types: 'house', features: 'parking' });
    expect(activeCriteria(criteria)).toEqual(['city', 'price', 'type', 'parking']);
    for (const key of ['price', 'parking', 'city', 'type']) removeCriterion(criteria, key);
    expect(toQuery(criteria)).toEqual({});
  });
});

describe('search page', () => {
  let answer;
  let asked;
  let posted;
  let router;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    setLocale('en');
    localStorage.clear();
    asked = [];
    answer = {
      items: [listing(1)], total: 1, available: 50, relax: [], cities,
      elsewhere: [
        { site: 'yad2', links: [], unsupported: [] },
        { site: 'madlan', links: [{ city: null, url: 'https://madlan.example/' }], unsupported: ['type'] },
        { site: 'onmap', links: [{ city: cities[0], url: 'https://a.example/' }, { city: cities[1], url: 'https://b.example/' }], unsupported: [] },
      ],
    };
    posted = [];
    vi.stubGlobal('fetch', vi.fn(async (url, { body }) => {
      if (body) {
        posted.push([url.replace(/^.*investments/, ''), JSON.parse(body)]);
        return new Response(JSON.stringify({ success: true, ...(/follow$/.test(url) && { emailed: true }) }), { status: 201 });
      }
      if (/config$/.test(url)) return new Response(JSON.stringify({ fx: { nisPerUsd: 3, nisPerEur: 4 }, cities: cities.slice(0, 2) }));
      asked.push(url.split('?')[1] ?? '');
      return new Response(JSON.stringify(answer));
    }));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  const settle = async () => { await vi.advanceTimersByTimeAsync(400); await flushPromises(); };
  async function open(path) {
    const pinia = createPinia();
    setActivePinia(pinia);
    router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/search', name: 'search', component: {} }] });
    await router.push(path);
    const view = mount(SearchView, { global: { plugins: [pinia, i18n, router], stubs: { RouterLink: RouterLinkStub } } });
    await flushPromises();
    return view;
  }

  it('searches as criteria are added and keeps them in the address', async () => {
    const w = await open('/search');
    expect(asked).toEqual(['']);
    await w.find('[role=combobox]').setValue('beer sheva');
    expect(w.findAll('[role=option]').map((o) => o.text())).toEqual(['Be\'er-Sheva2']);
    await w.find('[role=combobox]').trigger('keydown', { key: 'Enter' });
    await w.find('[data-test=safe_room]').trigger('click');
    await w.find('[data-test=max-rooms]').setValue('4');
    await settle();
    expect(asked).toHaveLength(2); // three changes, one request
    expect(router.currentRoute.value.query).toEqual({ cities: 'beersheba', features: 'safe_room', maxRooms: '4' });
    expect(w.find('[data-test=active]').text()).toMatch(/Be'er-Sheva.*Rooms: up to 4.*Safe room/);
    expect(w.find('[data-test=count]').text()).toBe('1 apartment matches everything');
  });

  it('takes a price in euros and asks in shekels', async () => {
    const w = await open('/search');
    await w.find('[aria-label=EUR]').trigger('click');
    const field = w.find('[data-test=max-price]');
    await field.trigger('focus');
    await field.setValue('500000');
    await settle();
    expect(asked.at(-1)).toBe('maxPrice=2000000');
    await field.trigger('blur');
    expect(field.element.value).toBe('500,000');
    expect(w.find('[data-test=active]').text()).toContain('Price: up to €500,000');
  });

  it('opens an optional criterion on demand, and removes it', async () => {
    const w = await open('/search');
    expect(w.find('[data-test=min-sqm]').exists()).toBe(false);
    await w.find('[data-test=add-sqm]').trigger('click');
    await w.find('[data-test=min-sqm]').setValue('80');
    await settle();
    expect(asked.at(-1)).toBe('minSqm=80');
    await w.find('[data-extra=sqm] button').trigger('click');
    await settle();
    expect([asked.at(-1), w.find('[data-test=min-sqm]').exists()]).toEqual(['', false]);
  });

  it('says what to give up when nothing matches', async () => {
    Object.assign(answer, { items: [], total: 0, relax: [{ criterion: 'price', more: 7 }, { criterion: 'parking', more: 2 }] });
    const w = await open('/search?maxPrice=900000&features=parking');
    expect(w.find('[data-test=count]').text()).toBe('No apartment matches everything');
    const [first] = w.findAll('[data-test=relax] button');
    expect(first.text()).toMatch(/Without "Price: up to ₪900,000" \+7/);
    await first.trigger('click');
    await settle();
    expect(asked.at(-1)).toBe('features=parking');
  });

  it('shows a listing with the facts it states, and links to the original', async () => {
    answer.items = [listing(1), listing(2, { cityKey: 'nowhere', cityName: { en: 'Nir Tzvi', fr: 'Nir Tzvi' }, sqm: null, floor: null, features: [] })];
    const w = await open('/search?features=parking');
    const [first, second] = w.findAll('[data-test=items] > li');
    expect(first.find('a').attributes()).toMatchObject({ href: 'https://agency.example/1', rel: 'noopener noreferrer' });
    expect(first.text()).toMatch(/₪2,000,000.*≈ €500,000.*3\.5.*100 m².*0 of 8.*Safe room.*✓ Parking.*Anglo-Saxon, checked on December 17, 2026/s);
    expect(w.findAllComponents(RouterLinkStub).filter((l) => l.props('to').name === 'costs').map((l) => l.props('to').query))
      .toEqual([{ price: 2_000_000, city: 'haifa' }, { price: 2_000_000 }]);
    expect(second.text()).not.toContain('null');
  });

  it('links to the portals, per city when there are several', async () => {
    const w = await open('/search');
    expect(w.find('[data-test=yad2]').text()).toContain('Choose a city');
    expect(w.find('[data-test=madlan]').text()).toContain('To set on the site: Property type.');
    expect(w.findAll('[data-test=onmap] a').map((a) => a.attributes('href'))).toEqual(['https://a.example/', 'https://b.example/']);
  });

  it('offers an alert for the criteria, then help from the team', async () => {
    expect((await open('/search')).find('[data-test=go-alert]').exists()).toBe(false); // nothing to follow yet
    expect((await open('/search?minPrice=3&maxPrice=2')).find('[data-test=go-alert]').exists()).toBe(false);

    const w = await open('/search?cities=haifa&features=parking&sort=price');
    const box = w.findComponent(SearchFollowUp);
    await box.find('input[type=email]').setValue('me@example.com');
    await box.find('form').trigger('submit');
    await flushPromises();
    expect(posted).toEqual([['/follow', { email: 'me@example.com', search: 'cities=haifa&features=parking', locale: 'en' }]]);
    expect(box.text()).toContain('Check your inbox');

    await box.findAll('button').at(-1).trigger('click'); // "Want someone to look with you too?"
    expect(box.find('input[type=email]').element.value).toBe('me@example.com');
    await box.find('textarea').setValue('Near the sea');
    await box.find('select').setValue('now');
    await box.find('form').trigger('submit');
    await flushPromises();
    expect(posted[1]).toEqual(['/listings/help', { email: 'me@example.com', phone: '', timeline: 'now', message: 'Near the sea', search: 'cities=haifa&features=parking', locale: 'en' }]);
    expect(box.text()).toContain('with our team');

    await w.find('[data-test=elevator]').trigger('click'); // another search: it can be followed too
    await settle();
    expect(box.find('form').exists()).toBe(true);
  });

  it('loads the next page after the first', async () => {
    Object.assign(answer, { total: 2 });
    const w = await open('/search');
    answer.items = [listing(2)];
    await w.find('[data-test=more]').trigger('click');
    await flushPromises();
    expect(asked.at(-1)).toBe('offset=1');
    expect(w.findAll('[data-test=items] > li')).toHaveLength(2);
    expect(w.find('[data-test=more]').exists()).toBe(false);
  });
});
