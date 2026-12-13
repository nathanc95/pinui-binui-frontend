<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// Estimated years to keys on a shared 0–16 year axis, so deals can be compared at a glance.
const props = defineProps({ range: { type: Object, required: true }, axis: Boolean, startYear: { type: Number, default: null } });
const { t } = useI18n();
const SPAN = 16;
const at = (years) => `${(Math.min(years, SPAN) / SPAN) * 100}%`;
const ticks = computed(() => [0, 4, 8, 12, 16].map((y) => [y, props.startYear ? props.startYear + y : `${y}`]));
</script>

<template>
  <div>
    <div class="relative h-3" role="img" :aria-label="t('deal.years', { range: range.label })">
      <div class="absolute inset-x-0 top-1/2 h-px bg-ink/25" />
      <span v-for="[y] in ticks" :key="y" class="absolute top-0.5 h-2 w-px bg-ink/30" :style="{ left: at(y) }" />
      <div class="absolute inset-y-0 bg-ink" :style="{ left: at(range.min), width: `calc(${at(range.max)} - ${at(range.min)})` }" />
      <div
        v-if="range.openEnded" class="absolute inset-y-0 bg-linear-to-r from-ink/60 to-transparent"
        :style="{ left: at(range.max), width: at(Math.min(4, SPAN - range.max)) }"
      />
    </div>
    <div v-if="axis" class="relative mt-1 h-4 font-mono text-[10px] text-muted" aria-hidden="true">
      <span v-for="[y, label] in ticks" :key="y" class="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" :style="{ left: at(y) }">{{ label }}</span>
    </div>
  </div>
</template>
