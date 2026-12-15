// Anonymous page counts for the admin's statistics. Nothing is stored in the browser and no identifier is sent.
import { investmentApi } from '@/services/api';

const arrived = () => {
  if (performance.getEntriesByType?.('navigation')[0]?.type === 'reload') return false;
  try {
    return new URL(document.referrer).host !== location.host;
  } catch {
    return true; // no referrer: typed, bookmarked or opened from an email
  }
};

let first = true;
export function countVisit({ name, params }, locale) {
  const landing = first && arrived();
  first = false;
  investmentApi.visit({
    page: name,
    locale,
    ...(name === 'complex' && { complexId: params.id }),
    ...(landing && {
      landing, country: document.documentElement.dataset.country, referrer: document.referrer && new URL(document.referrer).hostname,
    }),
  }).catch(() => {}); // statistics never disturb the visitor
}
