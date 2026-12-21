<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

// Email alerts for one project, for its whole city, or for a city on its own.
const props = defineProps({ project: { type: Object, default: null }, city: { type: String, default: '' } });
const { t, locale } = useI18n();
const settings = useSettingsStore();

const cityKey = computed(() => props.project?.cityKey ?? props.city);
const cityName = computed(() => props.project?.cityName[locale.value] ?? settings.cities.find((c) => c.key === props.city)?.name ?? '');
const scope = ref('project');
const email = ref(useAuthStore().user?.email ?? '');
const busy = ref(false);
const error = ref('');
const result = ref(''); // '', 'sent' or 'saved'

watch(() => [props.project?.complexId, props.city], () => {
  result.value = '';
  error.value = '';
});

async function send() {
  const asked = [props.project?.complexId, props.city].join();
  const target = props.project && (scope.value === 'project' || !cityKey.value) ? { complexId: props.project.complexId } : { city: cityKey.value };
  busy.value = true;
  error.value = '';
  try {
    const { emailed } = await investmentApi.follow({ email: email.value, locale: locale.value, ...target });
    if (asked === [props.project?.complexId, props.city].join()) result.value = emailed ? 'sent' : 'saved';
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="border border-ink bg-sheet p-5" :aria-label="t('follow.title')">
    <h2 class="display text-2xl">{{ project ? t('follow.title') : t('follow.cityTitle', { city: cityName }) }}</h2>
    <p class="mt-2 text-sm leading-relaxed">{{ t('follow.text') }}</p>
    <div v-if="result" role="status" class="notice-ok mt-4 space-y-2">
      <p>{{ result === 'sent' ? t('follow.sent') : t('follow.saved') }}</p>
      <button type="button" class="link text-sm" @click="result = ''">{{ t('follow.another') }}</button>
    </div>
    <form v-else class="mt-4 space-y-3" @submit.prevent="send">
      <fieldset v-if="project && cityKey" class="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
        <legend class="sr-only">{{ t('follow.scope') }}</legend>
        <label class="flex items-center gap-2"><input v-model="scope" type="radio" value="project" class="size-4" />{{ t('follow.thisProject') }}</label>
        <label class="flex items-center gap-2"><input v-model="scope" type="radio" value="city" class="size-4" />{{ t('follow.wholeCity', { city: cityName }) }}</label>
      </fieldset>
      <label class="field block max-w-md">{{ t('auth.email') }}<input v-model="email" type="email" required autocomplete="email" maxlength="254" class="input" /></label>
      <p class="help">{{ t('follow.consent') }}</p>
      <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
      <button type="submit" class="btn" :disabled="busy">{{ t('follow.button') }} →</button>
    </form>
  </section>
</template>
