<script setup>
import { nextTick, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';

// What to do when the right apartment is not there yet: be told by email, or ask the team.
// `search` is the visitor's criteria as they appear in the address.
const props = defineProps({ search: { type: String, required: true } });
const { t, locale } = useI18n();
const MODES = ['alert', 'help'];
const TIMELINES = ['now', 'six_months', 'later'];

const mode = ref('alert');
const form = reactive({ email: useAuthStore().user?.email ?? '', phone: '', timeline: '', message: '' });
const busy = ref(false);
const error = ref('');
const done = reactive({ alert: '', help: '' }); // '', 'sent' or 'saved'
const emailField = ref(null);

// Other criteria are another search.
watch(() => props.search, () => {
  Object.assign(done, { alert: '', help: '' });
  error.value = '';
});

async function send() {
  const { search } = props;
  const asked = mode.value;
  busy.value = true;
  error.value = '';
  try {
    const { emailed } = asked === 'alert'
      ? await investmentApi.follow({ email: form.email, search, locale: locale.value })
      : await investmentApi.helpToFind({ ...form, search, locale: locale.value });
    if (search === props.search) done[asked] = emailed === false ? 'saved' : 'sent';
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
function choose(value) {
  mode.value = value;
  error.value = '';
}
async function focus() {
  choose('alert');
  await nextTick();
  emailField.value?.focus({ preventScroll: true });
}
defineExpose({ focus });
</script>

<template>
  <section class="scroll-mt-4 border-2 border-ink bg-sheet" :aria-label="t('search.next.title')">
    <div class="px-4 pt-4 sm:px-5">
      <h2 class="display text-2xl">{{ t('search.next.title') }}</h2>
      <div role="group" :aria-label="t('search.next.title')" class="mt-3 grid sm:inline-grid sm:grid-cols-2">
        <button
          v-for="m in MODES" :key="m" type="button" :aria-pressed="mode === m" :data-test="`mode-${m}`"
          class="min-h-11 border border-ink px-4 text-left text-sm font-semibold max-sm:[&+&]:border-t-0 sm:[&+&]:border-l-0"
          :class="mode === m ? 'bg-ink text-paper' : 'hover:bg-mark'" @click="choose(m)"
        >{{ t(`search.next.${m}.tab`) }}</button>
      </div>
    </div>

    <div class="space-y-3 p-4 sm:p-5">
      <template v-if="done[mode]">
        <p role="status" class="notice-ok">{{ t(`search.next.${mode}.${done[mode]}`) }}</p>
        <button v-if="mode === 'alert' && !done.help" type="button" class="link text-sm" @click="choose('help')">{{ t('search.next.alsoHelp') }} →</button>
        <button v-if="mode === 'help' && !done.alert" type="button" class="link text-sm" @click="choose('alert')">{{ t('search.next.alsoAlert') }} →</button>
      </template>
      <form v-else class="space-y-3" @submit.prevent="send">
        <p class="max-w-2xl text-sm leading-relaxed">{{ t(`search.next.${mode}.text`) }}</p>
        <div class="grid max-w-2xl gap-3" :class="mode === 'help' && 'sm:grid-cols-2'">
          <label class="field" :class="mode === 'alert' && 'max-w-md'">{{ t('auth.email') }}<input ref="emailField" v-model="form.email" type="email" required autocomplete="email" maxlength="254" class="input" /></label>
          <template v-if="mode === 'help'">
            <label class="field">{{ t('cta.phone') }}<input v-model="form.phone" type="tel" autocomplete="tel" maxlength="40" class="input" /></label>
            <label class="field sm:col-span-2">{{ t('search.next.help.message') }}<textarea v-model="form.message" rows="3" maxlength="2000" class="input" :placeholder="t('search.next.help.example')"></textarea></label>
            <label class="field">{{ t('search.next.help.when') }}
              <select v-model="form.timeline" class="input">
                <option value="">{{ t('search.next.help.notSure') }}</option>
                <option v-for="x in TIMELINES" :key="x" :value="x">{{ t(`search.next.help.timelines.${x}`) }}</option>
              </select>
            </label>
          </template>
        </div>
        <p class="help max-w-2xl">{{ t(`search.next.${mode}.consent`) }}</p>
        <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
        <button type="submit" class="btn btn-primary" :disabled="busy">{{ t(`search.next.${mode}.button`) }} →</button>
      </form>
    </div>
  </section>
</template>
