<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ComplexSearch from '@/components/ComplexSearch.vue';
import ScoreBreakdown from '@/components/ScoreBreakdown.vue';
import TierBadge from '@/components/TierBadge.vue';
import WarningTags from '@/components/WarningTags.vue';
import { errorMessage } from '@/i18n';
import { adminApi } from '@/services/api';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps({ id: { type: String, default: '' } });
const { t } = useI18n();
const router = useRouter();
const settings = useSettingsStore();

const form = reactive({
  city: '', neighborhood: '', askingPriceNis: '', rooms: '', currentSqm: '', expectedAddedSqm: 12, currentMonthlyRentNis: '',
  buildingYear: '', gush: '', helka: '', status: 'active', isAdjacentToActiveComplex: false, completionVerified: false,
  complexId: null, dueDiligenceNotes: { en: '', fr: '' },
});
const NUMBERS = [
  ['askingPriceNis', { min: 1, required: true }], ['currentMonthlyRentNis', { min: 0, required: true }],
  ['rooms', { min: 1, max: 20, step: 0.5, required: true }], ['currentSqm', { min: 10, step: 0.1, required: true }],
  ['expectedAddedSqm', { min: 0, step: 0.1 }], ['buildingYear', { min: 1850, max: 2100 }],
];
const complex = ref(null);
const preview = ref(null);
const error = ref('');
const details = ref({});
const busy = ref(false);
const loaded = ref(!props.id);

onMounted(async () => {
  settings.load().catch(() => {});
  if (!props.id) return;
  try {
    const res = await adminApi.getOpportunity(props.id);
    for (const key of Object.keys(form)) form[key] = res.opportunity[key] ?? form[key];
    complex.value = res.complex;
    loaded.value = true;
  } catch (err) {
    error.value = errorMessage(err);
  }
});

const canPreview = computed(() => form.city && ['askingPriceNis', 'rooms', 'currentSqm'].every((k) => form[k] > 0) && form.currentMonthlyRentNis !== '');
const needsCheck = computed(() => preview.value?.score.flags.includes('POSSIBLY_COMPLETED'));

let timer;
let latest = 0;
async function refreshPreview() {
  const ticket = ++latest;
  if (!canPreview.value) { preview.value = null; return; }
  try {
    // Notes do not affect the score, and half-written ones would fail validation.
    const res = await adminApi.previewScore({ ...form, dueDiligenceNotes: undefined });
    if (ticket !== latest) return;
    preview.value = res;
    details.value = {};
  } catch (err) {
    if (ticket !== latest) return;
    preview.value = null;
    details.value = err.details ?? {};
  }
}
watch(form, () => { clearTimeout(timer); timer = setTimeout(refreshPreview, 350); }, { deep: true });
onUnmounted(() => clearTimeout(timer));

function link(selected) {
  complex.value = selected;
  form.complexId = selected?.complexId ?? null;
  form.completionVerified = false;
  if (selected?.cityKey) form.city = selected.cityKey;
}

async function setDeposited(event) {
  error.value = '';
  const { checked } = event.target;
  try {
    complex.value = { ...complex.value, ...(await adminApi.setStatusOverride(form.complexId, checked ? 'deposited' : null)) };
    await refreshPreview();
  } catch (err) {
    event.target.checked = !checked;
    error.value = errorMessage(err);
  }
}

async function save() {
  busy.value = true;
  error.value = '';
  details.value = {};
  try {
    if (props.id) await adminApi.updateOpportunity(props.id, form);
    else await adminApi.createOpportunity(form);
    await router.push('/admin');
  } catch (err) {
    error.value = errorMessage(err);
    details.value = err.details ?? {};
  } finally {
    busy.value = false;
  }
}
const invalid = (key) => Boolean(details.value[key]);
</script>

