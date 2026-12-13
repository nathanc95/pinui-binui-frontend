<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';

// The three steps to a full dossier, with the reader's current step highlighted.
defineProps({ membership: { type: String, required: true } });
defineEmits(['waiver', 'request']);
const { t } = useI18n();
const auth = useAuthStore();
const STEPS = ['signIn', 'waiver', 'member'];
const current = computed(() => {
  if (!auth.isSignedIn) return 0;
  if (!auth.hasAcceptedRiskWaiver) return 1;
  return auth.canOpenDossiers ? 3 : 2;
});
</script>

<template>
  <section class="console grid lg:grid-cols-[1fr_1.4fr]">
    <div class="border-b border-paper/15 p-6 sm:p-8 lg:border-b-0 lg:border-r">
      <p class="kicker !text-mark">{{ t('access.kicker') }}</p>
      <ol class="mt-5 space-y-3">
        <li v-for="(step, i) in STEPS" :key="step" class="flex items-center gap-3" :aria-current="i === current ? 'step' : undefined">
          <span
            class="num flex size-8 shrink-0 items-center justify-center border text-sm"
            :class="i < current ? 'border-mark bg-mark text-ink' : i === current ? 'border-mark text-mark' : 'border-paper/25 text-paper/40'"
          >{{ i < current ? '✓' : i + 1 }}</span>
          <span class="font-mono text-xs uppercase tracking-[0.1em]" :class="i === current ? 'text-paper' : 'text-paper/50'">{{ t(`access.steps.${step}`) }}</span>
        </li>
      </ol>
    </div>

    <div class="p-6 sm:p-8">
      <template v-if="current === 0">
        <h2 class="display text-3xl">{{ t('access.signInTitle') }}</h2>
        <p class="mt-3 max-w-xl text-sm leading-relaxed text-paper/75">{{ t('access.signInText') }}</p>
        <RouterLink :to="{ name: 'login', query: { redirect: $route.fullPath } }" class="btn mt-6 border-mark bg-mark text-ink hover:bg-paper">{{ t('access.signIn') }}</RouterLink>
      </template>
      <template v-else-if="current === 1">
        <h2 class="display text-3xl">{{ t('access.waiverTitle') }}</h2>
        <p class="mt-3 max-w-xl text-sm leading-relaxed text-paper/75">{{ t('access.waiverText') }}</p>
        <button type="button" class="btn mt-6 border-mark bg-mark text-ink hover:bg-paper" @click="$emit('waiver')">{{ t('access.waiverOpen') }}</button>
      </template>
      <template v-else-if="current === 2">
        <h2 class="display text-3xl">{{ t('access.memberTitle') }}</h2>
        <p class="mt-3 max-w-xl text-sm leading-relaxed text-paper/75">{{ t('access.memberText') }}</p>
        <p v-if="membership === 'sent'" role="status" class="mt-6 border-l-4 border-mark pl-3 text-sm">{{ t('access.memberRequested') }}</p>
        <template v-else>
          <p v-if="!['idle', 'busy'].includes(membership)" role="alert" class="mt-6 border-l-4 border-tier-d pl-3 text-sm">{{ membership }}</p>
          <button type="button" class="btn mt-6 border-mark bg-mark text-ink hover:bg-paper" :disabled="membership === 'busy'" @click="$emit('request')">{{ t('access.memberRequest') }}</button>
        </template>
      </template>
      <p v-else class="font-mono text-sm text-paper/60">{{ t('app.loading') }}</p>
    </div>
  </section>
</template>
