<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AccessGate from '@/components/AccessGate.vue';
import CityProjects from '@/components/CityProjects.vue';
import DossierCtas from '@/components/DossierCtas.vue';
import FileSection from '@/components/FileSection.vue';
import InvestorCalculator from '@/components/InvestorCalculator.vue';
import PermitProgress from '@/components/PermitProgress.vue';
import PriceTag from '@/components/PriceTag.vue';
import ProjectLinks from '@/components/ProjectLinks.vue';
import ProjectMap from '@/components/ProjectMap.vue';
import RiskBanner from '@/components/RiskBanner.vue';
import RiskWaiverModal from '@/components/RiskWaiverModal.vue';
import ScoreBreakdown from '@/components/ScoreBreakdown.vue';
import ScoreGauge from '@/components/ScoreGauge.vue';
import TierBadge from '@/components/TierBadge.vue';
import WarningTags from '@/components/WarningTags.vue';
import YearsBar from '@/components/YearsBar.vue';
import { errorMessage } from '@/i18n';
import { formatDate, formatNumber } from '@/lib/format';
import { investmentApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps({ id: { type: String, required: true } });
const { t, locale } = useI18n();
const auth = useAuthStore();
const settings = useSettingsStore();

const preview = ref(null);
const dossier = ref(null);
const error = ref(null);
const showWaiver = ref(false);
const membership = ref('idle');
const deal = computed(() => dossier.value ?? preview.value);
const fileNo = computed(() => deal.value.opportunityId.slice(0, 8).toUpperCase());
const thisYear = new Date().getFullYear();

async function load() {
  const { id } = props;
  error.value = null;
  dossier.value = null;
  try {
    settings.load().catch(() => {});
    if (preview.value?.opportunityId !== id) {
      preview.value = null;
      const found = await investmentApi.preview(id);
      if (id !== props.id) return;
      preview.value = found;
    }
    if (!auth.isSignedIn) return;
    if (!auth.hasAcceptedRiskWaiver) {
      showWaiver.value = true;
      return;
    }
    if (!auth.canOpenDossiers) return;
    const full = await investmentApi.dossier(id);
    if (id === props.id) dossier.value = full;
  } catch (err) {
    if (id !== props.id) return;
    // The server is the authority: follow it if our copy of the access flags is stale.
    if (err.code === 'WAIVER_REQUIRED') showWaiver.value = true;
    else if (!['UNAUTHENTICATED', 'MEMBERSHIP_REQUIRED'].includes(err.code)) error.value = err;
  }
}
watch(() => [props.id, auth.isSignedIn], load, { immediate: true });

function accepted() {
  showWaiver.value = false;
  load();
}

async function requestMembership() {
  membership.value = 'busy';
  try {
    await investmentApi.requestDossier(props.id, { serviceType: 'membership_access', locale: locale.value });
    membership.value = 'sent';
  } catch (err) {
    membership.value = errorMessage(err);
  }
}

const facts = computed(() => {
  const d = dossier.value;
  const sqm = (n) => t('deal.sqm', { n: formatNumber(n, locale.value) });
  return [
    ['neighborhood', d.neighborhood], ['rooms', formatNumber(d.rooms, locale.value)],
    ['currentSqm', sqm(d.currentSqm)], ['addedSqm', sqm(d.expectedAddedSqm)],
    ['rent', settings.moneyInAll(d.currentMonthlyRentNis)], ['buildingYear', d.buildingYear],
    ['gush', d.gush], ['helka', d.helka],
  ];
});
const complexFacts = computed(() => {
  const c = dossier.value.complex;
  const date = (iso) => iso && formatDate(iso, locale.value);
  return [
    ['complexName', c.complexName], ['complexId', c.complexId],
    ['status', t(`statuses.${c.statutoryStatus}`)], ['track', t(`tracks.${c.track}`)],
    ['plan', c.tabaPlanNumber], ['declared', c.declarationYear],
    ['existingUnits', c.existingUnits], ['proposedUnits', c.proposedUnits], ['permitsIssued', c.permitsIssuedUnits],
    ['statusChanged', date(c.statusChangedAt)], ['synced', date(c.lastSyncedAt)],
  ];
});
</script>

<template>
  <div class="space-y-10">
    <RouterLink to="/investments" class="link inline-block font-mono text-xs uppercase tracking-[0.1em]">← {{ t('app.back') }}</RouterLink>

    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ error.status === 404 ? t('deal.notFound') : errorMessage(error) }}</p>
      <button v-if="error.status !== 404" type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!deal" class="font-mono text-sm text-muted">{{ t('app.loading') }}</p>

    <template v-else>
      <header class="drafting -mx-4 -mt-6 border-b-2 border-rule px-4 pb-0 pt-6 sm:-mx-8 sm:px-8">
        <div class="flex flex-wrap items-start justify-between gap-6">
          <div class="min-w-0">
            <p class="kicker">{{ t('deal.fileNo', { id: fileNo }) }}<template v-if="deal.status === 'under_offer'"> · <span class="bg-mark px-1 text-ink">{{ t('deal.underOffer') }}</span></template></p>
            <h1 class="display mt-3 text-[2.6rem] break-words sm:text-7xl">{{ t('deal.cityDeal', { city: deal.cityName[locale] }) }}</h1>
          </div>
          <TierBadge :tier="deal.tier" stamp class="mt-2 bg-paper/80" />
        </div>

        <dl class="mt-8 grid border-t border-ink sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_0.7fr_1fr] [&>div]:border-line [&>div]:py-4 max-lg:[&>div]:border-b sm:[&>div]:pr-5 lg:[&>div+div]:border-l lg:[&>div+div]:pl-5">
          <div>
            <dt class="kicker">{{ t('deal.price') }}</dt>
            <dd class="mt-2 text-3xl font-semibold"><PriceTag :nis="deal.price.nis" /></dd>
          </div>
          <div>
            <dt class="kicker">{{ t('deal.score') }}</dt>
            <dd class="mt-2"><span class="num text-3xl font-semibold">{{ deal.totalScore }}</span><span class="num text-sm text-muted"> /100</span></dd>
            <dd class="mt-2"><ScoreGauge :score="deal.totalScore" :tier="deal.tier" scale /></dd>
          </div>
          <div>
            <dt class="kicker">{{ t('deal.timeToKeys') }}</dt>
            <dd class="num mt-2 text-3xl font-semibold">{{ t('deal.years', { range: deal.estimatedYearsToKeys.label }) }}</dd>
            <dd class="mt-2"><YearsBar :range="deal.estimatedYearsToKeys" axis :start-year="thisYear" /></dd>
          </div>
          <div :title="t('deal.multiplierHelp')">
            <dt class="kicker">{{ t('list.columns.multiplier') }}</dt>
            <dd class="num mt-2 text-3xl font-semibold">{{ deal.multiplier == null ? '–' : `×${formatNumber(deal.multiplier, locale)}` }}</dd>
          </div>
          <div>
            <dt class="kicker">{{ t('deal.permits') }}</dt>
            <dd class="num mt-2 text-3xl font-semibold">{{ deal.permitPercent == null ? '–' : `${deal.permitPercent}%` }}</dd>
            <dd class="mt-3"><PermitProgress :percent="deal.permitPercent" bare /></dd>
          </div>
        </dl>
      </header>

      <div class="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <WarningTags v-if="deal.flags.length" :flags="deal.flags" detailed />
        <RiskBanner :class="{ 'lg:col-span-2': !deal.flags.length }" />
      </div>

      <template v-if="!dossier">
        <AccessGate :membership="membership" @waiver="showWaiver = true" @request="requestMembership" />
        <FileSection n="→" :title="t('deal.sections.realProjects')" :intro="t('projects.inCityIntro', { city: deal.cityName[locale] })">
          <CityProjects :city="deal.city" />
        </FileSection>
      </template>

      <template v-else>
        <FileSection n="01" :title="t('deal.sections.property')">
          <dl class="grid gap-x-8 sm:grid-cols-2">
            <div v-for="[key, value] in facts" :key="key" class="leader border-b border-line py-2.5 text-sm">
              <dt class="text-muted">{{ t(`deal.${key}`) }}</dt><dd class="num font-semibold"><bdi>{{ value || '–' }}</bdi></dd>
            </div>
          </dl>
          <p class="help mt-3">{{ t('deal.addedHelp') }}</p>
          <div v-if="dossier.dueDiligenceNotes[locale]" class="mt-6 border-l-4 border-mark bg-sheet px-5 py-4">
            <h3 class="kicker !text-ink">{{ t('deal.notes') }}</h3>
            <p class="mt-2 whitespace-pre-line text-sm leading-relaxed">{{ dossier.dueDiligenceNotes[locale] }}</p>
          </div>
        </FileSection>

        <FileSection n="02" :title="t('deal.sections.complex')" :intro="t('deal.complex')">
          <p v-if="!dossier.complex" class="border-l-4 border-tier-d pl-4 text-sm">{{ t('deal.noComplex') }}</p>
          <template v-else>
            <dl class="grid gap-x-8 sm:grid-cols-2">
              <div v-for="[key, value] in complexFacts" :key="key" class="leader border-b border-line py-2.5 text-sm">
                <dt class="text-muted">{{ t(`deal.${key}`) }}</dt><dd class="num text-right font-semibold"><bdi>{{ value ?? '–' }}</bdi></dd>
              </div>
            </dl>
            <div class="mt-6 grid gap-5 xl:grid-cols-[1.2fr_1fr] xl:items-start">
              <div>
                <ProjectMap :project="dossier.complex" />
                <p class="help mt-2">{{ t('projects.placement') }}</p>
              </div>
              <ProjectLinks :project="dossier.complex" />
            </div>
          </template>
        </FileSection>

        <FileSection n="03" :title="t('deal.sections.realProjects')" :intro="t('projects.inCityIntro', { city: deal.cityName[locale] })">
          <CityProjects :city="deal.city" :exclude="dossier.complexId ?? ''" />
        </FileSection>

        <FileSection n="04" :title="t('deal.sections.score')" :intro="t('breakdown.intro')">
          <ScoreBreakdown :breakdown="dossier.breakdown" :total="dossier.totalScore" bare class="max-w-3xl" />
        </FileSection>

        <FileSection n="05" :title="t('deal.sections.simulator')" :intro="t('calc.intro')">
          <InvestorCalculator :key="dossier.opportunityId" :deal="dossier" />
        </FileSection>

        <FileSection n="06" :title="t('deal.sections.next')" :intro="t('cta.title')">
          <DossierCtas :key="dossier.opportunityId" :deal-id="dossier.opportunityId" />
        </FileSection>
      </template>
    </template>

    <RiskWaiverModal v-if="showWaiver" @accepted="accepted" @close="showWaiver = false" />
  </div>
</template>
