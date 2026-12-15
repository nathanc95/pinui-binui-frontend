<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import PriceTag from '@/components/PriceTag.vue';
import RiskBanner from '@/components/RiskBanner.vue';
import { errorMessage } from '@/i18n';
import { costsWithin, matchCities, MAX_CASH, maxPrice, MIN_CASH } from '@/lib/budget';
import { convertNis, formatDay, formatMoney, formatPercent, formatPeriod } from '@/lib/format';
import { DEFAULT_ASSUMPTIONS, TAX_CONFIG } from '@/lib/taxConfig';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

const DEFAULT_CASH = 1_000_000;
const MAX_LTV = TAX_CONFIG.maxForeignLtv * 100;
const ABOVE_SHOWN = 5;
const CURRENCY_KEY = 'pinui_currency';
const CURRENCIES = { NIS: '₪ NIS', USD: '$ USD', EUR: '€ EUR' };

const { t, locale } = useI18n();
const { query } = useRoute();
const settings = useSettingsStore();
const cities = ref(null);
const loadError = ref('');

async function load() {
  loadError.value = '';
  try {
    const [found] = await Promise.all([investmentApi.cities(), settings.load()]);
    cities.value = found.items;
  } catch (err) {
    loadError.value = errorMessage(err);
  }
}
load();

// The link in the email carries the figures, never the address. Amounts are kept in shekels.
const asked = (name) => Number(query[name]) || 0;
const form = reactive({
  cashNis: asked('cash') || DEFAULT_CASH,
  ltv: query.ltv === undefined ? MAX_LTV : Math.min(MAX_LTV, Math.max(0, asked('ltv'))),
  monthlyNis: Math.max(0, asked('monthly')),
  minRooms: typeof query.rooms === 'string' ? query.rooms : '',
});
// Results are in shekels; only the visitor's own money is typed in their currency.
const savedCurrency = localStorage.getItem(CURRENCY_KEY);
const currency = ref(savedCurrency in CURRENCIES ? savedCurrency : 'NIS');
watch(currency, (value) => localStorage.setItem(CURRENCY_KEY, value));
const inTyped = (nis) => formatMoney(nis, { currency: currency.value, fx: settings.config.fx, locale: locale.value });
/** The same amount in the currency the visitor types in. */
const inCurrency = (key) => computed({
  get: () => (form[key] ? Math.round(convertNis(form[key], currency.value, settings.config.fx)) : ''),
  set: (value) => { form[key] = (Number(value) || 0) / convertNis(1, currency.value, settings.config.fx); },
});
const cash = inCurrency('cashNis');
const monthly = inCurrency('monthlyNis');

const guide = computed(() => settings.config.cityPrices);
const valid = computed(() => form.cashNis >= MIN_CASH && form.cashNis <= MAX_CASH && form.monthlyNis >= 0);
const input = computed(() => ({
  cashNis: Math.round(form.cashNis), ltv: form.ltv / 100, monthlyNis: form.ltv ? Math.round(form.monthlyNis) : 0,
  minRooms: guide.value.rooms.slice(1).includes(form.minRooms) ? form.minRooms : null,
}));
const price = computed(() => maxPrice(input.value));
const costs = computed(() => costsWithin(price.value, input.value));
const matches = computed(() => matchCities(price.value, guide.value, input.value, cities.value));
const unpriced = computed(() => cities.value.filter((c) => !guide.value.cities[c.key]).length);
const breakdown = computed(() => [
  [t('calc.downPayment'), costs.value.downPayment], [t('budget.tax'), costs.value.purchaseTax],
  [t('budget.fees'), costs.value.legalFees + costs.value.legalVat],
  ...(costs.value.loan ? [[t('calc.loan'), costs.value.loan], [t('calc.payment'), costs.value.monthlyPayment]] : []),
]);
const decimal = (rooms) => rooms.replace('-', '–').replaceAll('.', locale.value === 'fr' ? ',' : '.');
const upTo = (rooms) => decimal(rooms).split('–').at(-1);
const costLink = (c) => ({ name: 'costs', query: { city: c.key, price: c.price, ltv: Math.floor(costsWithin(c.price, input.value).appliedLtv * 20) * 5 } });

