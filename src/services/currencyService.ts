export interface CurrencyInfo {
  code: string;
  symbol: string;
  rate: number; // Rate relative to USD
}

const DEFAULT_CURRENCY: CurrencyInfo = {
  code: 'USD',
  symbol: '$',
  rate: 1,
};

// Simple map of common locales to currencies
const LOCALE_CURRENCY_MAP: Record<string, { code: string; symbol: string }> = {
  'en-US': { code: 'USD', symbol: '$' },
  'en-GB': { code: 'GBP', symbol: '£' },
  'en-EU': { code: 'EUR', symbol: '€' },
  'de-DE': { code: 'EUR', symbol: '€' },
  'fr-FR': { code: 'EUR', symbol: '€' },
  'ja-JP': { code: 'JPY', symbol: '¥' },
  'zh-CN': { code: 'CNY', symbol: '¥' },
  'en-IN': { code: 'INR', symbol: '₹' },
  'en-NG': { code: 'NGN', symbol: '₦' },
  'en-KE': { code: 'KES', symbol: 'KSh' },
  'en-ZA': { code: 'ZAR', symbol: 'R' },
  'pt-BR': { code: 'BRL', symbol: 'R$' },
  'es-MX': { code: 'MXN', symbol: '$' },
};

export async function getUserCurrency(): Promise<CurrencyInfo> {
  try {
    const locale = Intl.NumberFormat().resolvedOptions().locale;
    const currencyData = LOCALE_CURRENCY_MAP[locale] || DEFAULT_CURRENCY;
    
    // In a real app, we'd fetch the latest exchange rate from an API
    // For now, we'll use some approximate hardcoded rates or a mock fetch
    const rates: Record<string, number> = {
      'USD': 1,
      'GBP': 0.78,
      'EUR': 0.92,
      'JPY': 150.5,
      'CNY': 7.2,
      'INR': 83.0,
      'NGN': 1600.0,
      'KES': 130.0,
      'ZAR': 19.0,
      'BRL': 5.0,
      'MXN': 17.0,
    };

    return {
      code: currencyData.code,
      symbol: currencyData.symbol,
      rate: rates[currencyData.code] || 1,
    };
  } catch (error) {
    console.error('Error detecting currency:', error);
    return DEFAULT_CURRENCY;
  }
}

export function formatCurrency(amount: number, currency: CurrencyInfo): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency.code,
  }).format(amount * currency.rate);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
