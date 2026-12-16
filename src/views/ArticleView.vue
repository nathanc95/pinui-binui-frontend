<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ArticleList from '@/components/ArticleList.vue';
import { errorMessage } from '@/i18n';
import { formatDay } from '@/lib/format';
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
    const found = await investmentApi.article(id);
    if (id !== props.id) return;
    data.value = found;
    setTitle(found.article[locale.value].title);
  } catch (err) {
    error.value = err;
  }
}
watch(() => props.id, load, { immediate: true });

const article = computed(() => data.value?.article);
const text = computed(() => article.value?.[locale.value]);
</script>

<template>
  <div class="space-y-10">
    <RouterLink :to="{ name: 'blog' }" class="link inline-block font-mono text-xs uppercase tracking-[0.1em]">← {{ t('blog.all') }}</RouterLink>
    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ errorMessage(error) }}</p>
      <button v-if="error.status !== 404" type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!data" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>
    <template v-else>
      <article class="max-w-3xl space-y-8 leading-relaxed">
        <header>
          <h1 class="display break-words text-[2.4rem] sm:text-6xl">{{ text.title }}</h1>
          <p class="mt-4 text-sm text-muted">
            <time :datetime="article.updatedAt">{{ t('blog.updated', { date: formatDay(article.updatedAt, locale) }) }}</time>.
            {{ article.automatic ? t('blog.automatic') : t('blog.assisted') }}
          </p>
          <p class="mt-6 text-lg">{{ text.intro }}</p>
        </header>
        <section v-for="s in text.sections" :key="s.heading">
          <h2 class="display text-3xl">{{ s.heading }}</h2>
          <p v-for="p in s.paragraphs" :key="p" class="mt-3">{{ p }}</p>
          <ul v-if="s.bullets.length" class="mt-3 list-disc space-y-2 pl-5"><li v-for="b in s.bullets" :key="b">{{ b }}</li></ul>
        </section>
        <div v-for="table in text.tables" :key="table.caption" class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <caption class="pb-2 text-left text-base font-semibold">{{ table.caption }}</caption>
            <thead><tr class="border-b-2 border-rule text-left"><th v-for="c in table.columns" :key="c" scope="col" class="kicker py-2 pr-4">{{ c }}</th></tr></thead>
            <tbody>
              <tr v-for="(row, i) in table.rows" :key="i" class="border-b border-line">
                <td v-for="(cell, j) in row" :key="j" class="py-2 pr-4" :class="{ 'whitespace-nowrap': /^[\d₪€~]/.test(cell) }">{{ cell }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <nav class="sheet flex flex-wrap gap-x-6 gap-y-2 p-5" :aria-label="t('blog.next')">
          <RouterLink v-if="article.city" :to="{ name: 'city', params: { id: article.city } }" class="link">{{ t('blog.city') }}</RouterLink>
          <RouterLink to="/budget" class="link">{{ t('budget.title') }}</RouterLink>
          <RouterLink to="/costs" class="link">{{ t('costs.link') }}</RouterLink>
          <RouterLink to="/investments" class="link">{{ t('blog.projects') }}</RouterLink>
        </nav>
        <footer class="text-sm">
          <h2 class="kicker">{{ t('blog.sources') }}</h2>
          <ul class="mt-2 space-y-1"><li v-for="s in article.sources" :key="s.url"><a :href="s.url" target="_blank" rel="noopener" class="link">{{ s[locale] }}</a></li></ul>
        </footer>
      </article>
      <section v-if="data.related.length" :aria-label="t('blog.related')">
        <h2 class="display mb-4 text-3xl">{{ t('blog.related') }}</h2>
        <ArticleList :items="data.related" />
      </section>
    </template>
  </div>
</template>
