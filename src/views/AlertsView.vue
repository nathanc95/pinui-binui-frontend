<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import ProjectName from '@/components/ProjectName.vue';
import { errorMessage } from '@/i18n';
import { investmentApi } from '@/services/api';

// Opened from an email. The code after the # is the key to this page.
const { t, locale } = useI18n();
const route = useRoute();
const code = computed(() => route.hash.slice(1));
const data = ref(null);
const error = ref('');
const busy = ref(false);

async function run(call) {
  busy.value = true;
  error.value = '';
  try {
    data.value = await call();
  } catch (err) {
    error.value = err.code === 'LINK_EXPIRED' ? t('alerts.expired') : errorMessage(err);
  } finally {
    busy.value = false;
  }
}
watch(code, () => {
  data.value = null;
  run(() => investmentApi.alerts(code.value));
}, { immediate: true });
const confirm = () => run(() => investmentApi.confirmAlerts(code.value));
const stop = (key) => run(() => investmentApi.stopAlert(code.value, key));
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6 pt-4">
    <h1 class="display text-5xl">{{ t('alerts.title') }}</h1>
    <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
    <p v-if="!data && !error" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>

    <template v-if="data?.follows.length">
      <div v-if="!data.confirmed" class="space-y-4 border-2 border-ink bg-mark-soft p-5">
        <p>{{ t('alerts.confirmText', { email: data.email }) }}</p>
        <button type="button" class="btn btn-primary" :disabled="busy" @click="confirm">{{ t('alerts.confirm') }}</button>
      </div>
      <p v-else role="status" class="notice-ok">{{ t('alerts.active', { email: data.email }) }}</p>

      <ul class="divide-y divide-line border border-line bg-sheet">
        <li v-for="f in data.follows" :key="f.key" class="flex items-center justify-between gap-4 p-4">
          <div class="min-w-0">
            <RouterLink v-if="f.project" :to="{ name: 'complex', params: { id: f.project.complexId } }" class="font-semibold hover:underline">
              <ProjectName :project="f.project" />
            </RouterLink>
            <RouterLink v-else-if="f.search" :to="`/search?${f.search}`" class="font-semibold hover:underline">{{ t('alerts.apartments', { criteria: f.words[locale] }) }}</RouterLink>
            <RouterLink v-else :to="{ name: 'city', params: { id: f.city } }" class="font-semibold hover:underline">{{ t('alerts.allOf', { city: f.cityName[locale] }) }}</RouterLink>
            <p v-if="f.project" class="kicker mt-0.5">{{ f.project.cityName[locale] }}</p>
          </div>
          <button type="button" class="btn shrink-0" :disabled="busy" @click="stop(f.key)">{{ t('alerts.stop') }}</button>
        </li>
      </ul>
      <button type="button" class="link text-sm" :disabled="busy" @click="stop('all')">{{ t('alerts.stopAll') }}</button>
    </template>
    <p v-else-if="data" role="status" class="notice-ok">{{ t('alerts.none') }}</p>
    <p v-if="error || data"><RouterLink to="/projects" class="btn">{{ t('list.seeProjects') }} →</RouterLink></p>
  </div>
</template>
