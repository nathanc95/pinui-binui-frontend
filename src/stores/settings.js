// Display currency plus the server-side configuration (FX rates, waiver version, cities).
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { i18n } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { investmentApi } from '@/services/api';

export const CURRENCIES = ['NIS', 'USD', 'EUR'];
const STORAGE_KEY = 'pinui_currency';

export const useSettingsStore = defineStore('settings', () => {
  const { locale } = i18n.global;
  const saved = localStorage.getItem(STORAGE_KEY);
  const currency = ref(CURRENCIES.includes(saved) ? saved : 'NIS');
  const config = ref(null);
  let loading;

  function load() {
    loading ??= investmentApi.config()
      .then((value) => { config.value = value; })
      .catch((err) => { loading = undefined; throw err; });
    return loading;
  }

  function setCurrency(value) {
    currency.value = value;
    localStorage.setItem(STORAGE_KEY, value);
  }

  const cities = computed(() => [...(config.value?.cities ?? [])]
    .map((c) => ({ key: c.key, name: c[locale.value] }))
    .sort((a, b) => a.name.localeCompare(b.name, locale.value)));

  const money = (nis) => (config.value && nis != null
    ? formatMoney(nis, { currency: currency.value, fx: config.value.fx, locale: locale.value })
    : '–');

  return { currency, config, cities, load, setCurrency, money };
});
