<script setup>
import { useI18n } from 'vue-i18n';
import AppHeader from '@/components/AppHeader.vue';
import { useSettingsStore } from '@/stores/settings';

const { t } = useI18n();
const settings = useSettingsStore();
settings.load().catch(() => {}); // each view offers its own retry
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <AppHeader />
    <main class="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-8">
      <RouterView />
    </main>
    <footer class="console">
      <div class="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-8 md:grid-cols-[14rem_1fr]">
        <p class="display text-3xl text-mark">{{ t('app.name') }}</p>
        <div class="space-y-3">
          <p class="flex flex-wrap gap-x-6 gap-y-2"><RouterLink to="/cities" class="text-sm font-semibold text-mark underline underline-offset-4">{{ t('cities.title') }}</RouterLink><RouterLink to="/budget" class="text-sm font-semibold text-mark underline underline-offset-4">{{ t('budget.title') }}</RouterLink><RouterLink to="/costs" class="text-sm font-semibold text-mark underline underline-offset-4">{{ t('costs.link') }}</RouterLink></p>
          <p class="max-w-3xl text-sm leading-relaxed text-paper/75">{{ t('app.footer') }}</p>
          <p v-if="settings.config" class="font-mono text-xs text-paper/55">
            {{ t('app.fxNote', { date: settings.config.fx.asOf, usd: settings.config.fx.nisPerUsd, eur: settings.config.fx.nisPerEur }) }}
          </p>
        </div>
      </div>
    </footer>
  </div>
</template>
