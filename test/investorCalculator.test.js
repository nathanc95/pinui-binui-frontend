import { describe, expect, it } from 'vitest';
import {
  bracketTax, computeAcquisition, computeExit, computeInterim, irr, monthlyPayment, remainingBalance, simulate,
} from '@/lib/investorCalculator';
import { TAX_CONFIG } from '@/lib/taxConfig';

describe('non-resident purchase tax (Mas Rechisha)', () => {
  it('is 8% from the first shekel', () => {
    expect(computeAcquisition({ priceNis: 1 }).purchaseTax).toBeCloseTo(0.08);
    expect(computeAcquisition({ priceNis: 1_000_000 }).purchaseTax).toBeCloseTo(80_000);
    expect(computeAcquisition({ priceNis: 1_500_000 }).purchaseTax).toBeCloseTo(120_000);
    expect(computeAcquisition({ priceNis: 1_500_000 }).effectivePurchaseTaxRate).toBeCloseTo(0.08);
  });

  it('only taxes the slice above the upper bracket at 10%', () => {
    expect(bracketTax(7_055_070, TAX_CONFIG.nonResidentPurchaseTax)).toBeCloseTo(6_055_070 * 0.08 + 100_000);
  });

  it('shows the Aliyah saving without reducing the cash to budget', () => {
    const without = computeAcquisition({ priceNis: 1_500_000 });
    const planning = computeAcquisition({ priceNis: 1_500_000, planningAliyah: true });
    expect(without.potentialAliyahSaving).toBe(0);
    expect(planning.potentialAliyahSaving).toBeCloseTo(120_000); // below the resident exempt band
    expect(planning.purchaseTax).toBe(without.purchaseTax);
    expect(planning.upfrontCash).toBe(without.upfrontCash);
  });
});

describe('50% LTV cap and upfront cash', () => {
  it('never lends more than half the price', () => {
    for (const ltv of [0.5, 0.75, 1, 9]) expect(computeAcquisition({ priceNis: 1_500_000, ltv }).loan).toBe(750_000);
    expect(computeAcquisition({ priceNis: 1_500_000, ltv: 0.3 }).loan).toBeCloseTo(450_000);
    expect(computeAcquisition({ priceNis: 1_500_000, ltv: -1 }).loan).toBe(0);
  });

  it('adds tax, 1.75% fees and 18% VAT to the down payment', () => {
    const a = computeAcquisition({ priceNis: 1_500_000 });
    expect(a.legalFees).toBeCloseTo(26_250);
    expect(a.legalVat).toBeCloseTo(4_725);
    expect(a.upfrontCash).toBeCloseTo(750_000 + 120_000 + 26_250 + 4_725);
    expect(a.totalCost).toBeCloseTo(1_650_975);
  });
});

describe('mortgage', () => {
  it('matches the standard annuity formula', () => {
    expect(monthlyPayment(750_000, 0.055, 25)).toBeCloseTo(4605.66, 1);
    expect(monthlyPayment(120_000, 0, 10)).toBe(1000);
  });

  it('amortises to zero', () => {
    expect(remainingBalance(750_000, 0.055, 25, 0)).toBeCloseTo(750_000);
    expect(remainingBalance(750_000, 0.055, 25, 24.999)).toBeLessThan(100);
    expect(remainingBalance(750_000, 0.055, 8, 10)).toBe(0);
    expect(remainingBalance(100_000, 0, 10, 4)).toBeCloseTo(60_000);
  });
});

describe('interim rent', () => {
  it('deducts vacancy, running costs and rental tax', () => {
    const a = computeAcquisition({ priceNis: 1_000_000, ltv: 0 });
    const i = computeInterim({ monthlyRentNis: 3000, vacancyRate: 0.05, managementRate: 0.08, maintenanceRate: 0.05 }, a);
    expect(i.grossAnnualRent).toBe(36_000);
    expect(i.netAnnualRent).toBeCloseTo(34_200 * 0.77);
    expect(i.netYield).toBeCloseTo((34_200 * 0.77) / 1_100_650);
    expect(i.annualCashFlow).toBeCloseTo(i.netAnnualRent);
  });
});

describe('exit', () => {
  const base = { priceNis: 1_000_000, ltv: 0, monthlyRentNis: 0, currentSqm: 60, addedSqm: 12, appreciationRate: 0, inflationRate: 0, newBuildPremium: 0.25 };
  const exit = (changes) => {
    const input = { ...base, ...changes };
    const a = computeAcquisition(input);
    return computeExit({ years: 10, ...input }, a, computeInterim(input, a));
  };

  it('taxes 25% of the gain after costs', () => {
    const e = exit({});
    expect(e.salePrice).toBeCloseTo(1_500_000); // 1M x 72/60 x 1.25
    expect(e.sellingCosts).toBeCloseTo(35_400);
    expect(e.realGain).toBeCloseTo(1_500_000 - 35_400 - 1_100_650);
    expect(e.capitalGainsTax).toBeCloseTo(e.realGain * 0.25);
    expect(e.netProfit).toBeCloseTo(e.realGain * 0.75);
  });

  it('taxes only the part of the gain above inflation', () => {
    expect(exit({ inflationRate: 0.02 }).realGain).toBeCloseTo(1_464_600 - 1_100_650 * 1.02 ** 10);
    expect(exit({ inflationRate: 0.1 }).capitalGainsTax).toBe(0);
  });

  it('a project that never happens gets no uplift and can lose money', () => {
    const e = exit({ delivered: false });
    expect(e.salePrice).toBeCloseTo(1_000_000);
    expect(e.capitalGainsTax).toBe(0);
    expect(e.netProfit).toBeLessThan(0);
    expect(e.annualReturn).toBeLessThan(0);
  });

  it('covers 8, 10 and 12 years in both scenarios', () => {
    const s = simulate(base);
    expect(s.delivered.map((e) => e.years)).toEqual([8, 10, 12]);
    expect(s.stalled.map((e) => e.years)).toEqual([8, 10, 12]);
  });

  it('stays finite when inputs are empty', () => {
    const s = simulate({ priceNis: 0, monthlyRentNis: NaN, currentSqm: 0, addedSqm: undefined });
    expect(s.acquisition.upfrontCash).toBe(0);
    expect(s.delivered.every((e) => Number.isFinite(e.netProfit) && e.annualReturn === null)).toBe(true);
  });
});

it('irr solves a known case', () => {
  expect(irr([-100, 0, 121])).toBeCloseTo(0.1);
  expect(irr([-100, 10, 110])).toBeCloseTo(0.1);
  expect(irr([-100, -10, -10])).toBeNull();
});
