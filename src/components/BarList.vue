<script setup>
import { computed } from 'vue';

/** One measure, one bar per row, longest first. Every value is written beside its bar, so nothing hides in a tooltip. */
const props = defineProps({
  caption: { type: String, required: true },
  note: { type: String, default: '' },
  rows: { type: Array, required: true }, // [{ label, value, text, note }]
});
const longest = computed(() => Math.max(...props.rows.map((r) => r.value)));
</script>

<template>
  <figure class="sheet p-5">
    <figcaption class="text-base font-semibold">{{ caption }}</figcaption>
    <ul class="mt-4 space-y-2">
      <li v-for="r in rows" :key="r.label" class="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm sm:grid-cols-[8.5rem_1fr_9rem]">
        <span>{{ r.label }}</span>
        <span class="num whitespace-nowrap text-right sm:order-last">{{ r.text }} <span class="text-muted">({{ r.note }})</span></span>
        <span class="col-span-2 h-3 sm:col-span-1 sm:h-4" aria-hidden="true">
          <span class="block h-full rounded-r bg-ink" :style="{ width: `${(100 * r.value) / longest}%` }" />
        </span>
      </li>
    </ul>
    <p v-if="note" class="help mt-4">{{ note }}</p>
  </figure>
</template>
