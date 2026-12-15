<script setup>
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PriceTag from '@/components/PriceTag.vue';
import { formatPercent } from '@/lib/format';
import { simulate } from '@/lib/investorCalculator';
import { DEFAULT_ASSUMPTIONS, TAX_CONFIG } from '@/lib/taxConfig';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps({ deal: { type: Object, required: true } });
const { t, locale } = useI18n();
const settings = useSettingsStore();

const input = reactive({
  priceNis: props.deal.askingPriceNis,
  monthlyRentNis: props.deal.currentMonthlyRentNis,
  planningAliyah: false,
  ltvPercent: DEFAULT_ASSUMPTIONS.ltv * 100,
});
// Percentages are edited as whole numbers; the mortgage length is in years.
const PERCENT_FIELDS = ['mortgageRate', 'appreciationRate', 'inflationRate', 'newBuildPremium', 'vacancyRate', 'managementRate', 'maintenanceRate'];
const percents = reactive(Object.fromEntries(PERCENT_FIELDS.map((k) => [k, Math.round(DEFAULT_ASSUMPTIONS[k] * 1000) / 10])));
const mortgageYears = ref(DEFAULT_ASSUMPTIONS.mortgageYears);

// A cleared number field holds '', which must count as zero rather than break the results.
const clamp = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0));

const result = computed(() => simulate({
  priceNis: Number(input.priceNis) || 0,
  monthlyRentNis: Number(input.monthlyRentNis) || 0,
  planningAliyah: input.planningAliyah,
  ltv: input.ltvPercent / 100,
  mortgageYears: clamp(mortgageYears.value, 1, 30),
  currentSqm: props.deal.currentSqm,
  addedSqm: props.deal.expectedAddedSqm,
  ...Object.fromEntries(PERCENT_FIELDS.map((k) => [k, clamp(percents[k], k === 'appreciationRate' ? -20 : 0, 100) / 100])),
}));

const pct = (ratio) => (ratio == null ? '–' : formatPercent(ratio, locale.value));
const whole = (nis) => Math.round(nis) || 0; // avoids "-0"

const upfrontRows = computed(() => {
  const a = result.value.acquisition;
  return [
    ['downPayment', t('calc.downPayment'), a.downPayment],
    ['purchaseTax', t('calc.purchaseTax', { rate: pct(a.effectivePurchaseTaxRate) }), a.purchaseTax, t('calc.purchaseTaxHelp')],
    ['legal', t('calc.legal'), a.legalFees],
    ['vat', t('calc.vat'), a.legalVat],
  ];
});
const interimRows = computed(() => {
  const i = result.value.interim;
  return [
    ['grossRent', i.grossAnnualRent],
    ['costs', -(i.vacancyLoss + i.operatingCosts)],
    ['rentalTax', -i.rentalTax],
    ['netRent', i.netAnnualRent],
  ];
});
const EXIT_ROWS = [
  ['salePrice', (e) => e.salePrice],
  ['sellingCosts', (e) => -e.sellingCosts],
  ['capitalGains', (e) => -e.capitalGainsTax],
  ['loanBalance', (e) => -e.loanBalance],
  ['netProceeds', (e) => e.netProceeds],
  ['interimTotal', (e) => e.interimCashFlow],
  ['netProfit', (e) => e.netProfit],
];
</script>

