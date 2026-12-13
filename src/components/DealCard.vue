<script setup>
import { useI18n } from 'vue-i18n';
import { formatNumber } from '@/lib/format';
import { useSettingsStore } from '@/stores/settings';
import PermitProgress from './PermitProgress.vue';
import ScoreGauge from './ScoreGauge.vue';
import WarningTags from './WarningTags.vue';
import YearsBar from './YearsBar.vue';

// One line of the deal register. Columns match REGISTER_COLUMNS in InvestmentsView.
defineProps({ deal: { type: Object, required: true } });
const { t, locale } = useI18n();
const settings = useSettingsStore();
const STRIP = { A: 'bg-tier-a', B: 'bg-tier-b', C: 'bg-tier-c', D: 'bg-tier-d' };
</script>

<template>
  <article class="register-row group relative grid grid-cols-[3rem_1fr] border-b border-line bg-sheet transition-colors hover:bg-mark-soft">
    <div class="display flex items-start justify-center pt-4 text-3xl text-white max-lg:row-span-4" :class="STRIP[deal.tier]" :title="t(`tiers.${deal.tier}`)">
      <span :aria-label="t('tiers.label', { tier: deal.tier })">{{ deal.tier }}</span>
    </div>

    <div class="min-w-0 px-4 pt-3.5 lg:py-3.5">
      <h2 class="display text-2xl">
        <RouterLink :to="{ name: 'deal', params: { id: deal.opportunityId } }" class="after:absolute after:inset-0 focus-visible:outline-none group-has-focus-visible:underline">
          {{ deal.cityName[locale] }}
        </RouterLink>
      </h2>
      <p class="kicker mt-1">
        {{ t(`tiers.${deal.tier}`) }}<template v-if="deal.status === 'under_offer'"> · <span class="text-ink">{{ t('deal.underOffer') }}</span></template>
      </p>
      <WarningTags :flags="deal.flags" class="mt-2" />
    </div>

    <p class="num px-4 pt-2 text-xl font-semibold lg:pt-4">{{ settings.money(deal.price.nis) }}</p>

    <div class="px-4 pt-3 lg:pt-4">
      <p class="flex items-baseline gap-1"><span class="num text-2xl font-semibold leading-none">{{ deal.totalScore }}</span><span class="num text-xs text-muted">/100</span><span class="kicker ml-auto lg:hidden">{{ t('list.columns.score') }}</span></p>
      <ScoreGauge :score="deal.totalScore" :tier="deal.tier" class="mt-2" />
    </div>

    <div class="px-4 pt-3 lg:pt-4">
      <p class="flex items-baseline justify-between gap-2"><span class="num text-sm font-semibold">{{ t('deal.years', { range: deal.estimatedYearsToKeys.label }) }}</span><span class="kicker shrink-0 lg:hidden">{{ t('list.columns.keys') }}</span></p>
      <YearsBar :range="deal.estimatedYearsToKeys" class="mt-2" />
    </div>

    <dl class="col-start-2 grid grid-cols-2 gap-4 px-4 pb-4 pt-3 lg:col-auto lg:grid-cols-[4.5rem_6.5rem] lg:pb-3.5 lg:pt-4">
      <div :title="t('deal.multiplierHelp')">
        <dt class="kicker lg:sr-only">{{ t('deal.multiplier') }}</dt>
        <dd class="num text-sm font-semibold">{{ deal.multiplier == null ? '–' : `×${formatNumber(deal.multiplier, locale)}` }}</dd>
      </div>
      <div>
        <dt class="kicker lg:sr-only">{{ t('deal.permits') }}</dt>
        <dd class="num text-sm font-semibold">{{ deal.permitPercent == null ? '–' : `${deal.permitPercent}%` }}</dd>
        <dd><PermitProgress :percent="deal.permitPercent" bare /></dd>
      </div>
    </dl>
  </article>
</template>
