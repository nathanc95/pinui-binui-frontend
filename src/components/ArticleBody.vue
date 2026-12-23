<script setup>
defineProps({ text: { type: Object, required: true } }); // one language of an article: sections and tables
// Figures stay on one line; a sentence that starts with a figure does not.
const isFigure = (cell) => cell.length < 40 && /^[\d₪€~]/.test(cell);
</script>

<template>
  <section v-for="s in text.sections" :key="s.heading">
    <h2 class="display text-3xl">{{ s.heading }}</h2>
    <p v-for="p in s.paragraphs" :key="p" class="mt-3">{{ p }}</p>
    <ul v-if="s.bullets.length" class="mt-3 list-disc space-y-2 pl-5"><li v-for="b in s.bullets" :key="b">{{ b }}</li></ul>
  </section>
  <div v-for="table in text.tables" :key="table.caption" class="overflow-x-auto">
    <table class="w-full border-collapse text-sm">
      <caption class="pb-2 text-left text-base font-semibold">{{ table.caption }}</caption>
      <thead><tr class="border-b-2 border-rule text-left"><th v-for="c in table.columns" :key="c" scope="col" class="kicker py-2 pr-4">{{ c }}</th></tr></thead>
      <tbody>
        <tr v-for="(row, i) in table.rows" :key="i" class="border-b border-line">
          <td v-for="(cell, j) in row" :key="j" class="py-2 pr-4" :class="{ 'whitespace-nowrap': isFigure(cell) }">{{ cell }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
