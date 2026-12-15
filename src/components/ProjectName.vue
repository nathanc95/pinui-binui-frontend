<script setup>
// Project names are official only in Hebrew. Our Latin spelling comes first; the Hebrew name stays below it.
defineProps({ project: { type: Object, required: true }, truncate: Boolean });
</script>

<template>
  <span class="block" :class="{ truncate }">
    <template v-if="project.complexNameLatin">{{ project.complexNameLatin }}</template>
    <bdi v-else dir="auto">{{ project.complexName }}</bdi>
  </span>
  <bdi v-if="project.complexNameLatin" lang="he" dir="auto" class="mt-0.5 block text-[max(0.55em,0.8rem)] font-normal leading-snug text-left text-muted" :class="{ truncate }">{{ project.complexName }}</bdi>
</template>
