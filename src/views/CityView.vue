<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CityPriceGuide from '@/components/CityPriceGuide.vue';
import FollowBox from '@/components/FollowBox.vue';
import PlannedCard from '@/components/PlannedCard.vue';
import RiskBanner from '@/components/RiskBanner.vue';
import { errorMessage } from '@/i18n';
import { setTitle } from '@/lib/title';
import { investmentApi } from '@/services/api';

const props = defineProps({ id: { type: String, required: true } });
const { t, locale } = useI18n();
const data = ref(null);
const error = ref(null);

// A big city has hundreds of projects: drawing them all at once froze phones for seconds. The first ones come
// with the page, the others a few at a time while the browser is idle, so every link is still there in the end.
const FIRST = 12;
const STEP = 8;
const shown = ref(FIRST);
let timer = 0;
const idle = 'requestIdleCallback' in window;
const later = (fn) => (idle ? window.requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 16));
const stop = (id) => (idle ? window.cancelIdleCallback(id) : clearTimeout(id));
function showMore() {
  shown.value += STEP;
  timer = shown.value < (data.value?.items.length ?? 0) ? later(showMore) : 0;
}
onBeforeUnmount(() => stop(timer));

async function load() {
  const { id } = props;
  error.value = null;
  data.value = null;
  stop(timer);
  shown.value = FIRST;
  try {
    const found = await investmentApi.city(id);
    if (id !== props.id) return;
    data.value = found;
    setTitle(t('titles.city', { city: found.city[locale.value] }));
    if (found.items.length > FIRST) timer = later(showMore);
  } catch (err) {
    error.value = err;
  }
}
watch(() => props.id, load, { immediate: true });

const name = computed(() => data.value?.city[locale.value]);
const groups = computed(() => [
  ['planned', data.value.items.filter((c) => !c.stage)],
  ['built', data.value.items.filter((c) => c.stage)],
].filter(([, items]) => items.length));
// The same groups, cut to the projects drawn so far. Headings keep the full count.
const drawn = computed(() => {
  let left = shown.value;
  return groups.value.map(([key, items]) => {
    const part = items.slice(0, Math.max(0, left));
    left -= part.length;
    return [key, items, part];
  }).filter(([, , part]) => part.length);
});
</script>

<template>
  <div class="space-y-8">
    <RouterLink :to="{ name: 'cities' }" class="link inline-block font-mono text-xs uppercase tracking-[0.1em]">← {{ t('cities.all') }}</RouterLink>
    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ errorMessage(error) }}</p>
      <button v-if="error.status !== 404" type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!data" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>
    <template v-else>
      <header>
        <h1 class="display max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('titles.city', { city: name }) }}</h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('cities.count', { count: data.items.length, city: name }, data.items.length) }}</p>
        <p v-if="data.article" class="mt-3"><RouterLink :to="{ name: 'article', params: { id: data.article.slug } }" class="link">{{ data.article[locale] }} →</RouterLink></p>
      </header>
      <div class="grid gap-6 lg:grid-cols-2 lg:items-start">
        <FollowBox :city="id" />
        <CityPriceGuide :city="id" />
      </div>
      <section v-for="[key, items, part] in drawn" :key="key" :aria-label="t(`cities.${key}`)">
        <h2 class="display mb-4 text-3xl">{{ t(`cities.${key}`) }} <span class="num text-muted">{{ items.length }}</span></h2>
        <div class="planned-row kicker hidden border-b-2 border-rule pb-2 lg:grid" aria-hidden="true">
          <span class="text-center">{{ t('filters.tierShort') }}</span>
          <span class="px-4">{{ t('list.columns.complex') }}</span>
          <span class="px-4">{{ t('projects.facts.units') }}</span>
          <span class="px-4">{{ t('list.columns.score') }}</span>
          <span class="px-4">{{ t('deal.timeToKeys') }}</span>
        </div>
        <PlannedCard v-for="complex in part" :key="complex.complexId" :complex="complex" />
      </section>
      <RiskBanner />
    </template>
  </div>
</template>
