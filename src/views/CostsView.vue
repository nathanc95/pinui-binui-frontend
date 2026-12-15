<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import PriceTag from '@/components/PriceTag.vue';
import RiskBanner from '@/components/RiskBanner.vue';
import { errorMessage } from '@/i18n';
import { formatDay, formatPercent, formatPeriod } from '@/lib/format';
import { computeAcquisition } from '@/lib/investorCalculator';
import { DEFAULT_ASSUMPTIONS, TAX_CONFIG } from '@/lib/taxConfig';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

const DEFAULT_PRICE = 1_500_000;
const MIN_PRICE = 100_000; // limits of the API
const MAX_PRICE = 50_000_000;
const MAX_LTV = TAX_CONFIG.maxForeignLtv * 100;

const { t, locale } = useI18n();
const { query } = useRoute();
const settings = useSettingsStore();

// The link in the email carries the figures, never the address.
const asked = (name) => Number(query[name]) || 0;
const form = reactive({
  city: typeof query.city === 'string' ? query.city : '',
  rooms: 'all',
  price: asked('price') || DEFAULT_PRICE,
  ltv: query.ltv === undefined ? MAX_LTV : Math.min(MAX_LTV, Math.max(0, asked('ltv'))),
  aliyah: query.aliyah === '1',
});

const guide = computed(() => settings.config?.cityPrices);
const cities = computed(() => settings.cities.filter((c) => guide.value?.cities[c.key]));
const average = (rooms) => guide.value?.cities[form.city]?.[guide.value.rooms.indexOf(rooms)]?.[0];
const roomLabel = (rooms) => (rooms === 'all' ? t('prices.all') : rooms.replace('-', '–').replaceAll('.', locale.value === 'fr' ? ',' : '.'));

function useAverage() {
  if (!average(form.rooms)) form.rooms = 'all';
  form.price = average(form.rooms) ?? form.price;
}
settings.load().then(() => {
  if (!guide.value?.cities[form.city]) form.city = '';
  else if (!asked('price')) useAverage();
}).catch(() => {}); // the page works without the averages

const price = computed(() => Number(form.price) || 0);
const valid = computed(() => price.value >= MIN_PRICE && price.value <= MAX_PRICE);
const costs = computed(() => computeAcquisition({ priceNis: price.value, ltv: form.ltv / 100, planningAliyah: form.aliyah }));
const rows = computed(() => [
  [t('calc.downPayment'), costs.value.downPayment],
  [t('calc.purchaseTax', { rate: formatPercent(costs.value.effectivePurchaseTaxRate, locale.value) }), costs.value.purchaseTax, t('calc.purchaseTaxHelp')],
  [t('calc.legal'), costs.value.legalFees],
  [t('calc.vat'), costs.value.legalVat],
]);

const email = ref(useAuthStore().user?.email ?? '');
const busy = ref(false);
const result = ref(''); // '', 'sent' or 'saved'
const error = ref('');
watch(form, () => { result.value = ''; });