<template>
  <div class="grid border border-ink bg-ink xl:grid-cols-[17rem_1fr]">
    <form class="console space-y-5 p-5 xl:sticky xl:top-0 xl:self-start" :aria-label="t('calc.inputs')" @submit.prevent>
      <h3 class="kicker !text-mark">{{ t('calc.title') }}</h3>
      <label class="field">{{ t('calc.price') }}<input v-model.number="input.priceNis" type="number" min="0" step="10000" class="input num" /></label>
      <label class="field">{{ t('calc.rent') }}<input v-model.number="input.monthlyRentNis" type="number" min="0" step="100" class="input num" /></label>
      <div>
        <label class="field">
          <span class="flex justify-between gap-2"><span>{{ t('calc.ltvShort') }}</span><span class="num text-sm text-mark">{{ input.ltvPercent }}%</span></span>
          <input v-model.number="input.ltvPercent" type="range" min="0" :max="TAX_CONFIG.maxForeignLtv * 100" step="5" class="mt-3 block w-full" :aria-valuetext="t('calc.ltv', { value: `${input.ltvPercent}%` })" />
        </label>
        <p class="help mt-1">{{ t('calc.ltvHelp') }}</p>
      </div>
      <div>
        <label class="flex items-start gap-2.5 text-sm font-medium">
          <input v-model="input.planningAliyah" type="checkbox" class="mt-0.5 size-4 shrink-0" />{{ t('calc.aliyah') }}
        </label>
        <p class="help mt-1">{{ t('calc.aliyahHelp') }}</p>
      </div>
      <details class="border-t border-paper/20 pt-3">
        <summary class="font-mono text-xs font-semibold uppercase tracking-[0.1em]">{{ t('calc.advanced') }}</summary>
        <div class="mt-3 space-y-3">
          <label class="field">{{ t('calc.mortgageYears') }}<input v-model.number="mortgageYears" type="number" min="1" max="30" class="input num" /></label>
          <label v-for="key in PERCENT_FIELDS" :key="key" class="field">{{ t(`calc.${key}`) }}
            <input v-model.number="percents[key]" type="number" step="0.1" :min="key === 'appreciationRate' ? -20 : 0" max="100" class="input num" />
          </label>
        </div>
      </details>
    </form>

    <div class="min-w-0 space-y-8 bg-sheet p-5 sm:p-6">
      <div class="grid gap-8 md:grid-cols-2">
        <div>
          <h3 class="kicker !text-ink">{{ t('calc.upfront') }}</h3>
          <dl class="mt-2 text-sm">
            <div v-for="[key, label, value, help] in upfrontRows" :key="key" class="border-b border-line py-2">
              <div class="leader"><dt>{{ label }}</dt><dd class="num text-right"><PriceTag :nis="whole(value)" /></dd></div>
              <p v-if="help" class="help">{{ help }}</p>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-4 bg-mark px-2 py-2">
              <dt class="font-mono text-xs font-semibold uppercase tracking-[0.1em]">{{ t('calc.total') }}</dt><dd class="num text-xl font-semibold" data-test="upfront"><PriceTag :nis="whole(result.acquisition.upfrontCash)" /></dd>
            </div>
          </dl>
          <p v-if="input.planningAliyah" class="notice-ok mt-2">{{ t('calc.aliyahSaving', { amount: settings.moneyInAll(result.acquisition.potentialAliyahSaving) }) }}</p>
        </div>

        <div>
          <h3 class="kicker !text-ink">{{ t('calc.interim') }}</h3>
          <dl class="mt-2 text-sm">
            <div v-for="[key, value] in interimRows" :key="key" class="leader border-b border-line py-2" :class="{ 'font-semibold': key === 'netRent' }">
              <dt>{{ t(`calc.${key}`) }}</dt><dd class="num"><PriceTag :nis="whole(value)" /></dd>
            </div>
            <div class="border-b border-line py-2">
              <div class="leader font-semibold"><dt>{{ t('calc.netYield') }}</dt><dd class="num">{{ pct(result.interim.netYield) }}</dd></div>
              <p class="help">{{ t('calc.netYieldHelp') }}</p>
            </div>
            <div class="leader border-b border-line py-2"><dt>{{ t('calc.loan') }}</dt><dd class="num"><PriceTag :nis="whole(result.acquisition.loan)" /></dd></div>
            <div class="leader border-b border-line py-2"><dt>{{ t('calc.payment') }}</dt><dd class="num"><PriceTag :nis="whole(result.acquisition.monthlyPayment)" /></dd></div>
            <div class="mt-2 flex items-baseline justify-between gap-4 border-2 px-2 py-1.5" :class="result.interim.annualCashFlow < 0 ? 'border-tier-d text-tier-d' : 'border-ink'">
              <dt class="font-mono text-xs font-semibold uppercase tracking-[0.1em]">{{ t('calc.cashFlow') }}</dt><dd class="num text-lg font-semibold"><PriceTag :nis="whole(result.interim.annualCashFlow)" /></dd>
            </div>
          </dl>
          <p v-if="result.interim.annualCashFlow < 0" class="help mt-1">{{ t('calc.cashFlowNegative') }}</p>
        </div>
      </div>

      <div>
        <h3 class="kicker !text-ink">{{ t('calc.exit') }}</h3>
        <div v-for="scenario in ['delivered', 'stalled']" :key="scenario" class="mt-3 overflow-x-auto">
          <table class="w-full min-w-[30rem] text-sm">
            <thead>
              <tr class="border-b-2 border-ink">
                <th scope="col" class="py-2 pr-3 text-left font-mono text-xs font-semibold uppercase tracking-[0.08em]" :class="{ 'text-tier-d': scenario === 'stalled' }">
                  {{ t(scenario === 'delivered' ? 'calc.scenarioDelivered' : 'calc.scenarioStalled') }}
                </th>
                <th v-for="e in result[scenario]" :key="e.years" scope="col" class="num px-2 py-2 text-right text-xs font-semibold">{{ t('calc.exitYears', { n: e.years }) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="[key, value] in EXIT_ROWS" :key="key" class="border-b border-line" :class="{ 'bg-ink/4': ['netProceeds', 'netProfit'].includes(key) }">
                <th scope="row" class="py-1.5 pr-3 text-left" :class="['netProceeds', 'netProfit'].includes(key) ? 'font-semibold' : 'font-normal'">{{ t(`calc.${key}`) }}</th>
                <td
                  v-for="e in result[scenario]" :key="e.years" class="num whitespace-nowrap px-2 py-1.5 text-right"
                  :class="{ 'text-tier-d': key === 'netProfit' && value(e) < 0, 'font-semibold': ['netProceeds', 'netProfit'].includes(key) }"
                ><PriceTag :nis="whole(value(e))" /></td>
              </tr>
              <tr>
                <th scope="row" class="py-2 pr-3 text-left font-semibold">{{ t('calc.annualReturn') }}</th>
                <td v-for="e in result[scenario]" :key="e.years" class="num px-2 py-2 text-right text-base font-semibold" :class="e.annualReturn < 0 ? 'text-tier-d' : ''">{{ pct(e.annualReturn) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="help mt-3">{{ t('calc.scenarioHelp') }}</p>
        <p class="help mt-1">{{ t('calc.capitalGainsHelp') }}</p>
      </div>
      <p class="help border-t border-line pt-3">{{ t('calc.disclaimer', { date: TAX_CONFIG.asOf }) }}</p>
    </div>
  </div>
</template>
