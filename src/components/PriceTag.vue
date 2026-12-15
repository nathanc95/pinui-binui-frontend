<script setup>
import { useSettingsStore } from '@/stores/settings';

// A price in shekels, with euros and dollars below it (or beside it when `inline`) at the latest official rate.
defineProps({ nis: { type: Number, default: null }, inline: Boolean });
const settings = useSettingsStore();
</script>

<template>
  <span class="num">{{ settings.money(nis) }}<span
    v-if="settings.config && nis != null" data-test="converted"
    class="font-sans font-normal opacity-75"
    :class="inline ? 'ml-1.5 text-[0.85em]' : 'block whitespace-nowrap text-xs leading-snug'"
  >{{ settings.converted(nis) }}</span></span>
</template>