const email = ref(useAuthStore().user?.email ?? '');
const busy = ref(false);
const result = ref(''); // '', 'sent' or 'saved'
const error = ref('');
watch(form, () => { result.value = ''; });

async function send() {
  busy.value = true;
  error.value = '';
  try {
    const { cashNis, monthlyNis, minRooms } = input.value;
    const { emailed } = await investmentApi.emailBudget({ email: email.value, cashNis, ltvPercent: form.ltv, monthlyNis, minRooms, locale: locale.value });
    result.value = emailed ? 'sent' : 'saved';
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="space-y-8">
    <section class="drafting -mx-4 border-b border-line px-4 pb-8 pt-4 sm:-mx-8 sm:px-8">
      <p class="kicker">{{ t('costs.kicker') }}</p>
      <h1 class="display mt-3 max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('budget.title') }}</h1>
      <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('budget.lede') }}</p>
    </section>

    <div v-if="loadError" role="alert" class="border border-ink p-8 text-center">
      <p>{{ loadError }}</p>
      <button type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!cities" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>

    <div v-else class="grid border border-ink bg-ink lg:grid-cols-[22rem_1fr]">
      <form class="console space-y-5 p-5" :aria-label="t('calc.inputs')" @submit.prevent>
        <div>
          <div class="grid grid-cols-[1fr_7rem] items-end gap-2">
            <label class="field">{{ t('budget.cash') }}<input v-model.lazy="cash" type="number" inputmode="numeric" min="0" step="any" class="input num" data-test="cash" /></label>
            <select v-model="currency" class="input" :aria-label="t('app.currency')">
              <option v-for="(label, c) in CURRENCIES" :key="c" :value="c">{{ label }}</option>
            </select>
          </div>
          <p class="help mt-1">{{ t('budget.cashHelp') }}</p>
          <p v-if="!valid" role="alert" class="mt-1 text-sm font-semibold text-mark">{{ t('budget.badCash', { min: inTyped(MIN_CASH), max: inTyped(MAX_CASH) }) }}</p>
        </div>
        <div>
          <label class="field">
            <span class="flex justify-between gap-2"><span>{{ t('budget.ltv') }}</span><span class="num text-sm text-mark">{{ form.ltv ? `${form.ltv}%` : t('budget.noMortgage') }}</span></span>
            <input v-model.number="form.ltv" type="range" min="0" :max="MAX_LTV" step="5" class="mt-3 block w-full" :aria-valuetext="t('calc.ltv', { value: `${form.ltv}%` })" />
          </label>
          <p class="help mt-1">{{ t('calc.ltvHelp') }}</p>
        </div>
        <div v-if="form.ltv">
          <label class="field">{{ t('budget.monthly') }}<input v-model.lazy="monthly" type="number" inputmode="numeric" min="0" step="any" class="input num" :placeholder="t('budget.noLimit')" data-test="monthly" /></label>
          <p class="help mt-1">{{ t('budget.monthlyHelp') }}</p>
        </div>
        <label class="field block">{{ t('budget.rooms') }}
          <select v-model="form.minRooms" class="input" data-test="rooms">
            <option value="">{{ t('budget.anySize') }}</option>
            <option v-for="r in guide.rooms.slice(2)" :key="r" :value="r">{{ t('budget.atLeast', { rooms: decimal(r).split('–')[0] }) }}</option>
          </select>
        </label>
        <p class="help">{{ t('budget.roomsHelp') }}</p>
      </form>

      <div v-if="valid" class="min-w-0 space-y-8 bg-sheet p-5 sm:p-6">
        <section aria-live="polite">
          <div class="bg-mark px-4 py-4">
            <h2 class="font-mono text-xs font-semibold uppercase tracking-[0.1em]">{{ t('budget.max') }}</h2>
            <p class="num mt-1 text-4xl font-semibold sm:text-5xl" data-test="max">{{ settings.money(price) }}</p>
            <p class="mt-1 text-lg" data-test="max-converted">{{ settings.converted(price) }}</p>
          </div>
          <dl class="mt-2 text-sm">
            <div v-for="[label, value] in breakdown" :key="label" class="leader border-b border-line py-2"><dt>{{ label }}</dt><dd class="text-right"><PriceTag :nis="Math.round(value)" /></dd></div>
          </dl>
          <p v-if="costs.loan" class="help mt-1">{{ t('costs.mortgageHelp', { rate: formatPercent(DEFAULT_ASSUMPTIONS.mortgageRate, locale), years: DEFAULT_ASSUMPTIONS.mortgageYears }) }}</p>
        </section>

        <section aria-labelledby="within">
          <h2 id="within" class="display text-3xl">{{ t('budget.within', { count: matches.within.length }, matches.within.length) }}</h2>
          <p v-if="matches.within.length" class="mt-1 text-sm text-muted">{{ t('budget.withinHelp', { period: formatPeriod(guide.from, guide.to, locale) }) }}</p>
          <p v-else class="mt-2 text-sm leading-relaxed">{{ t('budget.none') }}</p>
          <ul class="mt-3 divide-y divide-line border-y border-line empty:hidden" data-test="within">
            <li v-for="c in matches.within" :key="c.key" class="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <RouterLink :to="{ name: 'city', params: { id: c.key } }" class="link text-lg font-semibold">{{ c[locale] }}</RouterLink>
                <p class="text-sm text-muted">{{ t('budget.projects', { count: c.total }, c.total) }}</p>
              </div>
              <div class="sm:text-right">
                <p class="font-semibold">{{ t('budget.upTo', { rooms: upTo(c.rooms) }) }}</p>
                <p class="text-sm"><PriceTag :nis="c.price" inline /> {{ t('budget.average') }} · <RouterLink :to="costLink(c)" class="link">{{ t('budget.details') }}</RouterLink></p>
              </div>
            </li>
          </ul>
        </section>

        <section v-if="matches.above.length" aria-labelledby="above">
          <h2 id="above" class="display text-2xl">{{ t('budget.above') }}</h2>
          <ul class="mt-3 divide-y divide-line border-y border-line text-sm">
            <li v-for="c in matches.above.slice(0, ABOVE_SHOWN)" :key="c.key" class="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2">
              <RouterLink :to="{ name: 'city', params: { id: c.key } }" class="link font-semibold">{{ c[locale] }}</RouterLink>
              <span>{{ t('budget.missing', { rooms: upTo(c.rooms) }) }} <PriceTag :nis="Math.round(c.missing)" inline /></span>
            </li>
          </ul>
        </section>

        <div class="space-y-2 border-l-4 border-mark pl-3 text-sm leading-relaxed">
          <p>{{ t('budget.warning') }}</p>
          <p v-if="unpriced">{{ t('budget.unpriced', { count: unpriced }) }} <RouterLink :to="{ name: 'cities' }" class="link">{{ t('cities.all') }}</RouterLink></p>
          <p>{{ t('costs.rateNote', { date: formatDay(TAX_CONFIG.nonResidentRateUntil, locale) }) }}</p>
          <p>{{ t('costs.notIncluded') }}</p>
        </div>

        <section class="border-2 border-ink bg-mark-soft p-5" :aria-label="t('budget.emailTitle')">
          <h2 class="display text-2xl">{{ t('budget.emailTitle') }}</h2>
          <p v-if="result" role="status" class="notice-ok mt-4 bg-sheet">{{ result === 'sent' ? t('budget.sent') : t('costs.saved') }}</p>
          <form v-else class="mt-3 space-y-3" @submit.prevent="send">
            <label class="field block max-w-md">{{ t('auth.email') }}<input v-model="email" type="email" required autocomplete="email" maxlength="254" class="input" /></label>
            <p class="help">{{ t('budget.consent') }}</p>
            <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
            <button type="submit" class="btn btn-primary" :disabled="busy">{{ t('budget.button') }} →</button>
          </form>
        </section>
        <p class="help">{{ t('prices.note') }} <a :href="guide.sourceUrl" target="_blank" rel="noopener noreferrer" class="link">{{ t('prices.source') }} ↗</a></p>
        <p class="help">{{ t('costs.disclaimer', { date: formatDay(TAX_CONFIG.asOf, locale) }) }}</p>
      </div>
      <p v-else class="bg-sheet p-6 text-sm text-muted">{{ t('budget.enter') }}</p>
    </div>
    <RiskBanner />
  </div>
</template>
