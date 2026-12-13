<script setup>
import { useI18n } from 'vue-i18n';

// default: letter block + label; compact: letter block only; stamp: rubber stamp for the deal header
defineProps({ tier: { type: String, required: true }, compact: Boolean, stamp: Boolean });
const { t } = useI18n();
const BG = { A: 'bg-tier-a', B: 'bg-tier-b', C: 'bg-tier-c', D: 'bg-tier-d' };
const FG = { A: 'text-tier-a', B: 'text-tier-b', C: 'text-tier-c', D: 'text-tier-d' };
</script>

<template>
  <span
    v-if="stamp" class="inline-flex -rotate-3 items-center gap-3 border-[3px] border-double border-current px-3 py-1.5"
    :class="FG[tier]"
  >
    <span class="display text-5xl">{{ tier }}</span>
    <span class="font-mono text-[11px] font-semibold uppercase leading-tight tracking-[0.12em]">
      {{ t('tiers.label', { tier }) }}<br />{{ t(`tiers.${tier}`) }}
    </span>
  </span>
  <span v-else class="inline-flex items-stretch font-mono text-[11px] font-semibold uppercase tracking-[0.1em]" :title="t(`tiers.${tier}`)">
    <span class="flex size-6 items-center justify-center text-sm text-white" :class="BG[tier]" :aria-label="t('tiers.label', { tier })">{{ tier }}</span>
    <span v-if="!compact" class="flex items-center border border-l-0 border-current px-2" :class="FG[tier]">{{ t(`tiers.${tier}`) }}</span>
  </span>
</template>
