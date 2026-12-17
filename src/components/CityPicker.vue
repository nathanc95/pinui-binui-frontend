<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Several towns, chosen by typing. `cities` is [{ key, en, fr, total }], the largest first.
const props = defineProps({ cities: { type: Array, required: true } });
const model = defineModel({ type: Array, required: true });
const { t, locale } = useI18n();
const MAX_SHOWN = 7;
const QUICK = 5;

const text = ref('');
const open = ref(false);
const active = ref(0);

// Accents, dashes and apostrophes do not matter: "beer sheva" finds "Be'er-Sheva".
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ'’]/g, '').replace(/-/g, ' ').toLowerCase().trim();
const chosen = computed(() => model.value.map((key) => props.cities.find((c) => c.key === key) ?? { key, en: key, fr: key }));
const left = computed(() => props.cities.filter((c) => !model.value.includes(c.key)));
/** 0 when a name starts with the text, 1 when it contains it, -1 otherwise. */
function rank(city) {
  const at = [city.en, city.fr].map((name) => fold(name).indexOf(fold(text.value)));
  return at.includes(0) ? 0 : at.some((i) => i > 0) ? 1 : -1;
}
const options = computed(() => left.value.filter((c) => rank(c) >= 0).sort((a, b) => rank(a) - rank(b)).slice(0, MAX_SHOWN));
const quick = computed(() => (model.value.length ? [] : left.value.filter((c) => c.total).slice(0, QUICK)));

function add(key) {
  model.value = [...model.value, key];
  text.value = '';
  active.value = 0;
  open.value = false;
}
const remove = (key) => { model.value = model.value.filter((k) => k !== key); };
function move(step) {
  if (open.value) active.value = (active.value + step + options.value.length) % Math.max(1, options.value.length);
  open.value = true;
}
function enter() {
  const option = options.value[active.value];
  if (open.value && option) add(option.key);
}
function backspace() {
  if (!text.value && model.value.length) remove(model.value.at(-1));
}
</script>

<template>
  <div>
    <ul v-if="chosen.length" class="mb-2 flex flex-wrap gap-1.5" data-test="chosen">
      <li v-for="c in chosen" :key="c.key">
        <button type="button" class="flex min-h-9 items-center gap-2 bg-mark px-2.5 text-sm font-semibold text-ink hover:bg-mark-soft" :aria-label="t('search.remove', { name: c[locale] })" @click="remove(c.key)">
          {{ c[locale] }}<span aria-hidden="true">×</span>
        </button>
      </li>
    </ul>
    <div class="relative">
      <input
        v-model="text" type="text" role="combobox" autocomplete="off" class="input !mt-0" aria-autocomplete="list" aria-controls="city-options"
        :aria-expanded="open" :aria-activedescendant="open && options[active] ? `city-${options[active].key}` : undefined"
        :aria-label="t('search.addCity')" :placeholder="chosen.length ? t('search.anotherCity') : t('search.addCity')"
        @focus="open = true" @click="open = true" @blur="open = false" @input="open = true; active = 0"
        @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="enter" @keydown.esc="open = false" @keydown.backspace="backspace"
      />
      <ul v-show="open" id="city-options" role="listbox" :aria-label="t('search.addCity')" class="absolute inset-x-0 top-full z-20 max-h-80 overflow-y-auto border border-ink bg-sheet text-ink shadow-lg">
        <li
          v-for="(c, i) in options" :id="`city-${c.key}`" :key="c.key" role="option" :aria-selected="i === active"
          class="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 text-sm" :class="i === active && 'bg-mark'"
          @mousedown.prevent="add(c.key)" @mousemove="active = i"
        ><span>{{ c[locale] }}</span><span class="num text-xs opacity-70">{{ c.total || '' }}</span></li>
        <li v-if="!options.length" class="px-3 py-3 text-sm text-muted">{{ t('cities.none') }}</li>
      </ul>
    </div>
    <div v-if="quick.length" class="mt-2 flex flex-wrap gap-1.5">
      <button v-for="c in quick" :key="c.key" type="button" class="min-h-9 border border-paper/30 px-2.5 text-sm hover:border-mark hover:text-mark" @click="add(c.key)">+ {{ c[locale] }}</button>
    </div>
  </div>
</template>
