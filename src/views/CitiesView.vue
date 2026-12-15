<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';

const { t, locale } = useI18n();
const items = ref(null);
const error = ref('');
const term = ref('');

async function load() {
  error.value = '';
  try {
    ({ items: items.value } = await investmentApi.cities());
  } catch (err) {
    error.value = errorMessage(err);
  }
}
load();
const plain = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const shown = computed(() => items.value.filter((c) => [c.en, c.fr].some((name) => plain(name).includes(plain(term.value.trim())))));
</script>

<template>
  <div class="space-y-8">
    <section class="drafting -mx-4 border-b border-line px-4 pb-8 pt-4 sm:-mx-8 sm:px-8">
      <p class="kicker">{{ t('projects.kicker') }}</p>
      <h1 class="display mt-3 max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('cities.title') }}</h1>
      <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('cities.lede') }}</p>
    </section>
    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ error }}</p>
      <button type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!items" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>
    <template v-else>
      <label class="field block max-w-sm">{{ t('cities.search') }}<input v-model="term" type="search" class="input" /></label>
      <p v-if="!shown.length" class="text-sm text-muted">{{ t('cities.none') }}</p>
      <ul v-else class="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <li v-for="c in shown" :key="c.key" class="bg-sheet">
          <RouterLink :to="{ name: 'city', params: { id: c.key } }" class="flex h-full items-baseline justify-between gap-3 p-4 hover:bg-mark-soft">
            <span class="font-semibold">{{ c[locale] }}</span><span class="num text-muted">{{ c.total }}</span>
          </RouterLink>
        </li>
      </ul>
    </template>
  </div>
</template>
