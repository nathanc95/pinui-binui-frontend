<script setup>
import { reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';

const props = defineProps({ project: { type: Object, required: true } });
const { t, locale } = useI18n();

const busy = ref(false);
const error = ref('');
const sent = ref(false);
const form = reactive({ email: useAuthStore().user?.email ?? '', phone: '' });

watch(() => props.project.complexId, () => {
  sent.value = false;
  error.value = '';
});

async function send() {
  const { complexId } = props.project;
  busy.value = true;
  error.value = '';
  try {
    await investmentApi.contactAboutProject(complexId, { ...form, locale: locale.value });
    sent.value = complexId === props.project.complexId;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="border-2 border-ink bg-mark-soft p-5" :aria-label="t('projects.contact.title')">
    <h3 class="display text-2xl">{{ t('projects.contact.title') }}</h3>
    <p class="mt-2 text-sm leading-relaxed">{{ t('projects.contact.text') }}</p>

    <p v-if="sent" role="status" class="notice-ok mt-4 bg-sheet">{{ t('projects.contact.sent') }}</p>
    <form v-else class="mt-4 space-y-3" @submit.prevent="send">
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="field">{{ t('auth.email') }}<input v-model="form.email" type="email" required autocomplete="email" maxlength="254" class="input" /></label>
        <label class="field">{{ t('cta.phone') }}<input v-model="form.phone" type="tel" autocomplete="tel" maxlength="40" class="input" /></label>
      </div>
      <p class="help">{{ t('cta.consent') }}</p>
      <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy">{{ t('projects.contact.button') }} →</button>
    </form>
  </section>
</template>
