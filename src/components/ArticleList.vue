<script setup>
import { useI18n } from 'vue-i18n';
import { formatDay } from '@/lib/format';

defineProps({ items: { type: Array, required: true }, heading: { type: String, default: 'h3' } });
const { locale } = useI18n();
</script>

<template>
  <ul class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    <li v-for="a in items" :key="a.slug" class="card">
      <RouterLink :to="{ name: 'article', params: { id: a.slug } }" class="block h-full p-5 hover:bg-mark-soft">
        <time :datetime="a.updatedAt" class="kicker">{{ formatDay(a.updatedAt, locale) }}</time>
        <component :is="heading" class="mt-2 text-lg font-semibold leading-snug">{{ a[locale].title }}</component>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ a[locale].description }}</p>
      </RouterLink>
    </li>
  </ul>
</template>
