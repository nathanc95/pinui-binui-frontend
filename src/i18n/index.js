import { createI18n } from 'vue-i18n';
import en from './en.json';
import fr from './fr.json';

const STORAGE_KEY = 'pinui_lang';
export const LANGUAGES = ['en', 'fr'];

function initialLocale() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (LANGUAGES.includes(saved)) return saved;
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export const i18n = createI18n({ legacy: false, locale: initialLocale(), fallbackLocale: 'en', messages: { en, fr } });

export function setLocale(locale) {
  i18n.global.locale.value = locale;
  localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale;
}
document.documentElement.lang = i18n.global.locale.value;

/** Message for an ApiError, in the current language. */
export function errorMessage(err) {
  const { t, te } = i18n.global;
  return te(`errors.${err.code}`) ? t(`errors.${err.code}`) : t('errors.generic');
}
