// Transaction type matching database schema
export interface Transaction {
  id: string;
  broker: string; // Dynamic broker name from Supabase
  date: string; // ISO 8601 format
  type: 'Buy' | 'Sell';
  ticker: string;
  transactedUnits: number;
  transactedPrice: number;
  round: number;
  totalValue: number;
  createdAt: string;
  updatedAt: string;
}

// For form input (before database insert)
export interface TransactionInput {
  broker: string;
  date: string;
  type: 'Buy' | 'Sell';
  ticker: string;
  transactedUnits: number;
  transactedPrice: number;
  round: number;
}

// Filter options for the list page
export interface TransactionFilters {
  broker?: string;
  type?: 'Buy' | 'Sell';
  ticker?: string;
  round?: number;
  dateFrom?: string;
  dateTo?: string;
}

// Pagination parameters
export interface PaginationParams {
  page: number;
  limit: number;
  sortBy: keyof Transaction;
  sortOrder: 'asc' | 'desc';
}

// Paginated result structure
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Sort field options
export type SortField = 'date' | 'ticker' | 'broker' | 'type' | 'totalValue' | 'round';

// Google Sheets configuration
export interface GoogleSheetsConfig {
  spreadsheetId: string;
  sheetName: string;
}

// Toast notification types
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  type: ToastType;
  message: string;
  description?: string;
}

// Broker types
export interface Broker {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BrokerInput {
  name: string;
  isActive?: boolean;
}

// Migration types
export interface MigrationData {
  broker: string;
  date: string;
  type: 'Buy' | 'Sell';
  ticker: string;
  transactedUnits: number;
  transactedPrice: number;
  round: number;
  rowNumber: number;
}

export interface MigrationLog {
  id: string;
  timestamp: Date;
  rowNumber: number;
  status: 'processing' | 'success' | 'error' | 'skipped';
  message: string;
  data?: Partial<MigrationData>;
  error?: string;
}

export interface MigrationState {
  totalRows: number;
  processedRows: number;
  successCount: number;
  errorCount: number;
  isRunning: boolean;
  isPaused: boolean;
  logs: MigrationLog[];
  failedRows: MigrationData[];
}
