<script setup>
// The report (/report) and the page about us (/about). Their text comes from the API: src/content/pages.js there.
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ArticleBody from '@/components/ArticleBody.vue';
import BarList from '@/components/BarList.vue';
import { errorMessage } from '@/i18n';
import { formatDay } from '@/lib/format';
import { setTitle } from '@/lib/title';
import { investmentApi } from '@/services/api';

const props = defineProps({ slug: { type: String, required: true } });
const { t, locale } = useI18n();
const page = ref(null);
const error = ref('');

async function load() {
  const { slug } = props;
  error.value = '';
  page.value = null;
  try {
    const found = await investmentApi.page(slug);
    if (slug !== props.slug) return;
    page.value = found.page;
    setTitle(found.page[locale.value].title);
  } catch (err) {
    error.value = errorMessage(err);
  }
}
watch(() => props.slug, load, { immediate: true });

const text = computed(() => page.value?.[locale.value]);
const inApp = (action) => action.href.startsWith('/') && !action.download;
</script>

<template>
  <div v-if="error" role="alert" class="border border-ink p-8 text-center">
    <p>{{ error }}</p>
    <button type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
  </div>
  <p v-else-if="!page" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>
  <article v-else class="max-w-3xl space-y-8 leading-relaxed">
    <header>
      <h1 class="display break-words text-[2.4rem] sm:text-6xl">{{ text.title }}</h1>
      <p class="mt-4 text-sm text-muted"><time :datetime="page.updatedAt">{{ t('blog.updated', { date: formatDay(page.updatedAt, locale) }) }}</time></p>
      <p class="mt-6 text-lg">{{ text.intro }}</p>
      <p class="mt-6 flex flex-wrap gap-3">
        <template v-for="a in text.actions" :key="a.href">
          <RouterLink v-if="inApp(a)" :to="a.href" class="btn">{{ a.label }}</RouterLink>
          <a v-else :href="a.href" :download="a.download ? '' : null" class="btn btn-primary">{{ a.label }}</a>
        </template>
      </p>
    </header>
    <BarList v-if="text.chart" v-bind="text.chart" />
    <ArticleBody :text="text" />
    <footer class="text-sm">
      <h2 class="kicker">{{ t('blog.sources') }}</h2>
      <ul class="mt-2 space-y-1"><li v-for="s in page.sources" :key="s.url"><a :href="s.url" target="_blank" rel="noopener" class="link">{{ s[locale] }}</a></li></ul>
    </footer>
  </article>
</template>
