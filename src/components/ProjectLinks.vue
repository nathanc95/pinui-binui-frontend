<script setup>
import { useI18n } from 'vue-i18n';
import { openUrl } from '@/lib/maps';

defineProps({ project: { type: Object, required: true } });
const { t } = useI18n();
</script>

<template>
  <ul class="divide-y divide-line border-y border-ink">
    <li v-if="project.mavatUrl">
      <a :href="project.mavatUrl" target="_blank" rel="noopener noreferrer" class="group flex items-center gap-4 py-3 hover:bg-mark">
        <span class="kicker w-16 shrink-0 !text-ink">Mavat</span>
        <span class="min-w-0 flex-1"><span class="block text-sm font-semibold">{{ t('projects.links.mavat') }}</span><span class="help block">{{ t('projects.links.mavatHelp') }}</span></span>
        <span aria-hidden="true">↗</span>
      </a>
    </li>
    <li v-if="project.mapUrl">
      <a :href="project.mapUrl" target="_blank" rel="noopener noreferrer" class="flex items-center gap-4 py-3 hover:bg-mark">
        <span class="kicker w-16 shrink-0 !text-ink">GovMap</span>
        <span class="min-w-0 flex-1"><span class="block text-sm font-semibold">{{ t('projects.links.govmap') }}</span><span class="help block">{{ t('projects.links.govmapHelp') }}</span></span>
        <span aria-hidden="true">↗</span>
      </a>
    </li>
    <li>
      <a :href="openUrl(project)" target="_blank" rel="noopener noreferrer" class="flex items-center gap-4 py-3 hover:bg-mark">
        <span class="kicker w-16 shrink-0 !text-ink">Google</span>
        <span class="min-w-0 flex-1"><span class="block text-sm font-semibold">{{ t('projects.links.google') }}</span><span class="help block">{{ t('projects.links.googleHelp') }}</span></span>
        <span aria-hidden="true">↗</span>
      </a>
    </li>
  </ul>
</template>
