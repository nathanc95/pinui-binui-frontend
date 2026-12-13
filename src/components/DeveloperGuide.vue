<script setup>
import { useI18n } from 'vue-i18n';
import { openUrl } from '@/lib/maps';

// The government data does not name the developer; these are the places that do.
defineProps({ project: { type: Object, required: true } });
const { t } = useI18n();
</script>

<template>
  <details class="group border-b border-line">
    <summary class="flex items-center justify-between py-3 font-mono text-xs font-semibold uppercase tracking-[0.1em]">
      {{ t('projects.developer.title') }}<span class="transition-transform group-open:rotate-45" aria-hidden="true">+</span>
    </summary>
    <ol class="space-y-3 pb-4 text-sm leading-relaxed">
      <li class="grid grid-cols-[1.75rem_1fr]">
        <span class="num text-muted">1.</span>
        <span>{{ t('projects.developer.mavat') }} <a v-if="project.mavatUrl" :href="project.mavatUrl" target="_blank" rel="noopener noreferrer" class="link">Mavat ↗</a></span>
      </li>
      <li class="grid grid-cols-[1.75rem_1fr]">
        <span class="num text-muted">2.</span>
        <span>{{ t('projects.developer.sign') }} <a :href="openUrl(project)" target="_blank" rel="noopener noreferrer" class="link">Google Maps ↗</a></span>
      </li>
      <li class="grid grid-cols-[1.75rem_1fr]">
        <span class="num text-muted">3.</span>
        <span>{{ t('projects.developer.city') }}</span>
      </li>
    </ol>
    <p class="help pb-4">{{ t('projects.developer.note') }}</p>
  </details>
</template>
