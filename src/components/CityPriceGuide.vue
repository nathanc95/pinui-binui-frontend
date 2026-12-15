<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import PriceTag from '@/components/PriceTag.vue';
import { formatNumber, formatPeriod } from '@/lib/format';
import { useSettingsStore } from '@/stores/settings';

// Official average sale prices for a whole city. Shows nothing where none are published.
// folded: starts as one line with the city average
const props = defineProps({ city: { type: String, default: '' }, folded: Boolean });
const { t, locale } = useI18n();
const settings = useSettingsStore();
settings.load().catch(() => {});

const guide = computed(() => settings.config?.cityPrices);
const name = computed(() => settings.cities.find((c) => c.key === props.city)?.name);
const rows = computed(() => guide.value?.cities[props.city]?.map(([price, sales], i) => ({ rooms: guide.value.rooms[i], price, sales })));
</script>

<template>
  <details v-if="rows" class="group border border-ink bg-sheet p-5" :open="!folded">
    <summary class="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
      <span>
        <span class="display block text-2xl">{{ t('prices.title', { city: name }) }}</span>
        <span class="kicker mt-1 block">
          {{ formatPeriod(guide.from, guide.to, locale) }}<template v-if="guide.provisional"> · {{ t('prices.provisional') }}</template>
        </span>
      </span>
      <span class="num flex shrink-0 items-baseline gap-3 text-lg font-semibold">
        <PriceTag :nis="rows[0].price" class="text-right group-open:hidden" />
        <span aria-hidden="true"><span class="group-open:hidden">+</span><span class="hidden group-open:inline">−</span></span>
      </span>
    </summary>
    <p class="mt-3 border-l-4 border-mark pl-3 text-sm leading-relaxed">{{ t('prices.warning', { city: name }) }}</p>
    <table class="mt-4 w-full text-sm">
      <thead>
        <tr class="kicker border-b-2 border-rule text-left">
          <th scope="col" class="py-2 font-semibold">{{ t('prices.rooms') }}</th>
          <th scope="col" class="py-2 text-right font-semibold">{{ t('prices.average') }}</th>
          <th scope="col" class="py-2 pl-3 pr-2 text-right font-semibold">{{ t('prices.sales') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.rooms" class="border-b border-line" :class="{ 'bg-mark-soft font-semibold': row.rooms === 'all' }">
          <th scope="row" class="py-2 text-left" :class="row.rooms === 'all' ? 'pl-2' : 'num font-normal'">{{ row.rooms === 'all' ? t('prices.all') : row.rooms.replace('-', '–').replaceAll('.', locale === 'fr' ? ',' : '.') }}</th>
          <td class="py-2 text-right"><PriceTag :nis="row.price" /></td>
          <td class="num py-2 pr-2 text-right text-muted">{{ formatNumber(row.sales, locale) }}</td>
        </tr>
      </tbody>
    </table>
    <p class="mt-4"><RouterLink :to="{ name: 'costs', query: { city } }" class="link text-sm font-semibold">{{ t('costs.link') }} →</RouterLink></p>
    <p class="help mt-3">
      {{ t('prices.note') }} <a :href="guide.sourceUrl" target="_blank" rel="noopener noreferrer" class="link">{{ t('prices.source') }} ↗</a>
    </p>
  </details>
</template>
