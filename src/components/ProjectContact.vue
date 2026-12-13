<script setup>
import { reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';

const props = defineProps({ project: { type: Object, required: true } });
const { t, locale } = useI18n();
const auth = useAuthStore();
const route = useRoute();

// Coming back from sign-in with ?contact=1 opens the form straight away.
const open = ref(route.query.contact === '1');
const busy = ref(false);
const error = ref('');
const result = ref('');
const form = reactive({ phone: '', message: '', shareWithDeveloper: false });

watch(() => props.project.complexId, () => {
  open.value = false;
  result.value = '';
  error.value = '';
});

async function send() {
  busy.value = true;
  error.value = '';
  try {
    const res = await investmentApi.contactAboutProject(props.project.complexId, { ...form, locale: locale.value });
    result.value = res.alreadyRequested ? 'already' : 'sent';
    open.value = false;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
const signInLink = () => ({
  name: 'login',
  query: { redirect: `/projects?complex=${props.project.complexId}&stage=${props.project.stage}&contact=1` },
});
</script>

<template>
  <section class="border-2 border-ink bg-mark-soft p-5" :aria-label="t('projects.contact.title')">
    <h3 class="display text-2xl">{{ t('projects.contact.title') }}</h3>
    <p class="mt-2 text-sm leading-relaxed">{{ t('projects.contact.text') }}</p>

    <p v-if="result" role="status" class="notice-ok mt-4 bg-sheet">{{ t(`projects.contact.${result}`) }}</p>
    <template v-else-if="!auth.isSignedIn">
      <RouterLink :to="signInLink()" class="btn btn-primary mt-4">{{ t('projects.contact.button') }} →</RouterLink>
      <p class="help mt-2">{{ t('projects.contact.signIn') }}</p>
    </template>
    <button v-else-if="!open" type="button" class="btn btn-primary mt-4" @click="open = true">{{ t('projects.contact.button') }} →</button>
    <form v-else class="mt-4 space-y-3" @submit.prevent="send">
      <p class="text-sm">{{ t('projects.contact.as', { email: auth.user.email }) }}</p>
      <label class="field">{{ t('cta.phone') }}<input v-model="form.phone" type="tel" autocomplete="tel" maxlength="40" class="input" /></label>
      <label class="field">{{ t('cta.message') }}
        <textarea v-model="form.message" rows="3" maxlength="2000" class="input" :placeholder="t('projects.contact.placeholder')" />
      </label>
      <label class="flex items-start gap-2 text-sm leading-snug">
        <input v-model="form.shareWithDeveloper" type="checkbox" class="mt-0.5 size-4 shrink-0" />{{ t('projects.contact.share') }}
      </label>
      <p class="help">{{ t('cta.consent') }}</p>
      <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
      <div class="flex gap-2">
        <button type="submit" class="btn btn-primary flex-1" :disabled="busy">{{ t('cta.send') }}</button>
        <button type="button" class="btn" @click="open = false">{{ t('app.cancel') }}</button>
      </div>
    </form>
  </section>
</template>
