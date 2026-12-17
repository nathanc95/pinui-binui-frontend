<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import CityPriceGuide from '@/components/CityPriceGuide.vue';
import DeveloperGuide from '@/components/DeveloperGuide.vue';
import FollowBox from '@/components/FollowBox.vue';
import ProjectContact from '@/components/ProjectContact.vue';
import ProjectName from '@/components/ProjectName.vue';
import ProjectLinks from '@/components/ProjectLinks.vue';
import ProjectMap from '@/components/ProjectMap.vue';
import { errorMessage } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { investmentApi } from '@/services/api';

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const STAGES = ['execution', 'post_permit'];

// Filters and the selected project live in the address, so a project can be linked to and shared.
const stage = computed(() => (STAGES.includes(route.query.stage) ? route.query.stage : 'execution'));
const city = computed(() => route.query.city || '');
const selectedId = computed(() => route.query.complex || '');

const data = ref(null);
const error = ref('');
const panel = ref(null);
const cities = ref([]);

const setQuery = (changes) => router.replace({ query: { ...route.query, ...changes } });

async function load() {
  error.value = '';
  try {
    const wanted = selectedId.value;
    const res = await investmentApi.projects({ stage: stage.value, city: city.value });
    // A link to a project from another stage or city switches the filters to it.
    if (wanted && !res.items.some((p) => p.complexId === wanted)) {
      const one = await investmentApi.project(wanted).catch(() => null);
      if (one && (one.stage !== stage.value || (city.value && one.cityKey !== city.value))) {
        setQuery({ stage: one.stage, city: '' });
        return;
      }
    }
    data.value = res;
    if (!city.value) {
      const seen = new Map(res.items.map((p) => [p.cityKey ?? p.city, p.cityName]));
      cities.value = [...seen].sort((a, b) => a[1][locale.value].localeCompare(b[1][locale.value], locale.value));
    }
  } catch (err) {
    error.value = errorMessage(err);
  }
}
watch([stage, city], load, { immediate: true });

const selected = computed(() => data.value?.items.find((p) => p.complexId === selectedId.value) ?? data.value?.items[0] ?? null);

