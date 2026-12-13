<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AdminTabs from '@/components/AdminTabs.vue';
import SyncPanel from '@/components/SyncPanel.vue';
import TierBadge from '@/components/TierBadge.vue';
import { errorMessage } from '@/i18n';
import { formatDate } from '@/lib/format';
import { adminApi } from '@/services/api';
import { useSettingsStore } from '@/stores/settings';

const { t, locale } = useI18n();
const settings = useSettingsStore();
const items = ref(null);
const error = ref('');
const confirming = ref('');

async function load() {
  try {
    items.value = (await adminApi.listOpportunities()).items;
  } catch (err) {
    error.value = errorMessage(err);
  }
}
onMounted(load);

async function archive(deal) {
  if (confirming.value !== deal.opportunityId) {
    confirming.value = deal.opportunityId;
    return;
  }
  confirming.value = '';
  error.value = '';
  try {
    await adminApi.archiveOpportunity(deal.opportunityId);
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}
</script>

<template>
  <div class="space-y-5">
    <AdminTabs />
    <SyncPanel />
    <div class="flex justify-end"><RouterLink to="/admin/deals/new" class="btn btn-primary">{{ t('admin.new') }}</RouterLink></div>
    <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
    <p v-if="!items && !error" class="text-muted">{{ t('app.loading') }}</p>
    <p v-else-if="items && !items.length" class="card p-6 text-center text-muted">{{ t('admin.empty') }}</p>
    <div v-else-if="items" class="overflow-x-auto border-t-2 border-rule bg-sheet">
      <table class="w-full min-w-[52rem] text-left text-sm">
        <thead class="border-b border-ink">
          <tr>
            <th v-for="c in ['deal', 'price', 'score', 'status', 'visibility', 'updated']" :key="c" scope="col" class="kicker px-4 py-3">{{ t(`admin.columns.${c}`) }}</th>
            <th />
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="deal in items" :key="deal.opportunityId">
            <td class="px-4 py-3">
              <RouterLink :to="{ name: 'admin-edit', params: { id: deal.opportunityId } }" class="link">{{ deal.cityName[locale] }}</RouterLink>
              <span class="block text-xs text-muted">{{ deal.neighborhood }}</span>
            </td>
            <td class="num px-4 py-3">{{ settings.money(deal.askingPriceNis) }}</td>
            <td class="whitespace-nowrap px-4 py-3"><TierBadge :tier="deal.score.tier" compact /> <strong class="num ml-2 text-base">{{ deal.score.totalScore }}</strong></td>
            <td class="px-4 py-3">{{ t(`admin.dealStatus.${deal.status}`) }}</td>
            <td class="px-4 py-3" :class="{ 'text-tier-d': !['public', 'archived'].includes(deal.visibility) }">{{ t(`admin.visibility.${deal.visibility}`) }}</td>
            <td class="px-4 py-3 text-muted">{{ formatDate(deal.updatedAt, locale) }}</td>
            <td class="px-4 py-3 text-right">
              <button v-if="deal.status !== 'archived'" type="button" class="font-medium text-tier-d hover:underline" @click="archive(deal)">
                {{ t(confirming === deal.opportunityId ? 'admin.archiveConfirm' : 'admin.archive') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
