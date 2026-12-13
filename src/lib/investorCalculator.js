// Pure calculations for a foreign, non-resident buyer. All amounts are in NIS.
import { DEFAULT_ASSUMPTIONS, EXIT_YEARS, TAX_CONFIG } from './taxConfig.js';

const amount = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

export function bracketTax(price, brackets) {
  let tax = 0;
  let from = 0;
  for (const { upTo, rate } of brackets) {
    if (price <= from) break;
    tax += (Math.min(price, upTo) - from) * rate;
    from = upTo;
  }
  return tax;
}

export function monthlyPayment(principal, annualRate, years) {
  const n = years * 12;
  if (!principal || !n) return 0;
  const r = annualRate / 12;
  return r === 0 ? principal / n : (principal * r) / (1 - (1 + r) ** -n);
}

export function remainingBalance(principal, annualRate, years, afterYears) {
  if (afterYears >= years) return 0;
  const r = annualRate / 12;
  const paid = afterYears * 12;
  if (r === 0) return principal * (1 - afterYears / years);
  return principal * (1 + r) ** paid - monthlyPayment(principal, annualRate, years) * (((1 + r) ** paid - 1) / r);
}

/**
 * Upfront costs. The full non-resident tax is always budgeted: relief for a planned Aliyah
 * depends on the move actually happening, so it is reported separately as a potential saving.
 */
export function computeAcquisition({ priceNis, planningAliyah = false, ...overrides }, tax = TAX_CONFIG) {
  const { ltv, mortgageRate, mortgageYears } = { ...DEFAULT_ASSUMPTIONS, ...overrides };
  const price = amount(priceNis);
  const appliedLtv = Math.min(tax.maxForeignLtv, Math.max(0, ltv || 0));

  const purchaseTax = bracketTax(price, tax.nonResidentPurchaseTax);
  const aliyahPurchaseTax = bracketTax(price, tax.residentSingleHomePurchaseTax);
  const legalFees = price * tax.legalFeeRate;
  const legalVat = legalFees * tax.vatRate;
  const loan = price * appliedLtv;
  const closingCosts = purchaseTax + legalFees + legalVat;

  return {
    price,
    purchaseTax,
    effectivePurchaseTaxRate: price ? purchaseTax / price : 0,
    potentialAliyahSaving: planningAliyah ? purchaseTax - aliyahPurchaseTax : 0,
    legalFees,
    legalVat,
    closingCosts,
    appliedLtv,
    loan,
    downPayment: price - loan,
    upfrontCash: price - loan + closingCosts,
    totalCost: price + closingCosts,
    monthlyPayment: monthlyPayment(loan, mortgageRate, mortgageYears),
  };
}

export function computeInterim({ monthlyRentNis, ...overrides }, acquisition, tax = TAX_CONFIG) {
  const a = { ...DEFAULT_ASSUMPTIONS, ...overrides };
  const grossAnnualRent = amount(monthlyRentNis) * 12;
  const collected = grossAnnualRent * (1 - a.vacancyRate);
  const operatingCosts = collected * (a.managementRate + a.maintenanceRate);
  const rentalTax = collected * tax.rentalTaxRate;
  const netAnnualRent = collected - operatingCosts - rentalTax;
  return {
    grossAnnualRent,
    vacancyLoss: grossAnnualRent - collected,
    operatingCosts,
    rentalTax,
    netAnnualRent,
    grossYield: acquisition.price ? grossAnnualRent / acquisition.price : 0,
    netYield: acquisition.totalCost ? netAnnualRent / acquisition.totalCost : 0,
    annualCashFlow: netAnnualRent - acquisition.monthlyPayment * 12,
  };
}

/** Yearly internal rate of return by bisection; null when no rate between -99% and 100% fits. */
export function irr(flows) {
  const npv = (rate) => flows.reduce((sum, flow, year) => sum + flow / (1 + rate) ** year, 0);
  let low = -0.99;
  let high = 1;
  if (npv(low) * npv(high) > 0) return null;
  for (let i = 0; i < 100; i += 1) {
    const mid = (low + high) / 2;
    if (npv(low) * npv(mid) <= 0) high = mid;
    else low = mid;
  }
  return (low + high) / 2;
}

/**
 * Sale after `years`. `delivered: false` models a project that never happens: the old apartment
 * is sold at its own appreciated value, with no new-build premium and no added area.
 */
export function computeExit({ years, delivered = true, currentSqm, addedSqm, ...overrides }, acquisition, interim, tax = TAX_CONFIG) {
  const a = { ...DEFAULT_ASSUMPTIONS, ...overrides };
  const area = amount(currentSqm);
  const uplift = delivered && area ? ((area + amount(addedSqm)) / area) * (1 + a.newBuildPremium) : 1;
  const salePrice = acquisition.price * uplift * (1 + a.appreciationRate) ** years;
  const sellingCosts = salePrice * tax.sellingCostRate * (1 + tax.vatRate);

  // Only the gain above inflation is taxed, and acquisition costs are part of the basis.
  const indexedBasis = acquisition.totalCost * (1 + a.inflationRate) ** years;
  const realGain = Math.max(0, salePrice - sellingCosts - indexedBasis);
  const capitalGainsTax = realGain * tax.capitalGainsTaxRate;

  const loanBalance = remainingBalance(acquisition.loan, a.mortgageRate, a.mortgageYears, years);
  const netProceeds = salePrice - sellingCosts - capitalGainsTax - loanBalance;
  const interimCashFlow = interim.annualCashFlow * years;
  const flows = [-acquisition.upfrontCash, ...Array(years).fill(interim.annualCashFlow)];
  flows[years] += netProceeds;

  return {
    years, delivered, salePrice, sellingCosts, realGain, capitalGainsTax, loanBalance, netProceeds, interimCashFlow,
    netProfit: netProceeds + interimCashFlow - acquisition.upfrontCash,
    annualReturn: acquisition.upfrontCash ? irr(flows) : null,
  };
}

export function simulate(input, tax = TAX_CONFIG) {
  const acquisition = computeAcquisition(input, tax);
  const interim = computeInterim(input, acquisition, tax);
  const exits = (delivered) => EXIT_YEARS.map((years) => computeExit({ ...input, years, delivered }, acquisition, interim, tax));
  return { acquisition, interim, delivered: exits(true), stalled: exits(false) };
}
