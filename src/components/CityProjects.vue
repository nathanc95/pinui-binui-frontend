<script setup>
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatNumber } from '@/lib/format';
import ProjectName from './ProjectName.vue';
import { investmentApi } from '@/services/api';

// Real complexes in the deal's city that are being built or have finished permitting.
const props = defineProps({ city: { type: String, required: true }, exclude: { type: String, default: '' } });
const { t, locale } = useI18n();
const items = ref(null);
const SHOWN = 4;

watch(() => props.city, async (city) => {
  items.value = null;
  try {
    const { items: found } = await investmentApi.projects({ city });
    // Projects already being built first: they are the closest picture of what comes next.
    items.value = found.filter((p) => p.complexId !== props.exclude)
      .sort((a, b) => (a.stage === 'execution' ? 0 : 1) - (b.stage === 'execution' ? 0 : 1));
  } catch {
    items.value = [];
  }
}, { immediate: true });
const n = (value) => (value == null ? '–' : formatNumber(value, locale.value));
</script>

<template>
  <div>
    <p v-if="!items" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>
    <p v-else-if="!items.length" class="text-sm text-muted">{{ t('projects.noneInCity') }}</p>
    <ul v-else class="grid gap-px border border-line bg-line sm:grid-cols-2">
      <li v-for="p in items.slice(0, SHOWN)" :key="p.complexId" class="bg-sheet">
        <RouterLink :to="{ name: 'projects', query: { complex: p.complexId, stage: p.stage } }" class="group flex h-full flex-col gap-3 p-4 hover:bg-mark-soft">
          <span class="kicker flex items-center gap-2">
            <span class="size-2.5" :class="p.stage === 'execution' ? 'bg-ink' : 'border-2 border-ink'" aria-hidden="true" />{{ t(`projects.stage.${p.stage}`) }}
          </span>
          <span class="text-lg font-semibold leading-snug"><ProjectName :project="p" /></span>
          <span class="mt-auto flex items-baseline justify-between gap-3">
            <span class="num text-sm">{{ n(p.existingUnits) }} → <strong>{{ n(p.proposedUnits) }}</strong> <span class="text-muted">{{ t('projects.apartments') }}</span></span>
            <span class="font-mono text-xs font-semibold uppercase group-hover:underline">{{ t('projects.onMap') }} →</span>
          </span>
        </RouterLink>
      </li>
    </ul>
    <RouterLink :to="{ name: 'projects', query: { city } }" class="link mt-4 inline-block font-mono text-xs uppercase tracking-[0.1em]">
      {{ t('projects.seeAllInCity', { count: items?.length ?? 0 }) }} →
    </RouterLink>
  </div>
</template>
