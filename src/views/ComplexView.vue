<script setup>
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CityPriceGuide from '@/components/CityPriceGuide.vue';
import DeveloperGuide from '@/components/DeveloperGuide.vue';
import FileSection from '@/components/FileSection.vue';
import FollowBox from '@/components/FollowBox.vue';
import PlannedCard from '@/components/PlannedCard.vue';
import ProjectContact from '@/components/ProjectContact.vue';
import ProjectName from '@/components/ProjectName.vue';
import ProjectLinks from '@/components/ProjectLinks.vue';
import ProjectMap from '@/components/ProjectMap.vue';
import RiskBanner from '@/components/RiskBanner.vue';
import ScoreBreakdown from '@/components/ScoreBreakdown.vue';
import ScoreGauge from '@/components/ScoreGauge.vue';
import TierBadge from '@/components/TierBadge.vue';
import WarningTags from '@/components/WarningTags.vue';
import YearsBar from '@/components/YearsBar.vue';
import { errorMessage } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { setTitle } from '@/lib/title';
import { investmentApi } from '@/services/api';

// One official complex. Everything here is public government data plus our score.
const props = defineProps({ id: { type: String, required: true } });
const { t, locale } = useI18n();
const complex = ref(null);
const error = ref(null);
const thisYear = new Date().getFullYear();
const n = (value) => (value == null ? '–' : formatNumber(value, locale.value));

async function load() {
  const { id } = props;
  complex.value = null;
  error.value = null;
  try {
    const found = await investmentApi.complex(id);
    if (id !== props.id) return;
    complex.value = found;
    setTitle(t('titles.complex', { name: found.complexNameLatin ?? found.complexName, city: found.cityName[locale.value] }));
  } catch (err) {
    if (id === props.id) error.value = err;
  }
}
watch(() => props.id, load, { immediate: true });
</script>