<template>
  <div class="space-y-5">
    <RouterLink to="/admin" class="link inline-block font-mono text-xs uppercase tracking-[0.1em]">← {{ t('admin.title') }}</RouterLink>
    <h1 class="display text-5xl">{{ t(id ? 'admin.edit' : 'admin.new') }}</h1>
    <p v-if="!loaded" :class="error ? 'notice-error' : 'text-muted'">{{ error || t('app.loading') }}</p>

    <div v-else class="grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
      <form class="space-y-5" @submit.prevent="save">
        <section class="sheet space-y-4 p-4 sm:p-6">
          <h2 class="kicker !text-ink">{{ t('admin.form.complex') }}</h2>
          <template v-if="complex">
            <div class="flex items-start justify-between gap-4 border border-ink p-3 text-sm">
              <div>
                <p class="font-semibold"><bdi>{{ complex.complexName }}</bdi> · <bdi>{{ complex.city }}</bdi></p>
                <p class="text-muted">{{ complex.complexId }} · {{ t(`statuses.${complex.statutoryStatus}`) }} · {{ t(`tracks.${complex.track}`) }}</p>
                <a v-if="complex.mavatUrl" :href="complex.mavatUrl" target="_blank" rel="noopener noreferrer" class="link">{{ t('deal.openMavat') }} ↗</a>
              </div>
              <button type="button" class="btn" @click="link(null)">{{ t('admin.form.unlink') }}</button>
            </div>
            <div v-if="['in_planning', 'deposited'].includes(complex.statutoryStatus)">
              <label class="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" class="size-4 accent-brand" :checked="complex.statutoryStatus === 'deposited'" @change="setDeposited" />{{ t('admin.form.markDeposited') }}
              </label>
              <p class="help mt-1">{{ t('admin.form.depositedHelp') }}</p>
            </div>
          </template>
          <template v-else>
            <p class="text-sm text-muted">{{ t('admin.form.complexNone') }}</p>
            <ComplexSearch :city="form.city" @select="link" />
          </template>
          <p v-if="details.complexId" role="alert" class="notice-error">{{ details.complexId }}</p>
        </section>

        <section class="sheet p-4 sm:p-6">
          <h2 class="kicker !text-ink">{{ t('admin.form.property') }}</h2>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <label class="field">{{ t('admin.form.city') }}
              <select v-model="form.city" required class="input" :aria-invalid="invalid('city')">
                <option value="" disabled>{{ t('admin.form.chooseCity') }}</option>
                <option v-for="city in settings.cities" :key="city.key" :value="city.key">{{ city.name }}</option>
              </select>
            </label>
            <label class="field">{{ t('admin.form.neighborhood') }}<input v-model="form.neighborhood" maxlength="120" class="input" /></label>
            <label v-for="[key, attrs] in NUMBERS" :key="key" class="field">{{ t(`admin.form.${key}`) }}
              <input v-model.number="form[key]" type="number" v-bind="attrs" class="input" :aria-invalid="invalid(key)" />
              <span v-if="invalid(key)" class="text-xs text-tier-d">{{ t('admin.form.invalid') }}</span>
            </label>
            <label v-for="key in ['gush', 'helka']" :key="key" class="field">{{ t(`admin.form.${key}`) }}
              <input v-model.trim="form[key]" inputmode="numeric" pattern="\d{1,7}" class="input" :aria-invalid="invalid(key)" />
            </label>
            <label class="field">{{ t('admin.form.status') }}
              <select v-model="form.status" class="input">
                <option v-for="s in ['active', 'under_offer', 'archived']" :key="s" :value="s">{{ t(`admin.dealStatus.${s}`) }}</option>
              </select>
            </label>
            <label class="flex items-center gap-2 self-end pb-2 text-sm font-medium">
              <input v-model="form.isAdjacentToActiveComplex" type="checkbox" class="size-4 accent-brand" />{{ t('admin.form.isAdjacentToActiveComplex') }}
            </label>
          </div>
          <label v-for="[lang, key] in [['en', 'notesEn'], ['fr', 'notesFr']]" :key="lang" class="field mt-4">{{ t(`admin.form.${key}`) }}
            <textarea v-model="form.dueDiligenceNotes[lang]" rows="4" maxlength="10000" :lang="lang" class="input" :aria-invalid="invalid('dueDiligenceNotes')" />
          </label>
        </section>

        <div v-if="needsCheck" class="border-l-4 border-tier-d bg-tier-d/8 p-4">
          <p class="text-sm">{{ t('admin.form.completionHelp') }}</p>
          <label class="mt-2 flex items-center gap-2 text-sm font-semibold">
            <input v-model="form.completionVerified" type="checkbox" class="size-4 accent-brand" />{{ t('admin.form.completionVerified') }}
          </label>
        </div>
        <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
        <div class="flex justify-end gap-3">
          <RouterLink to="/admin" class="btn">{{ t('app.cancel') }}</RouterLink>
          <button type="submit" class="btn btn-primary" :disabled="busy">{{ t(id ? 'app.save' : 'admin.form.publish') }}</button>
        </div>
      </form>

      <aside class="border-2 border-ink lg:sticky lg:top-4" aria-live="polite">
        <div class="console space-y-4 p-5">
          <h2 class="kicker !text-mark">{{ t('admin.form.preview') }}</h2>
          <p v-if="!preview" class="text-sm text-paper/60">{{ t('admin.form.previewEmpty') }}</p>
          <template v-else>
            <p class="num text-6xl font-semibold text-mark" data-test="live-score">{{ preview.score.totalScore }}<span class="text-base text-paper/50"> /100</span></p>
            <TierBadge :tier="preview.score.tier" class="bg-sheet" />
            <p class="text-sm">{{ t('deal.timeToKeys') }}: <strong>{{ t('deal.years', { range: preview.score.estimatedYearsToKeys.label }) }}</strong></p>
            <p class="border-l-4 pl-2 font-mono text-xs uppercase tracking-[0.08em]" :class="preview.visibility === 'public' ? 'border-mark' : 'border-tier-d'">{{ t(`admin.visibility.${preview.visibility}`) }}</p>
          </template>
        </div>
        <div v-if="preview" class="space-y-4 bg-sheet p-5">
          <WarningTags :flags="preview.score.flags" />
          <ScoreBreakdown :breakdown="preview.score.breakdown" :total="preview.score.totalScore" />
        </div>
      </aside>
    </div>
  </div>
</template>
