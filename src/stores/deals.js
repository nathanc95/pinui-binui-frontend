import { defineStore } from 'pinia';
import { reactive, ref } from 'vue';
import { investmentApi } from '@/services/api';

export const defaultFilters = () => ({ tiers: [], maxPrice: 1_500_000, city: '', minScore: 0 });

export const useDealsStore = defineStore('deals', () => {
  const filters = reactive(defaultFilters());
  const items = ref([]); // apartments for sale, entered by an admin
  const hasListings = ref(false);
  const planned = reactive({ items: [], total: 0, tierCounts: {} }); // official complexes, no price
  const loadingMore = ref(false);
  const status = ref('idle');
  let latest = 0;

  const criteria = () => ({ tier: filters.tiers.join(','), city: filters.city, minScore: filters.minScore });

  async function load() {
    const ticket = ++latest;
    status.value = 'loading';
    try {
      const [{ items: found }, complexes] = await Promise.all([
        investmentApi.list({ ...criteria(), maxPrice: filters.maxPrice }), investmentApi.complexes(criteria()),
      ]);
      if (ticket !== latest) return; // a newer filter change is already on its way
      items.value = found;
      hasListings.value ||= found.length > 0;
      Object.assign(planned, complexes);
      status.value = 'ready';
    } catch {
      if (ticket === latest) status.value = 'error';
    }
  }

  async function loadMore() {
    const ticket = latest;
    loadingMore.value = true;
    try {
      const { items: next } = await investmentApi.complexes({ ...criteria(), offset: planned.items.length });
      if (ticket === latest) planned.items.push(...next);
    } catch {
      if (ticket === latest) status.value = 'error';
    } finally {
      loadingMore.value = false;
    }
  }

  const reset = () => Object.assign(filters, defaultFilters());

  return { filters, items, hasListings, planned, status, loadingMore, load, loadMore, reset };
});
