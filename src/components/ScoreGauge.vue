<script setup>
// 0–100 bar with the tier thresholds (30, 55, 80) marked, so the score reads against its tier.
defineProps({ score: { type: Number, required: true }, tier: { type: String, required: true }, scale: Boolean });
const BG = { A: 'bg-tier-a', B: 'bg-tier-b', C: 'bg-tier-c', D: 'bg-tier-d' };
const ZONES = [['D', 0, 30], ['C', 30, 55], ['B', 55, 80], ['A', 80, 100]];
</script>

<template>
  <div aria-hidden="true">
    <div class="relative h-2 bg-ink/10">
      <div class="absolute inset-y-0 left-0" :class="BG[tier]" :style="{ width: `${score}%` }" />
      <span v-for="at in [30, 55, 80]" :key="at" class="absolute -inset-y-1 w-px bg-ink/60" :style="{ left: `${at}%` }" />
    </div>
    <div v-if="scale" class="relative mt-1 h-4 font-mono text-[10px] text-muted">
      <span v-for="[z, from, to] in ZONES" :key="z" class="absolute text-center" :style="{ left: `${from}%`, width: `${to - from}%` }">{{ z }}</span>
    </div>
  </div>
</template>
