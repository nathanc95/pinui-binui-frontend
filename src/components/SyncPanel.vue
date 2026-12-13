<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { formatDate } from '@/lib/format';
import { adminApi } from '@/services/api';

const { t, locale } = useI18n();
const state = ref(null);
const error = ref('');
let timer;
let polls = 0;

async function refresh() {
  clearTimeout(timer);
  try {
    state.value = await adminApi.syncStatus();
    error.value = '';
    // The worker Lambda stops after 5 minutes, so there is no point in polling for longer.
    if (state.value.status === 'running' && ++polls < 120) timer = setTimeout(refresh, 3000);
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function start() {
  error.value = '';
  try {
    await adminApi.startSync();
    polls = 0;
    state.value = { ...state.value, status: 'running' };
    timer = setTimeout(refresh, 3000);
  } catch (err) {
    error.value = errorMessage(err);
  }
}

const message = computed(() => {
  const s = state.value;
  if (!s) return t('app.loading');
  if (s.status === 'succeeded') {
    return t('admin.sync.succeeded', {
      date: formatDate(s.finishedAt, locale.value), total: s.result.total, changed: s.result.statusChanged, skipped: s.result.skippedCount,
    });
  }
  return t(`admin.sync.${s.status}`, { error: s.error });
});
onMounted(refresh);
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <section class="flex flex-wrap items-center justify-between gap-4 border border-ink bg-sheet p-4">
    <div>
      <h2 class="kicker !text-ink">{{ t('admin.sync.title') }}</h2>
      <p class="text-sm" :class="state?.status === 'failed' ? 'text-tier-d' : 'text-muted'" aria-live="polite">{{ message }}</p>
      <p v-if="error" role="alert" class="text-sm text-tier-d">{{ error }}</p>
    </div>
    <button type="button" class="btn" :disabled="!state || (state.status === 'running' && polls < 120)" @click="start">{{ t('admin.sync.start') }}</button>
  </section>
</template>
