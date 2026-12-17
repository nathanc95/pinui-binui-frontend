<script setup>
import { useI18n } from 'vue-i18n';

// The same search on the big portals, criteria filled in. `sites` comes from the API.
defineProps({ sites: { type: Array, required: true } });
const { t, locale } = useI18n();
const NAMES = { yad2: 'Yad2', madlan: 'Madlan', onmap: 'OnMap' };
const inWords = (criteria) => new Intl.ListFormat(locale.value, { type: 'conjunction' }).format(criteria.map((c) => t(`search.criteria.${c}`)));
</script>

<template>
  <section class="border-2 border-ink bg-mark-soft" aria-labelledby="elsewhere">
    <div class="px-4 pb-3 pt-4 sm:px-5">
      <h2 id="elsewhere" class="display text-2xl">{{ t('search.elsewhere') }}</h2>
      <p class="mt-1 text-sm leading-relaxed">{{ t('search.elsewhereHelp') }}</p>
    </div>
    <ul class="grid border-t border-ink/25 sm:grid-cols-3 [&>li+li]:border-ink/25 max-sm:[&>li+li]:border-t sm:[&>li+li]:border-l">
      <li v-for="s in sites" :key="s.site" class="px-4 py-3 sm:px-5" :data-test="s.site">
        <a v-if="s.links.length === 1" :href="s.links[0].url" target="_blank" rel="noopener noreferrer" class="btn btn-primary w-full">{{ NAMES[s.site] }} ↗</a>
        <template v-else>
          <p class="font-semibold">{{ NAMES[s.site] }}</p>
          <ul v-if="s.links.length" class="mt-1 flex flex-wrap gap-x-3">
            <li v-for="l in s.links" :key="l.url"><a :href="l.url" target="_blank" rel="noopener noreferrer" class="link inline-block py-1.5 text-sm">{{ l.city[locale] }} ↗</a></li>
          </ul>
          <p v-else class="help mt-1">{{ t('search.needsCity') }}</p>
        </template>
        <p v-if="s.links.length && s.unsupported.length" class="help mt-1.5">{{ t('search.setThere', { criteria: inWords(s.unsupported) }) }}</p>
      </li>
    </ul>
  </section>
</template>
