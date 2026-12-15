const LOCALES = { en: 'en-US', fr: 'fr-FR' };

export function convertNis(nis, currency, fx) {
  if (currency === 'USD') return nis / fx.nisPerUsd;
  if (currency === 'EUR') return nis / fx.nisPerEur;
  return nis;
}

export function formatMoney(nis, { currency, fx, locale }) {
  return new Intl.NumberFormat(LOCALES[locale], {
    style: 'currency',
    currency: currency === 'NIS' ? 'ILS' : currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  }).format(convertNis(nis, currency, fx));
}

export const formatPercent = (ratio, locale, digits = 1) =>
  new Intl.NumberFormat(LOCALES[locale], { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(ratio);

export const formatNumber = (n, locale, digits = 1) =>
  new Intl.NumberFormat(LOCALES[locale], { maximumFractionDigits: digits }).format(n);

export const formatDate = (iso, locale) =>
  new Intl.DateTimeFormat(LOCALES[locale], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/** A calendar day, such as "February 10, 2027". */
export const formatDay = (isoDay, locale) =>
  new Intl.DateTimeFormat(LOCALES[locale], { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(isoDay));

/** Whole months, such as "April – June 2026". */
export const formatPeriod = (from, to, locale) =>
  new Intl.DateTimeFormat(LOCALES[locale], { month: 'long', year: 'numeric', timeZone: 'UTC' }).formatRange(new Date(from), new Date(to));
