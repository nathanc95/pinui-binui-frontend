<script setup>
import { useI18n } from 'vue-i18n';
import { formatNumber } from '@/lib/format';
import ProjectName from './ProjectName.vue';
import ScoreGauge from './ScoreGauge.vue';
import WarningTags from './WarningTags.vue';
import YearsBar from './YearsBar.vue';

// One official complex in the register. Columns match the header in InvestmentsView.
defineProps({ complex: { type: Object, required: true } });
const { t, locale } = useI18n();
const STRIP = { A: 'bg-tier-a', B: 'bg-tier-b', C: 'bg-tier-c', D: 'bg-tier-d' };
const n = (value) => (value ? formatNumber(value, locale.value) : '–');
</script>

<template>
  <article class="planned-row group relative grid grid-cols-[3rem_1fr] border-b border-line bg-sheet transition-colors hover:bg-mark-soft">
    <div class="display flex items-start justify-center pt-4 text-3xl text-white max-lg:row-span-4" :class="STRIP[complex.tier]" :title="t(`tiers.${complex.tier}`)">
      <span :aria-label="t('tiers.label', { tier: complex.tier })">{{ complex.tier }}</span>
    </div>

    <div class="min-w-0 px-4 pt-3.5 lg:py-3.5">
      <h2 class="text-lg font-bold leading-snug">
        <RouterLink :to="{ name: 'complex', params: { id: complex.complexId } }" class="after:absolute after:inset-0 focus-visible:outline-none group-has-focus-visible:underline">
          <ProjectName :project="complex" />
        </RouterLink>
      </h2>
      <p class="kicker mt-1"><span class="text-ink">{{ complex.cityName[locale] }}</span> · {{ t(`statuses.${complex.statutoryStatus}`) }}</p>
      <WarningTags :flags="complex.flags" class="mt-2" />
    </div>

    <dl class="flex gap-6 px-4 pt-2 lg:pt-4">
      <div>
        <dt class="kicker lg:sr-only">{{ t('projects.facts.units') }}</dt>
        <dd class="num text-base font-semibold">{{ n(complex.existingUnits) }} → {{ n(complex.proposedUnits) }}</dd>
      </div>
      <div class="ml-auto" :title="t('deal.multiplierHelp')">
        <dt class="kicker lg:sr-only">{{ t('list.columns.multiplier') }}</dt>
        <dd class="num text-base font-semibold lg:text-muted">{{ complex.multiplier == null ? '–' : `×${formatNumber(complex.multiplier, locale)}` }}</dd>
      </div>
    </dl>

    <div class="px-4 pt-3 lg:pt-4">
      <p class="flex items-baseline gap-1"><span class="num text-2xl font-semibold leading-none">{{ complex.totalScore }}</span><span class="num text-xs text-muted">/100</span><span class="kicker ml-auto lg:hidden">{{ t('list.columns.score') }}</span></p>
      <ScoreGauge :score="complex.totalScore" :tier="complex.tier" class="mt-2" />
    </div>

    <div class="px-4 pb-4 pt-3 lg:pt-4">
      <p class="flex items-baseline justify-between gap-2"><span class="num text-sm font-semibold">{{ t('deal.years', { range: complex.estimatedYearsToKeys.label }) }}</span><span class="kicker shrink-0 lg:hidden">{{ t('list.columns.keys') }}</span></p>
      <YearsBar :range="complex.estimatedYearsToKeys" class="mt-2" />
    </div>
  </article>
</template>

<style>
/* Long lists: the browser lays out a card only when it comes near the screen. */
article.planned-row { content-visibility: auto; contain-intrinsic-size: auto 8.5rem; }
@media (max-width: 63.99rem) { article.planned-row { contain-intrinsic-size: auto 13rem; } }
@media (min-width: 64rem) {
  .planned-row { grid-template-columns: 3rem minmax(14rem, 1.6fr) 14rem 9rem minmax(13rem, 1.2fr); }
}
</style>
