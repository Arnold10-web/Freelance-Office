export interface Currency {
  code: string;
  symbol: string;
  rate: number; // Conversion rate from USD (e.g. 1 USD = 3750 UGX)
  name: string;
  formatString: string; // How to display
}

export const CURRENCIES: Currency[] = [
  { code: "USD", symbol: "$", rate: 1.0, name: "US Dollar", formatString: "$VALUE" },
  { code: "UGX", symbol: "USh", rate: 3750, name: "Ugandan Shilling", formatString: "USh VALUE" },
  { code: "EUR", symbol: "€", rate: 0.92, name: "Euro", formatString: "€VALUE" },
  { code: "GBP", symbol: "£", rate: 0.79, name: "British Pound", formatString: "£VALUE" },
  { code: "JPY", symbol: "¥", rate: 155, name: "Japanese Yen", formatString: "¥VALUE" },
  { code: "CAD", symbol: "C$", rate: 1.37, name: "Canadian Dollar", formatString: "C$ VALUE" },
  { code: "AUD", symbol: "A$", rate: 1.51, name: "Australian Dollar", formatString: "A$ VALUE" },
  { code: "INR", symbol: "₹", rate: 83.5, name: "Indian Rupee", formatString: "₹VALUE" },
  { code: "ZAR", symbol: "R", rate: 18.2, name: "South African Rand", formatString: "R VALUE" },
  { code: "KES", symbol: "KSh", rate: 130, name: "Kenyan Shilling", formatString: "KSh VALUE" },
  { code: "NGN", symbol: "₦", rate: 1450, name: "Nigerian Naira", formatString: "₦VALUE" },
  { code: "AED", symbol: "د.إ", rate: 3.67, name: "UAE Dirham", formatString: "د.إ VALUE" },
  { code: "CNY", symbol: "¥", rate: 7.25, name: "Chinese Yuan", formatString: "¥VALUE" },
  { code: "GHS", symbol: "GH₵", rate: 15.0, name: "Ghanaian Cedi", formatString: "GH₵ VALUE" },
  { code: "BRL", symbol: "R$", rate: 5.4, name: "Brazilian Real", formatString: "R$ VALUE" },
  { code: "RWF", symbol: "RF", rate: 1310.0, name: "Rwandan Franc", formatString: "RF VALUE" },
  { code: "TZS", symbol: "TSh", rate: 2610.0, name: "Tanzanian Shilling", formatString: "TSh VALUE" }
];

export function getCurrencyConfig(code: string): Currency {
  return CURRENCIES.find(c => c.code.toUpperCase() === code.toUpperCase()) || CURRENCIES[0];
}

export function convertAmount(usdValue: number, toCurrencyCode: string): number {
  const config = getCurrencyConfig(toCurrencyCode);
  return usdValue * config.rate;
}

export function formatCurrency(usdValue: number, toCurrencyCode: string, decimals?: number): string {
  const config = getCurrencyConfig(toCurrencyCode);
  const converted = convertAmount(usdValue, toCurrencyCode);
  
  // Large exchange rates like UGX usually don't show cents/decimals unless requested
  const finalDecimals = decimals !== undefined ? decimals : (config.rate >= 100 ? 0 : 2);
  const formattedVal = Math.round(converted * Math.pow(10, finalDecimals)) / Math.pow(10, finalDecimals);
  
  return config.formatString.replace("VALUE", formattedVal.toLocaleString(undefined, {
    minimumFractionDigits: finalDecimals,
    maximumFractionDigits: finalDecimals,
  }));
}
