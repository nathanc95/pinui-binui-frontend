<script setup>
// A numbered section of the dossier: number and title on the left margin, content on the right.
defineProps({ n: { type: String, required: true }, title: { type: String, required: true }, intro: { type: String, default: '' } });
</script>

<template>
  <section class="grid gap-x-10 gap-y-4 border-t-2 border-rule pt-4 lg:grid-cols-[15rem_1fr]">
    <header>
      <p class="num text-sm text-muted">{{ n }}</p>
      <h2 class="display mt-1 text-3xl">{{ title }}</h2>
      <p v-if="intro" class="help mt-2 max-w-xs">{{ intro }}</p>
    </header>
    <div class="min-w-0"><slot /></div>
  </section>
</template>
