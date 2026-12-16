<script setup>
import { computed, ref, watch } from 'vue';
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

async function load() {
  const { id } = props;
  error.value = null;
  data.value = null;
  try {
    const found = await investmentApi.city(id);
    if (id !== props.id) return;
    data.value = found;
    setTitle(t('titles.city', { city: found.city[locale.value] }));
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
      <section v-for="[key, items] in groups" :key="key" :aria-label="t(`cities.${key}`)">
        <h2 class="display mb-4 text-3xl">{{ t(`cities.${key}`) }} <span class="num text-muted">{{ items.length }}</span></h2>
        <div class="planned-row kicker hidden border-b-2 border-rule pb-2 lg:grid" aria-hidden="true">
          <span class="text-center">{{ t('filters.tierShort') }}</span>
          <span class="px-4">{{ t('list.columns.complex') }}</span>
          <span class="px-4">{{ t('projects.facts.units') }}</span>
          <span class="px-4">{{ t('list.columns.score') }}</span>
          <span class="px-4">{{ t('deal.timeToKeys') }}</span>
        </div>
        <PlannedCard v-for="complex in items" :key="complex.complexId" :complex="complex" />
      </section>
      <RiskBanner />
    </template>
  </div>
</template>
