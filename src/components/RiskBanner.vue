<script setup>
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <aside class="flex border border-ink bg-sheet">
    <div class="hazard w-3 shrink-0 sm:w-4" aria-hidden="true" />
    <div class="px-4 py-3 sm:px-5">
      <h2 class="font-mono text-xs font-semibold uppercase tracking-[0.12em]">{{ t('banner.title') }}</h2>
      <p class="mt-1 max-w-5xl text-sm leading-relaxed">{{ t('banner.text') }}</p>
    </div>
  </aside>
</template>
