<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AdminTabs from '@/components/AdminTabs.vue';
import { errorMessage } from '@/i18n';
import { formatDate } from '@/lib/format';
import { adminApi } from '@/services/api';

const { t, locale } = useI18n();
const investors = ref(null);
const leads = ref(null);
const error = ref('');
const busy = ref('');

onMounted(async () => {
  try {
    const [people, requests] = await Promise.all([adminApi.listInvestors(), adminApi.listLeads()]);
    investors.value = people.items;
    leads.value = requests.items;
  } catch (err) {
    error.value = errorMessage(err);
  }
});

async function toggle(person) {
  busy.value = person.email;
  error.value = '';
  try {
    Object.assign(person, await adminApi.setMembership(person.email, !person.isMember));
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = '';
  }
}
</script>

<template>
  <div class="space-y-5">
    <AdminTabs />
    <p v-if="error" role="alert" class="notice-error">{{ error }}</p>
    <p v-if="!investors && !error" class="text-muted">{{ t('app.loading') }}</p>
    <div v-if="investors" class="grid gap-5 lg:grid-cols-2 lg:items-start">
      <section class="sheet p-4">
        <h2 class="kicker !text-ink">{{ t('admin.people.leads') }}</h2>
        <p v-if="!leads.length" class="mt-2 text-sm text-muted">{{ t('admin.people.noLeads') }}</p>
        <ul class="divide-y divide-line">
          <li v-for="lead in leads" :key="lead.leadId" class="py-3 text-sm">
            <p class="font-semibold">{{ t(`admin.services.${lead.serviceType}`) }}</p>
            <p>{{ lead.name }} · <a :href="`mailto:${lead.email}`" class="link">{{ lead.email }}</a><template v-if="lead.phone"> · {{ lead.phone }}</template></p>
            <p v-if="lead.message" class="mt-1 whitespace-pre-line">{{ lead.message }}</p>
            <p class="help mt-1">
              {{ formatDate(lead.createdAt, locale) }} · {{ lead.locale.toUpperCase() }} ·
              <RouterLink v-if="lead.opportunityId" :to="{ name: 'admin-edit', params: { id: lead.opportunityId } }" class="link">{{ t('admin.columns.deal') }}</RouterLink>
              <RouterLink v-else :to="{ name: 'projects', query: { complex: lead.complexId } }" class="link"><bdi dir="auto">{{ lead.complexName }}</bdi> · {{ t('admin.people.project') }}</RouterLink>
            </p>
            <p v-if="lead.notification !== 'sent'" class="text-xs text-tier-d">{{ t('admin.people.emailFailed') }}</p>
          </li>
        </ul>
      </section>
      <section class="sheet p-4">
        <h2 class="kicker !text-ink">{{ t('admin.people.membership') }}</h2>
        <p v-if="!investors.length" class="mt-2 text-sm text-muted">{{ t('admin.people.none') }}</p>
        <ul class="divide-y divide-line">
          <li v-for="person in investors" :key="person.email" class="flex items-center justify-between gap-3 py-3 text-sm">
            <div class="min-w-0">
              <p class="truncate font-semibold">{{ person.name || person.email }}</p>
              <p class="truncate text-muted">{{ person.email }}</p>
              <p v-if="person.lastSeenAt" class="help">{{ t('admin.people.lastSeen') }}: {{ formatDate(person.lastSeenAt, locale) }}</p>
              <p v-if="person.isAdmin || person.isMember" class="text-xs font-semibold text-tier-a">{{ t(person.isAdmin ? 'admin.people.admin' : 'admin.people.member') }}</p>
            </div>
            <button v-if="!person.isAdmin" type="button" class="btn shrink-0" :disabled="busy === person.email" @click="toggle(person)">
              {{ t(person.isMember ? 'admin.people.revoke' : 'admin.people.grant') }}
            </button>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
