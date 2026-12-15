<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { LANGUAGES, switchLanguage } from '@/lib/language';
import { useAuthStore } from '@/stores/auth';
import { CURRENCIES, useSettingsStore } from '@/stores/settings';

const { t, locale } = useI18n();
const auth = useAuthStore();
const settings = useSettingsStore();
const router = useRouter();
const wordmark = computed(() => {
  const name = t('app.name');
  const cut = name.lastIndexOf(' ');
  return cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name, ''];
});
const SYMBOLS = { NIS: '₪', USD: '$', EUR: '€' };

function signOut() {
  auth.signOut();
  router.push('/');
}
const toggle = (active) => ['min-w-8 px-2 py-1 transition-colors', active ? 'bg-mark text-ink' : 'text-paper/70 hover:text-paper'];
const navLink = 'font-mono text-xs font-semibold uppercase tracking-[0.12em] hover:bg-mark';
</script>

<template>
  <header>
    <div class="console">
      <div class="mx-auto flex max-w-7xl items-center gap-4 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] sm:px-8">
        <p class="mr-auto hidden truncate text-paper/60 sm:block">{{ t('app.tagline') }}</p>
        <div role="group" :aria-label="t('app.currency')" class="flex">
          <button
            v-for="c in CURRENCIES" :key="c" type="button" :aria-pressed="settings.currency === c" :aria-label="c"
            :class="toggle(settings.currency === c)" @click="settings.setCurrency(c)"
          >{{ SYMBOLS[c] }}</button>
        </div>
        <span class="h-4 w-px bg-paper/25" aria-hidden="true" />
        <div role="group" :aria-label="t('app.language')" class="flex">
          <button
            v-for="l in LANGUAGES" :key="l" type="button" :aria-pressed="locale === l" :lang="l"
            :class="toggle(locale === l)" @click="switchLanguage(l)"
          >{{ l }}</button>
        </div>
      </div>
    </div>

    <div class="border-b-2 border-rule">
      <div class="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:gap-6 sm:px-8">
        <RouterLink to="/" class="group mr-auto flex items-center gap-3">
          <img src="/favicon.svg?v=2" alt="" class="size-9" />
          <span class="leading-none">
            <span class="display block text-[1.7rem] group-hover:bg-mark">{{ wordmark[0] }}</span>
            <span class="kicker mt-1 block">{{ wordmark[1] }}</span>
          </span>
        </RouterLink>
        <nav class="flex items-center gap-3 sm:gap-5">
          <RouterLink to="/projects" :class="navLink" class="hidden sm:inline">{{ t('app.nav.projects') }}</RouterLink>
          <RouterLink to="/investments" :class="navLink">{{ t('app.nav.deals') }}</RouterLink>
          <RouterLink to="/cities" :class="navLink" class="hidden lg:inline">{{ t('app.nav.cities') }}</RouterLink>
          <RouterLink to="/budget" :class="navLink" class="hidden md:inline">{{ t('app.nav.budget') }}</RouterLink>
          <RouterLink to="/costs" :class="navLink" class="hidden sm:inline">{{ t('app.nav.costs') }}</RouterLink>
          <RouterLink v-if="auth.isAdmin" to="/admin" :class="navLink">{{ t('app.nav.admin') }}</RouterLink>
          <button v-if="auth.isSignedIn" type="button" :class="navLink" :title="auth.user.email" @click="signOut">{{ t('app.nav.signOut') }}</button>
          <RouterLink v-else to="/login" class="btn btn-primary !py-2 max-sm:!px-3">{{ t('app.nav.signIn') }}</RouterLink>
        </nav>
      </div>
    </div>
  </header>
</template>
