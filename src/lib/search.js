// The apartment search: criteria in the address bar, in the same words as the API.
export const FEATURES = ['safe_room', 'elevator', 'parking', 'balcony', 'storage', 'renovated'];
export const TYPES = ['apartment', 'garden', 'penthouse', 'duplex', 'house'];
/** Ranges and the highest value the API accepts. Prices are in shekels. */
export const RANGES = { price: ['Price', 200_000_000], rooms: ['Rooms', 20], sqm: ['Sqm', 2000], floor: ['Floor', 100] };
export const SORTS = ['newest', 'price', 'price_per_sqm'];

const listOf = (value, known) => [...new Set(String(value ?? '').split(',').filter((v) => (known ? known.includes(v) : v)))];
const numberOf = (value, max) => (value && Number(value) >= 0 ? Math.min(max, Number(value)) : null);

export function criteriaFrom(query) {
  const criteria = {
    cities: listOf(query.cities),
    types: listOf(query.types, TYPES),
    features: listOf(query.features, FEATURES),
    sort: SORTS.includes(query.sort) ? query.sort : SORTS[0],
  };
  for (const [name, max] of Object.values(RANGES)) {
    for (const end of ['min', 'max']) criteria[end + name] = numberOf(query[end + name], max);
  }
  return criteria;
}

/** Only what is set, so that the address stays short. */
export function toQuery(criteria) {
  return Object.fromEntries(Object.entries(criteria)
    .filter(([key, value]) => value !== null && value.length !== 0 && !(key === 'sort' && value === SORTS[0]))
    .map(([key, value]) => [key, Array.isArray(value) ? value.join(',') : String(value)]));
}

/** The name of every criterion in use: the same names as in the API's `relax`. */
export const activeCriteria = (criteria) => [
  ...(criteria.cities.length ? ['city'] : []),
  ...Object.entries(RANGES).filter(([, [name]]) => criteria[`min${name}`] !== null || criteria[`max${name}`] !== null).map(([key]) => key),
  ...(criteria.types.length ? ['type'] : []),
  ...FEATURES.filter((f) => criteria.features.includes(f)),
];

export function removeCriterion(criteria, key) {
  if (key === 'city') criteria.cities = [];
  else if (key === 'type') criteria.types = [];
  else if (key in RANGES) {
    criteria[`min${RANGES[key][0]}`] = null;
    criteria[`max${RANGES[key][0]}`] = null;
  } else criteria.features = criteria.features.filter((f) => f !== key);
}