<template>
  <div class="space-y-10">
    <RouterLink to="/investments" class="link inline-block font-mono text-xs uppercase tracking-[0.1em]">← {{ t('app.back') }}</RouterLink>

    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ errorMessage(error) }}</p>
      <button v-if="error.status !== 404" type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!complex" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>

    <template v-else>
      <header class="drafting -mx-4 -mt-6 border-b-2 border-rule px-4 pt-6 sm:-mx-8 sm:px-8">
        <div class="flex flex-wrap items-start justify-between gap-6">
          <div class="min-w-0">
            <p class="kicker">{{ t('projects.complexNo', { id: complex.complexId }) }} · {{ t(`statuses.${complex.statutoryStatus}`) }}</p>
            <h1 class="mt-3 text-4xl font-bold leading-tight break-words sm:text-6xl"><ProjectName :project="complex" /></h1>
            <p class="display mt-2 text-3xl text-muted"><RouterLink v-if="complex.cityKey" :to="{ name: 'city', params: { id: complex.cityKey } }" class="underline decoration-1 underline-offset-4 hover:text-ink">{{ complex.cityName[locale] }}</RouterLink><template v-else>{{ complex.cityName[locale] }}</template></p>
          </div>
          <TierBadge :tier="complex.tier" stamp class="mt-2 bg-paper/80" />
        </div>
        <dl class="mt-8 grid border-t border-ink sm:grid-cols-2 lg:grid-cols-[1fr_1.5fr_1fr_0.7fr] [&>div]:border-line [&>div]:py-4 max-lg:[&>div]:border-b sm:[&>div]:pr-5 lg:[&>div+div]:border-l lg:[&>div+div]:pl-5">
          <div>
            <dt class="kicker">{{ t('deal.score') }}</dt>
            <dd class="mt-2"><span class="num text-3xl font-semibold">{{ complex.totalScore }}</span><span class="num text-sm text-muted"> /100</span></dd>
            <dd class="mt-2"><ScoreGauge :score="complex.totalScore" :tier="complex.tier" scale /></dd>
          </div>
          <div>
            <dt class="kicker">{{ t('deal.timeToKeys') }}</dt>
            <dd class="num mt-2 text-3xl font-semibold">{{ t('deal.years', { range: complex.estimatedYearsToKeys.label }) }}</dd>
            <dd class="mt-2"><YearsBar :range="complex.estimatedYearsToKeys" axis :start-year="thisYear" /></dd>
          </div>
          <div>
            <dt class="kicker">{{ t('projects.facts.units') }}</dt>
            <dd class="num mt-2 text-3xl font-semibold">{{ n(complex.existingUnits) }} → {{ n(complex.proposedUnits) }}</dd>
          </div>
          <div :title="t('deal.multiplierHelp')">
            <dt class="kicker">{{ t('list.columns.multiplier') }}</dt>
            <dd class="num mt-2 text-3xl font-semibold">{{ complex.multiplier == null ? '–' : `×${n(complex.multiplier)}` }}</dd>
          </div>
        </dl>
      </header>

      <FileSection v-if="complex.story" n="→" :title="t('projects.about')">
        <div class="max-w-3xl space-y-4 text-base leading-relaxed">
          <p v-for="(text, i) in complex.story[locale].paragraphs" :key="i">{{ text }}</p>
          <template v-if="complex.story[locale].history.length">
            <p class="font-semibold">{{ complex.story[locale].history[0] }}</p>
            <ul class="list-disc space-y-1 pl-5"><li v-for="line in complex.story[locale].history.slice(1)" :key="line">{{ line }}</li></ul>
          </template>
        </div>
      </FileSection>

      <div class="grid gap-8 lg:grid-cols-2 lg:items-start">
        <div>
          <ProjectMap :project="complex" />
          <p class="help mt-2">{{ t('projects.placement') }}</p>
          <CityPriceGuide :city="complex.cityKey ?? ''" class="mt-6" />
        </div>
        <div class="space-y-5">
          <ProjectContact :project="complex" />
          <FollowBox :project="complex" />
          <p class="help">
            {{ t('deal.declared') }}: <span class="num">{{ complex.declarationYear ?? '–' }}</span> · {{ t('deal.plan') }}: <bdi class="num">{{ complex.tabaPlanNumber || '–' }}</bdi> · {{ t(`tracks.${complex.track}`) }}
          </p>
          <ProjectLinks :project="complex" />
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <WarningTags v-if="complex.flags.length" :flags="complex.flags" detailed />
        <RiskBanner :class="{ 'lg:col-span-2': !complex.flags.length }" />
      </div>

      <FileSection n="→" :title="t('deal.sections.score')" :intro="t('breakdown.intro')">
        <ScoreBreakdown :breakdown="complex.breakdown" :total="complex.totalScore" bare class="max-w-3xl" />
      </FileSection>
      <section v-if="complex.similar?.length" :aria-label="t('projects.similar', { city: complex.cityName[locale] })">
        <h2 class="display text-3xl">{{ t('projects.similar', { city: complex.cityName[locale] }) }}</h2>
        <p class="help mb-4 mt-2">{{ t('projects.similarIntro') }}</p>
        <div class="planned-row kicker hidden border-b-2 border-rule pb-2 lg:grid" aria-hidden="true">
          <span class="text-center">{{ t('filters.tierShort') }}</span>
          <span class="px-4">{{ t('list.columns.complex') }}</span>
          <span class="px-4">{{ t('projects.facts.units') }}</span>
          <span class="px-4">{{ t('list.columns.score') }}</span>
          <span class="px-4">{{ t('deal.timeToKeys') }}</span>
        </div>
        <PlannedCard v-for="other in complex.similar" :key="other.complexId" :complex="other" />
        <RouterLink v-if="complex.cityKey" :to="{ name: 'city', params: { id: complex.cityKey } }" class="link mt-4 inline-block font-mono text-xs uppercase tracking-[0.1em]">
          {{ t('projects.allInCity', { city: complex.cityName[locale] }) }} →
        </RouterLink>
      </section>
      <DeveloperGuide :project="complex" />
    </template>
  </div>
</template>
