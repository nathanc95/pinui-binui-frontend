<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { errorMessage } from '@/i18n';
import { authApi } from '@/services/api';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { token, email } = route.query;
router.replace({ name: 'reset' }); // keep the single-use token out of the address bar and history

const password = ref('');
const done = ref(false);
const busy = ref(false);
const error = ref(token && email ? '' : t('auth.badLink'));

async function submit() {
  busy.value = true;
  error.value = '';
  try {
    await authApi.resetPassword({ token, email, password: password.value });
    done.value = true;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-md space-y-5 border-2 border-ink bg-sheet p-6 sm:p-10">
    <h1 class="display text-4xl">{{ t('auth.forgotTitle') }}</h1>
    <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
    <p v-if="done" role="status" class="notice-ok">{{ t('auth.passwordSaved') }}</p>
    <form v-else-if="token && email" class="space-y-4" @submit.prevent="submit">
      <input type="email" :value="email" autocomplete="username" readonly class="input" :aria-label="t('auth.email')" />
      <label class="field">{{ t('auth.password') }}<input v-model="password" type="password" autocomplete="new-password" minlength="8" required class="input" /></label>
      <p class="help">{{ t('auth.passwordHint') }}</p>
      <button type="submit" class="btn btn-primary w-full" :disabled="busy">{{ t('auth.setPassword') }}</button>
    </form>
    <RouterLink to="/login" class="link text-sm">{{ t('auth.signIn') }}</RouterLink>
  </div>
</template>
