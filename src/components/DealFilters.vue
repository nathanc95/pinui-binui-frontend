<script setup>
import { useI18n } from 'vue-i18n';
import { useSettingsStore } from '@/stores/settings';

const filters = defineModel({ type: Object, required: true });
defineProps({ price: Boolean }); // only listings have a price
defineEmits(['reset']);
const { t } = useI18n();
const settings = useSettingsStore();
const TIERS = ['A', 'B', 'C', 'D'];
const ON = { A: 'has-checked:bg-tier-a', B: 'has-checked:bg-tier-b', C: 'has-checked:bg-tier-c', D: 'has-checked:bg-tier-d' };
</script>

<template>
  <form
    :class="price ? 'lg:grid-cols-[auto_1fr_1fr_1.2fr_auto]' : 'lg:grid-cols-[auto_1fr_1.2fr_auto]'"
    class="grid border-y-2 border-rule sm:grid-cols-2 [&>*]:border-line [&>*]:px-4 [&>*]:py-3 max-lg:[&>*]:border-b lg:[&>*+*]:border-l"
    :aria-label="t('filters.title')" @submit.prevent
  >
    <fieldset>
      <legend class="field">{{ t('filters.tier') }}</legend>
      <div class="flex gap-1 pt-1.5">
        <label
          v-for="tier in TIERS" :key="tier" :title="t(`tiers.${tier}`)" :class="ON[tier]"
          class="display flex size-10 items-center justify-center border border-ink text-xl has-checked:border-transparent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-mark"
        >
          <input v-model="filters.tiers" type="checkbox" :value="tier" class="sr-only" :aria-label="`${t('tiers.label', { tier })}: ${t(`tiers.${tier}`)}`" />{{ tier }}
        </label>
      </div>
    </fieldset>
    <label v-if="price" class="field">{{ t('filters.maxPrice') }}
      <input v-model.number.lazy="filters.maxPrice" type="number" min="0" max="1500000" step="50000" class="input num" />
    </label>
    <label class="field">{{ t('filters.city') }}
      <select v-model="filters.city" class="input">
        <option value="">{{ t('filters.allCities') }}</option>
        <option v-for="city in settings.cities" :key="city.key" :value="city.key">{{ city.name }}</option>
      </select>
    </label>
    <label class="field">
      <span class="flex justify-between gap-2"><span>{{ t('filters.minScoreLabel') }}</span><span class="num text-sm text-ink">{{ filters.minScore }}</span></span>
      <input v-model.number="filters.minScore" type="range" min="0" max="100" step="5" class="mt-4 block w-full" :aria-valuetext="t('filters.minScore', { score: filters.minScore })" />
    </label>
    <div class="flex items-end">
      <button type="button" class="link font-mono text-xs uppercase tracking-[0.1em]" @click="$emit('reset')">{{ t('filters.reset') }}</button>
    </div>
  </form>
</template>
