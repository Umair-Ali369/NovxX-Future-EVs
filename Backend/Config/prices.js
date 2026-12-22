// Default prices used by the calculator's cost section.
// They are only DEFAULTS: every user can type their own values in the form.
// To update them, change the environment variables (no code change needed):
//   DEFAULT_ELECTRICITY_PRICE  Rs per kWh        (check your electricity bill)
//   DEFAULT_PETROL_PRICE       Rs per litre      (latest announced price)
//   DEFAULT_PETROL_KM_PER_L    km per litre of the petrol car being compared
//   DEFAULT_MONTHLY_KM         km driven per month
//   PRICES_UPDATED             text shown to users, e.g. "December 2026"

const positive = (value, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  
  const getPriceDefaults = () => ({
    electricityPrice: positive(process.env.DEFAULT_ELECTRICITY_PRICE, 40),
    petrolPrice: positive(process.env.DEFAULT_PETROL_PRICE, 310),
    petrolKmPerL: positive(process.env.DEFAULT_PETROL_KM_PER_L, 12),
    monthlyKm: positive(process.env.DEFAULT_MONTHLY_KM, 1000),
    updated: process.env.PRICES_UPDATED || "December 2026",
  });
  
  module.exports = { getPriceDefaults };