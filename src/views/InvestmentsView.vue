<script setup>
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import CityPriceGuide from '@/components/CityPriceGuide.vue';
import DealCard from '@/components/DealCard.vue';
import DealFilters from '@/components/DealFilters.vue';
import FollowBox from '@/components/FollowBox.vue';
import PlannedCard from '@/components/PlannedCard.vue';
import RiskBanner from '@/components/RiskBanner.vue';
import YearsBar from '@/components/YearsBar.vue';
import { useDealsStore } from '@/stores/deals';
import { useSettingsStore } from '@/stores/settings';

const { t } = useI18n();
const deals = useDealsStore();
const settings = useSettingsStore();
const { city } = useRoute().query; // links from other pages open the list on a city
if (typeof city === 'string') deals.filters.city = city;
const TIERS = ['A', 'B', 'C', 'D'];
const BG = { A: 'bg-tier-a', B: 'bg-tier-b', C: 'bg-tier-c', D: 'bg-tier-d' };

function load() {
  settings.load().catch(() => {});
  deals.load();
}
watch(deals.filters, load, { immediate: true });

const byTier = computed(() => TIERS.map((tier) => [tier, deals.planned.tierCounts[tier] ?? 0]));
const thisYear = new Date().getFullYear();
</script>

<template>
  <div class="space-y-8">
    <section class="drafting -mx-4 grid gap-8 border-b border-line px-4 pb-8 pt-4 sm:-mx-8 sm:px-8 lg:grid-cols-[1fr_20rem] lg:items-end">
      <div>
        <p class="kicker">{{ t('list.kicker') }}</p>
        <h1 class="display mt-3 max-w-4xl text-[2.6rem] break-words sm:text-7xl">{{ t('list.title') }}</h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('list.lede') }}</p>
        <RouterLink to="/projects" class="btn mt-6">{{ t('list.seeProjects') }} →</RouterLink>
      </div>
      <div class="border-t-2 border-rule pt-3" aria-live="polite">
        <p class="flex items-baseline justify-between">
          <span class="kicker">{{ t('list.onFile') }}</span>
          <span class="num text-5xl font-semibold">{{ deals.status === 'ready' ? deals.planned.total : '··' }}</span>
        </p>
        <p class="sr-only">{{ deals.status === 'ready' ? t('list.count', deals.planned.total) : t('app.loading') }}</p>
        <div v-if="deals.planned.total" class="mt-3 flex h-7" aria-hidden="true">
          <span
            v-for="[tier, n] in byTier.filter(([, n]) => n)" :key="tier" :class="BG[tier]"
            class="flex items-center justify-center font-mono text-[11px] font-semibold text-white" :style="{ flexGrow: n }"
          >{{ tier }}·{{ n }}</span>
        </div>
      </div>
    </section>

    <RiskBanner />
    <DealFilters v-model="deals.filters" :price="deals.hasListings" @reset="deals.reset()" />
    <CityPriceGuide :city="deals.filters.city" folded />

    <div v-if="deals.status === 'error'" role="alert" class="border border-ink p-8 text-center">
      <p>{{ t('list.error') }}</p>
      <button type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <template v-else>
    <section v-if="deals.hasListings" :aria-label="t('list.forSale')">
      <h2 class="display mb-4 text-3xl">{{ t('list.forSale') }}</h2>
      <div class="register-row kicker hidden grid-cols-[3rem_1fr] border-b-2 border-rule pb-2 lg:grid" aria-hidden="true">
        <span class="text-center">{{ t('filters.tierShort') }}</span>
        <span class="px-4">{{ t('list.columns.deal') }}</span>
        <span class="px-4">{{ t('deal.price') }}</span>
        <span class="px-4">{{ t('list.columns.score') }}</span>
        <span class="px-4">
          {{ t('deal.timeToKeys') }}
          <YearsBar :range="{ min: 0, max: 0 }" axis :start-year="thisYear" class="mt-1 [&>div:first-child]:hidden" />
        </span>
        <span class="grid grid-cols-[4.5rem_6.5rem] gap-4 px-4">
          <span>{{ t('list.columns.multiplier') }}</span><span>{{ t('list.columns.permits') }}</span>
        </span>
      </div>
      <p v-if="deals.status !== 'ready'" class="py-10 text-center font-mono text-sm text-muted">{{ t('app.loading') }}</p>
      <DealCard v-for="deal in deals.items" :key="deal.opportunityId" :deal="deal" />
      <p v-if="deals.status === 'ready' && !deals.items.length" class="border-b border-line py-12 text-center text-muted">{{ t('list.emptyForSale') }}</p>
    </section>

    <section :aria-label="t('list.planned')">
      <h2 v-if="deals.hasListings" class="display mb-4 text-3xl">{{ t('list.planned') }}</h2>
      <div class="planned-row kicker hidden border-b-2 border-rule pb-2 lg:grid" aria-hidden="true">
        <span class="text-center">{{ t('filters.tierShort') }}</span>
        <span class="px-4">{{ t('list.columns.complex') }}</span>
        <span class="px-4">{{ t('projects.facts.units') }}</span>
        <span class="px-4">{{ t('list.columns.score') }}</span>
        <span class="px-4">
          {{ t('deal.timeToKeys') }}
          <YearsBar :range="{ min: 0, max: 0 }" axis :start-year="thisYear" class="mt-1 [&>div:first-child]:hidden" />
        </span>
      </div>
      <p v-if="deals.status !== 'ready'" class="py-10 text-center font-mono text-sm text-muted">{{ t('app.loading') }}</p>
      <template v-else>
        <PlannedCard v-for="complex in deals.planned.items" :key="complex.complexId" :complex="complex" />
        <p v-if="!deals.planned.total" class="border-b border-line py-12 text-center text-muted">{{ t('list.empty') }}</p>
        <div v-else class="mt-6 text-center">
          <p class="kicker">{{ t('list.shown', { shown: deals.planned.items.length, total: deals.planned.total }) }}</p>
          <button v-if="deals.planned.items.length < deals.planned.total" type="button" class="btn mt-3" :disabled="deals.loadingMore" @click="deals.loadMore()">{{ t('list.more') }}</button>
        </div>
      </template>
    </section>
    <FollowBox v-if="deals.filters.city" :city="deals.filters.city" />
    </template>
  </div>
</template>

<style>
@media (min-width: 64rem) {
  .register-row { grid-template-columns: 3rem minmax(11rem, 1.3fr) 9.5rem 9rem minmax(13rem, 1.6fr) 14rem; }
}
</style>
