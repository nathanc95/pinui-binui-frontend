<script setup>
import { onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { adminApi } from '@/services/api';

const props = defineProps({ city: { type: String, default: '' } });
const emit = defineEmits(['select']);
const { t } = useI18n();
const term = ref('');
const found = ref(null);
const error = ref('');
let timer;
let latest = 0;

async function search() {
  const ticket = ++latest;
  error.value = '';
  if (!term.value.trim()) { found.value = null; return; }
  try {
    const res = await adminApi.searchComplexes({ q: term.value.trim(), city: props.city });
    if (ticket === latest) found.value = res;
  } catch (err) {
    if (ticket === latest) error.value = errorMessage(err);
  }
}
watch([term, () => props.city], () => { clearTimeout(timer); timer = setTimeout(search, 300); });
onUnmounted(() => clearTimeout(timer));

function select(complex) {
  emit('select', complex);
  term.value = '';
}
</script>

<template>
  <div>
    <label class="field">{{ t('admin.form.complexSearch') }}<input v-model="term" type="search" class="input" autocomplete="off" @keydown.enter.prevent /></label>
    <p v-if="error" role="alert" class="notice-error mt-2">{{ error }}</p>
    <template v-else-if="found">
      <p v-if="!found.total" class="help mt-2">{{ t('admin.form.noResults') }}</p>
      <ul v-else class="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line">
        <li v-for="c in found.items" :key="c.complexId">
          <button type="button" class="block w-full px-3 py-2 text-left text-sm hover:bg-brand-soft" @click="select(c)">
            <span class="font-semibold"><bdi>{{ c.complexName }}</bdi> · <bdi>{{ c.city }}</bdi></span>
            <span class="block text-xs text-muted">{{ c.complexId }} · {{ t(`statuses.${c.statutoryStatus}`) }} · {{ c.existingUnits ?? '?' }} → {{ c.proposedUnits ?? '?' }}</span>
          </button>
        </li>
      </ul>
      <p v-if="found.total > found.items.length" class="help mt-1">{{ t('admin.form.moreResults', { shown: found.items.length, total: found.total }) }}</p>
    </template>
  </div>
</template>
