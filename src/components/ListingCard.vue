<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import PriceTag from '@/components/PriceTag.vue';
import { formatDay, formatNumber } from '@/lib/format';
import { FEATURES } from '@/lib/search';
import { useSettingsStore } from '@/stores/settings';

// `wanted` holds the features the visitor asked for: they are marked on the card.
const props = defineProps({ listing: { type: Object, required: true }, wanted: { type: Array, default: () => [] } });
const { t, locale } = useI18n();
const settings = useSettingsStore();

const features = computed(() => FEATURES.filter((f) => props.listing.features.includes(f)));
const number = (n) => formatNumber(n, locale.value);
const floor = computed(() => {
  const { floor: at, floors } = props.listing;
  if (at === null) return '–';
  return floors ? t('search.floorOf', { floor: at, floors }) : String(at);
});
const costs = computed(() => ({
  name: 'costs',
  query: { price: props.listing.priceNis, ...(settings.cities.some((c) => c.key === props.listing.cityKey) && { city: props.listing.cityKey }) },
}));
</script>

<template>
  <li class="relative flex flex-col border border-line bg-sheet transition-colors focus-within:border-ink hover:border-ink">
    <div class="flex-1 p-4 sm:p-5">
      <p class="kicker">{{ t(`search.types.${listing.type}`) }}</p>
      <p class="mt-2 text-2xl font-semibold leading-tight"><PriceTag :nis="listing.priceNis" /></p>
      <h3 class="mt-3 text-lg font-semibold leading-snug">
        <!-- The link covers the whole card. -->
        <a :href="listing.url" target="_blank" rel="noopener noreferrer" class="after:absolute after:inset-0 hover:underline">{{ listing.cityName[locale] }} <span aria-hidden="true">↗</span><span class="sr-only">, {{ t('search.opens') }}</span></a>
      </h3>
      <p class="min-h-5 text-sm leading-snug text-muted">{{ listing.address }}</p>

      <dl class="mt-4 grid grid-cols-3 border-y border-line text-sm [&>div+div]:border-l [&>div+div]:border-line [&>div+div]:pl-3 [&>div]:py-2">
        <div><dt class="kicker">{{ t('search.rooms') }}</dt><dd class="num mt-0.5 text-lg font-semibold">{{ listing.rooms === null ? '–' : number(listing.rooms) }}</dd></div>
        <div><dt class="kicker">{{ t('search.size') }}</dt><dd class="num mt-0.5 whitespace-nowrap text-lg font-semibold">{{ listing.sqm === null ? '–' : `${number(listing.sqm)} m²` }}</dd></div>
        <div><dt class="kicker">{{ t('search.floor') }}</dt><dd class="num mt-0.5 whitespace-nowrap text-lg font-semibold">{{ floor }}</dd></div>
      </dl>

      <ul v-if="features.length" class="mt-3 flex flex-wrap gap-1.5 text-xs">
        <li v-for="f in features" :key="f" class="border px-2 py-1" :class="wanted.includes(f) ? 'border-mark bg-mark font-semibold' : 'border-line'">{{ wanted.includes(f) ? '✓ ' : '' }}{{ t(`search.features.${f}`) }}</li>
      </ul>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-xs text-muted sm:px-5">
      <span>{{ t('search.checked', { source: t(`search.sources.${listing.source}`), date: formatDay(listing.checkedAt, locale) }) }}</span>
      <RouterLink :to="costs" class="link relative z-10 py-1">{{ t('search.costs') }} →</RouterLink>
    </div>
  </li>
</template>
