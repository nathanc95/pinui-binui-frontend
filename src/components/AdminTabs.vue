<script setup>
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <div>
    <p class="kicker">{{ t('app.nav.admin') }}</p>
    <h1 class="display mt-2 text-5xl">{{ t('admin.title') }}</h1>
    <nav class="mt-5 flex gap-1 border-b-2 border-rule font-mono text-xs font-semibold uppercase tracking-[0.1em]">
      <RouterLink
        v-for="[to, key] in [['/admin', 'deals'], ['/admin/investors', 'investors']]" :key="to" :to="to"
        class="px-3 py-2 text-muted hover:text-ink" exact-active-class="!bg-ink !text-paper"
      >{{ t(`admin.${key}`) }}</RouterLink>
    </nav>
  </div>
</template>
