<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { embedUrl, mapsConsent } from '@/lib/maps';

const props = defineProps({ project: { type: Object, required: true } });
const { t, locale } = useI18n();
const allowed = ref(mapsConsent.get());
const src = computed(() => embedUrl(props.project, locale.value));

function allow() {
  mapsConsent.set();
  allowed.value = true;
}
</script>

<template>
  <div class="relative aspect-[16/11] w-full border border-ink bg-sheet">
    <iframe
      v-if="allowed" :key="src" :src="src" :title="t('projects.mapTitle', { name: project.complexName })"
      class="absolute inset-0 size-full" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen
    />
    <div v-else class="drafting absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
      <span class="relative size-10" aria-hidden="true">
        <span class="absolute inset-x-0 top-0 mx-auto size-7 rotate-45 border-[3px] border-ink bg-mark" />
      </span>
      <p class="max-w-xs text-sm text-muted">{{ t('projects.consent') }}</p>
      <button type="button" class="btn btn-primary" @click="allow">{{ t('projects.showMap') }}</button>
    </div>
  </div>
</template>
