// French pages live under /fr, English ones at the root: search engines need one address per language.
// The choice made with the language buttons is kept in a cookie, because the server reads it as well: it
// sends visitors from France to the French pages unless they chose English.
export const LANGUAGES = ['en', 'fr'];
const COOKIE = 'pinui_lang';

const isFrenchPath = (path) => /^\/fr(\/|$)/.test(path);
const withoutLanguage = (path) => (isFrenchPath(path) ? path.slice(3) || '/' : path);
export const pathIn = (language, path) => (language === 'fr' ? `/fr${withoutLanguage(path)}` : withoutLanguage(path));

function remembered() {
  const saved = new RegExp(`(?:^|; )${COOKIE}=(\\w+)`).exec(document.cookie)?.[1] ?? localStorage.getItem(COOKIE);
  return LANGUAGES.includes(saved) ? saved : null;
}
export function rememberLanguage(language) {
  document.cookie = `${COOKIE}=${language}; path=/; max-age=31536000; samesite=lax`;
}

/** The address decides, then the visitor's choice, then the browser. */
export function initialLanguage() {
  if (isFrenchPath(location.pathname)) return 'fr';
  return remembered() ?? (navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en');
}

/** Opens the same page in the other language. */
export function switchLanguage(language) {
  rememberLanguage(language);
  location.assign(pathIn(language, location.pathname) + location.search + location.hash);
}
