<script setup>
import { useI18n } from 'vue-i18n';
import { formatNumber } from '@/lib/format';

// bare: no heading, for when the parent supplies one
defineProps({ breakdown: { type: Object, required: true }, total: { type: Number, required: true }, bare: Boolean });
const { t, locale } = useI18n();
const PILLARS = ['statutory', 'permits', 'multiplier', 'track', 'friction'];
const SHADES = ['bg-ink', 'bg-ink/80', 'bg-ink/60', 'bg-ink/45', 'bg-ink/30'];
</script>

<template>
  <section>
    <template v-if="!bare">
      <h2 class="display text-2xl">{{ t('breakdown.title') }}</h2>
      <p class="help mt-1">{{ t('breakdown.intro') }}</p>
    </template>

    <!-- 100 points laid end to end: each pillar's share of the scale, filled by what it earned -->
    <div class="mt-4 flex h-6 gap-0.5" aria-hidden="true">
      <div v-for="(pillar, i) in PILLARS" :key="pillar" class="relative bg-ink/8" :style="{ flexGrow: breakdown[pillar].max }">
        <div class="absolute inset-y-0 left-0" :class="SHADES[i]" :style="{ width: `${(breakdown[pillar].points / breakdown[pillar].max) * 100}%` }" />
        <span class="absolute -bottom-4 left-0 font-mono text-[10px] text-muted">{{ i + 1 }}</span>
      </div>
    </div>

    <ol class="mt-7 border-t border-line">
      <li v-for="(pillar, i) in PILLARS" :key="pillar" class="grid grid-cols-[1.5rem_1fr_auto] gap-x-3 border-b border-line py-2.5">
        <span class="num text-xs text-muted">{{ i + 1 }}</span>
        <span>
          <span class="flex items-center gap-2 text-sm font-semibold"><span class="size-2.5" :class="SHADES[i]" aria-hidden="true" />{{ t(`breakdown.${pillar}`) }}</span>
          <span class="help block">{{ t(`breakdown.help.${pillar}`) }}</span>
        </span>
        <span class="num text-sm font-semibold">{{ t('breakdown.points', { points: formatNumber(breakdown[pillar].points, locale), max: breakdown[pillar].max }) }}</span>
      </li>
      <li class="grid grid-cols-[1.5rem_1fr_auto] gap-x-3 border-b border-line py-2.5" :class="{ 'text-tier-d': breakdown.stagnationPenalty.points < 0 }">
        <span class="num text-xs">−</span>
        <span>
          <span class="block text-sm font-semibold">{{ t('breakdown.stagnationPenalty') }}</span>
          <span class="help block">{{ t('breakdown.help.stagnationPenalty') }}</span>
        </span>
        <span class="num text-sm font-semibold">{{ breakdown.stagnationPenalty.points }}</span>
      </li>
    </ol>
    <p class="mt-3 flex items-baseline justify-between">
      <span class="kicker !text-ink">{{ t('breakdown.total') }}</span>
      <span><span class="num text-4xl font-semibold">{{ total }}</span><span class="num text-sm text-muted"> /100</span></span>
    </p>
  </section>
</template>
