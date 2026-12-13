<script setup>
import { useI18n } from 'vue-i18n';

defineProps({ percent: { type: Number, default: null }, bare: Boolean });
const { t } = useI18n();
</script>

<template>
  <div :title="t('deal.permitsHelp')">
    <div v-if="!bare" class="flex items-baseline justify-between gap-3">
      <span class="kicker">{{ t('deal.permits') }}</span>
      <span class="num text-sm font-semibold">{{ percent == null ? t('deal.unknown') : `${percent}%` }}</span>
    </div>
    <div
      v-if="percent != null" class="mt-1.5 grid grid-cols-20 gap-px"
      role="progressbar" :aria-label="t('deal.permits')" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100"
    >
      <span v-for="i in 20" :key="i" class="h-2" :class="i * 5 <= percent ? 'bg-ink' : 'bg-ink/12'" />
    </div>
  </div>
</template>