async function choose(project) {
  await setQuery({ complex: project.complexId });
  if (window.matchMedia('(max-width: 63.99rem)').matches) {
    await nextTick();
    panel.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

const n = (value) => (value == null ? '–' : formatNumber(value, locale.value));
const multiplier = (p) => (p.existingUnits && p.proposedUnits ? `×${formatNumber(Math.round((p.proposedUnits / p.existingUnits) * 10) / 10, locale.value)}` : '–');
</script>

<template>
  <div class="space-y-8">
    <section class="drafting -mx-4 grid gap-8 border-b border-line px-4 pb-8 pt-4 sm:-mx-8 sm:px-8 lg:grid-cols-[1fr_22rem] lg:items-end">
      <div>
        <p class="kicker">{{ t('projects.kicker') }}</p>
        <h1 class="display mt-3 max-w-4xl break-words text-[2.6rem] sm:text-7xl">{{ t('projects.title') }}</h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">{{ t('projects.lede') }}</p>
        <p class="mt-5 flex flex-wrap gap-3"><RouterLink to="/search" class="btn btn-primary">{{ t('search.link') }} →</RouterLink><RouterLink to="/budget" class="btn">{{ t('budget.link') }} →</RouterLink></p>
      </div>
      <dl v-if="data" class="grid grid-cols-2 border-t-2 border-rule">
        <div v-for="s in STAGES" :key="s" class="pt-3 [&+&]:border-l [&+&]:border-line [&+&]:pl-4">
          <dt class="kicker">{{ t(`projects.stage.${s}`) }}</dt>
          <dd class="num mt-1 text-5xl font-semibold">{{ data.counts[s] }}</dd>
        </div>
      </dl>
    </section>

    <form class="grid border-y-2 border-rule sm:grid-cols-[auto_1fr] [&>*]:px-4 [&>*]:py-3 max-sm:[&>*+*]:border-t sm:[&>*+*]:border-l [&>*]:border-line" @submit.prevent>
      <fieldset>
        <legend class="field">{{ t('projects.stageLabel') }}</legend>
        <div class="mt-1.5 flex flex-wrap">
          <button
            v-for="s in STAGES" :key="s" type="button" :aria-pressed="stage === s"
            class="border border-ink px-3 py-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] [&+&]:border-l-0"
            :class="stage === s ? 'bg-ink text-paper' : 'hover:bg-mark'"
            @click="setQuery({ stage: s, city: '', complex: undefined })"
          >{{ t(`projects.stage.${s}`) }}<span v-if="data" class="ml-2 opacity-60">{{ data.counts[s] }}</span></button>
        </div>
      </fieldset>
      <label class="field max-w-sm">{{ t('filters.city') }}
        <select class="input" :value="city" @change="setQuery({ city: $event.target.value, complex: undefined })">
          <option value="">{{ t('filters.allCities') }}</option>
          <option v-for="[key, name] in cities" :key="key" :value="key">{{ name[locale] }}</option>
        </select>
      </label>
    </form>
    <p class="max-w-3xl text-sm text-muted">{{ t(`projects.stageHelp.${stage}`) }}</p>

    <div v-if="error" role="alert" class="border border-ink p-8 text-center">
      <p>{{ error }}</p>
      <button type="button" class="btn mt-4" @click="load">{{ t('app.retry') }}</button>
    </div>
    <p v-else-if="!data" class="py-10 text-center font-mono text-sm text-muted">{{ t('app.loading') }}</p>
    <p v-else-if="!data.items.length" class="border-b border-line py-12 text-center text-muted">{{ t('projects.empty') }}</p>

    <div v-else class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
      <section :aria-label="t('projects.listLabel')">
        <p class="kicker border-b-2 border-rule pb-2">{{ t('projects.count', data.total) }}</p>
        <ol class="lg:max-h-[46rem] lg:overflow-y-auto">
          <li v-for="p in data.items" :key="p.complexId">
            <button
              type="button" :aria-current="selected?.complexId === p.complexId ? 'true' : undefined"
              class="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 border-b border-line border-l-4 px-3 py-3 text-left transition-colors hover:bg-mark-soft"
              :class="selected?.complexId === p.complexId ? 'border-l-ink bg-mark-soft' : 'border-l-transparent bg-sheet'"
              @click="choose(p)"
            >
              <span class="min-w-0">
                <span class="block font-semibold"><ProjectName :project="p" truncate /></span>
                <span class="kicker mt-0.5 block">{{ p.cityName[locale] }}</span>
              </span>
              <span class="num text-right text-sm">{{ n(p.existingUnits) }} → <strong>{{ n(p.proposedUnits) }}</strong></span>
            </button>
          </li>
        </ol>
      </section>

      <article v-if="selected" ref="panel" class="scroll-mt-4 space-y-5">
        <header>
          <p class="kicker">
            <span class="inline-block size-2.5 align-middle" :class="selected.stage === 'execution' ? 'bg-ink' : 'border-2 border-ink'" aria-hidden="true" />
            {{ t(`projects.stage.${selected.stage}`) }} · {{ t('projects.complexNo', { id: selected.complexId }) }}
          </p>
          <h2 class="mt-2 text-3xl font-bold leading-tight"><ProjectName :project="selected" /></h2>
          <p class="display mt-1 text-2xl text-muted">{{ selected.cityName[locale] }}</p>
        </header>

        <ProjectMap :project="selected" />
        <p class="help">{{ t('projects.placement') }}</p>

        <dl class="grid grid-cols-2 border-t border-ink sm:grid-cols-4 [&>div]:border-b [&>div]:border-line [&>div]:py-3 [&>div:not(:first-child)]:pl-3 sm:[&>div+div]:border-l">
          <div><dt class="kicker">{{ t('projects.facts.units') }}</dt><dd class="num mt-1 text-lg font-semibold">{{ n(selected.existingUnits) }} → {{ n(selected.proposedUnits) }}</dd></div>
          <div><dt class="kicker">{{ t('list.columns.multiplier') }}</dt><dd class="num mt-1 text-lg font-semibold">{{ multiplier(selected) }}</dd></div>
          <div><dt class="kicker">{{ t('projects.facts.permits') }}</dt><dd class="num mt-1 text-lg font-semibold">{{ n(selected.permitsIssuedUnits) }}</dd></div>
          <div><dt class="kicker">{{ t('projects.facts.years') }}</dt><dd class="num mt-1 text-lg font-semibold">{{ selected.declarationYear ?? '?' }} → {{ selected.planApprovalYear ?? '?' }}</dd></div>
        </dl>
        <p class="help -mt-3">{{ t('projects.facts.yearsHelp') }} · {{ t('deal.plan') }}: <bdi class="num">{{ selected.tabaPlanNumber || '–' }}</bdi> · {{ t(`tracks.${selected.track}`) }}</p>

        <ProjectContact :project="selected" />
        <FollowBox :project="selected" />
        <ProjectLinks :project="selected" />
        <CityPriceGuide :city="selected.cityKey ?? ''" />
        <DeveloperGuide :project="selected" />
      </article>
    </div>
  </div>
</template>
