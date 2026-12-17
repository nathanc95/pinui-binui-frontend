<script setup>
import { computed, nextTick, onUnmounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import CityPicker from '@/components/CityPicker.vue';
import ListingCard from '@/components/ListingCard.vue';
import NumberField from '@/components/NumberField.vue';
import SearchElsewhere from '@/components/SearchElsewhere.vue';
import SearchFollowUp from '@/components/SearchFollowUp.vue';
import { errorMessage } from '@/i18n';
import { convertNis, formatMoney, formatNumber } from '@/lib/format';
import { activeCriteria, criteriaFrom, FEATURES, RANGES, removeCriterion, SORTS, toQuery, TYPES } from '@/lib/search';
import { investmentApi } from '@/services/api';
import { useSettingsStore } from '@/stores/settings';

const TYPING_MS = 300;
const FEW = 6; // below this many results, we say what would give more
const ROOMS = Array.from({ length: 15 }, (_, i) => 1 + i / 2);
const EXTRAS = ['type', 'sqm', 'floor']; // criteria the visitor adds when needed
const CURRENCY_KEY = 'pinui_currency';
const CURRENCIES = { NIS: '₪', USD: '$', EUR: '€' };

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const settings = useSettingsStore();

const criteria = reactive(criteriaFrom(route.query));
const opened = reactive({}); // extras added but not filled in yet
const data = ref(null);
const items = ref([]);
const busy = ref(false);
const loadError = ref(null);
const results = ref(null);

let latest = 0;
async function load(offset = 0) {
  latest += 1;
  const mine = latest;
  busy.value = true;
  loadError.value = null;
  try {
    const [found] = await Promise.all([investmentApi.listings({ ...toQuery(criteria), offset: offset || null }), settings.load()]);
    if (mine !== latest) return; // a newer search is on its way
    data.value = found;
    items.value = offset ? [...items.value, ...found.items] : found.items;
  } catch (err) {
    if (mine === latest) loadError.value = err;
  } finally {
    if (mine === latest) busy.value = false;
  }
}
load();

let timer;
watch(criteria, () => {
  clearTimeout(timer);
  latest += 1; // whatever is still loading is out of date
  busy.value = true;
  timer = setTimeout(() => {
    router.replace({ query: toQuery(criteria) });
    load();
  }, TYPING_MS);
});
onUnmounted(() => clearTimeout(timer));
// A link to this page with other criteria, such as the one in the menu.
watch(() => route.query, (query) => {
  if (route.name && route.name !== 'search') return;
  const asked = criteriaFrom(query);
  if (JSON.stringify(toQuery(asked)) !== JSON.stringify(toQuery(criteria))) Object.assign(criteria, asked);
});

// Prices are typed in the visitor's currency and kept in shekels.
const savedCurrency = localStorage.getItem(CURRENCY_KEY);
const currency = ref(savedCurrency in CURRENCIES ? savedCurrency : 'NIS');
watch(currency, (value) => localStorage.setItem(CURRENCY_KEY, value));
const rate = computed(() => convertNis(1, currency.value, settings.config.fx));
const price = (key) => computed({
  get: () => (criteria[key] === null ? null : Math.round(criteria[key] * rate.value)),
  set: (value) => { criteria[key] = value === null ? null : Math.min(RANGES.price[1], Math.round(value / rate.value)); },
});
const minPrice = price('minPrice');
const maxPrice = price('maxPrice');

const toggle = (list, value) => { criteria[list] = criteria[list].includes(value) ? criteria[list].filter((v) => v !== value) : [...criteria[list], value]; };
const active = computed(() => activeCriteria(criteria));
const isOpen = (key) => opened[key] || active.value.includes(key);
const closed = computed(() => EXTRAS.filter((key) => !isOpen(key)));
async function open(key) {
  opened[key] = true;
  await nextTick();
  document.querySelector(`[data-extra=${key}] :is(input, button[aria-pressed])`)?.focus();
}
function remove(key) {
  opened[key] = false;
  removeCriterion(criteria, key);
}
const clear = () => [...active.value, ...EXTRAS].forEach(remove);

const limits = (key) => [criteria[`min${RANGES[key][0]}`], criteria[`max${RANGES[key][0]}`]];
const reversed = (key) => {
  const [min, max] = limits(key);
  return min !== null && max !== null && min > max;
};
/** The criteria without the sort order, or nothing when they cannot be followed. */
const followed = computed(() => (active.value.length && !Object.keys(RANGES).some(reversed)
  ? new URLSearchParams(toQuery({ ...criteria, sort: SORTS[0] })).toString() : ''));
const followUp = ref(null);
function goToAlert() {
  followUp.value.$el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  followUp.value.focus();
}
const number = (n) => formatNumber(n, locale.value);
const WRITE = {
  price: (nis) => formatMoney(nis, { currency: currency.value, fx: settings.config.fx, locale: locale.value }),
  rooms: number, sqm: number, floor: number,
};
/** A criterion in words, such as "Price: up to ₪2,500,000". */
function describe(key) {
  if (key === 'city') return criteria.cities.map((c) => data.value.cities.find((x) => x.key === c)?.[locale.value] ?? c).join(', ');
  if (key === 'type') return criteria.types.map((x) => t(`search.types.${x}`)).join(', ');
  if (!(key in RANGES)) return t(`search.features.${key}`);
  const [min, max] = limits(key).map((n) => (n === null ? null : WRITE[key](n)));
  const range = min === null ? t('search.upTo', { max }) : max === null ? t('search.from', { min }) : min === max ? min : `${min} – ${max}`;
  return t('search.pair', { name: t(`search.criteria.${key}`), range });
}

const relax = computed(() => (data.value.total < FEW ? data.value.relax.filter((r) => active.value.includes(r.criterion)).slice(0, 4) : []));
const cityGuide = computed(() => (criteria.cities.length === 1 ? settings.cities.find((c) => c.key === criteria.cities[0]) : null));
const showResults = () => results.value.scrollIntoView({ behavior: 'smooth', block: 'start' });
const choice = (on) => ['min-h-10 border px-3 text-left text-sm transition-colors', on ? 'border-mark bg-mark font-semibold text-ink' : 'border-paper/30 hover:border-mark hover:text-mark'];
</script>

<template>
  <div class="space-y-8">
    <section class="drafting -mx-4 border-b border-line px-4 pb-8 pt-4 sm:-mx-8 sm:px-8">
      <p class="kicker">{{ t('search.kicker') }}</p>
      <h1 class="display mt-3 max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('search.title') }}</h1>
      <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('search.lede') }}</p>
    </section>

    <div v-if="loadError" role="alert" class="border border-ink p-8 text-center">
      <p>{{ errorMessage(loadError) }}</p>
      <button v-if="loadError.code === 'VALIDATION_ERROR'" type="button" class="btn mt-4" @click="clear">{{ t('search.clear') }}</button>
      <button v-else type="button" class="btn mt-4" @click="load()">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!data" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>

    <div v-if="data && settings.config" v-show="!loadError" class="grid items-start gap-6 lg:grid-cols-[21rem_1fr] lg:gap-8">
      <form class="console lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto [scrollbar-color:var(--color-muted)_transparent] [scrollbar-width:thin]" :aria-label="t('search.yours')" @submit.prevent="showResults">
        <div class="space-y-6 p-5">
          <div class="flex items-baseline justify-between gap-3">
            <h2 class="display text-2xl text-mark">{{ t('search.yours') }}</h2>
            <button v-if="active.length" type="button" class="py-1 text-xs underline underline-offset-4 hover:text-mark" @click="clear">{{ t('search.clear') }}</button>
          </div>

          <div>
            <p class="field mb-1.5">{{ t('search.where') }}</p>
            <CityPicker v-model="criteria.cities" :cities="data.cities" />
          </div>

          <div role="group" :aria-label="t('search.criteria.price')">
            <div class="flex items-center justify-between">
              <p class="field">{{ t('search.criteria.price') }}</p>
              <div role="group" :aria-label="t('app.currency')">
                <button
                  v-for="(sign, c) in CURRENCIES" :key="c" type="button" :aria-pressed="currency === c" :aria-label="c"
                  class="min-h-8 min-w-9 font-mono text-sm" :class="currency === c ? 'bg-mark text-ink' : 'text-paper/70 hover:text-paper'" @click="currency = c"
                >{{ sign }}</button>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <NumberField v-model="minPrice" :max="RANGES.price[1]" :label="t('search.min')" data-test="min-price" />
              <NumberField v-model="maxPrice" :max="RANGES.price[1]" :label="t('search.max')" data-test="max-price" />
            </div>
            <p v-if="reversed('price')" role="alert" class="mt-1 text-sm font-semibold text-mark">{{ t('search.reversed') }}</p>
          </div>

          <div role="group" :aria-label="t('search.criteria.rooms')">
            <p class="field">{{ t('search.criteria.rooms') }}</p>
            <div class="grid grid-cols-2 gap-2">
              <select v-for="end in ['min', 'max']" :key="end" v-model="criteria[`${end}Rooms`]" class="input [&>option]:text-ink" :aria-label="t(`search.${end}`)" :data-test="`${end}-rooms`">
                <option :value="null">{{ t(`search.${end}`) }}</option>
                <option v-for="r in ROOMS" :key="r" :value="r">{{ number(r) }}</option>
              </select>
            </div>
            <p v-if="reversed('rooms')" role="alert" class="mt-1 text-sm font-semibold text-mark">{{ t('search.reversed') }}</p>
            <p class="help mt-1.5">{{ t('budget.roomsHelp') }}</p>
          </div>

          <div role="group" :aria-label="t('search.mustHave')">
            <p class="field">{{ t('search.mustHave') }}</p>
            <div class="mt-1.5 grid grid-cols-2 gap-1.5">
              <button v-for="f in FEATURES" :key="f" type="button" :aria-pressed="criteria.features.includes(f)" :class="choice(criteria.features.includes(f))" :data-test="f" @click="toggle('features', f)">
                <span aria-hidden="true" class="num">{{ criteria.features.includes(f) ? '✓' : '+' }}</span> {{ t(`search.features.${f}`) }}
              </button>
            </div>
            <p class="help mt-1.5">{{ t('search.safeRoomHelp') }}</p>
          </div>

          <template v-for="key in EXTRAS" :key="key">
            <div v-if="isOpen(key)" role="group" :aria-label="t(`search.criteria.${key}`)" :data-extra="key">
              <div class="flex items-center justify-between">
                <p class="field">{{ t(`search.criteria.${key}`) }}</p>
                <button type="button" class="min-h-8 min-w-9 text-lg leading-none hover:text-mark" :aria-label="t('search.remove', { name: t(`search.criteria.${key}`) })" @click="remove(key)">×</button>
              </div>
              <div v-if="key === 'type'" class="mt-1 grid grid-cols-2 gap-1.5">
                <button v-for="x in TYPES" :key="x" type="button" :aria-pressed="criteria.types.includes(x)" :class="choice(criteria.types.includes(x))" @click="toggle('types', x)">{{ t(`search.types.${x}`) }}</button>
              </div>
              <template v-else>
                <div class="grid grid-cols-2 gap-2">
                  <NumberField v-for="end in ['min', 'max']" :key="end" v-model="criteria[end + RANGES[key][0]]" :max="RANGES[key][1]" :label="t(`search.${end}`)" :data-test="`${end}-${key}`" />
                </div>
                <p v-if="reversed(key)" role="alert" class="mt-1 text-sm font-semibold text-mark">{{ t('search.reversed') }}</p>
                <p v-if="key === 'floor'" class="help mt-1.5">{{ t('search.floorHelp') }}</p>
              </template>
            </div>
          </template>

          <div v-if="closed.length" class="border-t border-paper/20 pt-4">
            <p class="field mb-1.5">{{ t('search.add') }}</p>
            <div class="flex flex-wrap gap-1.5">
              <button v-for="key in closed" :key="key" type="button" :class="choice(false)" :data-test="`add-${key}`" @click="open(key)"><span aria-hidden="true" class="num">+</span> {{ t(`search.criteria.${key}`) }}</button>
            </div>
          </div>
        </div>
        <!-- On a phone the results are below the form: this stays in view with the live count. -->
        <div class="sticky bottom-0 z-10 border-t border-paper/20 bg-ink p-3 lg:hidden">
          <button type="submit" class="w-full bg-mark px-4 py-3 font-semibold text-ink" :class="busy && 'opacity-60'">{{ t('search.show', { count: number(data.total) }, data.total) }} ↓</button>
        </div>
      </form>

      <div ref="results" class="min-w-0 scroll-mt-4 space-y-6" :aria-busy="busy">
        <div>
          <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <h2 class="display text-4xl xl:text-[2.6rem]" aria-live="polite" data-test="count">{{ t(active.length ? 'search.found' : 'search.all', { count: number(data.total) }, data.total) }}</h2>
            <label v-if="data.total > 1" class="field flex items-center gap-2 whitespace-nowrap">{{ t('search.sort') }}
              <select v-model="criteria.sort" class="input !mt-0 !w-auto"><option v-for="s in SORTS" :key="s" :value="s">{{ t(`search.sorts.${s}`) }}</option></select>
            </label>
          </div>
          <ul v-if="active.length" class="mt-4 flex flex-wrap gap-1.5" :aria-label="t('search.yours')" data-test="active">
            <li v-for="key in active" :key="key">
              <button type="button" class="flex min-h-9 items-center gap-2 border border-ink px-2.5 text-left text-sm hover:bg-mark" :aria-label="t('search.remove', { name: describe(key) })" @click="remove(key)">{{ describe(key) }}<span aria-hidden="true">×</span></button>
            </li>
          </ul>
          <p class="help mt-3">{{ t(active.length ? 'search.strict' : 'search.start') }}</p>
          <button v-if="followed" type="button" class="btn mt-4" data-test="go-alert" @click="goToAlert">{{ t('search.next.alert.tab') }}</button>
        </div>

        <div v-if="relax.length" class="border-l-4 border-mark pl-4" data-test="relax">
          <p class="text-sm font-semibold">{{ t('search.relax') }}</p>
          <ul class="mt-2 flex flex-wrap gap-1.5">
            <li v-for="r in relax" :key="r.criterion">
              <button type="button" class="min-h-10 border border-ink px-3 py-1 text-left text-sm hover:bg-mark" @click="remove(r.criterion)">{{ t('search.without', { criterion: describe(r.criterion) }) }} <strong class="num">+{{ number(r.more) }}</strong></button>
            </li>
          </ul>
        </div>

        <SearchElsewhere :sites="data.elsewhere" />

        <ul v-if="items.length" class="grid gap-4 transition-opacity md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" :class="busy && 'opacity-50'" data-test="items">
          <ListingCard v-for="l in items" :key="l.listingId" :listing="l" :wanted="criteria.features" />
        </ul>
        <p v-if="items.length < data.total" class="text-center"><button type="button" class="btn" :disabled="busy" data-test="more" @click="load(items.length)">{{ t('search.more') }}</button></p>

        <SearchFollowUp v-if="followed" ref="followUp" :search="followed" />

        <p v-if="cityGuide" class="text-sm"><RouterLink :to="{ name: 'city', params: { id: cityGuide.key } }" class="link">{{ t('search.cityProjects', { city: cityGuide.name }) }} →</RouterLink></p>
        <p class="help">{{ t('search.note') }}</p>
      </div>
    </div>
  </div>
</template>
