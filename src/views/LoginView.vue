<script setup>
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import GoogleButton from '@/components/GoogleButton.vue';
import { errorMessage } from '@/i18n';
import { authApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';

const { t } = useI18n();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const hasGoogle = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

const mode = ref('signIn'); // signIn | register | forgot
const form = reactive({ name: '', email: '', password: '' });
const busy = ref(false);
const error = ref('');
const linkSent = ref(false);
const submitLabel = computed(() => ({ signIn: 'auth.signIn', register: 'auth.register', forgot: 'auth.sendLink' })[mode.value]);

function switchTo(next) {
  mode.value = next;
  error.value = '';
  linkSent.value = false;
}

async function run(action) {
  busy.value = true;
  error.value = '';
  try {
    await action();
  } catch (err) {
    error.value = errorMessage(err);
    if (err.code === 'PASSWORD_SETUP_REQUIRED') mode.value = 'forgot';
  } finally {
    busy.value = false;
  }
}

function enter() {
  const target = route.query.redirect;
  // Only ever follow paths inside this app.
  return router.replace(typeof target === 'string' && /^\/(?![/\\])/.test(target) ? target : '/investments');
}

const submit = () => run(async () => {
  if (mode.value === 'forgot') {
    await authApi.forgotPassword(form.email);
    linkSent.value = true;
    return;
  }
  if (mode.value === 'register') await auth.register({ ...form });
  else await auth.login({ email: form.email, password: form.password });
  await enter();
});
const google = (credential) => run(async () => {
  await auth.google(credential);
  await enter();
});
</script>

<template>
  <div class="mx-auto grid max-w-5xl border-2 border-ink lg:grid-cols-[1fr_1.1fr]">
    <aside class="console drafting-dark flex flex-col justify-between gap-8 p-6 sm:p-10">
      <div>
        <p class="kicker !text-mark">{{ t('auth.panelKicker') }}</p>
        <p class="display mt-4 text-4xl sm:text-5xl">{{ t('auth.panelTitle') }}</p>
      </div>
      <ol class="hidden space-y-3 sm:block">
        <li v-for="(key, i) in ['p1', 'p2', 'p3']" :key="key" class="grid grid-cols-[2rem_1fr] border-t border-paper/20 pt-3 text-sm text-paper/80">
          <span class="num text-mark">0{{ i + 1 }}</span>{{ t(`auth.panelPoints.${key}`) }}
        </li>
      </ol>
    </aside>

    <div class="space-y-6 bg-sheet p-6 sm:p-10">
      <div>
        <h1 class="display text-4xl">{{ t(`auth.${mode}Title`) }}</h1>
        <p v-if="mode !== 'forgot'" class="mt-2 text-sm text-muted">{{ t('auth.shared') }}</p>
      </div>

      <template v-if="mode !== 'forgot' && hasGoogle">
        <GoogleButton @credential="google" />
        <p class="kicker flex items-center gap-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{{ t('auth.or') }}</p>
      </template>

      <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
      <p v-if="linkSent" role="status" class="notice-ok">{{ t('auth.linkSent') }}</p>
      <form v-else class="space-y-4" @submit.prevent="submit">
        <label v-if="mode === 'register'" class="field">{{ t('auth.name') }}<input v-model="form.name" type="text" autocomplete="name" maxlength="120" required class="input" /></label>
        <label class="field">{{ t('auth.email') }}<input v-model="form.email" type="email" autocomplete="email" required class="input" /></label>
        <div v-if="mode !== 'forgot'">
          <label class="field">{{ t('auth.password') }}
            <input
              v-model="form.password" type="password" required class="input" :minlength="mode === 'register' ? 8 : undefined"
              :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            />
          </label>
          <p v-if="mode === 'register'" class="help mt-1">{{ t('auth.passwordHint') }}</p>
        </div>
        <button type="submit" class="btn btn-primary w-full !py-3" :disabled="busy">{{ t(submitLabel) }} →</button>
      </form>

      <div class="flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 text-sm">
        <button v-if="mode !== 'signIn'" type="button" class="link" @click="switchTo('signIn')">{{ t('auth.toSignIn') }}</button>
        <template v-else>
          <button type="button" class="link" @click="switchTo('register')">{{ t('auth.toRegister') }}</button>
          <button type="button" class="link" @click="switchTo('forgot')">{{ t('auth.forgot') }}</button>
        </template>
      </div>
    </div>
  </div>
</template>
