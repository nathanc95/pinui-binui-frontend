<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

const emit = defineEmits(['accepted', 'close']);
const { t, locale } = useI18n();
const auth = useAuthStore();
const settings = useSettingsStore();

// These keys are what the API requires; nothing is ticked in advance.
const checks = reactive({ illiquidHighRisk: false, timelinesSlip: false, noAdvice: false });
const complete = computed(() => Object.values(checks).every(Boolean));
const dialog = ref(null);
const busy = ref(false);
const error = ref('');

onMounted(() => dialog.value.showModal()); // native modal: traps focus, closes on Escape

async function accept() {
  if (!complete.value || busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    await settings.load();
    await auth.acceptWaiver({
      waiverVersion: settings.config.waiverVersion, acknowledgements: { ...checks }, locale: locale.value,
    });
    emit('accepted');
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialog" aria-labelledby="waiver-title"
    class="m-auto max-h-[92dvh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto border-2 border-ink bg-sheet p-0 text-ink backdrop:bg-ink/70 backdrop:backdrop-blur-[2px]"
    @close="emit('close')"
  >
    <div class="hazard h-3" aria-hidden="true" />
    <form class="p-6 sm:p-8" @submit.prevent="accept">
      <p class="kicker">{{ t('waiver.kicker') }}<template v-if="settings.config"> · {{ t('waiver.version', { version: settings.config.waiverVersion }) }}</template></p>
      <h2 id="waiver-title" class="display mt-2 text-4xl">{{ t('waiver.title') }}</h2>
      <p class="mt-3 text-sm text-muted">{{ t('waiver.intro') }}</p>
      <ol class="mt-5 border-t border-ink">
        <li v-for="(_, key, i) in checks" :key="key" class="border-b border-line">
          <label class="grid grid-cols-[1.75rem_1fr_auto] items-start gap-3 py-3.5 text-sm leading-relaxed has-checked:bg-mark-soft">
            <span class="num pt-0.5 text-xs text-muted">{{ i + 1 }}.</span>
            <span>{{ t(`waiver.bullets.${key}`) }}</span>
            <input v-model="checks[key]" type="checkbox" required class="mr-1 mt-0.5 size-5" />
          </label>
        </li>
      </ol>
      <p class="mt-4 text-sm font-semibold">{{ t('waiver.advice') }}</p>
      <p v-if="error" role="alert" class="notice-error mt-4">{{ error }}</p>
      <div class="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button type="button" class="btn" @click="dialog.close()">{{ t('waiver.later') }}</button>
        <button type="submit" class="btn btn-primary" :disabled="!complete || busy">{{ t('waiver.accept') }}</button>
      </div>
    </form>
  </dialog>
</template>
