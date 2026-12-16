<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ArticleList from '@/components/ArticleList.vue';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';

const { t } = useI18n();
const items = ref(null);
const error = ref('');

async function load() {
  error.value = '';
  try {
    ({ items: items.value } = await investmentApi.articles());
  } catch (err) {
    error.value = errorMessage(err);
  }
}
load();
</script>

<template>
  <div class="space-y-8">
    <section class="drafting -mx-4 border-b border-line px-4 pb-8 pt-4 sm:-mx-8 sm:px-8">
      <h1 class="display max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('blog.title') }}</h1>
      <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('blog.lede') }}</p>
    </section>
    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ error }}</p>
      <button type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!items" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>
    <ArticleList v-else :items="items" heading="h2" />
  </div>
</template>
