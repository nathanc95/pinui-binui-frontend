// Google Maps for a renewal complex. The dataset has no coordinates, so Google places the
// complex from its name and city; the official boundary is on GovMap (project.mapUrl).
const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export const mapQuery = (project) => [project.complexName, project.city, 'ישראל'].filter(Boolean).join(', ');

/** With a key, the official Maps Embed API; without one, Google's plain embed (fine for local use). */
export function embedUrl(project, locale = 'en') {
  const q = encodeURIComponent(mapQuery(project));
  return KEY
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(KEY)}&q=${q}&zoom=16&language=${locale}`
    : `https://maps.google.com/maps?q=${q}&z=16&hl=${locale}&output=embed`;
}

export const openUrl = (project) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery(project))}`;

// Google Maps sets cookies, so it loads only after the visitor agrees; the choice is remembered.
const CONSENT_KEY = 'pinui_maps_consent';
export const mapsConsent = {
  get: () => localStorage.getItem(CONSENT_KEY) === 'yes',
  set: () => localStorage.setItem(CONSENT_KEY, 'yes'),
};
