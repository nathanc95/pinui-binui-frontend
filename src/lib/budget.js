// What a given amount of cash can buy. The emailed result is worked out by pinui-binui-backend
// (src/domain/budget.js): change both together. test/budget.test.js holds the reference amounts of both sides.
import { computeAcquisition } from '@/lib/investorCalculator';
import { DEFAULT_ASSUMPTIONS } from '@/lib/taxConfig';

export const MIN_CASH = 50_000;
export const MAX_CASH = 50_000_000;
const MAX_PRICE = 50_000_000;

/** Costs of a price with the largest mortgage the buyer accepts. monthlyNis 0 means no monthly limit. */
export function costsWithin(priceNis, { ltv, monthlyNis }) {
  const rate = DEFAULT_ASSUMPTIONS.mortgageRate / 12;
  const payments = DEFAULT_ASSUMPTIONS.mortgageYears * 12;
  const maxLoan = monthlyNis ? (monthlyNis * (1 - (1 + rate) ** -payments)) / rate : Infinity;
  return computeAcquisition({ priceNis, ltv: priceNis ? Math.min(ltv, maxLoan / priceNis) : 0 });
}

/** The highest price the cash covers, taxes and fees included, rounded down to 1,000 NIS. */
export function maxPrice(input) {
  let low = 0;
  let high = MAX_PRICE / 1000;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (Math.round(costsWithin(middle * 1000, input).upfrontCash) <= input.cashNis) low = middle;
    else high = middle - 1;
  }
  return low * 1000;
}

/**
 * Splits the cities that have projects and published averages:
 * within: the average of a large enough apartment fits, with the largest size that does;
 * above: it does not, with the cheapest large enough size and the cash missing for it.
 */
export function matchCities(price, guide, input, cities) {
  const first = Math.max(1, guide.rooms.indexOf(input.minRooms)); // 0 is the average of all sizes
  const within = [];
  const above = [];
  for (const city of cities) {
    const sizes = (guide.cities[city.key] ?? [])
      .map(([average], i) => ({ price: average, rooms: guide.rooms[i], i }))
      .filter((s) => s.i >= first && s.price);
    const fits = sizes.filter((s) => s.price <= price);
    if (fits.length) within.push({ ...city, ...fits.at(-1) });
    else if (sizes.length) {
      const cheapest = sizes.reduce((a, b) => (b.price < a.price ? b : a));
      above.push({ ...city, ...cheapest, missing: costsWithin(cheapest.price, input).upfrontCash - input.cashNis });
    }
  }
  return { within, above: above.sort((a, b) => a.missing - b.missing) };
}
