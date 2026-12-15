// The server-side configuration (exchange rates, waiver version, cities) and how prices are written.
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { i18n } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { investmentApi } from '@/services/api';


export const useSettingsStore = defineStore('settings', () => {
  const { locale } = i18n.global;
  const config = ref(null);
  let loading;

  function load() {
    loading ??= investmentApi.config()
      .then((value) => { config.value = value; })
      .catch((err) => { loading = undefined; throw err; });
    return loading;
  }

  const cities = computed(() => [...(config.value?.cities ?? [])]
    .map((c) => ({ key: c.key, name: c[locale.value] }))
    .sort((a, b) => a.name.localeCompare(b.name, locale.value)));

  const inCurrency = (nis, currency) => formatMoney(nis, { currency, fx: config.value.fx, locale: locale.value });
  /** Prices are in shekels. */
  const money = (nis) => (config.value && nis != null ? inCurrency(nis, 'NIS') : '–');
  /** The same amount in euros and dollars, such as "≈ €277,600 · $297,900". */
  const converted = (nis) => `≈ ${inCurrency(nis, 'EUR')} · ${inCurrency(nis, 'USD')}`;
  /** For amounts inside a sentence. */
  const moneyInAll = (nis) => (config.value && nis != null ? `${money(nis)} (${converted(nis)})` : '–');

  return { config, cities, load, money, converted, moneyInAll };
});
