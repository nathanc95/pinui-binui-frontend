<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatNumber } from '@/lib/format';

// A whole number that reads "2,500,000" at rest and "2500000" while it is edited. Empty means null.
const props = defineProps({ max: { type: Number, required: true }, label: { type: String, required: true } });
const model = defineModel({ type: Number, default: null });
const { locale } = useI18n();
const editing = ref(false);
const raw = () => (model.value === null ? '' : String(Math.round(model.value)));
const shown = computed(() => (model.value === null || editing.value ? raw() : formatNumber(Math.round(model.value), locale.value)));

function type(event) {
  const digits = event.target.value.replace(/\D/g, '');
  model.value = digits ? Math.min(props.max, Number(digits)) : null;
  // Keeps the field in step when the value did not change, for example after typing a letter.
  event.target.value = raw();
}
</script>

<template>
  <input
    :value="shown" type="text" inputmode="numeric" autocomplete="off" class="input num" :aria-label="label" :placeholder="label"
    @focus="editing = true" @blur="editing = false" @input="type"
  />
</template>
