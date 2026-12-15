import { createI18n } from 'vue-i18n';
import { initialLanguage } from '@/lib/language';
import en from './en.json';
import fr from './fr.json';

export const i18n = createI18n({ legacy: false, locale: initialLanguage(), fallbackLocale: 'en', messages: { en, fr } });

export function setLocale(locale) {
  i18n.global.locale.value = locale;
  document.documentElement.lang = locale;
}
document.documentElement.lang = i18n.global.locale.value;

/** Message for an ApiError, in the current language. */
export function errorMessage(err) {
  const { t, te } = i18n.global;
  return te(`errors.${err.code}`) ? t(`errors.${err.code}`) : t('errors.generic');
}