async function send() {
  busy.value = true;
  error.value = '';
  try {
    const { emailed } = await investmentApi.emailEstimate({
      email: email.value, city: form.city || undefined, priceNis: price.value, ltvPercent: form.ltv, planningAliyah: form.aliyah, locale: locale.value,
    });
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
      <h1 class="display mt-3 max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('costs.title') }}</h1>
      <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('costs.lede') }}</p>
    </section>

    <div class="grid border border-ink bg-ink lg:grid-cols-[22rem_1fr]">
      <form class="console space-y-5 p-5" :aria-label="t('calc.inputs')" @submit.prevent>
        <template v-if="cities.length">
          <label class="field">{{ t('filters.city') }}
            <select v-model="form.city" class="input" @change="useAverage">
              <option value="">{{ t('costs.noCity') }}</option>
              <option v-for="c in cities" :key="c.key" :value="c.key">{{ c.name }}</option>
            </select>
          </label>
          <div v-if="form.city">
            <label class="field">{{ t('prices.rooms') }}
              <select v-model="form.rooms" class="input" @change="useAverage">
                <option v-for="r in guide.rooms" :key="r" :value="r" :disabled="!average(r)">{{ roomLabel(r) }}</option>
              </select>
            </label>
            <p class="help mt-1">{{ t('costs.averageHelp', { period: formatPeriod(guide.from, guide.to, locale) }) }}</p>
          </div>
        </template>
        <div>
          <label class="field">{{ t('calc.price') }}<input v-model.number="form.price" type="number" :min="MIN_PRICE" :max="MAX_PRICE" step="any" class="input num" /></label>
          <p v-if="valid && settings.config" class="help mt-1">{{ settings.converted(price) }}</p>
          <p v-if="!valid" role="alert" class="mt-1 text-sm font-semibold text-mark">{{ t('costs.badPrice') }}</p>
        </div>
        <div>
          <label class="field">
            <span class="flex justify-between gap-2"><span>{{ t('calc.ltvShort') }}</span><span class="num text-sm text-mark">{{ form.ltv }}%</span></span>
            <input v-model.number="form.ltv" type="range" min="0" :max="MAX_LTV" step="5" class="mt-3 block w-full" :aria-valuetext="t('calc.ltv', { value: `${form.ltv}%` })" />
          </label>
          <p class="help mt-1">{{ t('calc.ltvHelp') }}</p>
        </div>
        <div>
          <label class="flex items-start gap-2.5 text-sm font-medium">
            <input v-model="form.aliyah" type="checkbox" class="mt-0.5 size-4 shrink-0" />{{ t('calc.aliyah') }}
          </label>
          <p class="help mt-1">{{ t('calc.aliyahHelp') }}</p>
        </div>
      </form>

      <div class="min-w-0 space-y-6 bg-sheet p-5 sm:p-6">
        <section aria-live="polite">
          <h2 class="kicker !text-ink">{{ t('calc.upfront') }}</h2>
          <dl class="mt-2 text-sm">
            <div v-for="[label, value, help] in rows" :key="label" class="border-b border-line py-2">
              <div class="leader"><dt>{{ label }}</dt><dd class="text-right"><PriceTag :nis="Math.round(value)" /></dd></div>
              <p v-if="help" class="help">{{ help }}</p>
            </div>
            <div class="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 bg-mark px-3 py-3">
              <dt class="font-mono text-xs font-semibold uppercase tracking-[0.1em]">{{ t('calc.total') }}</dt>
              <dd class="text-3xl font-semibold sm:text-right" data-test="total"><PriceTag :nis="Math.round(costs.upfrontCash)" /></dd>
            </div>
            <template v-if="costs.loan">
              <div class="leader border-b border-line py-2"><dt>{{ t('calc.loan') }}</dt><dd class="text-right"><PriceTag :nis="Math.round(costs.loan)" /></dd></div>
              <div class="leader border-b border-line py-2"><dt>{{ t('calc.payment') }}</dt><dd class="text-right"><PriceTag :nis="Math.round(costs.monthlyPayment)" /></dd></div>
            </template>
          </dl>
          <p v-if="costs.loan" class="help mt-1">{{ t('costs.mortgageHelp', { rate: formatPercent(DEFAULT_ASSUMPTIONS.mortgageRate, locale), years: DEFAULT_ASSUMPTIONS.mortgageYears }) }}</p>
          <p v-if="form.aliyah" class="notice-ok mt-3">{{ t('calc.aliyahSaving', { amount: settings.moneyInAll(Math.round(costs.potentialAliyahSaving)) }) }}</p>
        </section>

        <div class="space-y-2 border-l-4 border-mark pl-3 text-sm leading-relaxed">
          <p>{{ t('costs.rateNote', { date: formatDay(TAX_CONFIG.nonResidentRateUntil, locale) }) }}</p>
          <p>{{ t('costs.notIncluded') }}</p>
        </div>

        <section class="border-2 border-ink bg-mark-soft p-5" :aria-label="t('costs.emailTitle')">
          <h2 class="display text-2xl">{{ t('costs.emailTitle') }}</h2>
          <p v-if="result" role="status" class="notice-ok mt-4 bg-sheet">{{ result === 'sent' ? t('costs.sent') : t('costs.saved') }}</p>
          <form v-else class="mt-3 space-y-3" @submit.prevent="send">
            <label class="field block max-w-md">{{ t('auth.email') }}<input v-model="email" type="email" required autocomplete="email" maxlength="254" class="input" /></label>
            <p class="help">{{ t('costs.consent') }}</p>
            <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
            <button type="submit" class="btn btn-primary" :disabled="busy || !valid">{{ t('costs.button') }} →</button>
          </form>
        </section>
        <p class="help">{{ t('costs.disclaimer', { date: formatDay(TAX_CONFIG.asOf, locale) }) }}</p>
      </div>
    </div>

    <RiskBanner />
    <p class="flex flex-wrap gap-3"><RouterLink to="/budget" class="btn btn-primary">{{ t('budget.link') }} →</RouterLink><RouterLink :to="{ name: 'investments', query: form.city ? { city: form.city } : {} }" class="btn">{{ t('costs.seeProjects') }} →</RouterLink></p>
  </div>
</template>
