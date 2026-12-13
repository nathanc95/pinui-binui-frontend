<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';

const props = defineProps({ dealId: { type: String, required: true } });
const { t, locale } = useI18n();
const SERVICES = ['due_diligence_pack', 'interim_property_management', 'partner_intro'];
const open = ref('');
const busy = ref(false);
const error = ref('');
const results = reactive({});
const form = reactive({ phone: '', message: '' });

function toggle(service) {
  open.value = open.value === service ? '' : service;
  error.value = '';
}

async function send(serviceType) {
  busy.value = true;
  error.value = '';
  try {
    const res = await investmentApi.requestDossier(props.dealId, { serviceType, locale: locale.value, ...form });
    results[serviceType] = res.alreadyRequested ? 'already' : 'sent';
    open.value = '';
    form.message = '';
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="grid border-y border-ink lg:grid-cols-3 lg:items-stretch [&>*+*]:border-line max-lg:[&>*+*]:border-t lg:[&>*+*]:border-l">
    <article v-for="(service, i) in SERVICES" :key="service" class="flex flex-col p-5" :class="{ 'bg-mark-soft': open === service }">
      <p class="num text-5xl font-semibold leading-none text-ink/15">0{{ i + 1 }}</p>
      <h3 class="mt-3 text-base font-semibold leading-snug">{{ t(`cta.${service}.title`) }}</h3>
      <p class="mt-2 flex-1 text-sm leading-relaxed text-muted">{{ t(`cta.${service}.text`) }}</p>
      <p v-if="results[service]" role="status" class="notice-ok mt-4">{{ t(`cta.${results[service]}`) }}</p>
      <template v-else>
        <button v-if="open !== service" type="button" class="btn mt-5 self-start" :aria-expanded="false" @click="toggle(service)">{{ t('cta.request') }} →</button>
        <form v-else class="mt-4 space-y-3" @submit.prevent="send(service)">
          <label class="field">{{ t('cta.phone') }}<input v-model="form.phone" type="tel" autocomplete="tel" maxlength="40" class="input" /></label>
          <label class="field">{{ t('cta.message') }}<textarea v-model="form.message" rows="3" maxlength="2000" class="input" /></label>
          <p class="help">{{ t('cta.consent') }}</p>
          <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
          <div class="flex gap-2">
            <button type="submit" class="btn btn-primary flex-1" :disabled="busy">{{ t('cta.send') }}</button>
            <button type="button" class="btn" :aria-expanded="true" @click="toggle(service)">{{ t('app.cancel') }}</button>
          </div>
        </form>
      </template>
    </article>
  </div>
</template>
