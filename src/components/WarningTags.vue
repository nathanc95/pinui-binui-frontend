<script setup>
import { useI18n } from 'vue-i18n';

defineProps({ flags: { type: Array, required: true }, detailed: Boolean });
const { t } = useI18n();
const SEVERE = ['ZOMBIE_PROJECT_WARNING', 'POSSIBLY_COMPLETED', 'OUTSIDE_OFFICIAL_COMPLEX', 'DELISTED_FROM_SOURCE'];
const tone = (flag) => (SEVERE.includes(flag) ? 'text-tier-d' : 'text-tier-c');
</script>

<template>
  <ul v-if="flags.length" :class="detailed ? 'divide-y divide-line border-y border-line' : 'flex flex-wrap gap-x-3 gap-y-1'">
    <li v-for="flag in flags" :key="flag" :class="detailed ? 'grid grid-cols-[auto_1fr] gap-x-3 py-2.5' : ''" :title="detailed ? undefined : t(`flags.${flag}.text`)">
      <span class="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em]" :class="tone(flag)">
        <span class="size-2 rotate-45 bg-current" aria-hidden="true" />{{ t(`flags.${flag}.label`) }}
      </span>
      <span v-if="detailed" class="col-start-2 text-sm leading-relaxed">{{ t(`flags.${flag}.text`) }}</span>
    </li>
  </ul>
</template>
