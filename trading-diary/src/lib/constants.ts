// Transaction types
export const TRANSACTION_TYPES = ['Buy', 'Sell'] as const;

// Default pagination settings
export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

// Sort options
export const SORT_FIELDS = [
  { value: 'date', label: 'Date' },
  { value: 'ticker', label: 'Ticker' },
  { value: 'broker', label: 'Broker' },
  { value: 'type', label: 'Type' },
  { value: 'totalValue', label: 'Total Value' },
  { value: 'round', label: 'Round' },
] as const;

// Date format for input fields
export const DATE_FORMAT = 'YYYY-MM-DD';

// Number formatting
export const CURRENCY_FORMAT = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const NUMBER_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 8,
});
