import { defineStore } from 'pinia';
import { reactive, ref } from 'vue';
import { investmentApi } from '@/services/api';

export const defaultFilters = () => ({ tiers: [], maxPrice: 1_500_000, city: '', minScore: 0 });

export const useDealsStore = defineStore('deals', () => {
  const filters = reactive(defaultFilters());
  const items = ref([]);
  const status = ref('idle');
  let latest = 0;

  async function load() {
    const ticket = ++latest;
    status.value = 'loading';
    try {
      const { items: found } = await investmentApi.list({
        tier: filters.tiers.join(','), maxPrice: filters.maxPrice, city: filters.city, minScore: filters.minScore,
      });
      if (ticket !== latest) return; // a newer filter change is already on its way
      items.value = found;
      status.value = 'ready';
    } catch {
      if (ticket === latest) status.value = 'error';
    }
  }

  const reset = () => Object.assign(filters, defaultFilters());

  return { filters, items, status, load, reset };
});
