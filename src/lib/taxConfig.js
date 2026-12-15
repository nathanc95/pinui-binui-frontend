// Israeli tax and fee parameters, kept in one place so an adviser can review them.
// Brackets are cumulative: each rate applies to the slice up to `upTo` NIS.
export const TAX_CONFIG = {
  // Date these values were last checked. The emailed estimate uses the same ones
  // (pinui-binui-backend, src/domain/costEstimate.js): change both together.
  asOf: '2026-12-15',
  // The 8%/10% rates are a temporary order, in force for purchases until this date.
  nonResidentRateUntil: '2027-02-10',

  // Mas Rechisha for buyers who are not Israeli residents: 8% from the first shekel.
  nonResidentPurchaseTax: [
    { upTo: 6_055_070, rate: 0.08 },
    { upTo: Infinity, rate: 0.1 },
  ],
  // Single-home brackets, which may apply to a buyer who becomes a resident within 24 months.
  residentSingleHomePurchaseTax: [
    { upTo: 1_978_745, rate: 0 },
    { upTo: 2_347_040, rate: 0.035 },
    { upTo: 6_055_070, rate: 0.05 },
    { upTo: 20_183_565, rate: 0.08 },
    { upTo: Infinity, rate: 0.1 },
  ],

  legalFeeRate: 0.0175,
  vatRate: 0.18,
  maxForeignLtv: 0.5,
  capitalGainsTaxRate: 0.25,
  sellingCostRate: 0.02, // before VAT
  rentalTaxRate: 0.1, // flat-rate track on gross residential rent
};

/** Editable starting points for the simulator. Illustrative assumptions, not forecasts. */
export const DEFAULT_ASSUMPTIONS = {
  ltv: 0.5,
  mortgageRate: 0.055,
  mortgageYears: 25,
  vacancyRate: 0.05,
  managementRate: 0.08,
  maintenanceRate: 0.05,
  appreciationRate: 0.02,
  inflationRate: 0.02,
  newBuildPremium: 0.25,
};

export const EXIT_YEARS = [8, 10, 12];
